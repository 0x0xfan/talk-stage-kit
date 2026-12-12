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

export const CONFIG = {
  title: '找准前置核心杠杆，一个动作直接撞飞末端结果',
  leftLabel: '前置推力：重构首单体验',
  middleLabel: '自动流程无损传导',
  rightLabel: '末端爆发：复购率翻 3.2 倍',
  footerText: '别死磕中间细枝末节 · 抓住前端第一推力，势能自然穿透全链路',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
};

export default function PendulumMomentumCradle(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  // Left ball pulls to +44 deg during [12..40], drops [40..60]
  // Right ball launches to -44 deg during [60..84], slightly settles to -34 deg [84..135]
  const pullLeft = interpolate(frame, [12, 40], [0, 44], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const dropLeft = interpolate(frame, [40, 60], [0, 44], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });
  const leftAngleDeg = pullLeft - dropLeft;

  const launchRight = interpolate(frame, [60, 86], [0, -44], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const settleRight = interpolate(frame, [86, 135], [0, 12], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const rightAngleDeg = launchRight + settleRight;

  const impactGlow = interpolate(frame, [57, 63, 74], [0, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const rightBadgeP = spring({
    frame: Math.max(0, frame - 68),
    fps,
    config: { damping: 16, stiffness: 175 },
  });

  const footP = spring({
    frame: Math.max(0, frame - 88),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const pivotY = 250;
  const ropeL = 360;
  const r = 52;
  const cxStart = 960 - 2 * (2 * r);

  return (
    <AbsoluteFill style={{ background: '#0B1018', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 42%, #182235 0%, #090D14 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 56,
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

        {/* Cradle Frame + 5 Steel Spheres */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <radialGradient id="steel" cx="35%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="45%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#1E293B" />
            </radialGradient>
            <radialGradient id="goldBall" cx="35%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="45%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#78350F" />
            </radialGradient>
          </defs>

          {/* Metal top bar & support legs */}
          <path d="M 520 790 L 580 250 L 1340 250 L 1400 790" fill="none" stroke="#475569" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="460" y1="790" x2="1460" y2="790" stroke="#334155" strokeWidth="18" strokeLinecap="round" />
          <line x1="560" y1="250" x2="1360" y2="250" stroke="#94A3B8" strokeWidth="14" strokeLinecap="round" />

          {[0, 1, 2, 3, 4].map((bi) => {
            const px = cxStart + bi * (2 * r);
            const deg = bi === 0 ? leftAngleDeg : bi === 4 ? rightAngleDeg : 0;
            const rad = (deg * Math.PI) / 180;
            const bx = px - Math.sin(rad) * ropeL;
            const by = pivotY + Math.cos(rad) * ropeL;
            const fillUrl = bi === 4 && frame >= 60 ? 'url(#goldBall)' : bi === 0 ? '#38BDF8' : 'url(#steel)';

            return (
              <g key={bi}>
                <line x1={px} y1={pivotY} x2={bx} y2={by} stroke="#CBD5E1" strokeWidth="4" />
                <circle cx={px} cy={pivotY} r="7" fill="#E2E8F0" />
                <circle
                  cx={bx}
                  cy={by}
                  r={r}
                  fill={fillUrl}
                  stroke={bi === 0 ? '#BAE6FD' : bi === 4 && frame >= 60 ? '#FEF08A' : '#CBD5E1'}
                  strokeWidth="3"
                />
              </g>
            );
          })}

          {/* Impact shockwave ring at first contact */}
          <circle
            cx={cxStart + r}
            cy={pivotY + ropeL}
            r={30 + impactGlow * 85}
            fill="none"
            stroke="#38BDF8"
            strokeWidth="6"
            opacity={impactGlow}
          />
        </svg>

        {/* Left Callout Pill */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 390,
            width: 390,
            padding: '22px 28px',
            borderRadius: 18,
            background: 'rgba(14, 165, 233, 0.16)',
            border: '2px solid #38BDF8',
            fontSize: 28,
            fontWeight: 900,
            color: '#E0F2FE',
            textAlign: 'center',
          }}
        >
          {cfg.leftLabel}
        </div>

        {/* Middle conduction tag */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 706,
            transform: 'translateX(-50%)',
            padding: '8px 26px',
            borderRadius: 999,
            background: 'rgba(30, 41, 59, 0.92)',
            border: '1.5px solid #64748B',
            fontSize: 23,
            fontWeight: 800,
            color: '#CBD5E1',
          }}
        >
          {cfg.middleLabel}
        </div>

        {/* Right Launch Result Pill */}
        <div
          style={{
            position: 'absolute',
            right: 100,
            top: 365,
            width: 410,
            padding: '24px 30px',
            borderRadius: 20,
            background: 'rgba(245, 158, 11, 0.2)',
            border: '2.5px solid #FBBF24',
            boxShadow: '0 18px 46px rgba(245, 158, 11, 0.3)',
            fontSize: 30,
            fontWeight: 900,
            color: '#FEFCE8',
            textAlign: 'center',
            opacity: rightBadgeP,
            transform: `translateX(${(1 - rightBadgeP) * 28}px)`,
          }}
        >
          ★ {cfg.rightLabel}
        </div>

        {/* Bottom Conclusion */}
        <div
          style={{
            position: 'absolute',
            left: 240,
            right: 240,
            bottom: 62,
            padding: '20px 40px',
            borderRadius: 18,
            background: 'rgba(15, 23, 42, 0.88)',
            border: '2px solid rgba(148, 163, 184, 0.3)',
            textAlign: 'center',
            fontSize: 29,
            fontWeight: 900,
            color: '#F1F5F9',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 18}px)`,
          }}
        >
          {cfg.footerText}
        </div>
      </div>
    </AbsoluteFill>
  );
}
