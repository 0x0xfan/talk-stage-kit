import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
} as const;

export const CONFIG = {
  bg: '#10131C',
  accent: '#F59E0B',
  pageTitle: '2026 Q3 营收成本明细表',
  evidenceHeadline: '异常项：隐性退货成本高达 18.4%',
  evidenceSub: '放大镜圈住的ROI区域直接扩成全屏实证页，原网页退后作暗角纹理',
  muted: false,
  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

export type ScreenshotLoupeDiveProps = Partial<typeof CONFIG>;

export default function ScreenshotLoupeDive(props: ScreenshotLoupeDiveProps) {
  const frame = useCurrentFrame();
  const cfg = { ...CONFIG, ...props };

  const dive = interpolate(frame, [26, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  // 存活元素：放大镜框圈 → 扩展为全屏高亮证据卡片框
  const left = interpolate(dive, [0, 1], [470, 88]);
  const top = interpolate(dive, [0, 1], [210, 84]);
  const width = interpolate(dive, [0, 1], [176, 784]);
  const height = interpolate(dive, [0, 1], [176, 372]);
  const radius = interpolate(dive, [0, 1], [88, 18]);

  const textP = interpolate(frame, [56, 76], [0, 1], {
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
      {/* 原始证据页底床（逐渐暗退成纹理层） */}
      <div
        style={{
          position: 'absolute',
          left: 110,
          top: 64,
          width: 740,
          height: 412,
          borderRadius: 14,
          backgroundColor: '#F8FAFC',
          padding: 28,
          opacity: 1 - dive * 0.82,
          transform: `scale(${(1 + dive * 0.14).toFixed(3)})`,
          filter: `blur(${(dive * 6).toFixed(1)}px)`,
        }}
      >
        <div style={{ fontSize: 20, fontWeight: 900, color: '#0F172A', marginBottom: 18 }}>{cfg.pageTitle}</div>
        {[0, 1, 2, 3, 4].map((r) => (
          <div
            key={r}
            style={{
              height: 44,
              borderRadius: 8,
              backgroundColor: r === 2 ? '#FEF3C7' : '#E2E8F0',
              marginBottom: 12,
              border: r === 2 ? `2px solid ${cfg.accent}` : 'none',
            }}
          />
        ))}
      </div>

      {/* 存活镜框：由圆形放大镜长成圆角全屏证据舞台 */}
      <div
        style={{
          position: 'absolute',
          left,
          top,
          width,
          height,
          borderRadius: radius,
          backgroundColor: `rgba(19, 25, 39, ${(0.25 + dive * 0.72).toFixed(2)})`,
          border: `4px solid ${cfg.accent}`,
          boxShadow: '0 24px 64px rgba(0,0,0,0.65)',
          padding: dive > 0.4 ? 42 : 0,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        {dive < 0.35 ? (
          <div style={{ textAlign: 'center', fontSize: 22, fontWeight: 900, color: cfg.accent }}>18.4%</div>
        ) : (
          <div style={{ opacity: textP }}>
            <div style={{ fontSize: 13, fontWeight: 900, color: cfg.accent, marginBottom: 10 }}>
              LOUPE DIVE · 镜圈无缝化成证据主舞台
            </div>
            <div style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC', marginBottom: 16 }}>
              {cfg.evidenceHeadline}
            </div>
            <div style={{ fontSize: 18, fontWeight: 600, color: '#CBD5E1', lineHeight: 1.6 }}>
              {cfg.evidenceSub}
            </div>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}
