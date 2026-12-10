import React, { useId } from 'react';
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

export type BezierSourceNode = {
  label: string;
  detail?: string;
  color?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_BEZIER_SOURCES: BezierSourceNode[] = [
  { label: '源头卡券批发', detail: '低至三折拿货', color: '#38BDF8' },
  { label: '大促权益捡漏', detail: '满减叠加差价', color: '#34D399' },
  { label: '企业团购余量', detail: '稳定高频供应', color: '#FACC15' },
  { label: '自动代下接口', detail: '秒级履约发货', color: '#FB7185' },
];

const evalCubicBezier = (
  t: number,
  p0: number,
  p1: number,
  p2: number,
  p3: number,
): number => {
  const u = 1 - t;
  return (
    u * u * u * p0 +
    3 * u * u * t * p1 +
    3 * u * t * t * p2 +
    t * t * t * p3
  );
};

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export const CONFIG = {
  title: '多渠道低价货源汇聚成单品利润池',
  sources: DEFAULT_BEZIER_SOURCES,
  hubTitle: '爆单利润核心池',
  hubValue: '¥18,400',
  hubSubtext: '单店月均净利',
  startFrame: 4,
  accentColor: '#D9481E',
  background: '#0B1120',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function BezierConverge(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);
  const uid = useId().replace(/:/g, '');

  const safeSources = (
    cfg.sources.length > 0 ? cfg.sources : DEFAULT_BEZIER_SOURCES
  ).slice(0, 5);
  const count = safeSources.length;

  const titleEnter = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const leftCardX = 110;
  const leftCardW = 470;
  const leftCardH = count >= 5 ? 116 : 132;
  const leftAnchorX = leftCardX + leftCardW;

  const topY = 230;
  const bottomY = 890;
  const hubCx = 1460;
  const hubCy = 560;
  const hubW = 540;
  const hubH = 380;
  const hubLeftX = hubCx - hubW / 2;

  const absorbTrigger = cfg.startFrame + 44;
  const hubIgnite = spring({
    frame: Math.max(0, frame - absorbTrigger),
    fps,
    config: { damping: 12, stiffness: 180 },
  });

  const shockwaveT = interpolate(
    frame,
    [absorbTrigger, absorbTrigger + 26],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    },
  );

  const nodeColors = ['#38BDF8', '#34D399', '#FACC15', '#FB7185', '#A78BFA'];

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
              top: 76,
              left: 100,
              right: 100,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 56,
              fontWeight: 900,
              color: '#F8FAFC',
              letterSpacing: '0.02em',
              opacity: titleEnter,
              transform: `translateY(${(1 - titleEnter) * 18}px)`,
              zIndex: 20,
            }}
          >
            {cfg.title}
          </div>
        ) : null}

        <svg
          width={1920}
          height={1080}
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 10 }}
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={`hub-aura-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={cfg.accentColor} stopOpacity="0.42" />
              <stop offset="55%" stopColor="#FACC15" stopOpacity="0.12" />
              <stop offset="100%" stopColor={cfg.accentColor} stopOpacity="0" />
            </radialGradient>
            <filter id={`glow-${uid}`} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <circle
            cx={hubCx}
            cy={hubCy}
            r={240 + hubIgnite * 120}
            fill={`url(#hub-aura-${uid})`}
            opacity={0.25 + hubIgnite * 0.75}
          />

          {shockwaveT > 0.01 && shockwaveT < 0.99 ? (
            <circle
              cx={hubCx}
              cy={hubCy}
              r={160 + shockwaveT * 260}
              fill="none"
              stroke="#FACC15"
              strokeWidth={6 * (1 - shockwaveT)}
              opacity={(1 - shockwaveT) * 0.85}
            />
          ) : null}

          {safeSources.map((src, idx) => {
            const ratio = count === 1 ? 0.5 : idx / (count - 1);
            const y0 = topY + leftCardH / 2 + ratio * (bottomY - topY - leftCardH);
            const x0 = leftAnchorX;
            const x1 = hubLeftX + 12;
            const y1 = hubCy;

            const c1x = x0 + (x1 - x0) * 0.48;
            const c2x = x0 + (x1 - x0) * 0.54;
            const pathD = `M ${x0} ${y0} C ${c1x} ${y0}, ${c2x} ${y1}, ${x1} ${y1}`;
            const color = src.color ?? nodeColors[idx % nodeColors.length];

            const drawStart = cfg.startFrame + 6 + idx * 4;
            const drawProgress = interpolate(
              frame,
              [drawStart, drawStart + 18],
              [0, 1],
              {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: Easing.out(Easing.cubic),
              },
            );

            const pulseStart = drawStart + 10;
            const pulseT = interpolate(
              frame,
              [pulseStart, pulseStart + 24],
              [0, 1],
              {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: Easing.in(Easing.quad),
              },
            );

            const px = evalCubicBezier(pulseT, x0, c1x, c2x, x1);
            const py = evalCubicBezier(pulseT, y0, y0, y1, y1);
            const tailT = Math.max(0, pulseT - 0.12);
            const tx = evalCubicBezier(tailT, x0, c1x, c2x, x1);
            const ty = evalCubicBezier(tailT, y0, y0, y1, y1);

            const showPulse = pulseT > 0.01 && pulseT < 0.99;
            const approxLen = 920;

            return (
              <g key={`bz-line-${idx}`}>
                <path
                  d={pathD}
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.16)"
                  strokeWidth={3}
                />
                <path
                  d={pathD}
                  fill="none"
                  stroke={color}
                  strokeWidth={4.5}
                  strokeLinecap="round"
                  strokeDasharray={approxLen}
                  strokeDashoffset={approxLen * (1 - drawProgress)}
                  opacity={0.85}
                  filter={`url(#glow-${uid})`}
                />
                {showPulse ? (
                  <>
                    <line
                      x1={tx}
                      y1={ty}
                      x2={px}
                      y2={py}
                      stroke="#FACC15"
                      strokeWidth={8}
                      strokeLinecap="round"
                      opacity={0.75}
                      filter={`url(#glow-${uid})`}
                    />
                    <circle
                      cx={px}
                      cy={py}
                      r={11}
                      fill="#F8FAFC"
                      stroke={color}
                      strokeWidth={4}
                      filter={`url(#glow-${uid})`}
                    />
                  </>
                ) : null}
              </g>
            );
          })}
        </svg>

        {safeSources.map((src, idx) => {
          const ratio = count === 1 ? 0.5 : idx / (count - 1);
          const cardTop = topY + ratio * (bottomY - topY - leftCardH);
          const color = src.color ?? nodeColors[idx % nodeColors.length];

          const nodeEnter = spring({
            frame: Math.max(0, frame - (cfg.startFrame + idx * 4)),
            fps,
            config: { damping: 16, stiffness: 155 },
          });

          const postAbsorbDim = interpolate(hubIgnite, [0, 1], [1, 0.72]);

          return (
            <div
              key={`bz-node-${idx}`}
              style={{
                position: 'absolute',
                left: leftCardX,
                top: cardTop,
                width: leftCardW,
                height: leftCardH,
                borderRadius: 22,
                background: '#172033',
                border: `2.5px solid ${color}88`,
                borderLeft: `10px solid ${color}`,
                padding: '0 28px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 6,
                opacity: nodeEnter * postAbsorbDim,
                transform: `translateX(${(1 - nodeEnter) * -42}px) scale(${
                  0.96 + nodeEnter * 0.04
                })`,
                boxShadow: '0 16px 36px rgba(0, 0, 0, 0.36)',
                zIndex: 15,
              }}
            >
              <div
                style={{
                  fontFamily: cfg.fontFamily,
                  fontSize: 38,
                  fontWeight: 900,
                  color: '#F8FAFC',
                  lineHeight: 1.15,
                }}
              >
                {src.label}
              </div>
              {src.detail ? (
                <div
                  style={{
                    fontFamily: cfg.fontFamily,
                    fontSize: 32,
                    fontWeight: 600,
                    color: '#94A3B8',
                    lineHeight: 1.2,
                  }}
                >
                  {src.detail}
                </div>
              ) : null}
            </div>
          );
        })}

        <div
          style={{
            position: 'absolute',
            left: hubLeftX,
            top: hubCy - hubH / 2,
            width: hubW,
            height: hubH,
            borderRadius: 34,
            background: '#131C2E',
            border: `4px solid ${
              hubIgnite > 0.2 ? cfg.accentColor : 'rgba(248, 250, 252, 0.18)'
            }`,
            boxShadow:
              hubIgnite > 0.2
                ? `0 32px 84px rgba(0, 0, 0, 0.56), 0 0 64px ${cfg.accentColor}55`
                : '0 24px 60px rgba(0, 0, 0, 0.42)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '32px 36px',
            boxSizing: 'border-box',
            textAlign: 'center',
            gap: 16,
            transform: `scale(${
              0.92 + titleEnter * 0.06 + Math.sin(clamp01(hubIgnite) * Math.PI) * 0.05
            })`,
            opacity: titleEnter,
            zIndex: 18,
          }}
        >
          <div
            style={{
              fontFamily: cfg.fontFamily,
              fontSize: 44,
              fontWeight: 900,
              color: '#F8FAFC',
              lineHeight: 1.15,
            }}
          >
            {cfg.hubTitle}
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 96,
              fontWeight: 900,
              lineHeight: 1.05,
              fontVariantNumeric: 'tabular-nums',
              color: '#FACC15',
              opacity: 0.35 + hubIgnite * 0.65,
              transform: `scale(${0.86 + hubIgnite * 0.14})`,
              textShadow: `0 10px 36px ${cfg.accentColor}55`,
            }}
          >
            {cfg.hubValue}
          </div>
          <div
            style={{
              fontFamily: cfg.fontFamily,
              fontSize: 34,
              fontWeight: 700,
              color: '#94A3B8',
              opacity: hubIgnite,
            }}
          >
            {cfg.hubSubtext}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
