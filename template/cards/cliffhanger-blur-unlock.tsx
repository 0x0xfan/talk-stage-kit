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
  title: '拉高利润十倍的真正底牌，外行从来没留意过这一行',
  unlockPrompt: '正在解密核心底牌…',
  cardBadge: '核心底层底牌 · 已解锁',
  bigStat: '78.4% 净利留存',
  headline: '锁定高频消耗刚需 + 自动化复购唤醒闭环',
  bullets: ['首单几乎零人工客服介入', '90 天内自然复购率高达 3.6 次'],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function CliffhangerBlurUnlock(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  // Lock loading progress [10..50]
  const loadP = interpolate(frame, [10, 50], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  // Unblur reveal [52..76]
  const unlockP = interpolate(frame, [52, 76], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const lockHide = interpolate(frame, [50, 66], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const blurPx = interpolate(unlockP, [0, 1], [24, 0]);
  const cardScale = interpolate(unlockP, [0, 1], [0.96, 1.02]);

  return (
    <AbsoluteFill style={{ background: '#070B12', overflow: 'hidden' }}>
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
            unlockP > 0.5
              ? 'radial-gradient(ellipse at 50% 50%, rgba(16, 185, 129, 0.16) 0%, #060A10 70%)'
              : 'radial-gradient(ellipse at 50% 50%, #172033 0%, #060A10 74%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 62,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 46,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Underlying Secret Card (Blurred -> Sharp) */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 560,
            width: 1180,
            padding: '62px 72px',
            borderRadius: 32,
            background: 'linear-gradient(155deg, #0E2924 0%, #0F172A 100%)',
            border: `3.5px solid ${unlockP > 0.6 ? '#34D399' : '#334155'}`,
            boxShadow: unlockP > 0.6
              ? '0 34px 88px rgba(16, 185, 129, 0.35)'
              : '0 24px 60px rgba(0, 0, 0, 0.6)',
            transform: `translate(-50%, -50%) scale(${cardScale})`,
            filter: `blur(${blurPx}px)`,
            textAlign: 'center',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '8px 24px',
              borderRadius: 999,
              background: '#10B981',
              color: '#022C22',
              fontSize: 23,
              fontWeight: 900,
              marginBottom: 24,
            }}
          >
            {cfg.cardBadge}
          </div>

          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 108,
              fontWeight: 900,
              color: '#34D399',
              lineHeight: 1.08,
              marginBottom: 20,
              textShadow: '0 10px 32px rgba(16, 185, 129, 0.35)',
            }}
          >
            {cfg.bigStat}
          </div>

          <div style={{ fontSize: 42, fontWeight: 900, color: '#F8FAFC', marginBottom: 34 }}>
            {cfg.headline}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 26 }}>
            {cfg.bullets.map((b, bi) => (
              <div
                key={bi}
                style={{
                  padding: '18px 32px',
                  borderRadius: 16,
                  background: 'rgba(16, 185, 129, 0.14)',
                  border: '1.5px solid rgba(52, 211, 153, 0.45)',
                  fontSize: 27,
                  fontWeight: 800,
                  color: '#D1FAE5',
                }}
              >
                ✓ {b}
              </div>
            ))}
          </div>
        </div>

        {/* Crisp Forefront Lock Shield Overlay */}
        {lockHide > 0.02 && (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: 560,
              transform: `translate(-50%, -50%) scale(${1 + (1 - lockHide) * 0.2})`,
              opacity: lockHide,
              padding: '44px 66px',
              borderRadius: 28,
              background: 'rgba(15, 23, 42, 0.88)',
              border: '2.5px solid #38BDF8',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 22,
              zIndex: 6,
            }}
          >
            <svg width="86" height="86" viewBox="0 0 86 86">
              <path
                d="M 25 38 V 26 A 18 18 0 0 1 61 26 V 38"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <rect x="16" y="38" width="54" height="38" rx="10" fill="#0EA5E9" />
              <circle cx="43" cy="57" r="6" fill="#0F172A" />
            </svg>
            <div style={{ fontSize: 32, fontWeight: 900, color: '#E0F2FE' }}>
              {cfg.unlockPrompt}
            </div>
            <div
              style={{
                width: 420,
                height: 16,
                borderRadius: 999,
                background: '#1E293B',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${loadP * 100}%`,
                  borderRadius: 999,
                  background: 'linear-gradient(90deg, #38BDF8, #34D399)',
                }}
              />
            </div>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}
