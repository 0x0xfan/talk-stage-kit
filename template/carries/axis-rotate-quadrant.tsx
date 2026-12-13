import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
} as const;

export const CONFIG = {
  bg: '#F2F2EE',
  ink: '#111111',
  accent: '#FF3B00',
  accent2: '#0047FF',
  axisXLabel: '单客毛利（低 → 高）',
  axisYLabel: '获客规模（小 → 大）',
  winnerLabel: '右上象限：高毛利 × 规模化',
  muted: false,
  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

export type AxisRotateQuadrantProps = Partial<typeof CONFIG>;

export default function AxisRotateQuadrant(props: AxisRotateQuadrantProps) {
  const frame = useCurrentFrame();
  const cfg = { ...CONFIG, ...props };

  const expand = interpolate(frame, [26, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const spotP = interpolate(frame, [62, 86], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: cfg.bg,
        fontFamily: 'Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif',
        overflow: 'hidden',
      }}
    >
      <div style={{ position: 'absolute', left: 56, top: 34, fontSize: 22, fontWeight: 900, color: cfg.ink }}>
        {expand < 0.5 ? '单维对比线（一维视角）' : '横轴不动 · 原地生出纵轴变四象限'}
      </div>

      {/* 存活横轴（始终在屏幕中间，不消失） */}
      <div
        style={{
          position: 'absolute',
          left: 160,
          top: 280,
          width: 640,
          height: 4,
          backgroundColor: cfg.ink,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 632,
          top: 292,
          fontSize: 13,
          fontWeight: 800,
          color: '#52525B',
        }}
      >
        {cfg.axisXLabel}
      </div>

      {/* 从中点向上下生长的纵轴 */}
      <div
        style={{
          position: 'absolute',
          left: 478,
          top: 280 - expand * 180,
          width: 4,
          height: expand * 360,
          backgroundColor: cfg.ink,
        }}
      />
      {expand > 0.5 && (
        <div
          style={{
            position: 'absolute',
            left: 492,
            top: 96,
            fontSize: 13,
            fontWeight: 800,
            color: cfg.accent2,
            opacity: expand,
          }}
        >
          {cfg.axisYLabel}
        </div>
      )}

      {/* 右上象限亮出答案 */}
      <div
        style={{
          position: 'absolute',
          left: 506,
          top: 130,
          width: 280,
          padding: '18px 22px',
          border: `3px solid ${cfg.accent}`,
          backgroundColor: '#FFFFFF',
          opacity: spotP,
          transform: `scale(${(0.9 + spotP * 0.1).toFixed(3)})`,
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 900, color: cfg.accent }}>OPTIMAL ZONE</div>
        <div style={{ fontSize: 20, fontWeight: 900, color: cfg.ink, marginTop: 6 }}>{cfg.winnerLabel}</div>
      </div>
    </AbsoluteFill>
  );
}
