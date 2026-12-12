import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Audio,
  Sequence,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 135,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '一笔新订单如何 3 秒自动走完三道状态？',
  columns: ['待处理队列', 'API 自动执行', '已结算入账'],
  heroTask: {
    id: '#ORD-9042',
    title: '标准年卡权益直充',
    amount: '+¥168.00',
    note: '自动校验账号 → 毫秒回执',
  },
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.66,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
type _SfxSpec = {
  dur: number; f0: number; f1: number; wave: string; toneVol: number; toneDecay: number;
  f2?: number; f2End?: number; f2Vol?: number; f2Delay?: number; f2Decay?: number;
  f3?: number; f3Vol?: number; f3Delay?: number; f3Decay?: number;
  noiseF0?: number; noiseF1?: number; noiseQ?: number; noiseVol?: number; noiseDecay?: number;
  pulseHz?: number; gain?: number;
};

const CARD_SFX_PRESETS: Record<string, _SfxSpec> = {
  paper_rustle: {"dur":0.16,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1500,"noiseF1":3100,"noiseQ":0.9,"noiseVol":0.52,"noiseDecay":18,"gain":0.66},
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 28, vol: 0.5 }, // 工单卡片从待接单飞入自动执行列
  { name: 'paper_rustle', frame: 64, vol: 0.54, rate: 1.06 }, // 工单跨列飞入已结算列
  { name: 'num_tick', frame: 88, vol: 0.52 }, // 已结算列计数跳涨
  { name: 'check_ok', frame: 94, vol: 0.62 }, // 看板流转闭环达成
];

const _CARD_SFX_URI_CACHE: Record<string, string> = {};

