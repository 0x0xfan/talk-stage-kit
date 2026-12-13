import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
} as const;

export const CONFIG = {
  bg: '#F6F3EC',
  ink: '#1A1816',
  accent: '#B91C1C',
  headline: '高毛利生意的三个隐性门槛',
  rows: [
    { k: '01', text: '非标体验：把交付变成只有你能做的工艺' },
    { k: '02', text: '复购惯性：让客户换掉你的迁移成本极高' },
    { k: '03', text: '口碑外溢：每次交付自动生成新客户线索' },
  ],
  muted: false,
  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

export type HeadlineDemoteHeaderProps = Partial<typeof CONFIG>;

export default function HeadlineDemoteHeader(props: HeadlineDemoteHeaderProps) {
  const frame = useCurrentFrame();
  const cfg = { ...CONFIG, ...props };

  const demote = interpolate(frame, [26, 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const titleTop = interpolate(demote, [0, 1], [220, 48]);
  const titleSize = interpolate(demote, [0, 1], [48, 26]);
  const lineW = interpolate(demote, [0, 1], [120, 816]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: cfg.bg,
        fontFamily: 'Noto Serif SC, Noto Sans SC, serif',
        overflow: 'hidden',
      }}
    >
      {/* 同一大标题上移降维成顶栏 */}
      <div
        style={{
          position: 'absolute',
          left: 72,
          right: 72,
          top: titleTop,
          fontSize: titleSize,
          fontWeight: 900,
          color: cfg.ink,
          textAlign: demote < 0.5 ? 'center' : 'left',
          letterSpacing: -0.5,
        }}
      >
        {cfg.headline}
      </div>

      {/* 标题下横线随之上移拉通成编辑部分割线 */}
      <div
        style={{
          position: 'absolute',
          left: interpolate(demote, [0, 1], [420, 72]),
          top: titleTop + titleSize + 18,
          width: lineW,
          height: 3,
          backgroundColor: cfg.accent,
        }}
      />

      {/* 下方正文列表顺势在让出的空间浮现 */}
      <div
        style={{
          position: 'absolute',
          left: 72,
          right: 72,
          top: 136,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        {cfg.rows.map((r, i) => {
          const p = interpolate(frame, [52 + i * 10, 70 + i * 10], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });
          return (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 20,
                padding: '22px 26px',
                backgroundColor: '#FFFDF9',
                border: '1px solid #D6D3CD',
                opacity: p,
                transform: `translate3d(0, ${((1 - p) * 20).toFixed(2)}px, 0)`,
              }}
            >
              <span style={{ fontSize: 22, fontWeight: 900, color: cfg.accent }}>{r.k}</span>
              <span style={{ fontSize: 21, fontWeight: 800, color: cfg.ink }}>{r.text}</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
