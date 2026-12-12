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
  durationInFrames: 120,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  badge: 'AUTO SETTLEMENT · 自动结算入账',
  title: '自动收款到账成功',
  sub: 'API 核销完成 · 无需人工确认收货',
  amount: 168.0,
  todayCount: 37,
  todayTotal: '¥2,890.00',
  background: '#06110E',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function PaymentSuccessRipple(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const cardPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  const checkPop = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 12, stiffness: 195 },
  });

  const checkDraw = interpolate(frame, [16, 34], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const amountProg = interpolate(frame, [20, 52], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const footerPop = spring({
    frame: Math.max(0, frame - 54),
    fps,
    config: { damping: 15, stiffness: 170 },
  });

  const curAmt = (cfg.amount * amountProg).toFixed(2);
  const curCnt = Math.max(1, Math.round(cfg.todayCount * amountProg));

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
            'radial-gradient(ellipse 75% 70% at 50% 45%, #0D3328 0%, #06110E 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Center settlement card */}
        <div
          style={{
            position: 'absolute',
            left: 380,
            top: 124,
            width: 1160,
            height: 832,
            borderRadius: 36,
            background: '#FFFFFF',
            border: '2px solid rgba(16, 185, 129, 0.35)',
            boxShadow: '0 34px 90px rgba(0, 0, 0, 0.55)',
            padding: '56px 68px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            opacity: cardPop,
            transform: `scale(${0.88 + 0.12 * cardPop})`,
          }}
        >
          <span
            style={{
              padding: '8px 24px',
              borderRadius: 999,
              background: '#ECFDF5',
              color: '#047857',
              fontFamily: cfg.monoFontFamily,
              fontSize: 21,
              fontWeight: 900,
              letterSpacing: '0.06em',
            }}
          >
            {cfg.badge}
          </span>

          {/* Checkmark + Concentric Ripples */}
          <div
            style={{
              position: 'relative',
              width: 220,
              height: 220,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {[0, 1, 2].map((ri) => {
              const rp = interpolate(frame, [18 + ri * 10, 56 + ri * 10], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: Easing.out(Easing.cubic),
              });
              return (
                <div
                  key={`rp-${ri}`}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: '50%',
                    border: '4px solid #10B981',
                    transform: `scale(${0.7 + rp * (0.65 + ri * 0.25)})`,
                    opacity: rp > 0 && rp < 1 ? (1 - rp) * 0.55 : 0,
                  }}
                />
              );
            })}

            <div
              style={{
                width: 164,
                height: 164,
                borderRadius: '50%',
                background: 'linear-gradient(145deg, #34D399 0%, #059669 100%)',
                boxShadow: '0 18px 44px rgba(16, 185, 129, 0.38)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `scale(${checkPop})`,
              }}
            >
              <svg width={88} height={88} viewBox="0 0 64 64">
                <path
                  d="M 16 33 L 28 45 L 49 21"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={7}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={64}
                  strokeDashoffset={64 * (1 - checkDraw)}
                />
              </svg>
            </div>
          </div>

          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 38, fontWeight: 900, color: '#0F172A' }}>
              {cfg.title}
            </div>
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 112,
                fontWeight: 900,
                color: '#059669',
                lineHeight: 1.08,
                marginTop: 12,
                letterSpacing: '-0.02em',
              }}
            >
              +¥{curAmt}
            </div>
            <div
              style={{
                fontSize: 25,
                fontWeight: 700,
                color: '#64748B',
                marginTop: 10,
              }}
            >
              {cfg.sub}
            </div>
          </div>

          {/* Bottom daily summary bar */}
          <div
            style={{
              width: '100%',
              padding: '24px 36px',
              borderRadius: 20,
              background: '#F8FAFC',
              border: '1.5px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              opacity: footerPop,
              transform: `translateY(${(1 - footerPop) * 16}px)`,
            }}
          >
            <div>
              <span style={{ fontSize: 23, fontWeight: 700, color: '#64748B' }}>
                今日自动入账笔数：
              </span>
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 32,
                  fontWeight: 900,
                  color: '#0F172A',
                }}
              >
                {curCnt} 笔
              </span>
            </div>
            <div>
              <span style={{ fontSize: 23, fontWeight: 700, color: '#64748B' }}>
                累计净赚：
              </span>
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 34,
                  fontWeight: 900,
                  color: '#059669',
                }}
              >
                {cfg.todayTotal}
              </span>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
