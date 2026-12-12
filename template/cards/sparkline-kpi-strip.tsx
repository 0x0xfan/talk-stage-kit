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
  durationInFrames: 126,
};

export type KpiSparkItem = {
  label: string;
  targetNum: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  delta: string;
  good: boolean;
  color: string;
  points: number[]; // normalized 0..1
  sub: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_KPIS: KpiSparkItem[] = [
  {
    label: '单日自动成交单量',
    targetNum: 86,
    suffix: ' 单',
    delta: '↑ +184%',
    good: true,
    color: '#38BDF8',
    points: [0.18, 0.24, 0.31, 0.42, 0.39, 0.56, 0.72, 0.85, 0.96],
    sub: '近 30 天稳步爬坡趋势',
  },
  {
    label: '单笔实收综合净利率',
    targetNum: 49.4,
    suffix: '%',
    decimals: 1,
    delta: '↑ +16.2pp',
    good: true,
    color: '#34D399',
    points: [0.35, 0.38, 0.44, 0.52, 0.59, 0.68, 0.76, 0.86, 0.94],
    sub: '剔除投流与接口成本后',
  },
  {
    label: '单单人工介入耗时',
    targetNum: 0.4,
    suffix: ' 分',
    decimals: 1,
    delta: '↓ -91% 省时',
    good: true,
    color: '#FBBF24',
    points: [0.92, 0.84, 0.72, 0.58, 0.44, 0.3, 0.22, 0.14, 0.1],
    sub: '从 4.5 分钟降至几乎零介入',
  },
  {
    label: '30 天老客复购占比',
    targetNum: 52,
    suffix: '%',
    delta: '↑ +2.6×',
    good: true,
    color: '#A78BFA',
    points: [0.22, 0.28, 0.34, 0.45, 0.53, 0.62, 0.74, 0.83, 0.92],
    sub: '超过一半营收来自自然回头客',
  },
];

export const CONFIG = {
  title: '跑通自动化第 30 天，四项核心经营指标走势',
  kpis: DEFAULT_KPIS,
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function SparklineKpiStrip(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const kpis = (cfg.kpis.length >= 4 ? cfg.kpis : DEFAULT_KPIS).slice(0, 4);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const cardW = 824;
  const cardH = 356;
  const gapX = 52;
  const gapY = 44;
  const startX = 110;
  const startY = 210;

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
            'radial-gradient(ellipse 85% 75% at 50% 45%, #162238 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 110,
            right: 110,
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

        {kpis.map((kpi, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const x = startX + col * (cardW + gapX);
          const y = startY + row * (cardH + gapY);

          const pop = spring({
            frame: Math.max(0, frame - (8 + idx * 7)),
            fps,
            config: { damping: 15, stiffness: 165 },
          });

          const draw = interpolate(frame, [16 + idx * 8, 66 + idx * 8], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });

          const badgePop = spring({
            frame: Math.max(0, frame - (54 + idx * 7)),
            fps,
            config: { damping: 13, stiffness: 190 },
          });

          const val = kpi.targetNum * draw;
          const valStr =
            (kpi.prefix || '') +
            (kpi.decimals ? val.toFixed(kpi.decimals) : Math.round(val).toString()) +
            (kpi.suffix || '');

          const svgW = 740;
          const svgH = 112;
          const pts = kpi.points;
          const coords = pts.map((p, pi) => ({
            px: (pi / (pts.length - 1)) * (svgW - 24) + 12,
            py: svgH - 14 - p * (svgH - 28),
          }));
          const lineD =
            'M ' + coords.map((c) => `${c.px.toFixed(1)} ${c.py.toFixed(1)}`).join(' L ');
          const areaD = `${lineD} L ${coords[coords.length - 1].px.toFixed(1)} ${svgH} L ${coords[0].px.toFixed(1)} ${svgH} Z`;
          const lastPt = coords[coords.length - 1];

          return (
            <div
              key={`sk-${idx}`}
              style={{
                position: 'absolute',
                left: x,
                top: y,
                width: cardW,
                height: cardH,
                borderRadius: 26,
                background: 'rgba(15, 23, 42, 0.9)',
                border: `1.5px solid ${kpi.color}44`,
                boxShadow: '0 16px 40px rgba(0,0,0,0.38)',
                padding: '32px 40px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: pop,
                transform: `translateY(${(1 - pop) * 20}px) scale(${0.93 + 0.07 * pop})`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 27, fontWeight: 800, color: '#CBD5E1' }}>
                  {kpi.label}
                </span>
                <span
                  style={{
                    padding: '6px 18px',
                    borderRadius: 999,
                    background: 'rgba(16,185,129,0.16)',
                    border: '1px solid rgba(52,211,153,0.4)',
                    color: '#34D399',
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 22,
                    fontWeight: 900,
                    opacity: badgePop,
                    transform: `scale(${0.8 + 0.2 * badgePop})`,
                  }}
                >
                  {kpi.delta}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 78,
                    fontWeight: 900,
                    color: '#F8FAFC',
                    lineHeight: 1,
                  }}
                >
                  {valStr}
                </div>
                <div style={{ fontSize: 21, fontWeight: 600, color: '#64748B' }}>
                  {kpi.sub}
                </div>
              </div>

              <svg width={svgW} height={svgH} style={{ overflow: 'visible' }}>
                <defs>
                  <linearGradient id={`sg-${idx}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={kpi.color} stopOpacity="0.34" />
                    <stop offset="100%" stopColor={kpi.color} stopOpacity="0.0" />
                  </linearGradient>
                  <clipPath id={`sc-${idx}`}>
                    <rect x={0} y={-10} width={svgW * draw} height={svgH + 20} />
                  </clipPath>
                </defs>
                <g clipPath={`url(#sc-${idx})`}>
                  <path d={areaD} fill={`url(#sg-${idx})`} />
                  <path
                    d={lineD}
                    fill="none"
                    stroke={kpi.color}
                    strokeWidth={5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
                {draw > 0.92 && (
                  <circle
                    cx={lastPt.px}
                    cy={lastPt.py}
                    r={9}
                    fill="#FFFFFF"
                    stroke={kpi.color}
                    strokeWidth={4}
                  />
                )}
              </svg>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
