import React, { useId } from 'react';
import {
  AbsoluteFill,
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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export const CONFIG = {
  title: '实测跑通整套复购链路后，真实净毛利率有多高',
  value: 82,
  minValue: 0,
  maxValue: 100,
  valuePrefix: '+',
  unit: '%',
  decimals: 0,
  metricLabel: '后台实测综合毛利率',
  zones: ['#16A34A', '#FACC15', '#DC2626'] as [string, string, string],
  startFrame: 8,
  background: '#0F172A',
  accentColor: '#D9481E',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function GaugeMeterSurge(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);
  const uid = useId().replace(/:/g, '');

  const span = Math.max(0.0001, cfg.maxValue - cfg.minValue);
  const targetRatio = clamp01((cfg.value - cfg.minValue) / span);

  const needleSpring = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 9, stiffness: 115, mass: 0.95 },
  });

  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const rawRatio = targetRatio * needleSpring;
  const clampedRatio = clamp01(rawRatio);
  const startDeg = -125;
  const sweepDeg = 250;
  const needleDeg = startDeg + rawRatio * sweepDeg;

  const cx = 340;
  const cy = 320;
  const r = 240;

  const polarToCartesian = (deg: number, radiusPx: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return {
      x: cx + radiusPx * Math.cos(rad),
      y: cy + radiusPx * Math.sin(rad),
    };
  };

  const arcStart = polarToCartesian(startDeg, r);
  const arcEnd = polarToCartesian(startDeg + sweepDeg, r);
  const arcPath = `M ${arcStart.x.toFixed(2)} ${arcStart.y.toFixed(
    2,
  )} A ${r} ${r} 0 1 1 ${arcEnd.x.toFixed(2)} ${arcEnd.y.toFixed(2)}`;
  const arcTotalLen = (sweepDeg / 360) * 2 * Math.PI * r;

  const displayNum = (cfg.minValue + span * clampedRatio).toFixed(cfg.decimals);
  const ticks = [0, 0.25, 0.5, 0.75, 1];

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
          background: cfg.background,
          overflow: 'hidden',
          fontFamily: cfg.fontFamily,
        }}
      >
        {cfg.title ? (
          <div
            style={{
              position: 'absolute',
              top: 82,
              left: 120,
              right: 120,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 54,
              fontWeight: 900,
              color: '#F8FAFC',
              letterSpacing: '0.02em',
              opacity: enterProgress,
              transform: `translateY(${(1 - enterProgress) * 18}px)`,
            }}
          >
            {cfg.title}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: cfg.title ? 56 : 0,
            paddingBottom: 60,
            opacity: enterProgress,
            transform: `scale(${0.94 + enterProgress * 0.06})`,
          }}
        >
          <div style={{ position: 'relative', width: 680, height: 560 }}>
            <svg
              width={680}
              height={560}
              viewBox="0 0 680 560"
              style={{ overflow: 'visible' }}
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={`gauge-grad-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={cfg.zones[0]} />
                  <stop offset="50%" stopColor={cfg.zones[1]} />
                  <stop offset="100%" stopColor={cfg.zones[2]} />
                </linearGradient>
              </defs>

              <path
                d={arcPath}
                fill="none"
                stroke="rgba(248, 250, 252, 0.12)"
                strokeWidth={34}
                strokeLinecap="round"
              />

              <path
                d={arcPath}
                fill="none"
                stroke={`url(#gauge-grad-${uid})`}
                strokeWidth={34}
                strokeLinecap="round"
                strokeDasharray={`${(clampedRatio * arcTotalLen).toFixed(
                  1,
                )} ${arcTotalLen.toFixed(1)}`}
              />

              {ticks.map((tickFrac) => {
                const deg = startDeg + tickFrac * sweepDeg;
                const p1 = polarToCartesian(deg, r - 38);
                const p2 = polarToCartesian(deg, r - 22);
                const labelPos = polarToCartesian(deg, r - 64);
                const tickVal = Math.round(cfg.minValue + span * tickFrac);
                return (
                  <g key={`tick-${tickFrac}`}>
                    <line
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke="rgba(248, 250, 252, 0.45)"
                      strokeWidth={3}
                      strokeLinecap="round"
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y + 7}
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize={22}
                      fontWeight={700}
                      fontFamily={cfg.monoFontFamily}
                    >
                      {tickVal}
                    </text>
                  </g>
                );
              })}

              <g transform={`translate(${cx}, ${cy}) rotate(${needleDeg})`}>
                <polygon points="-8,24 8,24 3,-198 -3,-198" fill="#F8FAFC" />
                <circle cx={0} cy={0} r={22} fill="#F8FAFC" />
                <circle cx={0} cy={0} r={10} fill={cfg.accentColor} />
              </g>
            </svg>

            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 376,
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 108,
                  fontWeight: 900,
                  lineHeight: 1.05,
                  fontVariantNumeric: 'tabular-nums',
                  color: '#FACC15',
                  textShadow: '0 8px 32px rgba(250, 204, 21, 0.28)',
                }}
              >
                {cfg.valuePrefix}
                {displayNum}
                <span style={{ fontSize: 52, marginLeft: 6, color: '#F8FAFC' }}>
                  {cfg.unit}
                </span>
              </div>
              {cfg.metricLabel ? (
                <div
                  style={{
                    marginTop: 12,
                    fontFamily: cfg.fontFamily,
                    fontSize: 34,
                    fontWeight: 700,
                    color: '#94A3B8',
                    letterSpacing: '0.03em',
                  }}
                >
                  {cfg.metricLabel}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
