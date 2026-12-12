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
  durationInFrames: 138,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

type ParticleSpec = {
  id: number;
  sx: number;
  delay: number;
  exitGate: 0 | 1 | 2; // 0 = exit at gate1, 1 = exit at gate2, 2 = pass to pool
  exitSide: -1 | 1;
  endX: number;
};

const PARTICLES: ParticleSpec[] = Array.from({ length: 24 }).map((_, i) => {
  const exitGate: 0 | 1 | 2 = i % 5 === 0 ? 2 : i % 2 === 0 ? 0 : 1;
  const exitSide: -1 | 1 = i % 2 === 0 ? 1 : -1;
  const sx = 620 + ((i * 61) % 680);
  const endX =
    exitGate === 2
      ? 850 + (i % 5) * 55
      : exitSide === -1
        ? 300 - ((i * 23) % 120)
        : 1620 + ((i * 23) % 120);
  return { id: i, sx, delay: 14 + (i % 8) * 5, exitGate, exitSide, endX };
});

export const CONFIG = {
  title: '赚钱从不是讨好所有人，而是用三道筛网把对的人留下来',
  gates: [
    { y: 315, title: '第一筛：过滤爱占便宜的白嫖流量', sideNote: '淘汰 60% 泛粉' },
    { y: 515, title: '第二筛：过滤只问不下的犹豫过客', sideNote: '再筛掉 25% 杂音' },
    { y: 715, title: '第三筛：沉淀高认同高复购客', sideNote: '留存高价值铁粉' },
  ],
  poolBadge: '精准筛选结果 · 高复购蓄水池',
  poolText: '1,000 名路人 → 精准留存 48 名贡献 80% 利润的铁客',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function CrowdFunnelFilter(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const poolP = spring({
    frame: Math.max(0, frame - 88),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  return (
    <AbsoluteFill style={{ background: '#0B111C', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 40%, #162238 0%, #090E16 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 52,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Funnel Silhouette + Gates SVG */}
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0 }}
        >
          {/* Tapered funnel walls */}
          <polygon
            points="520,210 1400,210 1160,790 760,790"
            fill="rgba(30, 41, 59, 0.42)"
            stroke="#334155"
            strokeWidth={4}
          />
          {/* Gate Sieve Lines */}
          {cfg.gates.map((g, gi) => {
            const wHalf = 420 - gi * 85;
            return (
              <g key={gi}>
                <line
                  x1={960 - wHalf}
                  y1={g.y}
                  x2={960 + wHalf}
                  y2={g.y}
                  stroke={gi === 2 ? '#F59E0B' : '#38BDF8'}
                  strokeWidth={5}
                  strokeDasharray="16 10"
                />
              </g>
            );
          })}

          {/* Deterministic Crowd Particles */}
          {PARTICLES.map((pt) => {
            const p = interpolate(frame, [pt.delay, pt.delay + 56], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.inOut(Easing.cubic),
            });
            if (p <= 0) return null;

            let px = pt.sx;
            let py = interpolate(p, [0, 1], [175, 835]);
            let color = '#60A5FA';
            let op = 1;

            if (pt.exitGate === 0) {
              const split = interpolate(p, [0.24, 0.72], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              px = interpolate(split, [0, 1], [pt.sx, pt.endX]);
              py = interpolate(p, [0, 0.24, 1], [175, 305, 420]);
              color = split > 0.1 ? '#64748B' : '#60A5FA';
              op = interpolate(split, [0.55, 1], [0.95, 0.25], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
            } else if (pt.exitGate === 1) {
              const split = interpolate(p, [0.52, 0.92], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              px = interpolate(split, [0, 1], [interpolate(p, [0, 0.52], [pt.sx, 960 + (pt.sx - 960) * 0.5]), pt.endX]);
              py = interpolate(p, [0, 0.52, 1], [175, 505, 620]);
              color = split > 0.1 ? '#64748B' : '#38BDF8';
              op = interpolate(split, [0.55, 1], [0.95, 0.25], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
            } else {
              px = interpolate(p, [0, 1], [pt.sx, pt.endX]);
              py = interpolate(p, [0, 1], [175, 845]);
              color = p > 0.65 ? '#FACC15' : '#38BDF8';
            }

            return (
              <g key={pt.id} opacity={op}>
                <circle cx={px} cy={py - 10} r={8} fill={color} />
                <path
                  d={`M ${px - 10} ${py + 12} C ${px - 10} ${py}, ${px + 10} ${py}, ${px + 10} ${py + 12} Z`}
                  fill={color}
                />
              </g>
            );
          })}
        </svg>

        {/* Gate Label Pills on Right/Left */}
        {cfg.gates.map((g, gi) => (
          <div
            key={gi}
            style={{
              position: 'absolute',
              left: 110,
              top: g.y - 30,
              width: 375,
              padding: '12px 20px',
              borderRadius: 12,
              background: 'rgba(15, 23, 42, 0.88)',
              border: `1.5px solid ${gi === 2 ? '#F59E0B' : 'rgba(56, 189, 248, 0.45)'}`,
              color: '#E2E8F0',
              fontSize: 22,
              fontWeight: 800,
              textAlign: 'right',
            }}
          >
            {g.title}
          </div>
        ))}

        {cfg.gates.map((g, gi) => (
          <div
            key={`r-${gi}`}
            style={{
              position: 'absolute',
              right: 110,
              top: g.y - 28,
              width: 360,
              padding: '12px 22px',
              borderRadius: 12,
              background: gi === 2 ? 'rgba(245, 158, 11, 0.16)' : 'rgba(30, 41, 59, 0.78)',
              border: gi === 2 ? '1.5px solid #F59E0B' : '1px solid rgba(148, 163, 184, 0.25)',
              color: gi === 2 ? '#FDE047' : '#94A3B8',
              fontSize: 23,
              fontWeight: 900,
            }}
          >
            {g.sideNote}
          </div>
        ))}

        {/* Bottom Gold Pool Bar */}
        <div
          style={{
            position: 'absolute',
            left: 240,
            right: 240,
            bottom: 62,
            padding: '24px 44px',
            borderRadius: 20,
            background: 'linear-gradient(90deg, rgba(245, 158, 11, 0.24) 0%, rgba(15, 23, 42, 0.95) 55%)',
            border: '2.5px solid #FBBF24',
            boxShadow: '0 18px 46px rgba(245, 158, 11, 0.28)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            opacity: poolP,
            transform: `translateY(${(1 - poolP) * 20}px)`,
          }}
        >
          <span
            style={{
              padding: '8px 20px',
              borderRadius: 10,
              background: '#F59E0B',
              color: '#111827',
              fontSize: 22,
              fontWeight: 900,
            }}
          >
            {cfg.poolBadge}
          </span>
          <span style={{ fontSize: 32, fontWeight: 900, color: '#FEFCE8' }}>
            {cfg.poolText}
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
}
