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
  durationInFrames: 120,
};

export type TrendPoint = {
  label: string;
  val: number;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_POINTS: TrendPoint[] = [
  { label: '第 1 周', val: 140 },
  { label: '第 2 周', val: 210 },
  { label: '第 3 周', val: 310 },
  { label: '第 4 周', val: 620 },
  { label: '第 5 周', val: 1420 },
  { label: '第 6 周', val: 2380 },
];

export const CONFIG = {
  title: '跨过复利拐点后，单量直接冲破原刻度',
  points: DEFAULT_POINTS,
  initialScaleMax: 600,
  finalScaleMax: 2600,
  inflectionLabel: '接入自动化闭环',
  shockNumber: '6.8×',
  shockSub: '峰值周单量 2,380',
  accentColor: '#F59E0B',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.72,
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
  meter_rise: {"dur":0.26,"f0":280,"f1":920,"wave":"triangle","toneVol":0.34,"toneDecay":10,"noiseF0":700,"noiseF1":2100,"noiseQ":1.8,"noiseVol":0.22,"noiseDecay":13,"gain":0.64},
  heavy_press: {"dur":0.28,"f0":120,"f1":36,"wave":"sine","toneVol":0.78,"toneDecay":12,"noiseF0":620,"noiseF1":140,"noiseQ":0.85,"noiseVol":0.44,"noiseDecay":18,"gain":0.9},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'meter_rise', frame: 16, vol: 0.48 }, // 折线沿平缓刻度开始爬坡
  { name: 'meter_rise', frame: 46, vol: 0.6, rate: 1.15 }, // 越过拐点冲破坐标轴重缩放飙升
  { name: 'heavy_press', frame: 74, vol: 0.72 }, // 倍增破顶大数砸落定格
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
}> = ({ volume = 0.72, overrides }) => {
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

export default function SlopeTrendShock(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const pts = (cfg.points.length >= 4 ? cfg.points : DEFAULT_POINTS).slice(0, 7);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const drawP = interpolate(frame, [14, 78], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const rescaleP = interpolate(frame, [44, 72], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const currentMaxY =
    cfg.initialScaleMax + (cfg.finalScaleMax - cfg.initialScaleMax) * rescaleP;

  const chartL = 220;
  const chartR = 1680;
  const chartT = 250;
  const chartB = 850;
  const chartW = chartR - chartL;
  const chartH = chartB - chartT;

  const coords = pts.map((p, idx) => {
    const x = chartL + (idx / (pts.length - 1)) * chartW;
    const y = chartB - (p.val / currentMaxY) * chartH;
    return { x, y, ...p };
  });

  // Interpolate partial polyline path based on drawP
  const totalSegs = coords.length - 1;
  const exactSeg = drawP * totalSegs;
  const fullSegs = Math.floor(exactSeg);
  const segFrac = exactSeg - fullSegs;

  const drawnCoords = coords.slice(0, fullSegs + 1);
  if (fullSegs < totalSegs) {
    const a = coords[fullSegs];
    const b = coords[fullSegs + 1];
    drawnCoords.push({
      x: a.x + (b.x - a.x) * segFrac,
      y: a.y + (b.y - a.y) * segFrac,
      label: b.label,
      val: a.val + (b.val - a.val) * segFrac,
    });
  }

  const lineD = drawnCoords
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaD =
    drawnCoords.length >= 2
      ? `${lineD} L ${drawnCoords[drawnCoords.length - 1].x.toFixed(1)} ${chartB} L ${drawnCoords[0].x.toFixed(1)} ${chartB} Z`
      : '';

  const shockPop = spring({
    frame: Math.max(0, frame - 74),
    fps,
    config: { damping: 12, stiffness: 185 },
  });

  const oldCapY = chartB - (cfg.initialScaleMax / currentMaxY) * chartH;
  const tip = drawnCoords[drawnCoords.length - 1];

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
          background: 'radial-gradient(ellipse 85% 75% at 65% 40%, #17233B 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 140,
            right: 140,
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <defs>
            <linearGradient id="st-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="st-stroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="45%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#FACC15" />
            </linearGradient>
            <clipPath id="st-clip">
              <rect x={chartL - 20} y={chartT - 40} width={chartW + 40} height={chartH + 50} />
            </clipPath>
          </defs>

          {/* Horizontal Grid */}
          {[0, 0.25, 0.5, 0.75, 1].map((r, i) => {
            const gy = chartB - r * chartH;
            return (
              <line
                key={`g-${i}`}
                x1={chartL}
                y1={gy}
                x2={chartR}
                y2={gy}
                stroke="rgba(148, 163, 184, 0.16)"
                strokeWidth={2}
              />
            );
          })}

          {/* Old Cap Reference Line shifting down during rescale */}
          {oldCapY >= chartT - 5 && oldCapY <= chartB && (
            <line
              x1={chartL}
              y1={oldCapY}
              x2={chartR}
              y2={oldCapY}
              stroke="#EF4444"
              strokeWidth={2.5}
              strokeDasharray="10 8"
              opacity={0.45 + rescaleP * 0.35}
            />
          )}

          <g clipPath="url(#st-clip)">
            {areaD && <path d={areaD} fill="url(#st-area)" />}
            {lineD && (
              <path
                d={lineD}
                fill="none"
                stroke="url(#st-stroke)"
                strokeWidth={9}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </g>

          {tip && (
            <>
              <circle
                cx={tip.x}
                cy={Math.max(chartT, tip.y)}
                r={18 + shockPop * 10}
                fill="rgba(250, 204, 21, 0.24)"
              />
              <circle
                cx={tip.x}
                cy={Math.max(chartT, tip.y)}
                r={11}
                fill="#FACC15"
                stroke="#0B1120"
                strokeWidth={4}
              />
            </>
          )}
        </svg>

        {/* Old Cap Label */}
        {oldCapY >= chartT && oldCapY <= chartB - 30 && (
          <div
            style={{
              position: 'absolute',
              left: chartL + 16,
              top: oldCapY - 38,
              fontFamily: cfg.monoFontFamily,
              fontSize: 24,
              fontWeight: 800,
              color: '#FCA5A5',
            }}
          >
            原天花板 {cfg.initialScaleMax}
          </div>
        )}

        {/* Dynamic Y-Axis Top Label */}
        <div
          style={{
            position: 'absolute',
            left: 80,
            top: chartT - 18,
            width: 120,
            textAlign: 'right',
            fontFamily: cfg.monoFontFamily,
            fontSize: 28,
            fontWeight: 900,
            color: rescaleP > 0.3 ? '#FACC15' : '#94A3B8',
          }}
        >
          {Math.round(currentMaxY).toLocaleString('zh-CN')}
        </div>

        {/* X Axis Labels */}
        {coords.map((p, idx) => (
          <div
            key={`xl-${idx}`}
            style={{
              position: 'absolute',
              left: p.x - 75,
              top: chartB + 26,
              width: 150,
              textAlign: 'center',
              fontSize: 28,
              fontWeight: 700,
              color: '#94A3B8',
              opacity: titlePop,
            }}
          >
            {p.label}
          </div>
        ))}

        {/* Shock Hero Callout */}
        <div
          style={{
            position: 'absolute',
            left: 260,
            top: 230,
            padding: '28px 42px',
            borderRadius: 24,
            background: 'rgba(15, 23, 42, 0.88)',
            border: '2.5px solid #FACC15',
            boxShadow: '0 22px 60px rgba(245, 158, 11, 0.25)',
            opacity: shockPop,
            transform: `scale(${0.8 + 0.2 * shockPop})`,
          }}
        >
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 108,
              fontWeight: 900,
              lineHeight: 1,
              color: '#FACC15',
            }}
          >
            {cfg.shockNumber}
          </div>
          <div style={{ fontSize: 30, fontWeight: 800, color: '#F8FAFC', marginTop: 10 }}>
            {cfg.shockSub}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
