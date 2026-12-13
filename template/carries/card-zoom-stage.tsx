import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
} as const;

export const CONFIG = {
  bg: '#0B0E16',
  accent: '#3B82F6',
  cards: [
    { id: '01', title: '流量入口', metric: '9.9 元体验' },
    { id: '02', title: '核心复利', metric: '净留存 138%' },
    { id: '03', title: '壁垒底座', metric: '私有化 SLA' },
  ],
  detailPoints: ['选中的中间卡直接放大铺满舞台', '原卡片标题升格为主标题，不跳切不黑屏', '子指标在原卡内部顺势展开'],
  muted: false,
  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

export type CardZoomStageProps = Partial<typeof CONFIG>;

export default function CardZoomStage(props: CardZoomStageProps) {
  const frame = useCurrentFrame();
  const cfg = { ...CONFIG, ...props };

  const zoom = interpolate(frame, [28, 66], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const detailP = interpolate(frame, [62, 92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // 居中卡片放大铺满安全区
  const midX = interpolate(zoom, [0, 1], [350, 72]);
  const midY = interpolate(zoom, [0, 1], [150, 56]);
  const midW = interpolate(zoom, [0, 1], [260, 816]);
  const midH = interpolate(zoom, [0, 1], [240, 428]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: cfg.bg,
        fontFamily: 'Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif',
        overflow: 'hidden',
      }}
    >
      {/* 左右两张伴随淡出退场 */}
      {[0, 2].map((idx) => {
        const c = cfg.cards[idx];
        const x = idx === 0 ? 60 - zoom * 80 : 640 + zoom * 80;
        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: x,
              top: 150,
              width: 260,
              height: 240,
              borderRadius: 16,
              backgroundColor: '#151926',
              border: '1px solid #273044',
              padding: 24,
              color: '#94A3B8',
              opacity: Math.max(0, 1 - zoom * 1.4),
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 800 }}>CARD {c.id}</div>
            <div style={{ fontSize: 22, fontWeight: 900, color: '#E2E8F0', marginTop: 12 }}>{c.title}</div>
            <div style={{ fontSize: 26, fontWeight: 900, marginTop: 22 }}>{c.metric}</div>
          </div>
        );
      })}

      {/* 存活的中卡：无缝推镜放大成新舞台 */}
      <div
        style={{
          position: 'absolute',
          left: midX,
          top: midY,
          width: midW,
          height: midH,
          borderRadius: 18,
          background: 'linear-gradient(155deg, #162038 0%, #0F172A 100%)',
          border: `2px solid ${cfg.accent}`,
          boxShadow: '0 24px 60px rgba(37,99,235,0.28)',
          padding: interpolate(zoom, [0, 1], [24, 42]),
          color: '#F8FAFC',
          overflow: 'hidden',
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 900, color: '#60A5FA', letterSpacing: 1 }}>
          FOCUS CARD 02 · 推镜无缝展开
        </div>
        <div style={{ fontSize: interpolate(zoom, [0, 1], [22, 34]), fontWeight: 900, marginTop: 10 }}>
          {cfg.cards[1].title} · {cfg.cards[1].metric}
        </div>

        <div
          style={{
            marginTop: 28,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            opacity: detailP,
            transform: `translate3d(0, ${((1 - detailP) * 16).toFixed(2)}px, 0)`,
          }}
        >
          {cfg.detailPoints.map((pt, i) => (
            <div
              key={i}
              style={{
                padding: '14px 18px',
                borderRadius: 12,
                backgroundColor: 'rgba(255,255,255,0.06)',
                borderLeft: `4px solid ${cfg.accent}`,
                fontSize: 18,
                fontWeight: 700,
              }}
            >
              {pt}
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
}
