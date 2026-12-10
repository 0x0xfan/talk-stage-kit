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
  durationInFrames: 135,
};

export type ProDemoTheme = 'paper' | 'darkroom';

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

export const CONFIG = {
  headline: '换一种说法，咨询率直接翻三倍',
  beforeLabel: '外行自嗨写法',
  beforeText: '专业代充各种平台会员，欢迎私信咨询，诚信经营绝对靠谱',
  afterLabel: '内行爆款话术',
  afterText: '官方直充秒到账，七天只要九毛九，拍下直接发手机号',
  verdictNote: '删掉空洞自夸，只留结果、低价与下一步动作',
  strikeAtFrame: undefined as number | undefined,
  typeStartFrame: undefined as number | undefined,
  theme: 'paper' as ProDemoTheme,
  accentColor: '#C83E2B',
  fontFamily: SYSTEM_SANS,
  startFrame: 0,
};

export default function TextRewriteDiff(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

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
        muted: 'rgba(248, 250, 252, 0.72)',
        success: '#22C55E',
        danger: '#EF4444',
        shadow: '0 26px 72px rgba(0, 0, 0, 0.54)',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 86% 76% at 50% 38%, #FAF9F4 0%, #EAE6DC 84%)',
        surface: '#FFFFFF',
        surfaceBorder: 'rgba(24, 24, 27, 0.11)',
        ink: '#18181B',
        muted: '#52525B',
        success: '#16A34A',
        danger: '#DC2626',
        shadow: '0 22px 60px rgba(24, 24, 27, 0.14)',
      };

  const strikeStart = cfg.strikeAtFrame ?? Math.round(total * 0.24);
  const strikeDur = Math.max(10, Math.round(fps * 0.42));
  const typeStart = cfg.typeStartFrame ?? Math.round(total * 0.42);
  const typeDur = Math.max(18, Math.round(total * 0.36));

  const strikeP = interpolate(t, [strikeStart, strikeStart + strikeDur], [0, 1], {
    ...CLAMP,
    easing: Easing.inOut(Easing.cubic),
  });
  const beforeDim = 1 - strikeP * 0.48;

  const afterCardPop = spring({
    frame: Math.max(0, t - (typeStart - 4)),
    fps,
    config: { damping: 18, stiffness: 155, mass: 0.85 },
  });

  const chars = Array.from(cfg.afterText);
  const typedCount = Math.floor(
    interpolate(t, [typeStart, typeStart + typeDur], [0, chars.length], CLAMP),
  );
  const visibleAfterText = chars.slice(0, typedCount).join('');
  const showCaret = t >= typeStart && typedCount < chars.length;

  const verdictPop = spring({
    frame: Math.max(0, t - (typeStart + typeDur)),
    fps,
    config: { damping: 18, stiffness: 150, mass: 0.85 },
  });

  const exitDur = Math.min(10, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  return (
    <AbsoluteFill style={{ background: palette.bgGradient, overflow: 'hidden' }}>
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
          fontFamily: cfg.fontFamily,
          opacity: exitOpacity,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 32,
          padding: '62px 150px 154px',
          boxSizing: 'border-box',
        }}
      >
        {cfg.headline ? (
          <div
            style={{
              fontSize: 56,
              fontWeight: 900,
              color: palette.ink,
              textAlign: 'center',
              letterSpacing: '-0.02em',
            }}
          >
            {cfg.headline}
          </div>
        ) : null}

        <div
          style={{
            width: '100%',
            maxWidth: 1520,
            backgroundColor: palette.surface,
            border: `1.5px solid ${palette.surfaceBorder}`,
            borderRadius: 22,
            padding: '34px 48px',
            boxSizing: 'border-box',
            boxShadow: palette.shadow,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            opacity: beforeDim,
          }}
        >
          <div
            style={{
              fontSize: 32,
              fontWeight: 700,
              color: palette.danger,
            }}
          >
            {cfg.beforeLabel}
          </div>
          <div
            style={{
              position: 'relative',
              fontSize: 48,
              fontWeight: 700,
              lineHeight: 1.42,
              color: palette.ink,
            }}
          >
            <span>{cfg.beforeText}</span>
            {strikeP > 0 ? (
              <div
                style={{
                  position: 'absolute',
                  left: -8,
                  right: -8,
                  top: '50%',
                  height: 8,
                  marginTop: -4,
                  borderRadius: 4,
                  backgroundColor: palette.danger,
                  transformOrigin: 'left center',
                  transform: `scaleX(${strikeP.toFixed(4)}) rotate(-1.2deg)`,
                }}
              />
            ) : null}
          </div>
        </div>

        <div
          style={{
            width: '100%',
            maxWidth: 1520,
            minHeight: 240,
            backgroundColor: isDark ? '#16231C' : '#F2FBF5',
            border: `2.5px solid ${palette.success}`,
            borderRadius: 22,
            padding: '36px 48px',
            boxSizing: 'border-box',
            boxShadow: palette.shadow,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            opacity: afterCardPop,
            transform: `translateY(${((1 - afterCardPop) * 24).toFixed(2)}px)`,
          }}
        >
          <div
            style={{
              fontSize: 32,
              fontWeight: 800,
              color: palette.success,
            }}
          >
            {cfg.afterLabel}
          </div>
          <div
            style={{
              fontSize: 56,
              fontWeight: 900,
              lineHeight: 1.38,
              color: palette.ink,
            }}
          >
            <span>{visibleAfterText}</span>
            {showCaret ? (
              <span
                style={{
                  display: 'inline-block',
                  width: 6,
                  height: 52,
                  marginLeft: 6,
                  verticalAlign: 'middle',
                  borderRadius: 3,
                  backgroundColor: palette.success,
                  opacity: Math.floor(t / 6) % 2 === 0 ? 1 : 0.25,
                }}
              />
            ) : null}
          </div>
        </div>

        {cfg.verdictNote ? (
          <div
            style={{
              fontSize: 34,
              fontWeight: 700,
              color: palette.muted,
              textAlign: 'center',
              opacity: verdictPop,
              transform: `translateY(${((1 - verdictPop) * 14).toFixed(2)}px)`,
            }}
          >
            {cfg.verdictNote}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
}
