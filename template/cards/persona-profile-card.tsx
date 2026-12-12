import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 132,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '锁定真正愿意长期复购的高价值人群画像',
  roleBadge: '典型付费画像 · A 类样本',
  roleName: '怕麻烦的效率刚需客',
  tags: ['每周高频使用', '讨厌反复比价', '看重稳定省心'],
  painPoints: [
    '自己到处找渠道太耗时间，试错两次直接放弃',
    '并不缺那十块八块差价，最怕售后断档找不到人',
    '一旦第一次履约体验丝滑，会顺手带走整年需求',
  ],
  meters: [
    { label: '对“省事确定性”支付意愿', pct: 92, color: '#10B981' },
    { label: '对“极限压低报价”挑剔度', pct: 24, color: '#64748B' },
  ],
  hookText: '转化核心：直接给「一步到位的省心交付」，而不是比谁更便宜',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function PersonaProfileCard(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const leftP = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 16, stiffness: 155 },
  });

  const hookP = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 16, stiffness: 165 },
  });

  return (
    <AbsoluteFill style={{ background: '#0F141D', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 1920,
          height: 1080,
          marginLeft: -960,
          marginTop: -540,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          background: 'radial-gradient(ellipse at 32% 40%, #1C2638 0%, #0C1018 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 56,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 46,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left: Persona Card */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            top: 168,
            width: 560,
            height: 790,
            borderRadius: 28,
            background: 'linear-gradient(165deg, #1E293B 0%, #0F172A 100%)',
            border: '2px solid rgba(56, 189, 248, 0.35)',
            boxShadow: '0 28px 60px rgba(0, 0, 0, 0.48)',
            padding: '44px 40px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            opacity: leftP,
            transform: `translateX(${(1 - leftP) * -40}px)`,
          }}
        >
          <div
            style={{
              padding: '8px 20px',
              borderRadius: 999,
              background: 'rgba(56, 189, 248, 0.16)',
              border: '1.5px solid rgba(56, 189, 248, 0.48)',
              color: '#7DD3FC',
              fontSize: 22,
              fontWeight: 900,
              marginBottom: 34,
            }}
          >
            {cfg.roleBadge}
          </div>

          {/* Geometric stylized avatar */}
          <div
            style={{
              width: 220,
              height: 220,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #0EA5E9 0%, #6366F1 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 16px 40px rgba(14, 165, 233, 0.35)',
              marginBottom: 32,
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            <svg width="180" height="180" viewBox="0 0 180 180">
              <circle cx="90" cy="64" r="34" fill="#F8FAFC" />
              <path d="M 28 178 C 28 122, 50 106, 90 106 C 130 106, 152 122, 152 178 Z" fill="#E0F2FE" />
            </svg>
          </div>

          <div
            style={{
              fontSize: 38,
              fontWeight: 900,
              color: '#F8FAFC',
              marginBottom: 28,
              textAlign: 'center',
            }}
          >
            {cfg.roleName}
          </div>

          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {cfg.tags.map((tg, i) => (
              <div
                key={i}
                style={{
                  padding: '14px 22px',
                  borderRadius: 12,
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(148, 163, 184, 0.22)',
                  fontSize: 25,
                  fontWeight: 800,
                  color: '#E2E8F0',
                  textAlign: 'center',
                }}
              >
                # {tg}
              </div>
            ))}
          </div>
        </div>

        {/* Right: Pain Points + Sensitivity Meters + Hook */}
        <div
          style={{
            position: 'absolute',
            left: 726,
            top: 168,
            right: 120,
            height: 790,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          {/* 3 pain point rows */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {cfg.painPoints.map((pt, idx) => {
              const p = spring({
                frame: Math.max(0, frame - (24 + idx * 12)),
                fps,
                config: { damping: 17, stiffness: 165 },
              });
              return (
                <div
                  key={idx}
                  style={{
                    padding: '24px 30px',
                    borderRadius: 18,
                    background: 'rgba(30, 41, 59, 0.78)',
                    border: '1px solid rgba(148, 163, 184, 0.25)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 20,
                    opacity: p,
                    transform: `translateX(${(1 - p) * 32}px)`,
                  }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: 'rgba(249, 115, 22, 0.2)',
                      border: '2px solid #FB923C',
                      color: '#FB923C',
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 22,
                      fontWeight: 900,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    0{idx + 1}
                  </div>
                  <span style={{ fontSize: 28, fontWeight: 700, color: '#F1F5F9', lineHeight: 1.4 }}>
                    {pt}
                  </span>
                </div>
              );
            })}
          </div>

          {/* 2 Psychology Meters */}
          <div
            style={{
              padding: '28px 34px',
              borderRadius: 20,
              background: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              display: 'flex',
              flexDirection: 'column',
              gap: 22,
            }}
          >
            {cfg.meters.map((m, idx) => {
              const barP = interpolate(frame, [54 + idx * 10, 82 + idx * 10], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: Easing.out(Easing.cubic),
              });
              const curPct = Math.round(m.pct * barP);
              return (
                <div key={idx}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginBottom: 10,
                      fontSize: 24,
                      fontWeight: 800,
                      color: '#E2E8F0',
                    }}
                  >
                    <span>{m.label}</span>
                    <span style={{ fontFamily: cfg.monoFontFamily, color: m.color }}>
                      {curPct}%
                    </span>
                  </div>
                  <div
                    style={{
                      height: 18,
                      borderRadius: 999,
                      background: 'rgba(255,255,255,0.08)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${m.pct * barP}%`,
                        borderRadius: 999,
                        background: m.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Conversion Hook */}
          <div
            style={{
              padding: '22px 30px',
              borderRadius: 18,
              background: 'linear-gradient(90deg, rgba(16, 185, 129, 0.22) 0%, rgba(16, 185, 129, 0.08) 100%)',
              border: '2px solid #10B981',
              fontSize: 27,
              fontWeight: 900,
              color: '#ECFDF5',
              opacity: hookP,
              transform: `translateY(${(1 - hookP) * 18}px)`,
            }}
          >
            {cfg.hookText}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
