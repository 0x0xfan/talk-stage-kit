import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 135,
};

export type ProDemoTheme = 'paper' | 'darkroom';

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

function resolveMediaSrc(src: string): string {
  if (!src) return '';
  if (
    src.startsWith('data:') ||
    src.startsWith('blob:') ||
    src.startsWith('/') ||
    src.indexOf('://') !== -1
  ) {
    return src;
  }
  return staticFile(src);
}

export const CONFIG = {
  title: '拆解源头价差底牌',
  stageHeadline: '同一个商品，换个入口成本直降九成',
  bullets: [
    '前台零售页只给散客看，利润空间早被吃干',
    '批量卡券渠道按周卡结算，单价压到几毛钱',
    '先拿小额订单跑通交付，再复制矩阵铺量',
  ],
  src: '',
  theme: 'paper' as ProDemoTheme,
  accentColor: '#C83E2B',
  fontFamily: SYSTEM_SANS,
  startFrame: 0,

  muted: false,
  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

// 音效设计：克制留白（零主动音效，保留口播与情绪呼吸感）

export default function TitleDemoteStage(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const W = 1920;
  const H = 1080;
  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);

  const isDark = cfg.theme === 'darkroom';
  const palette = isDark
    ? {
        bgGradient:
          'radial-gradient(ellipse 84% 72% at 50% 40%, #1B202C 0%, #090B10 80%)',
        surface: '#151922',
        surfaceBorder: 'rgba(255, 255, 255, 0.13)',
        ink: '#F8FAFC',
        accent: cfg.accentColor || '#FACC15',
        shadow: '0 26px 72px rgba(0, 0, 0, 0.54)',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 86% 76% at 50% 38%, #FAF9F4 0%, #EAE6DC 84%)',
        surface: '#FFFFFF',
        surfaceBorder: 'rgba(24, 24, 27, 0.11)',
        ink: '#18181B',
        accent: cfg.accentColor || '#C83E2B',
        shadow: '0 22px 60px rgba(24, 24, 27, 0.14)',
      };

  const revealFrames = 8;
  const standFrames = Math.round(fps * 0.6);
  const demoteStart = revealFrames + standFrames;
  const demoteDur = Math.round(fps * 0.6);

  const revealP = interpolate(t, [0, revealFrames], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });
  const demoteP = interpolate(t, [demoteStart, demoteStart + demoteDur], [0, 1], {
    ...CLAMP,
    easing: Easing.inOut(Easing.cubic),
  });

  const fromX = W / 2;
  const fromY = H * 0.45;
  const toX = 110;
  const toY = 76;
  const titleX = fromX + (toX - fromX) * demoteP;
  const titleY = fromY + (toY - fromY) * demoteP;
  const titleScale = 1 + (0.44 - 1) * demoteP;
  const centerShiftX = -(1 - demoteP) * 50;

  const stageStart = demoteStart + Math.round(demoteDur * 0.55);
  const stageEnter = spring({
    frame: Math.max(0, t - stageStart),
    fps,
    config: { damping: 19, stiffness: 145, mass: 0.9 },
  });

  const exitDur = Math.min(10, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  const resolvedSrc = cfg.src ? resolveMediaSrc(cfg.src) : '';

  return (
    <AbsoluteFill style={{ background: palette.bgGradient, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: W,
          height: H,
          marginLeft: -W / 2,
          marginTop: -H / 2,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          fontFamily: cfg.fontFamily,
          opacity: exitOpacity,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: titleX,
            top: titleY,
            fontSize: 86,
            fontWeight: 900,
            whiteSpace: 'nowrap',
            color: demoteP > 0.6 ? palette.accent : palette.ink,
            letterSpacing: '-0.02em',
            transformOrigin: '0% 50%',
            transform: `translate(${centerShiftX.toFixed(2)}%, -50%) scale(${titleScale.toFixed(
              4,
            )})`,
            opacity: revealP,
            filter: `blur(${((1 - revealP) * 10).toFixed(2)}px)`,
            zIndex: 20,
          }}
        >
          {cfg.title}
        </div>

        <AbsoluteFill
          style={{
            padding: '150px 110px 150px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 64,
          }}
        >
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              gap: 32,
            }}
          >
            <div
              style={{
                fontSize: 58,
                fontWeight: 900,
                lineHeight: 1.24,
                color: palette.ink,
                opacity: stageEnter,
                transform: `translateY(${((1 - stageEnter) * 26).toFixed(2)}px)`,
              }}
            >
              {cfg.stageHeadline}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              {cfg.bullets.slice(0, 4).map((line, i) => {
                const rowEnter = spring({
                  frame: Math.max(0, t - (stageStart + 6 + i * 7)),
                  fps,
                  config: { damping: 19, stiffness: 150, mass: 0.85 },
                });
                return (
                  <div
                    key={`${i}-${line}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 20,
                      padding: '20px 28px',
                      borderRadius: 16,
                      backgroundColor: palette.surface,
                      border: `1.5px solid ${palette.surfaceBorder}`,
                      boxShadow: '0 10px 28px rgba(0,0,0,0.08)',
                      opacity: rowEnter,
                      transform: `translateY(${((1 - rowEnter) * 24).toFixed(2)}px)`,
                      clipPath: `inset(0 ${((1 - rowEnter) * 35).toFixed(2)}% 0 0)`,
                    }}
                  >
                    <div
                      style={{
                        width: 8,
                        height: 40,
                        borderRadius: 4,
                        backgroundColor: palette.accent,
                        flexShrink: 0,
                      }}
                    />
                    <div
                      style={{
                        fontSize: 34,
                        fontWeight: 700,
                        color: palette.ink,
                        lineHeight: 1.38,
                      }}
                    >
                      {line}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {resolvedSrc ? (
            <div
              style={{
                flex: '0 0 560px',
                height: 680,
                padding: 14,
                borderRadius: 22,
                backgroundColor: palette.surface,
                border: `1.5px solid ${palette.surfaceBorder}`,
                boxShadow: palette.shadow,
                boxSizing: 'border-box',
                opacity: stageEnter,
                transform: `translateY(${((1 - stageEnter) * 28).toFixed(
                  2,
                )}px) scale(${(0.94 + 0.06 * stageEnter).toFixed(4)})`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 12,
                  overflow: 'hidden',
                  backgroundColor: '#11141B',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Img
                  src={resolvedSrc}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              </div>
            </div>
          ) : null}
        </AbsoluteFill>
      </div>
    </AbsoluteFill>
  );
}
