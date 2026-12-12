import React from 'react';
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
  sfxVolume: 0.64,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  meter_rise: 'data:audio/mpeg;base64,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',
  heavy_press: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  meter_rise: 0.48,
  heavy_press: 0.36,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'meter_rise', frame: 46, vol: 0.52 }, // 越过拐点冲破坐标轴重缩放飙升
  { name: 'heavy_press', frame: 74, vol: 0.68 }, // 倍增破顶大数砸落定格
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.64, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (volume <= 0 || CARD_SFX_CUES.length === 0) return null;
  return (
    <>
      {CARD_SFX_CUES.map((c, idx) => {
        const src = overrides?.[c.name] ?? CARD_SFX_URIS[c.name];
        if (!src) return null;
        const durFrames = Math.min(
          Math.max(4, Math.ceil(((CARD_SFX_DURATIONS[c.name] ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        );
        return (
          <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={durFrames} layout="none">
            <Audio src={src} volume={Math.max(0, Math.min(1, c.vol * volume))} playbackRate={c.rate ?? 1} />
          </Sequence>
        );
      })}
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
