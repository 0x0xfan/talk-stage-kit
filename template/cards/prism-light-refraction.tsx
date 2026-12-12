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

export const CONFIG = {
  title: '同一波原始流量射进来，经过产品分层结构就能折射出四道利润带',
  inputLabel: '同源初始泛流量\n（看似一样）',
  prismLabel: '分众产品结构',
  bands: [
    { name: '免费 / ¥9.9 诱饵层', desc: '过滤筛掉白嫖党', color: '#F87171', y: 240 },
    { name: '¥39 高频消耗刚需', desc: '贡献稳定日现金流', color: '#FBBF24', y: 430 },
    { name: '¥299 自动年卡包', desc: '核心 75% 高毛利柱', color: '#34D399', y: 620, hero: true },
    { name: '¥1,980 深度交付服务', desc: '接住极少部分高净值客', color: '#60A5FA', y: 810 },
  ],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function PrismLightRefraction(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const inBeamP = interpolate(frame, [14, 42], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const refractP = interpolate(frame, [42, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill style={{ background: '#04060B', overflow: 'hidden' }}>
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
          background: 'radial-gradient(circle at 42% 52%, #131B2E 0%, #030509 100%)',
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
            fontSize: 44,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Optical SVG Stage */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <linearGradient id="prismGlass" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(224, 242, 254, 0.32)" />
              <stop offset="50%" stopColor="rgba(148, 163, 184, 0.12)" />
              <stop offset="100%" stopColor="rgba(56, 189, 248, 0.25)" />
            </linearGradient>
          </defs>

          {/* Incident White Beam */}
          <line
            x1="130"
            y1="570"
            x2={interpolate(inBeamP, [0, 1], [130, 650])}
            y2="570"
            stroke="#FFFFFF"
            strokeWidth="20"
            strokeLinecap="round"
            opacity={inBeamP > 0 ? 0.95 : 0}
          />
          <line
            x1="130"
            y1="570"
            x2={interpolate(inBeamP, [0, 1], [130, 650])}
            y2="570"
            stroke="#BAE6FD"
            strokeWidth="42"
            strokeOpacity="0.22"
            opacity={inBeamP > 0 ? 1 : 0}
          />

          {/* Refracted Spectrum Rays exiting Prism right edge (x ~ 820) to Cards (x = 1230) */}
          {cfg.bands.map((b, idx) => {
            const exitY = 505 + idx * 36;
            const len = 560;
            return (
              <g key={idx}>
                <path
                  d={`M 650 570 L 820 ${exitY} L 1220 ${b.y + 62}`}
                  fill="none"
                  stroke={b.color}
                  strokeWidth={b.hero ? 16 : 11}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeOpacity={b.hero ? 0.95 : 0.78}
                  strokeDasharray={len * 1.4}
                  strokeDashoffset={(1 - refractP) * len * 1.4}
                />
              </g>
            );
          })}

          {/* Glass Equilateral Prism */}
          <polygon
            points="740,340 530,720 950,720"
            fill="url(#prismGlass)"
            stroke="#E0F2FE"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          {/* Inner highlight facet */}
          <line x1="740" y1="358" x2="565" y2="700" stroke="rgba(255,255,255,0.4)" strokeWidth="5" strokeLinecap="round" />
        </svg>

        {/* Left Input Beam Badge */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 410,
            padding: '20px 30px',
            borderRadius: 18,
            background: 'rgba(255, 255, 255, 0.1)',
            border: '2px solid rgba(255, 255, 255, 0.4)',
            fontSize: 29,
            fontWeight: 900,
            color: '#FFFFFF',
            lineHeight: 1.4,
            whiteSpace: 'pre-line',
            opacity: hdrP,
          }}
        >
          {cfg.inputLabel}
        </div>

        {/* Label under Prism */}
        <div
          style={{
            position: 'absolute',
            left: 550,
            top: 752,
            width: 380,
            textAlign: 'center',
            fontSize: 28,
            fontWeight: 900,
            color: '#BAE6FD',
          }}
        >
          ▲ {cfg.prismLabel}
        </div>

        {/* 4 Refracted Output Tier Cards */}
        {cfg.bands.map((b, idx) => {
          const p = spring({
            frame: Math.max(0, frame - (54 + idx * 8)),
            fps,
            config: { damping: 16, stiffness: 170 },
          });
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: 1220,
                right: 110,
                top: b.y,
                height: 124,
                borderRadius: 20,
                background: b.hero
                  ? `linear-gradient(135deg, rgba(16, 185, 129, 0.24), rgba(15, 23, 42, 0.94))`
                  : 'rgba(15, 23, 42, 0.88)',
                border: `${b.hero ? 3 : 2}px solid ${b.color}`,
                boxShadow: b.hero ? `0 18px 46px ${b.color}38` : 'none',
                padding: '0 34px',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: p,
                transform: `translateX(${(1 - p) * 28}px)`,
              }}
            >
              <div>
                <div style={{ fontSize: 32, fontWeight: 900, color: b.color, marginBottom: 4 }}>
                  {b.name}
                </div>
                <div style={{ fontSize: 22, fontWeight: 700, color: '#CBD5E1' }}>
                  {b.desc}
                </div>
              </div>
              {b.hero && (
                <span
                  style={{
                    padding: '8px 18px',
                    borderRadius: 999,
                    background: '#10B981',
                    color: '#022C22',
                    fontSize: 20,
                    fontWeight: 900,
                  }}
                >
                  核心利润池
                </span>
              )}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
