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

export type WaterfallStep = {
  label: string;
  delta: number;
  kind: 'total' | 'minus' | 'plus' | 'net';
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_STEPS: WaterfallStep[] = [
  { label: '单笔实付', delta: 298, kind: 'total' },
  { label: '拿货成本', delta: -68, kind: 'minus' },
  { label: '投流获客', delta: -54, kind: 'minus' },
  { label: '平台与售后', delta: -30, kind: 'minus' },
  { label: '实收净利', delta: 146, kind: 'net' },
];

export const CONFIG = {
  title: '一单 298 元，实际落袋剩多少？',
  steps: DEFAULT_STEPS,
  unit: '¥',
  netBadge: '净利率 49.0%',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function WaterfallProfitBridge(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const steps = (cfg.steps.length >= 3 ? cfg.steps : DEFAULT_STEPS).slice(0, 6);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  // Compute cumulative bands
  let running = 0;
  let maxVal = 1;
  const computed = steps.map((s) => {
    if (s.kind === 'total') {
      running = s.delta;
      maxVal = Math.max(maxVal, running);
      return { ...s, from: 0, to: running };
    }
    if (s.kind === 'net') {
      maxVal = Math.max(maxVal, running);
      return { ...s, from: 0, to: running, delta: running };
    }
    const prev = running;
    running = running + s.delta;
    maxVal = Math.max(maxVal, prev, running);
    return { ...s, from: prev, to: running };
  });

  const chartLeft = 170;
  const chartRight = 1750;
  const chartBottom = 850;
  const chartH = 520;
  const colW = (chartRight - chartLeft) / computed.length;
  const barW = Math.min(200, colW * 0.56);

  const yOf = (val: number) => chartBottom - (val / maxVal) * chartH;

  const badgePop = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 13, stiffness: 190 },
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
          background: 'radial-gradient(ellipse 85% 75% at 50% 45%, #162238 0%, #0B1120 78%)',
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

        {/* Baseline */}
        <div
          style={{
            position: 'absolute',
            left: chartLeft - 30,
            top: chartBottom,
            width: chartRight - chartLeft + 60,
            height: 3,
            background: 'rgba(148, 163, 184, 0.3)',
          }}
        />

        {/* Bridge dashed connectors */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {computed.slice(0, -1).map((c, idx) => {
            const bridgeY = yOf(c.to);
            const x1 = chartLeft + idx * colW + (colW + barW) / 2;
            const x2 = chartLeft + (idx + 1) * colW + (colW - barW) / 2;
            const grow = interpolate(frame, [16 + idx * 14, 28 + idx * 14], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            return (
              <line
                key={`br-${idx}`}
                x1={x1}
                y1={bridgeY}
                x2={x1 + (x2 - x1) * grow}
                y2={bridgeY}
                stroke="rgba(148, 163, 184, 0.45)"
                strokeWidth={2.5}
                strokeDasharray="8 6"
              />
            );
          })}
        </svg>

        {computed.map((c, idx) => {
          const start = 10 + idx * 14;
          const grow = interpolate(frame, [start, start + 18], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });
          const cx = chartLeft + idx * colW + (colW - barW) / 2;
          const yFrom = yOf(c.from);
          const yTo = yOf(c.to);
          const isDown = c.to < c.from;
          const fullH = Math.max(8, Math.abs(yTo - yFrom));
          const curH = fullH * grow;
          const barTop = isDown ? yFrom : yFrom - curH;

          const fill =
            c.kind === 'total'
              ? 'linear-gradient(180deg, #38BDF8 0%, #2563EB 100%)'
              : c.kind === 'minus'
                ? 'linear-gradient(180deg, #FB7185 0%, #DC2626 100%)'
                : 'linear-gradient(180deg, #34D399 0%, #059669 100%)';

          const valColor =
            c.kind === 'total'
              ? '#7DD3FC'
              : c.kind === 'minus'
                ? '#FCA5A5'
                : '#FACC15';

          const sign = c.kind === 'minus' ? '-' : c.kind === 'plus' ? '+' : '';
          const valStr = `${sign}${cfg.unit}${Math.round(Math.abs(c.delta) * grow)}`;

          return (
            <React.Fragment key={`wf-${idx}`}>
              <div
                style={{
                  position: 'absolute',
                  left: cx,
                  top: barTop,
                  width: barW,
                  height: curH,
                  borderRadius: 14,
                  background: fill,
                  border:
                    c.kind === 'net'
                      ? '2.5px solid #FACC15'
                      : '1.5px solid rgba(255,255,255,0.18)',
                  boxShadow:
                    c.kind === 'net'
                      ? '0 18px 46px rgba(16, 185, 129, 0.34)'
                      : '0 10px 26px rgba(0, 0, 0, 0.32)',
                }}
              />

              {/* Value label above top of bar */}
              <div
                style={{
                  position: 'absolute',
                  left: cx - 35,
                  top: Math.min(yFrom, yTo) - 62,
                  width: barW + 70,
                  textAlign: 'center',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: c.kind === 'net' ? 46 : 38,
                  fontWeight: 900,
                  color: valColor,
                  opacity: grow,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {valStr}
              </div>

              {/* X-axis label */}
              <div
                style={{
                  position: 'absolute',
                  left: cx - 30,
                  top: chartBottom + 24,
                  width: barW + 60,
                  textAlign: 'center',
                  fontSize: 30,
                  fontWeight: c.kind === 'net' ? 900 : 700,
                  color: c.kind === 'net' ? '#FACC15' : '#CBD5E1',
                  opacity: titlePop,
                }}
              >
                {c.label}
              </div>

              {c.kind === 'net' && (
                <div
                  style={{
                    position: 'absolute',
                    left: cx - 30,
                    top: Math.min(yFrom, yTo) - 122,
                    width: barW + 60,
                    display: 'flex',
                    justifyContent: 'center',
                    opacity: badgePop,
                    transform: `scale(${0.75 + 0.25 * badgePop})`,
                  }}
                >
                  <span
                    style={{
                      background: '#FACC15',
                      color: '#18181B',
                      fontSize: 24,
                      fontWeight: 900,
                      padding: '6px 18px',
                      borderRadius: 999,
                    }}
                  >
                    {cfg.netBadge}
                  </span>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