function _buildCardSfxUri(name: string): string {
  if (_CARD_SFX_URI_CACHE[name]) return _CARD_SFX_URI_CACHE[name];
  const spec = CARD_SFX_PRESETS[name];
  if (!spec) return '';
  const sr = 22050;
  const n = Math.max(1, Math.floor(sr * spec.dur));
  const pcm = new Float32Array(n);
  let seed = 1337, x1 = 0, x2 = 0, y1 = 0, y2 = 0, p1 = 0, p2 = 0, p3 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, prog = t / spec.dur;
    const attack = Math.min(1, t / 0.003), tail = Math.min(1, (spec.dur - t) / 0.008);
    const gate = spec.pulseHz ? 0.45 + 0.55 * Math.max(0, Math.sin(2 * Math.PI * spec.pulseHz * t)) : 1;
    let s = 0;
    if (spec.f0 > 0 && spec.toneVol > 0) {
      const freq = spec.f1 && spec.f1 !== spec.f0 ? spec.f0 * Math.pow(spec.f1 / spec.f0, Math.min(1, prog * 1.35)) : spec.f0;
      p1 += (2 * Math.PI * freq) / sr;
      const osc = spec.wave === 'triangle' ? (2 / Math.PI) * Math.asin(Math.sin(p1)) : spec.wave === 'sawtooth' ? ((p1 / Math.PI) % 2) - 1 : Math.sin(p1);
      s += osc * spec.toneVol * Math.exp(-t * (spec.toneDecay || 18)) * gate;
    }
    if (spec.f2 && t >= (spec.f2Delay ?? 0)) {
      const dt2 = t - (spec.f2Delay ?? 0);
      const f2Now = spec.f2End ? spec.f2 * Math.pow(spec.f2End / spec.f2, dt2 / Math.max(0.01, spec.dur - (spec.f2Delay ?? 0))) : spec.f2;
      p2 += (2 * Math.PI * f2Now) / sr;
      s += Math.sin(p2) * (spec.f2Vol ?? 0.2) * Math.exp(-dt2 * (spec.f2Decay ?? 16));
    }
    if (spec.f3 && t >= (spec.f3Delay ?? 0)) {
      const dt3 = t - (spec.f3Delay ?? 0);
      p3 += (2 * Math.PI * spec.f3) / sr;
      s += Math.sin(p3) * (spec.f3Vol ?? 0.12) * Math.exp(-dt3 * (spec.f3Decay ?? 20));
    }
    if (spec.noiseVol && spec.noiseVol > 0 && spec.noiseF0 && spec.noiseF1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const white = (seed / 4294967296) * 2 - 1;
      const nf = spec.noiseF0 * Math.pow(spec.noiseF1 / spec.noiseF0, prog);
      const w0 = (2 * Math.PI * Math.min(nf, sr * 0.42)) / sr;
      const alpha = Math.sin(w0) / (2 * (spec.noiseQ ?? 1.4));
      const yn = (alpha * white - alpha * x2 + 2 * Math.cos(w0) * y1 - (1 - alpha) * y2) / (1 + alpha);
      x2 = x1; x1 = white; y2 = y1; y1 = yn;
      s += yn * spec.noiseVol * Math.exp(-t * (spec.noiseDecay ?? 20)) * gate;
    }
    pcm[i] = Math.tanh(s * 1.15) * attack * tail * (spec.gain ?? 0.72);
  }
  let peak = 0;
  for (let i = 0; i < n; i++) { const a = Math.abs(pcm[i]); if (a > peak) peak = a; }
  const targetPeak = 0.707 * (spec.gain ?? 0.75);
  if (peak > 0.001) { const sc = Math.min(2.2, targetPeak / peak); for (let i = 0; i < n; i++) pcm[i] *= sc; }
  const bytes = new Uint8Array(44 + n * 2);
  const view = new DataView(bytes.buffer);
  const ws = (o: number, str: string) => { for (let i = 0; i < str.length; i++) bytes[o + i] = str.charCodeAt(i); };
  ws(0, 'RIFF'); view.setUint32(4, 36 + n * 2, true); ws(8, 'WAVE'); ws(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sr, true); view.setUint32(28, sr * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  ws(36, 'data'); view.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) view.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, pcm[i])) * 32767), true);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const uri = 'data:audio/wav;base64,' + btoa(bin);
  _CARD_SFX_URI_CACHE[name] = uri;
  return uri;
}

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.66, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const items = useMemo(
    () =>
      CARD_SFX_CUES.map((c) => ({
        ...c,
        src: overrides?.[c.name] ?? _buildCardSfxUri(c.name),
        durFrames: Math.min(
          Math.max(4, Math.ceil(((CARD_SFX_PRESETS[c.name]?.dur ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        ),
      })),
    [fps, durationInFrames, overrides],
  );
  if (volume <= 0 || items.length === 0) return null;
  return (
    <>
      {items.map((c, idx) => (
        <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={c.durFrames} layout="none">
          <Audio src={c.src} volume={Math.max(0, Math.min(1, c.vol * volume))} playbackRate={c.rate ?? 1} />
        </Sequence>
      ))}
    </>
  );
};
// === END SFX ENGINE ===

export default function KanbanStageFlow(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const colPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  // Hop 1: Col 0 -> Col 1 (frame 28..50)
  const hop1 = interpolate(frame, [28, 50], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  // Hop 2: Col 1 -> Col 2 (frame 64..88)
  const hop2 = interpolate(frame, [64, 88], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const colX = [120, 700, 1280];
  const colW = 520;
  const colTop = 216;
  const colH = 740;

  const heroX =
    colX[0] + 28 + hop1 * (colX[1] - colX[0]) + hop2 * (colX[2] - colX[1]);
  const arcLift =
    Math.sin(hop1 * Math.PI) * -44 + Math.sin(hop2 * Math.PI) * -44;
  const heroY = colTop + 126 + arcLift;

  const donePhase = interpolate(frame, [88, 104], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const c0Count = frame < 38 ? 3 : 2;
  const c1Count = frame < 38 ? 1 : frame < 76 ? 2 : 1;
  const c2Count = frame < 76 ? 18 : 19;

  const counts = [c0Count, c1Count, c2Count];
  const colColors = ['#94A3B8', '#38BDF8', '#10B981'];

  const staticTasks = [
    [
      { id: '#ORD-9043', title: '企业季度批量续费', amount: '+¥490.00' },
      { id: '#ORD-9044', title: '基础工具包授权码', amount: '+¥59.00' },
    ],
    [{ id: '#ORD-9041', title: '高级版自动扩容包', amount: '+¥298.00' }],
    [
      { id: '#ORD-9040', title: '标准年卡权益直充', amount: '+¥168.00' },
      { id: '#ORD-9039', title: '团队 5 席位激活码', amount: '+¥680.00' },
    ],
  ];

  const heroStatus =
    frame < 38 ? '等待分配' : frame < 86 ? '正在校验下发…' : '✓ 履约完成已入账';
  const heroBorder =
    frame < 38
      ? '#64748B'
      : frame < 86
        ? '#38BDF8'
        : '#10B981';

  return (
    <AbsoluteFill style={{ background: cfg.background, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 1920,
          height: 1080,
          marginLeft: -960,
          marginTop: -540,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          background:
            'radial-gradient(ellipse 85% 75% at 50% 45%, #162038 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 120,
            right: 120,
            fontSize: 56,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* 3 Kanban columns */}
        {cfg.columns.slice(0, 3).map((colName, ci) => {
          const isRight = ci === 2;
          return (
            <div
              key={`kcol-${ci}`}
              style={{
                position: 'absolute',
                left: colX[ci],
                top: colTop,
                width: colW,
                height: colH,
                borderRadius: 24,
                background: 'rgba(15, 23, 42, 0.85)',
                border:
                  isRight && donePhase > 0.2
                    ? `2px solid rgba(16, 185, 129, ${0.3 + donePhase * 0.55})`
                    : '1.5px solid rgba(148, 163, 184, 0.18)',
                padding: '28px 28px',
                boxSizing: 'border-box',
                opacity: colPop,
                transform: `translateY(${(1 - colPop) * 20}px)`,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 24,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: '50%',
                      background: colColors[ci],
                    }}
                  />
                  <span style={{ fontSize: 28, fontWeight: 900, color: '#F1F5F9' }}>
                    {colName}
                  </span>
                </div>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 24,
                    fontWeight: 900,
                    padding: '4px 16px',
                    borderRadius: 999,
                    background: 'rgba(148, 163, 184, 0.14)',
                    color: isRight && donePhase > 0.2 ? '#34D399' : '#CBD5E1',
                  }}
                >
                  {counts[ci]}
                </span>
              </div>

              {/* Static background cards positioned below hero slot */}
              <div
                style={{
                  marginTop: ci === 0 ? 250 : ci === 2 ? 250 : 250,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 20,
                }}
              >
                {staticTasks[ci].map((st, si) => (
                  <div
                    key={`st-${ci}-${si}`}
                    style={{
                      borderRadius: 18,
                      background: 'rgba(30, 41, 59, 0.72)',
                      border: '1px solid rgba(148, 163, 184, 0.14)',
                      padding: '22px 24px',
                      opacity: 0.78,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontFamily: cfg.monoFontFamily,
                        fontSize: 19,
                        color: '#94A3B8',
                      }}
                    >
                      <span>{st.id}</span>
                      <span style={{ color: '#CBD5E1', fontWeight: 800 }}>
                        {st.amount}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 25,
                        fontWeight: 800,
                        color: '#E2E8F0',
                        marginTop: 10,
                      }}
                    >
                      {st.title}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {/* Hero migrating task card */}
        <div
          style={{
            position: 'absolute',
            left: heroX,
            top: heroY,
            width: colW - 56,
            height: 220,
            borderRadius: 20,
            background: 'linear-gradient(145deg, #1E293B 0%, #0F172A 100%)',
            border: `2.5px solid ${heroBorder}`,
            boxShadow: `0 24px 56px rgba(0, 0, 0, 0.55), 0 0 28px ${heroBorder}44`,
            padding: '26px 28px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            zIndex: 20,
            opacity: colPop,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 21,
                fontWeight: 800,
                color: '#94A3B8',
              }}
            >
              {cfg.heroTask.id}
            </span>
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 28,
                fontWeight: 900,
                color: '#FBBF24',
              }}
            >
              {cfg.heroTask.amount}
            </span>
          </div>

          <div>
            <div style={{ fontSize: 30, fontWeight: 900, color: '#F8FAFC' }}>
              {cfg.heroTask.title}
            </div>
            <div
              style={{
                fontSize: 21,
                fontWeight: 700,
                color: heroBorder,
                marginTop: 10,
              }}
            >
              {heroStatus}
            </div>
          </div>

          {/* Progress bar inside card */}
          <div
            style={{
              height: 8,
              borderRadius: 4,
              background: 'rgba(148, 163, 184, 0.2)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${Math.min(100, (hop1 * 50 + hop2 * 50)).toFixed(1)}%`,
                background: heroBorder,
                borderRadius: 4,
              }}
            />
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
