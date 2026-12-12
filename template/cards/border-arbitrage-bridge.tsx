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
  title: '赚钱最直接的公式：找到两个板块之间的信息差并架起通道',
  leftZone: '源头供给板块',
  leftDesc: '产能过剩 · 同质化低价',
  leftPrice: '¥14',
  rightZone: '高需消费板块',
  rightDesc: '急需省事 · 愿付确定溢价',
  rightPrice: '¥58',
  bridgeBadge: '跨区直连套利 · 毛利净差 4.1 倍',
  footerBar: '不用自己发明创造 · 仅仅打通供需两边的信息墙，就足以吃透稳定差价',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function BorderArbitrageBridge(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const landP = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const bridgeP = interpolate(frame, [28, 72], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const badgeP = spring({
    frame: Math.max(0, frame - 74),
    fps,
    config: { damping: 15, stiffness: 175 },
  });

  const pulse = (frame % 42) / 42;

  return (
    <AbsoluteFill style={{ background: '#07131E', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 55%, #0D263C 0%, #050E17 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 54,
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

        {/* Ocean Straits + Twin Continents + Suspension Bridge SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Sea contour ripples */}
          {[680, 740, 800].map((wy, wi) => (
            <line
              key={wi}
              x1="600"
              y1={wy}
              x2="1320"
              y2={wy}
              stroke="rgba(56, 189, 248, 0.14)"
              strokeWidth="2.5"
              strokeDasharray="18 14"
            />
          ))}

          {/* Left Landmass */}
          <path
            d="M 80 260 L 650 280 L 725 480 L 675 840 L 80 860 Z"
            fill="#1E293B"
            stroke="#475569"
            strokeWidth="4"
            opacity={landP}
          />
          {/* Right Landmass */}
          <path
            d="M 1240 280 L 1840 260 L 1840 860 L 1220 840 L 1195 480 Z"
            fill="#142923"
            stroke="#34D399"
            strokeWidth="4"
            opacity={landP}
          />

          {/* Bridge Towers */}
          <line x1="695" y1="360" x2="695" y2="595" stroke="#CBD5E1" strokeWidth="14" strokeLinecap="round" opacity={bridgeP} />
          <line x1="1225" y1="360" x2="1225" y2="595" stroke="#CBD5E1" strokeWidth="14" strokeLinecap="round" opacity={bridgeP} />

          {/* Suspension Main Cable */}
          <path
            d="M 590 595 Q 650 420 695 360 Q 960 545 1225 360 Q 1270 420 1330 595"
            fill="none"
            stroke="#FBBF24"
            strokeWidth="6"
            strokeDasharray={1300}
            strokeDashoffset={(1 - bridgeP) * 1300}
          />

          {/* Vertical Suspension Hangers */}
          {[770, 845, 920, 995, 1070, 1145].map((hx, hi) => (
            <line
              key={hi}
              x1={hx}
              y1="455"
              x2={hx}
              y2="595"
              stroke="rgba(251, 191, 36, 0.6)"
              strokeWidth="3"
              opacity={bridgeP}
            />
          ))}

          {/* Bridge Deck Roadway */}
          <line
            x1="560"
            y1="595"
            x2={interpolate(bridgeP, [0, 1], [560, 1360])}
            y2="595"
            stroke="#34D399"
            strokeWidth="16"
            strokeLinecap="round"
          />

          {/* Moving Value Flow Bullet */}
          {bridgeP > 0.9 && (
            <circle cx={interpolate(pulse, [0, 1], [580, 1340])} cy="595" r="11" fill="#FEF08A" />
          )}
        </svg>

        {/* Left Land Price Card */}
        <div
          style={{
            position: 'absolute',
            left: 130,
            top: 315,
            width: 440,
            padding: '38px 36px',
            borderRadius: 24,
            background: 'rgba(15, 23, 42, 0.92)',
            border: '2px solid #64748B',
            boxSizing: 'border-box',
            opacity: landP,
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 800, color: '#94A3B8', marginBottom: 8 }}>
            A 地 · {cfg.leftZone}
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 108,
              fontWeight: 900,
              color: '#CBD5E1',
              lineHeight: 1,
              marginBottom: 18,
            }}
          >
            {cfg.leftPrice}
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, color: '#94A3B8' }}>
            {cfg.leftDesc}
          </div>
        </div>

        {/* Right Land Price Card */}
        <div
          style={{
            position: 'absolute',
            right: 130,
            top: 315,
            width: 440,
            padding: '38px 36px',
            borderRadius: 24,
            background: 'rgba(6, 78, 59, 0.92)',
            border: '3px solid #34D399',
            boxShadow: '0 22px 54px rgba(16, 185, 129, 0.28)',
            boxSizing: 'border-box',
            opacity: landP,
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 800, color: '#A7F3D0', marginBottom: 8 }}>
            B 地 · {cfg.rightZone}
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 108,
              fontWeight: 900,
              color: '#34D399',
              lineHeight: 1,
              marginBottom: 18,
            }}
          >
            {cfg.rightPrice}
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#ECFDF5' }}>
            {cfg.rightDesc}
          </div>
        </div>

        {/* Center Arbitrage Spread Pill above Bridge */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 255,
            transform: `translateX(-50%) scale(${0.86 + badgeP * 0.14})`,
            padding: '18px 40px',
            borderRadius: 18,
            background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
            color: '#111827',
            fontSize: 32,
            fontWeight: 900,
            boxShadow: '0 18px 46px rgba(245, 158, 11, 0.36)',
            opacity: badgeP,
            whiteSpace: 'nowrap',
          }}
        >
          ★ {cfg.bridgeBadge}
        </div>

        {/* Bottom Takeaway */}
        <div
          style={{
            position: 'absolute',
            left: 200,
            right: 200,
            bottom: 62,
            padding: '20px 44px',
            borderRadius: 18,
            background: 'rgba(15, 23, 42, 0.9)',
            border: '2px solid rgba(52, 211, 153, 0.48)',
            textAlign: 'center',
            fontSize: 29,
            fontWeight: 900,
            color: '#E2E8F0',
            opacity: badgeP,
          }}
        >
          {cfg.footerBar}
        </div>
      </div>
    </AbsoluteFill>
  );
}
