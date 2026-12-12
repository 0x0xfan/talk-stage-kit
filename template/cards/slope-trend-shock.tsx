import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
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
};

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
    </AbsoluteFill>
  );
}
