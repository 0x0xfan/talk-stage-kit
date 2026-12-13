import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
} as const;

export const CONFIG = {
  bg: '#EEF2F7',
  ink: '#18181B',
  highlight: '#FACC15',
  accent: '#D9481E',
  prefixText: '真正拉高复购率的是',
  keyword: '「交付颗粒度」',
  suffixText: '，而不是低价促销',
  cardSubtitle: '从字幕实时飞升长出卡片标题，底板延迟 0.1s 在身后展开',
  cardRows: ['1. 首单验收标准明确可见', '2. 售后响应压缩至 15 分钟内', '3. 复购触发点前置到交付第 3 天'],
  muted: false,
  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

export type CaptionGrowCardProps = Partial<typeof CONFIG>;

export default function CaptionGrowCard(props: CaptionGrowCardProps) {
  const frame = useCurrentFrame();
  const cfg = { ...CONFIG, ...props };

  const sweep = interpolate(frame, [8, 28], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const lift = interpolate(frame, [34, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  // 底板延迟约 3~4 帧（~0.1s）展开
  const panelExpand = interpolate(frame, [48, 76], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.poly(4)),
  });

  const captionFade = 1 - lift;
  const kwX = interpolate(lift, [0, 1], [358, 130]);
  const kwY = interpolate(lift, [0, 1], [412, 92]);
  const kwScale = interpolate(lift, [0, 1], [1, 1.48]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: cfg.bg,
        fontFamily: 'Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif',
        overflow: 'hidden',
      }}
    >
      {/* 从关键词身后展开的新卡片底板 */}
      <div
        style={{
          position: 'absolute',
          left: 96,
          top: 66,
          width: 768,
          height: 300,
          borderRadius: 16,
          backgroundColor: '#FFFFFF',
          border: '2px solid #CBD5E1',
          boxShadow: '0 22px 46px rgba(15,23,42,0.1)',
          opacity: panelExpand,
          transform: `scale(${(0.86 + panelExpand * 0.14).toFixed(3)})`,
          transformOrigin: 'top left',
          padding: '84px 36px 28px',
        }}
      >
        <div style={{ fontSize: 15, fontWeight: 700, color: '#64748B', marginBottom: 16 }}>
          {cfg.cardSubtitle}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {cfg.cardRows.map((row, idx) => {
            const rowP = interpolate(frame, [66 + idx * 8, 82 + idx * 8], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            return (
              <div
                key={idx}
                style={{
                  padding: '10px 14px',
                  borderRadius: 10,
                  backgroundColor: '#F8FAFC',
                  borderLeft: `4px solid ${cfg.accent}`,
                  fontSize: 16,
                  fontWeight: 800,
                  color: cfg.ink,
                  opacity: rowP,
                  transform: `translate3d(${((1 - rowP) * 14).toFixed(2)}px, 0, 0)`,
                }}
              >
                {row}
              </div>
            );
          })}
        </div>
      </div>

      {/* 原底部整句字幕（前后缀淡出，核心关键词飞升） */}
      <div
        style={{
          position: 'absolute',
          left: 80,
          right: 80,
          top: 412,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 6,
          fontSize: 26,
          fontWeight: 900,
          color: cfg.ink,
          opacity: captionFade,
        }}
      >
        <span>{cfg.prefixText}</span>
        <span style={{ opacity: 0, width: 196 }}>{cfg.keyword}</span>
        <span>{cfg.suffixText}</span>
      </div>

      {/* 唯一存活并飞升放大的关键词元素 */}
      <div
        style={{
          position: 'absolute',
          left: kwX,
          top: kwY,
          transform: `scale(${kwScale.toFixed(3)})`,
          transformOrigin: 'left center',
          fontSize: 26,
          fontWeight: 900,
          color: lift > 0.5 ? cfg.accent : cfg.ink,
          padding: '2px 8px',
          whiteSpace: 'nowrap',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 3,
            height: 12,
            borderRadius: 4,
            backgroundColor: cfg.highlight,
            opacity: 0.85,
            transform: `scaleX(${sweep.toFixed(3)})`,
            transformOrigin: 'left center',
            zIndex: -1,
          }}
        />
        {cfg.keyword}
      </div>
    </AbsoluteFill>
  );
}
