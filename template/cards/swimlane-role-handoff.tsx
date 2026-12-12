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

export type SwimStep = {
  lane: 0 | 1 | 2;
  col: number;
  label: string;
  sub: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_LANES = [
  { name: '买家前端', role: '触发需求', color: '#2563EB', bg: 'rgba(37,99,235,0.06)' },
  { name: '自动中枢', role: '你的利润盘', color: '#059669', bg: 'rgba(5,150,105,0.08)' },
  { name: '源头上游', role: 'API 货源', color: '#D97706', bg: 'rgba(217,119,6,0.06)' },
];

const DEFAULT_STEPS: SwimStep[] = [
  { lane: 0, col: 0, label: '01 拍下付款', sub: '提交标准信息' },
  { lane: 1, col: 1, label: '02 秒级校验', sub: '验单并扣留毛利' },
  { lane: 2, col: 2, label: '03 直充发码', sub: '官方通道出凭证' },
  { lane: 1, col: 3, label: '04 记账归档', sub: '自动核对分润' },
  { lane: 0, col: 4, label: '05 收到凭证', sub: '确认收货完成' },
];

export const CONFIG = {
  title: '三方泳道怎么做到全程零人工介入？',
  lanes: DEFAULT_LANES,
  steps: DEFAULT_STEPS,
  summaryBadge: '全程自动接力 · 耗时 2.4 秒',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.64,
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
  data_flow: {"dur":0.24,"f0":420,"f1":880,"wave":"sine","toneVol":0.26,"toneDecay":11,"noiseF0":420,"noiseF1":1750,"noiseQ":2,"noiseVol":0.38,"noiseDecay":12,"gain":0.66},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'data_flow', frame: 20, vol: 0.48, rate: 0.95 }, // 买家端发出请求穿越泳道
  { name: 'data_flow', frame: 36, vol: 0.5, rate: 1.02 }, // 自动中枢接力转发至源头
  { name: 'data_flow', frame: 52, vol: 0.52, rate: 1.08 }, // 源头上游回传闭环交付
  { name: 'check_ok', frame: 84, vol: 0.62 }, // 三方跨泳道闭环交付锁定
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
}> = ({ volume = 0.64, overrides }) => {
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

export default function SwimlaneRoleHandoff(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const laneX = 110;
  const headerW = 240;
  const laneW = 1700;
  const laneTop0 = 216;
  const laneH = 232;
  const laneGap = 24;

  const colStart = laneX + headerW + 36;
  const colStep = 286;
  const nodeW = 250;
  const nodeH = 128;

  const centerOf = (s: SwimStep) => ({
    x: colStart + s.col * colStep + nodeW / 2,
    y: laneTop0 + s.lane * (laneH + laneGap) + laneH / 2,
  });

  const lockPhase = interpolate(frame, [84, 102], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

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
          background: '#EEF2F7',
          backgroundImage:
            'linear-gradient(rgba(15,23,42,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.045) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 110,
            right: 540,
            fontSize: 54,
            fontWeight: 900,
            color: '#0F172A',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Summary pill top right */}
        <div
          style={{
            position: 'absolute',
            top: 82,
            right: 110,
            padding: '12px 26px',
            borderRadius: 999,
            background: '#059669',
            color: '#FFFFFF',
            fontSize: 23,
            fontWeight: 900,
            boxShadow: '0 8px 22px rgba(5,150,105,0.28)',
            opacity: lockPhase,
            transform: `scale(${0.86 + 0.14 * lockPhase})`,
          }}
        >
          {cfg.summaryBadge}
        </div>

        {/* 3 horizontal swimlanes */}
        {cfg.lanes.slice(0, 3).map((lane, li) => {
          const ly = laneTop0 + li * (laneH + laneGap);
          const lp = spring({
            frame: Math.max(0, frame - (6 + li * 5)),
            fps,
            config: { damping: 17, stiffness: 160 },
          });
          const isHub = li === 1;
          return (
            <div
              key={`lane-${li}`}
              style={{
                position: 'absolute',
                left: laneX,
                top: ly,
                width: laneW,
                height: laneH,
                borderRadius: 22,
                background: '#FFFFFF',
                border:
                  isHub && lockPhase > 0.1
                    ? `2.5px solid rgba(5, 150, 105, ${0.35 + lockPhase * 0.65})`
                    : '1.5px solid #DCE3EE',
                boxShadow: '0 8px 24px rgba(15,23,42,0.04)',
                display: 'flex',
                overflow: 'hidden',
                opacity: lp,
                transform: `translateX(${(1 - lp) * -20}px)`,
              }}
            >
              <div
                style={{
                  width: headerW,
                  height: '100%',
                  background: lane.bg,
                  borderRight: '1.5px solid #E2E8F0',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  paddingLeft: 32,
                  boxSizing: 'border-box',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      background: lane.color,
                    }}
                  />
                  <span style={{ fontSize: 30, fontWeight: 900, color: '#0F172A' }}>
                    {lane.name}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 21,
                    fontWeight: 700,
                    color: lane.color,
                    marginTop: 8,
                    paddingLeft: 22,
                  }}
                >
                  {lane.role}
                </div>
              </div>
            </div>
          );
        })}

        {/* Orthogonal handoff connectors SVG */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {cfg.steps.slice(0, -1).map((st, idx) => {
            const p0 = centerOf(st);
            const p1 = centerOf(cfg.steps[idx + 1]);
            const midX = (p0.x + p1.x) / 2;
            const pathD = `M ${p0.x} ${p0.y} L ${midX} ${p0.y} L ${midX} ${p1.y} L ${p1.x} ${p1.y}`;
            const draw = interpolate(frame, [20 + idx * 14, 34 + idx * 14], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const len = 520;
            return (
              <path
                key={`sw-edge-${idx}`}
                d={pathD}
                fill="none"
                stroke="#0F172A"
                strokeWidth={4}
                strokeLinejoin="round"
                strokeDasharray={len}
                strokeDashoffset={len * (1 - draw)}
                opacity={0.78}
              />
            );
          })}
        </svg>

        {/* 5 step nodes across lanes */}
        {cfg.steps.map((st, idx) => {
          const c = centerOf(st);
          const laneCol = cfg.lanes[st.lane].color;
          const pop = spring({
            frame: Math.max(0, frame - (14 + idx * 14)),
            fps,
            config: { damping: 14, stiffness: 180 },
          });
          return (
            <div
              key={`sw-n-${idx}`}
              style={{
                position: 'absolute',
                left: c.x - nodeW / 2,
                top: c.y - nodeH / 2,
                width: nodeW,
                height: nodeH,
                borderRadius: 18,
                background: '#FFFFFF',
                border: `2.5px solid ${laneCol}`,
                boxShadow: '0 10px 26px rgba(15,23,42,0.09)',
                padding: '18px 20px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                opacity: pop,
                transform: `scale(${0.82 + 0.18 * pop})`,
              }}
            >
              <div style={{ fontSize: 25, fontWeight: 900, color: '#0F172A' }}>
                {st.label}
              </div>
              <div
                style={{
                  fontSize: 20,
                  fontWeight: 600,
                  color: '#64748B',
                  marginTop: 6,
                }}
              >
                {st.sub}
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
