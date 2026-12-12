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

export type CascadeWindow = {
  title: string;
  tag: string;
  headline: string;
  metric: string;
  rows: [string, string][];
  accent: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_WINDOWS: CascadeWindow[] = [
  {
    title: '01 · 前台需求监控台',
    tag: '捕获新单',
    headline: '买家下单触发回调',
    metric: '¥68.00',
    rows: [
      ['商品规格', '旗舰月卡自动直充'],
      ['实时状态', '已校验付款成功'],
    ],
    accent: '#38BDF8',
  },
  {
    title: '02 · 源头供货查价端',
    tag: '成本核对',
    headline: '锁定官方批采通道',
    metric: '¥14.20',
    rows: [
      ['通道类型', 'API 官方直发通道'],
      ['库存余量', '9,400+ 即时可用'],
    ],
    accent: '#F59E0B',
  },
  {
    title: '03 · 自动履约结算窗',
    tag: '落袋纯利',
    headline: '秒级回执并记账归档',
    metric: '+¥53.80',
    rows: [
      ['单笔毛利率', '79.1% 纯利落袋'],
      ['履约耗时', '1.8 秒自动完成'],
    ],
    accent: '#10B981',
  },
];

export const CONFIG = {
  title: '三个桌面窗口接力，把手工活压成 1.8 秒',
  windows: DEFAULT_WINDOWS,
  background: '#090E1A',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.62,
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
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 32, vol: 0.5 }, // 中排窗口抽至前景放大聚焦
  { name: 'paper_rustle', frame: 74, vol: 0.54, rate: 1.06 }, // 后排核心回执窗口抽至最前聚焦
  { name: 'toast_notify', frame: 92, vol: 0.58 }, // 核验焦点框定格亮起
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
}> = ({ volume = 0.62, overrides }) => {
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

export default function MultiWindowCascade(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const wins = (cfg.windows.length >= 3 ? cfg.windows : DEFAULT_WINDOWS).slice(0, 3);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  // Focus index: 0 (0..36), 1 (36..78), 2 (78..135)
  const s1 = interpolate(frame, [32, 50], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const s2 = interpolate(frame, [74, 92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const activeIdx = frame >= 83 ? 2 : frame >= 41 ? 1 : 0;

  const slots = [
    { x: 180, y: 240, sc: 0.86, op: 0.62, z: 1 }, // back-left
    { x: 760, y: 270, sc: 0.86, op: 0.62, z: 2 }, // back-right
    { x: 460, y: 310, sc: 1.04, op: 1.0, z: 10 }, // front-center hero
  ];

  // Map each window to slot based on activeIdx transitions
  const getPose = (idx: number) => {
    // At s=0: win0->front(2), win1->backR(1), win2->backL(0)
    // At s1=1: win1->front(2), win2->backR(1), win0->backL(0)
    // At s2=1: win2->front(2), win0->backR(1), win1->backL(0)
    const order0 = idx === 0 ? 2 : idx === 1 ? 1 : 0;
    const order1 = idx === 1 ? 2 : idx === 2 ? 1 : 0;
    const order2 = idx === 2 ? 2 : idx === 0 ? 1 : 0;

    const p0 = slots[order0];
    const p1 = slots[order1];
    const p2 = slots[order2];

    const x = p0.x + (p1.x - p0.x) * s1 + (p2.x - p1.x) * s2;
    const y = p0.y + (p1.y - p0.y) * s1 + (p2.y - p1.y) * s2;
    const sc = p0.sc + (p1.sc - p0.sc) * s1 + (p2.sc - p1.sc) * s2;
    const op = p0.op + (p1.op - p0.op) * s1 + (p2.op - p1.op) * s2;
    const z = idx === activeIdx ? 20 : idx === (activeIdx + 1) % 3 ? 6 : 3;

    return { x, y, sc, op, z };
  };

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
            'radial-gradient(ellipse 85% 75% at 50% 45%, #1A233A 0%, #090E1A 78%)',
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
            fontSize: 54,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Step indicator pills top right */}
        <div
          style={{
            position: 'absolute',
            top: 174,
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: 16,
            opacity: titlePop,
          }}
        >
          {wins.map((w, wi) => {
            const isAct = wi === activeIdx;
            return (
              <div
                key={`wi-${wi}`}
                style={{
                  padding: '8px 22px',
                  borderRadius: 999,
                  background: isAct ? w.accent : 'rgba(30,41,59,0.85)',
                  color: isAct ? '#0B1120' : '#94A3B8',
                  fontSize: 21,
                  fontWeight: 900,
                  border: isAct
                    ? 'none'
                    : '1px solid rgba(148,163,184,0.22)',
                }}
              >
                {w.title}
              </div>
            );
          })}
        </div>

        {/* 3 Cascading macOS Windows */}
        {wins.map((w, idx) => {
          const pose = getPose(idx);
          const isFront = idx === activeIdx;
          const enter = spring({
            frame: Math.max(0, frame - (6 + idx * 5)),
            fps,
            config: { damping: 16, stiffness: 160 },
          });

          return (
            <div
              key={`mw-${idx}`}
              style={{
                position: 'absolute',
                left: pose.x,
                top: pose.y,
                width: 980,
                height: 580,
                borderRadius: 24,
                background: '#0F172A',
                border: isFront
                  ? `2.5px solid ${w.accent}`
                  : '1.5px solid rgba(148,163,184,0.25)',
                boxShadow: isFront
                  ? `0 34px 80px rgba(0,0,0,0.68), 0 0 36px ${w.accent}28`
                  : '0 16px 40px rgba(0,0,0,0.45)',
                overflow: 'hidden',
                zIndex: pose.z,
                opacity: enter * pose.op,
                transform: `scale(${pose.sc * (0.9 + 0.1 * enter)})`,
              }}
            >
              {/* macOS Window Titlebar */}
              <div
                style={{
                  height: 68,
                  background: '#1E293B',
                  borderBottom: '1px solid rgba(148,163,184,0.18)',
                  padding: '0 28px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ width: 15, height: 15, borderRadius: '50%', background: '#EF4444' }} />
                  <span style={{ width: 15, height: 15, borderRadius: '50%', background: '#F59E0B' }} />
                  <span style={{ width: 15, height: 15, borderRadius: '50%', background: '#10B981' }} />
                  <span
                    style={{
                      marginLeft: 16,
                      fontSize: 22,
                      fontWeight: 800,
                      color: '#E2E8F0',
                    }}
                  >
                    {w.title}
                  </span>
                </div>
                <span
                  style={{
                    padding: '4px 14px',
                    borderRadius: 999,
                    background: `${w.accent}22`,
                    color: w.accent,
                    fontSize: 19,
                    fontWeight: 900,
                  }}
                >
                  {w.tag}
                </span>
              </div>

              {/* Window body */}
              <div
                style={{
                  padding: '42px 46px',
                  height: 512,
                  boxSizing: 'border-box',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <div>
                    <div style={{ fontSize: 24, fontWeight: 700, color: '#94A3B8' }}>
                      当前处理节点
                    </div>
                    <div
                      style={{
                        fontSize: 40,
                        fontWeight: 900,
                        color: '#F8FAFC',
                        marginTop: 8,
                      }}
                    >
                      {w.headline}
                    </div>
                  </div>
                  <div
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 78,
                      fontWeight: 900,
                      color: w.accent,
                      lineHeight: 1,
                    }}
                  >
                    {w.metric}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                  {w.rows.map(([rk, rv], ri) => (
                    <div
                      key={`wr-${ri}`}
                      style={{
                        borderRadius: 16,
                        background: 'rgba(30, 41, 59, 0.72)',
                        border: '1px solid rgba(148,163,184,0.16)',
                        padding: '20px 28px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span style={{ fontSize: 24, fontWeight: 700, color: '#94A3B8' }}>
                        {rk}
                      </span>
                      <span style={{ fontSize: 26, fontWeight: 900, color: '#F1F5F9' }}>
                        {rv}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
