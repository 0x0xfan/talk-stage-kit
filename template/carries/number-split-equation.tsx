import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
} as const;

export const CONFIG = {
  bg: '#FAF8F3',
  ink: '#18181B',
  accent: '#E2483D',
  accent2: '#2563EB',
  bigNumber: '¥36,000',
  leftPart: '100 单 × 360 元',
  rightPart: '复购 3 次/年',
  muted: false,
  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

export type NumberSplitEquationProps = Partial<typeof CONFIG>;

export default function NumberSplitEquation(props: NumberSplitEquationProps) {
  const frame = useCurrentFrame();
  const cfg = { ...CONFIG, ...props };

  const split = interpolate(frame, [28, 60], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const restP = interpolate(frame, [52, 76], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const numX = interpolate(split, [0, 1], [270, 62]);
  const numScale = interpolate(split, [0, 1], [1.35, 0.72]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: cfg.bg,
        fontFamily: 'Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 72,
          top: 56,
          fontSize: 22,
          fontWeight: 900,
          color: '#64748B',
        }}
      >
        先抛震撼总数 → 再让总数向左退位，原地劈开成可落地的乘法算式
      </div>

      {/* 存活大数字：居中震撼 → 向左移并缩小，成为等式左端 */}
      <div
        style={{
          position: 'absolute',
          left: numX,
          top: 210,
          fontSize: 72,
          fontWeight: 900,
          color: cfg.accent,
          transform: `scale(${numScale.toFixed(3)})`,
          transformOrigin: 'left center',
          whiteSpace: 'nowrap',
        }}
      >
        {cfg.bigNumber}
      </div>

      {/* 原地裂变出来的右侧算式因子 */}
      <div
        style={{
          position: 'absolute',
          left: 330,
          top: 224,
          display: 'flex',
          alignItems: 'center',
          gap: 18,
          opacity: restP,
          transform: `translate3d(${((1 - restP) * 32).toFixed(2)}px, 0, 0)`,
        }}
      >
        <span style={{ fontSize: 42, fontWeight: 900, color: cfg.ink }}>=</span>
        <div
          style={{
            padding: '16px 24px',
            borderRadius: 14,
            backgroundColor: '#FFFFFF',
            border: `2px solid ${cfg.ink}`,
            fontSize: 24,
            fontWeight: 900,
            color: cfg.ink,
          }}
        >
          {cfg.leftPart}
        </div>
        <span style={{ fontSize: 34, fontWeight: 900, color: cfg.accent2 }}>÷</span>
        <div
          style={{
            padding: '16px 24px',
            borderRadius: 14,
            backgroundColor: '#DBEAFE',
            border: `2px solid ${cfg.accent2}`,
            fontSize: 24,
            fontWeight: 900,
            color: '#1E3A8A',
          }}
        >
          {cfg.rightPart}
        </div>
      </div>
    </AbsoluteFill>
  );
}
