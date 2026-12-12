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
  durationInFrames: 135,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '为什么前 3 个月看不出差别，半年后直接拉开 6.4 倍？',
  linearLabel: '无复购纯搬砖（线性封顶）',
  linearEnd: '¥6,200 / 月',
  compoundLabel: '高复购自动化（复利雪球）',
  compoundEnd: '¥39,800 / 月',
  gapBadge: '12 个月剪刀差 6.4×',
  crossLabel: '第 4 月反超拐点',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function CompoundSnowballCurve(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const drawProg = interpolate(frame, [14, 80], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const endPop = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 13, stiffness: 185 },
  });

  const crossPop = spring({
    frame: Math.max(0, frame - 42),
    fps,
    config: { damping: 14, stiffness: 190 },
  });

  const x0 = 160;
  const x1 = 1440;
  const yBase = 880;
  const chartH = 620;

  // Sample 24 points for smooth curves
  const pts = 24;
  const linPts: string[] = [];
  const expPts: string[] = [];
  const areaPts: string[] = [];

  for (let i = 0; i <= pts; i++) {
    const u = i / pts;
    const x = x0 + (x1 - x0) * u;
    const yLin = yBase - (0.04 + u * 0.24) * chartH;
    const yExp = yBase - (0.02 + Math.pow(u, 2.45) * 0.94) * chartH;
    linPts.push(`${x.toFixed(1)},${yLin.toFixed(1)}`);
    expPts.push(`${x.toFixed(1)},${yExp.toFixed(1)}`);
  }

  const areaPath = `M ${expPts.join(' L ')} L ${[...linPts].reverse().join(' L ')} Z`;
  const linD = `M ${linPts.join(' L ')}`;
  const expD = `M ${expPts.join(' L ')}`;

  // Crossing point roughly at u ~ 0.31
  const crossU = 0.31;
  const crossX = x0 + (x1 - x0) * crossU;
  const crossY = yBase - (0.04 + crossU * 0.24) * chartH;

  const expHeadU = drawProg;
  const headX = x0 + (x1 - x0) * expHeadU;
  const headY = yBase - (0.02 + Math.pow(expHeadU, 2.45) * 0.94) * chartH;
  const linHeadY = yBase - (0.04 + expHeadU * 0.24) * chartH;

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
            'radial-gradient(ellipse 85% 75% at 65% 40%, #17233B 0%, #0B1120 78%)',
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
            fontSize: 52,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Legends */}
        <div
          style={{
            position: 'absolute',
            top: 170,
            left: 160,
            display: 'flex',
            gap: 44,
            fontSize: 23,
            fontWeight: 800,
            opacity: titlePop,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12, color: '#FACC15' }}>
            <span style={{ width: 32, height: 6, borderRadius: 3, background: '#FACC15' }} />
            {cfg.compoundLabel}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12, color: '#94A3B8' }}>
            <span style={{ width: 32, height: 5, borderRadius: 3, background: '#64748B' }} />
            {cfg.linearLabel}
          </span>
        </div>

        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <defs>
            <linearGradient id="csArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.03" />
            </linearGradient>
            <clipPath id="csClip">
              <rect
                x={x0 - 10}
                y={180}
                width={(x1 - x0) * drawProg + 20}
                height={740}
              />
            </clipPath>
          </defs>

          {/* Grid lines */}
          {[0.25, 0.5, 0.75, 1].map((g, gi) => {
            const gy = yBase - g * chartH;
            return (
              <line
                key={`g-${gi}`}
                x1={x0}
                y1={gy}
                x2={x1}
                y2={gy}
                stroke="rgba(148,163,184,0.12)"
                strokeWidth={1.5}
              />
            );
          })}
          <line x1={x0} y1={yBase} x2={x1} y2={yBase} stroke="rgba(148,163,184,0.45)" strokeWidth={2.5} />

          {/* Clipped curves & scissor area */}
          <g clipPath="url(#csClip)">
            <path d={areaPath} fill="url(#csArea)" />
            <path
              d={linD}
              fill="none"
              stroke="#64748B"
              strokeWidth={6}
              strokeDasharray="12 10"
              strokeLinecap="round"
            />
            <path
              d={expD}
              fill="none"
              stroke="#FACC15"
              strokeWidth={10}
              strokeLinecap="round"
            />
          </g>

          {/* Moving heads */}
          {drawProg > 0.02 && (
            <>
              <circle cx={headX} cy={linHeadY} r={10} fill="#94A3B8" />
              <circle
                cx={headX}
                cy={headY}
                r={14}
                fill="#FFFFFF"
                stroke="#F59E0B"
                strokeWidth={6}
              />
            </>
          )}

          {/* Inflection cross ring */}
          <circle
            cx={crossX}
            cy={crossY}
            r={26 * crossPop}
            fill="none"
            stroke="#34D399"
            strokeWidth={4}
            opacity={crossPop}
          />
        </svg>

        {/* Inflection callout */}
        <div
          style={{
            position: 'absolute',
            left: crossX - 105,
            top: crossY - 106,
            padding: '7px 18px',
            borderRadius: 999,
            background: 'rgba(16, 185, 129, 0.2)',
            border: '1.5px solid #34D399',
            color: '#6EE7B7',
            fontSize: 22,
            fontWeight: 900,
            opacity: crossPop,
            transform: `scale(${crossPop})`,
            whiteSpace: 'nowrap',
          }}
        >
          {cfg.crossLabel}
        </div>

        {/* Month axis labels */}
        {['第 1 月', '第 4 月', '第 8 月', '第 12 月'].map((ml, mi) => {
          const u = mi === 0 ? 0 : mi === 1 ? 0.31 : mi === 2 ? 0.66 : 1;
          return (
            <div
              key={`ml-${mi}`}
              style={{
                position: 'absolute',
                left: x0 + (x1 - x0) * u - 60,
                top: yBase + 22,
                width: 120,
                textAlign: 'center',
                fontSize: 22,
                fontWeight: 700,
                color: '#94A3B8',
              }}
            >
              {ml}
            </div>
          );
        })}

        {/* Right endpoint readouts */}
        <div
          style={{
            position: 'absolute',
            left: x1 + 28,
            top: yBase - 0.96 * chartH - 36,
            opacity: endPop,
            transform: `translateX(${(1 - endPop) * 20}px)`,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '6px 18px',
              borderRadius: 999,
              background: '#F59E0B',
              color: '#0B1120',
              fontSize: 21,
              fontWeight: 900,
              marginBottom: 10,
            }}
          >
            {cfg.gapBadge}
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 48,
              fontWeight: 900,
              color: '#FACC15',
              lineHeight: 1.05,
            }}
          >
            {cfg.compoundEnd}
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            left: x1 + 28,
            top: yBase - 0.28 * chartH - 28,
            opacity: endPop,
            transform: `translateX(${(1 - endPop) * 20}px)`,
          }}
        >
          <div style={{ fontSize: 21, fontWeight: 700, color: '#94A3B8' }}>
            体力天花板
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 38,
              fontWeight: 900,
              color: '#94A3B8',
              marginTop: 4,
            }}
          >
            {cfg.linearEnd}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
