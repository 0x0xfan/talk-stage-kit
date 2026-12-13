import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
} as const;

export const CONFIG = {
  bg: '#0E1118',
  accent: '#E5B85C',
  speakerName: '主讲人画面层（同一图层平滑形变）',
  cardTitle: '上卡下人 · 核心结论卡',
  cardBullets: ['前 1.2s：人物全屏占视觉焦点', '过渡期：同一人物层缩移进右下圆窗', '后半程：上方信息卡顺势落位不被遮挡'],
  muted: false,
  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

export type PersonFrameCarryProps = Partial<typeof CONFIG>;

export default function PersonFrameCarry(props: PersonFrameCarryProps) {
  const frame = useCurrentFrame();
  const cfg = { ...CONFIG, ...props };

  // Phase 1 (0-35): Fullscreen; Phase 2 (35-65): Shrink to lower-half / PiP circle; Phase 3 (65-100): settle + card
  const toPip = interpolate(frame, [28, 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const toCircle = interpolate(frame, [62, 88], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const left = 0 + toPip * 44 + toCircle * 664;
  const top = 0 + toPip * 308 + toCircle * 18;
  const width = 960 - toPip * 488 - toCircle * 316;
  const height = 540 - toPip * 340 - toCircle * 44;
  const radius = toPip * 18 + toCircle * 78;

  const cardOpacity = interpolate(frame, [42, 60], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const cardY = interpolate(frame, [42, 64], [24, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.poly(4)),
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: cfg.bg,
        fontFamily: 'Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif',
        overflow: 'hidden',
      }}
    >
      {/* 后续展开的干货卡片层 */}
      <div
        style={{
          position: 'absolute',
          left: 48,
          top: 38,
          width: toCircle > 0.3 ? 620 : 864,
          padding: '24px 28px',
          borderRadius: 16,
          backgroundColor: '#F6F2E9',
          color: '#18181B',
          border: `2px solid ${cfg.accent}`,
          opacity: cardOpacity,
          transform: `translate3d(0, ${cardY.toFixed(2)}px, 0)`,
          boxShadow: '0 22px 48px rgba(0,0,0,0.45)',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            fontSize: 12,
            fontWeight: 900,
            color: '#92400E',
            backgroundColor: '#FEF3C7',
            padding: '3px 10px',
            borderRadius: 999,
            marginBottom: 8,
          }}
        >
          CARRY 01 · 人物当载体（不硬切）
        </div>
        <div style={{ fontSize: 28, fontWeight: 900, marginBottom: 12 }}>{cfg.cardTitle}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {cfg.cardBullets.map((item, idx) => (
            <div key={idx} style={{ fontSize: 15, fontWeight: 700, color: '#334155' }}>
              • {item}
            </div>
          ))}
        </div>
      </div>

      {/* 唯一存活元素：同一层人物视窗（位置/尺寸/圆角连续变形） */}
      <div
        style={{
          position: 'absolute',
          left,
          top,
          width,
          height,
          borderRadius: radius,
          background: 'linear-gradient(135deg, #1E293B 0%, #334155 55%, #0F172A 100%)',
          border: `3px solid ${cfg.accent}`,
          boxShadow: '0 18px 42px rgba(0,0,0,0.5)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <svg width={110} height={110} viewBox="0 0 120 120" fill="none">
          <circle cx={60} cy={42} r={22} fill="#F5F2EB" />
          <path d="M 24 108 C 24 80, 96 80, 96 108 Z" fill="#CBD5E1" />
        </svg>
        {toCircle < 0.5 && (
          <div
            style={{
              marginTop: 8,
              padding: '4px 12px',
              borderRadius: 999,
              backgroundColor: 'rgba(0,0,0,0.55)',
              color: '#F8FAFC',
              fontSize: 14,
              fontWeight: 800,
              whiteSpace: 'nowrap',
            }}
          >
            {cfg.speakerName}
          </div>
        )}
      </div>

      {/* 阶段角标 */}
      <div
        style={{
          position: 'absolute',
          left: 48,
          bottom: 24,
          fontSize: 13,
          fontWeight: 800,
          color: cfg.accent,
        }}
      >
        {frame < 28 ? '阶段 1：人物全屏开场' : frame < 62 ? '阶段 2：人物让出上半屏 → 上卡下人' : '阶段 3：人物缩成圆窗持续在场'}
      </div>
    </AbsoluteFill>
  );
}
