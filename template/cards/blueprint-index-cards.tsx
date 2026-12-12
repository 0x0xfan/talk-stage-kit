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
  title: '翻完整个档案盒，真正跑出稳定现金流的只有这一张',
  tabs: ['铺货杂牌', '纯人工代办', '低价引流品', '★ 垂直高频权益', '定制重资产'],
  heroTag: '命中档案 #04 · 最佳模型',
  heroTitle: '垂直高频权益 · 自动履约模型',
  heroLines: [
    '客单区间：¥19.9 ~ ¥59（免纠结秒决策）',
    '月均复购：3.2 次 / 客（自带老客回流）',
    '单人上限：日处理 400+ 单（零售后扯皮）',
  ],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function BlueprintIndexCards(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const boxP = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const extractP = spring({
    frame: Math.max(0, frame - 68),
    fps,
    config: { damping: 15, stiffness: 155 },
  });

  const tabColors = ['#E2E8F0', '#E2E8F0', '#E2E8F0', '#FEF3C7', '#E2E8F0'];

  return (
    <AbsoluteFill style={{ background: '#0F1B24', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 35%, #193142 0%, #0B151D 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 58,
            left: 120,
            right: 120,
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

        {/* Archive box back & layered tabs */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 470,
            width: 1120,
            height: 460,
            marginLeft: -560,
            opacity: boxP,
            transform: `translateY(${(1 - boxP) * 60}px)`,
          }}
        >
          {/* Back slate tray */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: '#1E293B',
              borderRadius: '20px 20px 14px 14px',
              border: '3px solid #334155',
              boxShadow: '0 32px 72px rgba(0,0,0,0.55)',
            }}
          />

          {/* 5 stacked index cards */}
          {cfg.tabs.map((tab, idx) => {
            const isHero = idx === 3;
            const peekStart = 18 + idx * 11;
            const peekPeak =
              idx < 3
                ? Math.sin(
                    interpolate(frame, [peekStart, peekStart + 18], [0, Math.PI], {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    }),
                  ) * 44
                : 0;

            const baseTop = 26 + idx * 44;
            const heroRise = isHero ? extractP * 290 : 0;
            const cardScale = isHero ? 1 + extractP * 0.14 : 1;
            const tabLeft = 44 + idx * 198;

            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left: 36,
                  right: 36,
                  top: baseTop - peekPeak - heroRise,
                  height: 360,
                  background: isHero ? '#FFFDF7' : tabColors[idx],
                  borderRadius: 12,
                  border: isHero && extractP > 0.2 ? '4px solid #DC2626' : '2px solid #94A3B8',
                  boxShadow: isHero
                    ? '0 26px 64px rgba(0, 0, 0, 0.55)'
                    : '0 -4px 12px rgba(0,0,0,0.18)',
                  transform: `scale(${cardScale})`,
                  zIndex: isHero && extractP > 0.15 ? 20 : idx + 2,
                  padding: '44px 48px',
                  boxSizing: 'border-box',
                }}
              >
                {/* Index ear tab sticking up */}
                <div
                  style={{
                    position: 'absolute',
                    top: -40,
                    left: tabLeft,
                    padding: '8px 22px',
                    height: 40,
                    boxSizing: 'border-box',
                    background: isHero ? '#DC2626' : '#E2E8F0',
                    color: isHero ? '#FFFFFF' : '#334155',
                    borderRadius: '10px 10px 0 0',
                    fontSize: 21,
                    fontWeight: 900,
                    whiteSpace: 'nowrap',
                    border: isHero ? '2px solid #DC2626' : '2px solid #94A3B8',
                    borderBottom: 'none',
                  }}
                >
                  {tab}
                </div>

                {/* Ruled card lines inside */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    opacity: 0.3,
                    backgroundImage: 'linear-gradient(transparent 43px, #93C5FD 44px)',
                    backgroundSize: '100% 44px',
                    pointerEvents: 'none',
                  }}
                />

                {isHero && (
                  <div style={{ position: 'relative' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        borderBottom: '3px solid #DC2626',
                        paddingBottom: 14,
                        marginBottom: 22,
                      }}
                    >
                      <span style={{ fontSize: 36, fontWeight: 900, color: '#0F172A' }}>
                        {cfg.heroTitle}
                      </span>
                      <span
                        style={{
                          padding: '6px 16px',
                          borderRadius: 8,
                          background: '#FEE2E2',
                          color: '#B91C1C',
                          fontSize: 20,
                          fontWeight: 900,
                          fontFamily: cfg.monoFontFamily,
                        }}
                      >
                        {cfg.heroTag}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      {cfg.heroLines.map((line, li) => (
                        <div
                          key={li}
                          style={{
                            fontSize: 28,
                            fontWeight: 800,
                            color: '#1E293B',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 14,
                          }}
                        >
                          <span style={{ color: '#DC2626', fontWeight: 900 }}>▸</span>
                          <span>{line}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Front metal box lip */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 225,
              background: 'linear-gradient(180deg, #334155 0%, #1E293B 100%)',
              borderRadius: '0 0 14px 14px',
              borderTop: '4px solid #64748B',
              zIndex: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                padding: '12px 42px',
                borderRadius: 8,
                background: '#0F172A',
                border: '2px solid #94A3B8',
                color: '#E2E8F0',
                fontSize: 24,
                fontWeight: 800,
                letterSpacing: '0.12em',
              }}
            >
              案例选型归档柜 · ARCHIVE BOX
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
