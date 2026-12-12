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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '同样做副业，为什么有人三天累崩，有人稳跑一整年？',
  leftTitle: '纯人工苦力模式',
  leftSub: '手工发卡密 + 反复回客服 + 对账',
  leftTargetPct: 12,
  leftFooter: '⚠ 每天耗尽 4 小时 · 极易半途放弃',
  rightTitle: '全自动履约模式',
  rightSub: '自动接单 + 毫秒发码 + 自动记账',
  rightTargetPct: 92,
  rightFooter: '✓ 日均只花 10 分钟 · 精力稳稳留存',
  rightBadge: '省下 80% 精力做选品',
  background: '#090D16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function BatteryDrainMeter(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const cardPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  // Drain animation f20..70
  const drainProg = interpolate(frame, [20, 70], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 72),
    fps,
    config: { damping: 13, stiffness: 190 },
  });

  const leftPct = Math.round(100 - (100 - cfg.leftTargetPct) * drainProg);
  const rightPct = Math.round(100 - (100 - cfg.rightTargetPct) * drainProg);

  const leftLow = leftPct <= 25;
  const segments = 10;

  const renderBatteryCard = (isRight: boolean) => {
    const pct = isRight ? rightPct : leftPct;
    const filledCount = Math.max(1, Math.round((pct / 100) * segments));
    const accent = isRight ? '#10B981' : leftLow ? '#EF4444' : '#F59E0B';
    const title = isRight ? cfg.rightTitle : cfg.leftTitle;
    const sub = isRight ? cfg.rightSub : cfg.leftSub;
    const footer = isRight ? cfg.rightFooter : cfg.leftFooter;

    return (
      <div
        style={{
          position: 'relative',
          width: 780,
          height: 676,
          borderRadius: 28,
          background: isRight
            ? 'linear-gradient(155deg, rgba(16,185,129,0.16) 0%, #0F172A 78%)'
            : '#0F172A',
          border: `2.5px solid ${accent}${isRight ? 'EE' : '88'}`,
          boxShadow: isRight
            ? '0 24px 64px rgba(16, 185, 129, 0.2)'
            : '0 22px 54px rgba(0, 0, 0, 0.45)',
          padding: '44px 48px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          opacity: cardPop * (isRight ? 1 : 1 - badgePop * 0.14),
          transform: `translateY(${(1 - cardPop) * 20}px)`,
        }}
      >
        {isRight && (
          <div
            style={{
              position: 'absolute',
              top: -22,
              right: 38,
              padding: '8px 24px',
              borderRadius: 999,
              background: '#10B981',
              color: '#062018',
              fontSize: 22,
              fontWeight: 900,
              boxShadow: '0 8px 24px rgba(16,185,129,0.42)',
              opacity: badgePop,
              transform: `scale(${badgePop})`,
            }}
          >
            {cfg.rightBadge}
          </div>
        )}

        <div>
          <div style={{ fontSize: 38, fontWeight: 900, color: '#F8FAFC' }}>
            {title}
          </div>
          <div style={{ fontSize: 23, fontWeight: 600, color: '#94A3B8', marginTop: 10 }}>
            {sub}
          </div>
        </div>

        {/* Horizontal 10-segment battery */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              flex: 1,
              height: 158,
              borderRadius: 24,
              border: `4px solid ${accent}`,
              padding: 14,
              boxSizing: 'border-box',
              display: 'flex',
              gap: 10,
              background: 'rgba(15, 23, 42, 0.9)',
            }}
          >
            {Array.from({ length: segments }).map((_, si) => {
              const active = si < filledCount;
              return (
                <div
                  key={`seg-${si}`}
                  style={{
                    flex: 1,
                    height: '100%',
                    borderRadius: 9,
                    background: active ? accent : 'rgba(148, 163, 184, 0.12)',
                    boxShadow: active ? `0 0 14px ${accent}55` : 'none',
                  }}
                />
              );
            })}
          </div>
          {/* Positive terminal cap */}
          <div
            style={{
              width: 18,
              height: 64,
              borderTopRightRadius: 8,
              borderBottomRightRadius: 8,
              background: accent,
            }}
          />
        </div>

        {/* Percentage readout */}
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 24, fontWeight: 700, color: '#94A3B8' }}>
            月底剩余精力值
          </span>
          <span
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 92,
              fontWeight: 900,
              color: accent,
              lineHeight: 1,
            }}
          >
            {pct}%
          </span>
        </div>

        <div
          style={{
            padding: '18px 24px',
            borderRadius: 16,
            background: isRight
              ? 'rgba(16, 185, 129, 0.14)'
              : 'rgba(239, 68, 68, 0.12)',
            color: isRight ? '#6EE7B7' : '#FCA5A5',
            fontSize: 24,
            fontWeight: 900,
            textAlign: 'center',
          }}
        >
          {footer}
        </div>
      </div>
    );
  };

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
            'radial-gradient(ellipse 85% 75% at 50% 45%, #162238 0%, #090D16 78%)',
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
            textAlign: 'center',
            fontSize: 52,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        <div
          style={{
            position: 'absolute',
            left: 140,
            right: 140,
            top: 236,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          {renderBatteryCard(false)}
          {renderBatteryCard(true)}
        </div>
      </div>
    </AbsoluteFill>
  );
}
