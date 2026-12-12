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

export type FlywheelNode = {
  step: string;
  title: string;
  note: string;
  color: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_NODES: FlywheelNode[] = [
  {
    step: '01',
    title: '高频低门槛引流',
    note: '标准化刚需小单快速破冰获客',
    color: '#38BDF8',
  },
  {
    step: '02',
    title: '秒级自动履约',
    note: '零人工等待拿到超预期好体验',
    color: '#34D399',
  },
  {
    step: '03',
    title: '高好评沉淀权重',
    note: '自然搜索排位前移白嫖平台流量',
    color: '#FBBF24',
  },
  {
    step: '04',
    title: '后端复购拉高净利',
    note: '老客续费摊薄前期拉新成本到零',
    color: '#FB7185',
  },
];

export const CONFIG = {
  title: '为什么跑通之后会越做越省力？',
  centerLabel: '增长闭环',
  centerMetric: '2.8×',
  centerSub: '复利增速',
  nodes: DEFAULT_NODES,
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.66,
  sfxOverrides: {} as Record<string, string>,
};

function arcPath(cx: number, cy: number, r: number, a0Deg: number, a1Deg: number): string {
  const rad0 = (a0Deg * Math.PI) / 180;
  const rad1 = (a1Deg * Math.PI) / 180;
  const x0 = cx + r * Math.cos(rad0);
  const y0 = cy + r * Math.sin(rad0);
  const x1 = cx + r * Math.cos(rad1);
  const y1 = cy + r * Math.sin(rad1);
  return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}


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
  gear_ratchet: {"dur":0.068,"f0":1450,"f1":480,"wave":"triangle","toneVol":0.42,"toneDecay":44,"noiseF0":2600,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.36,"noiseDecay":55,"gain":0.72},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'data_flow', frame: 16, vol: 0.46, rate: 0.95 }, // 飞轮第 1 段弧形闭环点亮
  { name: 'data_flow', frame: 30, vol: 0.46 }, // 飞轮第 2 段弧形闭环点亮
  { name: 'data_flow', frame: 44, vol: 0.46, rate: 1.05 }, // 飞轮第 3 段弧形闭环点亮
  { name: 'data_flow', frame: 58, vol: 0.46, rate: 1.1 }, // 飞轮第 4 段弧形闭环点亮
  { name: 'gear_ratchet', frame: 76, vol: 0.64 }, // 四环闭合核心飞轮咬合自转
  { name: 'check_ok', frame: 88, vol: 0.62 }, // 正反馈复利系数亮出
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

export default function FlywheelClosedLoop(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const nodes = (cfg.nodes.length >= 4 ? cfg.nodes : DEFAULT_NODES).slice(0, 4);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const cx = 960;
  const cy = 585;
  const ringR = 250;

  const lockPhase = interpolate(frame, [74, 96], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const gearRot = interpolate(frame, [0, 135], [0, 140], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cardPositions = [
    { x: 1230, y: 255 }, // Top-right
    { x: 1230, y: 695 }, // Bottom-right
    { x: 250, y: 695 },  // Bottom-left
    { x: 250, y: 255 },  // Top-left
  ];

  // Clockwise quadrant arcs around center (top=-90)
  const arcAngles = [
    [-72, -18],
    [18, 72],
    [108, 162],
    [198, 252],
  ];

  const centerPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 14, stiffness: 170 },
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
          background:
            'radial-gradient(ellipse 85% 75% at 50% 50%, #16223A 0%, #0B1120 78%)',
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
            textAlign: 'center',
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Flywheel arcs SVG */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <circle
            cx={cx}
            cy={cy}
            r={ringR}
            fill="none"
            stroke="rgba(148,163,184,0.14)"
            strokeWidth={18}
          />

          {/* Inner rotating dashed ring */}
          <g transform={`rotate(${gearRot} ${cx} ${cy})`}>
            <circle
              cx={cx}
              cy={cy}
              r={155}
              fill="none"
              stroke={`rgba(250, 204, 21, ${0.22 + lockPhase * 0.4})`}
              strokeWidth={3}
              strokeDasharray="16 14"
            />
          </g>

          {arcAngles.map(([a0, a1], idx) => {
            const draw = interpolate(frame, [16 + idx * 14, 34 + idx * 14], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const d = arcPath(cx, cy, ringR, a0, a1);
            const len = 250;
            const headAngle = ((a0 + (a1 - a0) * draw) * Math.PI) / 180;
            const hx = cx + ringR * Math.cos(headAngle);
            const hy = cy + ringR * Math.sin(headAngle);
            const col = nodes[idx].color;

            return (
              <g key={`arc-${idx}`}>
                <path
                  d={d}
                  fill="none"
                  stroke={col}
                  strokeWidth={14}
                  strokeLinecap="round"
                  strokeDasharray={len}
                  strokeDashoffset={len * (1 - draw)}
                  opacity={0.92}
                />
                {draw > 0.12 && (
                  <circle
                    cx={hx}
                    cy={hy}
                    r={10}
                    fill="#FFFFFF"
                    stroke={col}
                    strokeWidth={4}
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* Center core */}
        <div
          style={{
            position: 'absolute',
            left: cx - 125,
            top: cy - 125,
            width: 250,
            height: 250,
            borderRadius: '50%',
            background:
              'radial-gradient(circle at 35% 30%, #1E293B 0%, #0F172A 85%)',
            border: `3px solid rgba(250, 204, 21, ${0.35 + lockPhase * 0.65})`,
            boxShadow: `0 0 ${40 + lockPhase * 45}px rgba(250, 204, 21, ${0.18 + lockPhase * 0.25})`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `scale(${centerPop * (1 + lockPhase * 0.05)})`,
            opacity: centerPop,
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 800, color: '#94A3B8' }}>
            {cfg.centerLabel}
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 66,
              fontWeight: 900,
              color: '#FACC15',
              lineHeight: 1.05,
              marginTop: 4,
            }}
          >
            {cfg.centerMetric}
          </div>
          <div
            style={{
              fontSize: 20,
              fontWeight: 800,
              color: '#34D399',
              marginTop: 4,
              opacity: 0.4 + lockPhase * 0.6,
            }}
          >
            {cfg.centerSub}
          </div>
        </div>

        {/* 4 outer node cards */}
        {nodes.map((node, idx) => {
          const pos = cardPositions[idx];
          const pop = spring({
            frame: Math.max(0, frame - (14 + idx * 14)),
            fps,
            config: { damping: 14, stiffness: 170 },
          });

          return (
            <div
              key={`fn-${idx}`}
              style={{
                position: 'absolute',
                left: pos.x,
                top: pos.y,
                width: 440,
                height: 196,
                borderRadius: 22,
                background: 'rgba(15, 23, 42, 0.92)',
                border: `2px solid ${node.color}55`,
                boxShadow: `0 16px 40px rgba(0,0,0,0.42)`,
                padding: '26px 30px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: pop,
                transform: `translateY(${(1 - pop) * 20}px) scale(${0.92 + 0.08 * pop})`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 22,
                    fontWeight: 900,
                    color: '#0B1120',
                    background: node.color,
                    padding: '4px 12px',
                    borderRadius: 10,
                  }}
                >
                  {node.step}
                </span>
                <span style={{ fontSize: 31, fontWeight: 900, color: '#F8FAFC' }}>
                  {node.title}
                </span>
              </div>
              <div
                style={{
                  fontSize: 23,
                  fontWeight: 600,
                  color: '#CBD5E1',
                  lineHeight: 1.4,
                }}
              >
                {node.note}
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
