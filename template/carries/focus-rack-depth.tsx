import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
} as const;

export const CONFIG = {
  bg: '#0C1018',
  accent: '#E2E8F0',
  gold: '#EAB308',
  frontTag: '前景表象 · 渐退失焦',
  frontTitle: '每天追新热点、换新玩法，越做越累',
  backTag: 'CARRY 24 · 前后景虚实移焦切换（克制留白）',
  backTitle: '真正拉出复利的，是一套十年不变的底层信任机制',
  muted: false,
  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

export type FocusRackDepthProps = Partial<typeof CONFIG>;

export default function FocusRackDepth(props: FocusRackDepthProps) {
  const frame = useCurrentFrame();
  const cfg = { ...CONFIG, ...props };

  const rack = interpolate(frame, [28, 78], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const frontBlur = interpolate(rack, [0, 1], [0, 14]);
  const frontScale = interpolate(rack, [0, 1], [1, 1.12]);
  const frontOpacity = interpolate(rack, [0, 1], [1, 0.14]);

  const backBlur = interpolate(rack, [0, 1], [12, 0]);
  const backScale = interpolate(rack, [0, 1], [0.91, 1]);
  const backOpacity = interpolate(rack, [0, 1], [0.24, 1]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: cfg.bg,
        fontFamily: '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
        color: '#F8FAFC',
        overflow: 'hidden',
      }}
    >
      {/* 后景结论层：从虚化浅景深推锐进入焦平面 */}
      <div
        style={{
          position: 'absolute',
          left: 112,
          top: 132,
          width: 736,
          padding: '44px 48px',
          borderRadius: 18,
          backgroundColor: '#111827',
          border: '1.5px solid rgba(234, 179, 8, 0.55)',
          boxShadow: '0 26px 60px rgba(0, 0, 0, 0.55)',
          boxSizing: 'border-box',
          opacity: backOpacity,
          transform: `scale(${backScale.toFixed(4)})`,
          filter: backBlur > 0.2 ? `blur(${backBlur.toFixed(2)}px)` : undefined,
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 900, color: cfg.gold, letterSpacing: 1 }}>{cfg.backTag}</div>
        <div style={{ fontSize: 34, fontWeight: 900, marginTop: 14, lineHeight: 1.32, color: '#FFFFFF' }}>{cfg.backTitle}</div>
        <div style={{ fontSize: 15, fontWeight: 600, color: '#94A3B8', marginTop: 16 }}>
          安静留白过渡 · 为口播关键陈述留出完整呼吸空间
        </div>
      </div>

      {/* 前景旧卡：柔和推进大景深虚化淡退 */}
      {frontOpacity > 0.04 && (
        <div
          style={{
            position: 'absolute',
            left: 144,
            top: 162,
            width: 672,
            padding: '38px 44px',
            borderRadius: 16,
            backgroundColor: '#1E293B',
            border: '1px solid #475569',
            boxSizing: 'border-box',
            opacity: frontOpacity,
            transform: `scale(${frontScale.toFixed(4)})`,
            filter: frontBlur > 0.2 ? `blur(${frontBlur.toFixed(2)}px)` : undefined,
            pointerEvents: 'none',
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 800, color: '#94A3B8' }}>{cfg.frontTag}</div>
          <div style={{ fontSize: 30, fontWeight: 900, marginTop: 12, lineHeight: 1.32, color: '#E2E8F0' }}>{cfg.frontTitle}</div>
        </div>
      )}
    </AbsoluteFill>
  );
}
