import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
} as const;

export const CONFIG = {
  bg: '#F4F6FA',
  ink: '#0F172A',
  accent: '#1E40AF',
  accent2: '#059669',
  barValue: '3.8x 净增长',
  milestones: [
    { q: 'Q1 获客', note: '单品破冰' },
    { q: 'Q2 留存', note: '交付标准化' },
    { q: 'Q3 复利', note: '席位扩展' },
    { q: 'Q4 利润', note: '净赚 3.8x' },
  ],
  muted: false,
  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

export type BarExtendTimelineProps = Partial<typeof CONFIG>;

export default function BarExtendTimeline(props: BarExtendTimelineProps) {
  const frame = useCurrentFrame();
  const cfg = { ...CONFIG, ...props };

  const morph = interpolate(frame, [30, 64], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const nodesP = interpolate(frame, [62, 96], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // 存活条形：从柱状图主角横倒延展为时间轴主干
  const barX = interpolate(morph, [0, 1], [410, 96]);
  const barY = interpolate(morph, [0, 1], [150, 266]);
  const barW = interpolate(morph, [0, 1], [140, 768]);
  const barH = interpolate(morph, [0, 1], [240, 10]);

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
          top: 48,
          fontSize: 26,
          fontWeight: 900,
          color: cfg.ink,
        }}
      >
        {morph < 0.5 ? '对比柱状图 → 锁定增长主柱' : '同一根柱子横放拉长 → 展开全年时间轴'}
      </div>

      {/* 其余退场参考柱 */}
      {[210, 610].map((x, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: x,
            top: 250,
            width: 120,
            height: 140,
            borderRadius: 10,
            backgroundColor: '#CBD5E1',
            opacity: 1 - morph,
          }}
        />
      ))}

      {/* 唯一存活的数据条 → 延展为时间轴轨道 */}
      <div
        style={{
          position: 'absolute',
          left: barX,
          top: barY,
          width: barW,
          height: barH,
          borderRadius: 8,
          background: `linear-gradient(90deg, ${cfg.accent}, ${cfg.accent2})`,
          boxShadow: '0 10px 24px rgba(30,64,175,0.22)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#FFFFFF',
          fontWeight: 900,
          fontSize: 18,
          overflow: 'hidden',
        }}
      >
        {morph < 0.35 ? cfg.barValue : null}
      </div>

      {/* 时间轴 4 个里程碑节点 */}
      {cfg.milestones.map((m, idx) => {
        const localP = interpolate(nodesP, [idx * 0.2, idx * 0.2 + 0.35], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const cx = 136 + idx * 228;
        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: cx - 70,
              top: 256,
              width: 140,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              opacity: localP,
              transform: `translate3d(0, ${((1 - localP) * 14).toFixed(2)}px, 0)`,
            }}
          >
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 999,
                backgroundColor: '#FFFFFF',
                border: `5px solid ${idx === 3 ? cfg.accent2 : cfg.accent}`,
                marginBottom: 16,
              }}
            />
            <div style={{ fontSize: 19, fontWeight: 900, color: cfg.ink }}>{m.q}</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#475569', marginTop: 4 }}>{m.note}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}
