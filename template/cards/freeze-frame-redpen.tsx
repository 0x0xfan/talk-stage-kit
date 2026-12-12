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
  promoBadge: '表面高回报宣传单',
  promoTitle: '零经验轻资产 · 承诺月入过万方案',
  rows: [
    '✔ 宣称：不用自己找客户，总部包分配流量',
    '✔ 宣称：三天快速上手，当天就能回本盈利',
    '• 附注：需先缴纳 ¥9,800 履约保证金锁定区域权',
  ],
  pauseLabel: '⏸ 等等！停在这里看清猫腻',
  calloutTitle: '真相：根本不指望你卖货，赚的就是你的押金！',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function FreezeFrameRedpen(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const cardIn = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 160 },
  });

  const isFrozen = frame >= 44;
  const freezeP = interpolate(frame, [44, 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const penP = interpolate(frame, [58, 92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const noteP = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 15, stiffness: 180 },
  });

  return (
    <AbsoluteFill style={{ background: '#0F141D', overflow: 'hidden' }}>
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
          background: isFrozen
            ? 'radial-gradient(ellipse at 50% 45%, #1E2028 0%, #09090B 100%)'
            : 'radial-gradient(ellipse at 50% 45%, #1E3A5F 0%, #0B1424 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Main Promo Sheet (Desaturates when frozen) */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 155,
            width: 1260,
            padding: '54px 66px',
            borderRadius: 28,
            background: '#FFFFFF',
            boxShadow: '0 36px 86px rgba(0, 0, 0, 0.55)',
            transform: `translateX(-50%) scale(${(0.92 + cardIn * 0.08) * (1 - freezeP * 0.03)}) rotate(${freezeP * -0.8}deg)`,
            opacity: cardIn,
            filter: `grayscale(${freezeP * 85}%) brightness(${1 - freezeP * 0.06})`,
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '8px 22px',
              borderRadius: 999,
              background: '#DBEAFE',
              color: '#1D4ED8',
              fontSize: 22,
              fontWeight: 900,
              marginBottom: 18,
            }}
          >
            {cfg.promoBadge}
          </div>

          <div style={{ fontSize: 48, fontWeight: 900, color: '#0F172A', marginBottom: 34 }}>
            {cfg.promoTitle}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {cfg.rows.map((r, ri) => (
              <div
                key={ri}
                style={{
                  padding: '24px 30px',
                  borderRadius: 16,
                  background: ri === 2 ? '#F8FAFC' : '#F0FDF4',
                  border: ri === 2 ? '2px solid #E2E8F0' : '2px solid #BBF7D0',
                  fontSize: ri === 2 ? 27 : 31,
                  fontWeight: ri === 2 ? 800 : 800,
                  color: ri === 2 ? '#475569' : '#166534',
                }}
              >
                {r}
              </div>
            ))}
          </div>
        </div>

        {/* Freeze Overlay: Pause Stamp + Red Marker Oval & Arrow */}
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}
        >
          {/* Red Oval circling Row 3 trap clause */}
          <path
            d="M 388 682 C 388 584, 1528 580, 1532 682 C 1536 780, 392 784, 388 688"
            fill="none"
            stroke="#EF4444"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={2600}
            strokeDashoffset={(1 - penP) * 2600}
          />

          {/* Red Curved Arrow pointing down from Row 3 to Truth Box */}
          <path
            d="M 960 756 Q 928 796 960 832"
            fill="none"
            stroke="#EF4444"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={260}
            strokeDashoffset={(1 - penP) * 260}
          />
          <polygon points="942,820 962,848 982,820" fill="#EF4444" opacity={penP > 0.75 ? 1 : 0} />
        </svg>

        {/* Top-Right PAUSE Stamp */}
        <div
          style={{
            position: 'absolute',
            right: 160,
            top: 84,
            padding: '16px 36px',
            borderRadius: 14,
            background: '#DC2626',
            color: '#FFFFFF',
            fontSize: 32,
            fontWeight: 900,
            letterSpacing: '0.06em',
            boxShadow: '0 18px 42px rgba(220, 38, 38, 0.45)',
            transform: `rotate(3deg) scale(${0.84 + freezeP * 0.16})`,
            opacity: freezeP,
            zIndex: 8,
          }}
        >
          {cfg.pauseLabel}
        </div>

        {/* Bottom Exposed Trap Truth Banner */}
        <div
          style={{
            position: 'absolute',
            left: 220,
            right: 220,
            bottom: 84,
            padding: '26px 44px',
            borderRadius: 20,
            background: '#DC2626',
            border: '4px solid #FEF08A',
            color: '#FFFFFF',
            textAlign: 'center',
            fontSize: 38,
            fontWeight: 900,
            boxShadow: '0 24px 60px rgba(220, 38, 38, 0.5)',
            opacity: noteP,
            transform: `translateY(${(1 - noteP) * 24}px)`,
            zIndex: 8,
          }}
        >
          ⚠ {cfg.calloutTitle}
        </div>
      </div>
    </AbsoluteFill>
  );
}
