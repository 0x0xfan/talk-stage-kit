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
  durationInFrames: 126,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '把这 1 个王牌品做透，抵得上十个杂货铺',
  badge: 'FLAGSHIP ENGINE · 王牌模型',
  cardTitle: '高频刚需 · 全自动履约标品',
  cardSub: '一次对接好源头 API，后面每一单都在睡后自动完成',
  metric: '64.8%',
  metricLabel: '实测平均净利率',
  chips: ['0 囤货风险', '1.8s 秒发', '52% 复购'],
  leftNote: '不需要人工客服天天盯消息',
  rightNote: '老客每月自动回来续费复购',
  background: '#05070D',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function Tilt3dHeroCard(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const enter = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 15, stiffness: 135, mass: 0.95 },
  });

  // Gentle 3D breathing sway after landing
  const rotY = interpolate(enter, [0, 1], [-24, 0]) + Math.sin(frame * 0.055) * 6;
  const rotX = interpolate(enter, [0, 1], [18, 0]) + Math.cos(frame * 0.045) * 4;

  // Specular sheen sweep across card surface
  const sheenX = interpolate(frame, [28, 92], [-420, 1400], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const floatPop = spring({
    frame: Math.max(0, frame - 24),
    fps,
    config: { damping: 14, stiffness: 170 },
  });

  const sidePop = spring({
    frame: Math.max(0, frame - 46),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  return (
    <AbsoluteFill style={{ background: cfg.background, overflow: 'hidden' }}>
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
          background:
            'radial-gradient(ellipse 75% 65% at 50% 48%, #18233D 0%, #05070D 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Ambient spotlight glow behind card */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '54%',
            width: 1120,
            height: 620,
            marginLeft: -560,
            marginTop: -310,
            background:
              'radial-gradient(ellipse, rgba(59,130,246,0.22) 0%, rgba(168,85,247,0.08) 45%, transparent 72%)',
            opacity: enter,
            pointerEvents: 'none',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 120,
            right: 120,
            textAlign: 'center',
            fontSize: 54,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* 3D perspective stage */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 230,
            width: 1080,
            height: 650,
            marginLeft: -540,
            perspective: 1800,
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              borderRadius: 34,
              background:
                'linear-gradient(145deg, rgba(30,41,59,0.92) 0%, rgba(11,17,32,0.98) 70%)',
              border: '2px solid rgba(147, 197, 253, 0.38)',
              boxShadow:
                '0 42px 96px rgba(0,0,0,0.72), inset 0 1px 0 rgba(255,255,255,0.22)',
              padding: '56px 64px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              position: 'relative',
              transformStyle: 'preserve-3d',
              transform: `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale(${0.86 + 0.14 * enter})`,
              opacity: enter,
            }}
          >
            {/* Clipped glossy sheen layer */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: 34,
                overflow: 'hidden',
                pointerEvents: 'none',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: -120,
                  left: sheenX,
                  width: 240,
                  height: 920,
                  background:
                    'linear-gradient(90deg, transparent, rgba(255,255,255,0.14), transparent)',
                  transform: 'rotate(22deg)',
                }}
              />
            </div>

            {/* Top badge + chips */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                transform: `translateZ(${44 * floatPop}px)`,
              }}
            >
              <span
                style={{
                  padding: '8px 22px',
                  borderRadius: 999,
                  background: 'rgba(59, 130, 246, 0.22)',
                  border: '1px solid rgba(147, 197, 253, 0.5)',
                  color: '#93C5FD',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 21,
                  fontWeight: 900,
                }}
              >
                {cfg.badge}
              </span>

              <div style={{ display: 'flex', gap: 12 }}>
                {cfg.chips.map((ch, ci) => (
                  <span
                    key={`ch-${ci}`}
                    style={{
                      padding: '8px 18px',
                      borderRadius: 12,
                      background: 'rgba(15, 23, 42, 0.8)',
                      border: '1px solid rgba(148, 163, 184, 0.25)',
                      color: '#E2E8F0',
                      fontSize: 21,
                      fontWeight: 800,
                    }}
                  >
                    {ch}
                  </span>
                ))}
              </div>
            </div>

            {/* Middle title + floating giant metric */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 40,
                transform: `translateZ(${68 * floatPop}px)`,
              }}
            >
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    fontSize: 54,
                    fontWeight: 900,
                    color: '#FFFFFF',
                    lineHeight: 1.18,
                  }}
                >
                  {cfg.cardTitle}
                </div>
                <div
                  style={{
                    fontSize: 27,
                    fontWeight: 600,
                    color: '#94A3B8',
                    marginTop: 18,
                    lineHeight: 1.5,
                  }}
                >
                  {cfg.cardSub}
                </div>
              </div>

              <div
                style={{
                  padding: '32px 42px',
                  borderRadius: 26,
                  background:
                    'linear-gradient(145deg, rgba(16,185,129,0.22) 0%, rgba(15,23,42,0.92) 85%)',
                  border: '2px solid rgba(52, 211, 153, 0.55)',
                  boxShadow: '0 24px 48px rgba(0,0,0,0.55)',
                  textAlign: 'center',
                  flexShrink: 0,
                }}
              >
                <div style={{ fontSize: 21, fontWeight: 800, color: '#6EE7B7' }}>
                  {cfg.metricLabel}
                </div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 88,
                    fontWeight: 900,
                    color: '#34D399',
                    lineHeight: 1.05,
                    marginTop: 8,
                  }}
                >
                  {cfg.metric}
                </div>
              </div>
            </div>

            {/* Bottom status bar */}
            <div
              style={{
                borderTop: '1px solid rgba(148,163,184,0.18)',
                paddingTop: 24,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: 22,
                fontWeight: 700,
                color: '#CBD5E1',
                transform: `translateZ(${32 * floatPop}px)`,
              }}
            >
              <span>✓ 支持多渠道同步分发</span>
              <span style={{ color: '#FBBF24' }}>★ 建议优先单点打穿</span>
            </div>
          </div>
        </div>

        {/* Left & right side callout pills */}
        <div
          style={{
            position: 'absolute',
            left: 84,
            top: 490,
            width: 300,
            padding: '20px 24px',
            borderRadius: 18,
            background: 'rgba(15, 23, 42, 0.9)',
            border: '1.5px solid rgba(96, 165, 250, 0.45)',
            color: '#E2E8F0',
            fontSize: 23,
            fontWeight: 800,
            lineHeight: 1.4,
            boxShadow: '0 14px 36px rgba(0,0,0,0.45)',
            opacity: sidePop,
            transform: `translateX(${(1 - sidePop) * -28}px)`,
          }}
        >
          ← {cfg.leftNote}
        </div>

        <div
          style={{
            position: 'absolute',
            right: 84,
            top: 560,
            width: 300,
            padding: '20px 24px',
            borderRadius: 18,
            background: 'rgba(15, 23, 42, 0.9)',
            border: '1.5px solid rgba(52, 211, 153, 0.45)',
            color: '#E2E8F0',
            fontSize: 23,
            fontWeight: 800,
            lineHeight: 1.4,
            boxShadow: '0 14px 36px rgba(0,0,0,0.45)',
            opacity: sidePop,
            transform: `translateX(${(1 - sidePop) * 28}px)`,
          }}
        >
          {cfg.rightNote} →
        </div>
      </div>
    </AbsoluteFill>
  );
}
