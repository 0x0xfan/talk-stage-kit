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
  title: '叠上源头通道券，实付直接省下 80%',
  itemTitle: '标准企业高效协作年卡套餐',
  itemSub: '含 12 个月全功能权限 · 自动激活到账',
  originalPrice: 198,
  finalPrice: 38,
  couponLabel: '内部渠道核销立减 -¥160',
  btnBefore: '立即确认下单',
  btnAfter: '✓ 核销支付成功',
  accentColor: '#D9481E',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function CouponCheckoutStamp(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const cardPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const couponPop = spring({
    frame: Math.max(0, frame - 24),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  const dropP = interpolate(frame, [30, 54], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const currentPrice = Math.round(
    cfg.originalPrice + (cfg.finalPrice - cfg.originalPrice) * dropP,
  );

  // Cursor flies in f52..70, clicks at f72
  const cursorFly = interpolate(frame, [50, 70], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const clickAt = 72;
  const isPaid = frame >= clickAt;
  const pressScale =
    frame >= clickAt && frame <= clickAt + 10
      ? 1 - Math.sin(((frame - clickAt) / 10) * Math.PI) * 0.08
      : 1;
  const rippleP = interpolate(frame, [clickAt, clickAt + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cursorX = interpolate(cursorFly, [0, 1], [1480, 980]);
  const cursorY = interpolate(cursorFly, [0, 1], [940, 815]);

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
          background: 'linear-gradient(155deg, #F7F9FC 0%, #EEF2F7 55%, #E3EAF3 100%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 200,
            right: 200,
            textAlign: 'center',
            fontSize: 56,
            fontWeight: 900,
            color: '#18181B',
            opacity: cardPop,
            transform: `translateY(${(1 - cardPop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Checkout Card */}
        <div
          style={{
            position: 'absolute',
            left: 410,
            right: 410,
            top: 205,
            height: 700,
            borderRadius: 30,
            background: '#FFFFFF',
            border: '1.5px solid rgba(24, 24, 27, 0.1)',
            boxShadow: '0 28px 72px rgba(15, 23, 42, 0.12)',
            padding: '50px 64px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: cardPop,
            transform: `scale(${0.92 + 0.08 * cardPop})`,
          }}
        >
          <div>
            <div style={{ fontSize: 40, fontWeight: 900, color: '#18181B' }}>
              {cfg.itemTitle}
            </div>
            <div style={{ fontSize: 26, fontWeight: 600, color: '#64748B', marginTop: 10 }}>
              {cfg.itemSub}
            </div>
          </div>

          {/* Coupon Strip */}
          <div
            style={{
              height: 104,
              borderRadius: 20,
              background: 'rgba(217, 72, 30, 0.08)',
              border: `2px dashed ${cfg.accentColor}`,
              padding: '0 32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              opacity: couponPop,
              transform: `translateX(${(1 - couponPop) * 48}px)`,
            }}
          >
            <span style={{ fontSize: 30, fontWeight: 900, color: cfg.accentColor }}>
              {cfg.couponLabel}
            </span>
            <span
              style={{
                padding: '6px 18px',
                borderRadius: 999,
                background: cfg.accentColor,
                color: '#FFFFFF',
                fontSize: 22,
                fontWeight: 900,
              }}
            >
              已核销生效
            </span>
          </div>

          {/* Price Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              borderTop: '2px solid #F1F5F9',
              paddingTop: 28,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 18 }}>
              <span style={{ fontSize: 30, fontWeight: 800, color: '#475569' }}>实付金额</span>
              {dropP > 0.2 && (
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 36,
                    fontWeight: 700,
                    color: '#94A3B8',
                    textDecoration: 'line-through',
                  }}
                >
                  ¥{cfg.originalPrice}
                </span>
              )}
            </div>

            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 104,
                fontWeight: 900,
                lineHeight: 1,
                color: dropP > 0.5 ? '#15803D' : '#18181B',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              ¥{currentPrice}
            </div>
          </div>

          {/* Confirm Button */}
          <div
            style={{
              height: 102,
              borderRadius: 20,
              background: isPaid ? '#15803D' : '#18181B',
              color: isPaid ? '#FFFFFF' : '#FACC15',
              fontSize: 38,
              fontWeight: 900,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: isPaid
                ? '0 18px 44px rgba(21, 128, 61, 0.34)'
                : '0 14px 32px rgba(24, 24, 27, 0.22)',
              transform: `scale(${pressScale})`,
            }}
          >
            {isPaid ? cfg.btnAfter : cfg.btnBefore}
          </div>
        </div>

        {/* Click Ripple */}
        {rippleP > 0 && rippleP < 1 && (
          <div
            style={{
              position: 'absolute',
              left: 980 - 50 * rippleP,
              top: 815 - 50 * rippleP,
              width: 100 * rippleP,
              height: 100 * rippleP,
              borderRadius: '50%',
              border: '4px solid #15803D',
              opacity: 1 - rippleP,
              pointerEvents: 'none',
            }}
          />
        )}

        {/* Cursor */}
        {frame >= 48 && (
          <svg
            width={44}
            height={50}
            viewBox="0 0 28 32"
            style={{
              position: 'absolute',
              left: cursorX,
              top: cursorY,
              filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.35))',
              pointerEvents: 'none',
              opacity: cursorFly,
            }}
          >
            <path
              d="M2 2 L24 14 L14 17 L10 27 Z"
              fill="#FFFFFF"
              stroke="#18181B"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
    </AbsoluteFill>
  );
}
