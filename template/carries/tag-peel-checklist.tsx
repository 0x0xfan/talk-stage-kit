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
  tags: [
    { label: '痛点 1：没流量', detail: '先用 9.9 元标准化工具打开首单入口' },
    { label: '痛点 2：难复购', detail: '把售后检查节点提前到交付第 3 天' },
    { label: '痛点 3：不赚钱', detail: '建立年度席位与定制化阶梯报价' },
  ],
  muted: false,
  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

export type TagPeelChecklistProps = Partial<typeof CONFIG>;

export default function TagPeelChecklist(props: TagPeelChecklistProps) {
  const frame = useCurrentFrame();
  const cfg = { ...CONFIG, ...props };

  const peel = interpolate(frame, [26, 58], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const detailP = interpolate(frame, [54, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: cfg.bg,
        fontFamily: 'Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif',
        overflow: 'hidden',
      }}
    >
      <div style={{ position: 'absolute', left: 72, top: 44, fontSize: 24, fontWeight: 900, color: cfg.ink }}>
        {peel < 0.5 ? '问题标签汇总 → 即刻拆成落地执行清单' : '原有标签依次归位左列，右侧展开对应解法'}
      </div>

      {cfg.tags.map((tag, i) => {
        // 初始横向贴在中间成团，随后剥离成 3 行竖排清单
        const startX = 110 + i * 258;
        const startY = 230 + (i % 2 === 0 ? -8 : 10);
        const targetX = 72;
        const targetY = 124 + i * 116;

        const x = interpolate(peel, [0, 1], [startX, targetX]);
        const y = interpolate(peel, [0, 1], [startY, targetY]);
        const w = interpolate(peel, [0, 1], [228, 816]);

        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: w,
              height: 88,
              borderRadius: 12,
              backgroundColor: '#FFFFFF',
              border: `2px solid ${peel > 0.5 ? '#CBD5E1' : cfg.accent}`,
              boxShadow: '0 8px 20px rgba(0,0,0,0.06)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 24px',
              overflow: 'hidden',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
              <span
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  backgroundColor: peel > 0.6 ? '#15803D' : cfg.accent,
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 14,
                  fontWeight: 900,
                }}
              >
                {peel > 0.6 ? '✓' : i + 1}
              </span>
              <span style={{ fontSize: 20, fontWeight: 900, color: cfg.ink, whiteSpace: 'nowrap' }}>
                {tag.label}
              </span>
            </div>

            {peel > 0.45 && (
              <div
                style={{
                  fontSize: 17,
                  fontWeight: 700,
                  color: '#334155',
                  opacity: detailP,
                  whiteSpace: 'nowrap',
                }}
              >
                → {tag.detail}
              </div>
            )}
          </div>
        );
      })}
    </AbsoluteFill>
  );
}
