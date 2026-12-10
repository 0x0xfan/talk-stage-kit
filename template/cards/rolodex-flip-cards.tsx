import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 150,
};

export type TactileTheme = 'paper' | 'darkroom';

export type RolodexCardItem = {
  text: string;
  subtext?: string;
  accent?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const DEFAULT_ITEMS: RolodexCardItem[] = [
  { text: '别一上来就拼最低价', subtext: '没有复购承接的纯低价只会把利润卷干' },
  { text: '先看真实履约周转率', subtext: '跑通单客闭环，比盲目冲曝光更重要' },
  { text: '绝不碰无授权灰产账密', subtext: '守住平台合规底线，才能长期复利滚雪球', accent: true },
];

export const CONFIG = {
  items: DEFAULT_ITEMS,
  headline: '实操必须守住的三条核心底线',
  theme: 'paper' as TactileTheme,
  accentColor: '#C83E2B',
  fontFamily: SYSTEM_SANS,
  startFrame: 0,
};

export default function RolodexFlipCards(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);

  const isDark = cfg.theme === 'darkroom';
  const palette = isDark
    ? {
        bg: '#0D0F14',
        bgGradient:
          'radial-gradient(ellipse 82% 70% at 50% 42%, #1C202A 0%, #0A0C10 80%)',
        surface: '#171A22',
        surfaceBorder: 'rgba(255, 255, 255, 0.12)',
        ink: '#F5F5F7',
        muted: 'rgba(245, 245, 247, 0.66)',
        accent: cfg.accentColor || '#FACC15',
        shadow: '0 26px 70px rgba(0, 0, 0, 0.52)',
      }
    : {
        bg: '#F3F1EB',
        bgGradient:
          'radial-gradient(ellipse 85% 75% at 50% 38%, #FAF9F4 0%, #E9E5DB 84%)',
        surface: '#FFFFFF',
        surfaceBorder: 'rgba(24, 24, 27, 0.10)',
        ink: '#18181B',
        muted: '#52525B',
        accent: cfg.accentColor || '#C83E2B',
        shadow: '0 22px 60px rgba(24, 24, 27, 0.14)',
      };

  const safeItems = (cfg.items.length ? cfg.items : DEFAULT_ITEMS).slice(0, 5);
  const count = Math.max(1, safeItems.length);
  const flipDur = Math.max(10, Math.round(fps * 0.36));
  const exitDur = Math.min(12, Math.round(total * 0.08));
  const usable = Math.max(1, total - exitDur);
  const interval = usable / count;

  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  const cardW = 1280;
  const cardH = 420;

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
          gap: 44,
          paddingBottom: 96,
          boxSizing: 'border-box',
        }}
      >
        {cfg.headline ? (
          <div
            style={{
              fontSize: 42,
              fontWeight: 800,
              color: palette.muted,
              letterSpacing: '-0.01em',
            }}
          >
            {cfg.headline}
          </div>
        ) : null}

        <div
          style={{
            position: 'relative',
            width: cardW,
            height: cardH,
            perspective: 1400,
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 22,
              right: 22,
              top: -14,
              bottom: 14,
              borderRadius: 24,
              backgroundColor: palette.surface,
              border: `1px solid ${palette.surfaceBorder}`,
              opacity: 0.48,
            }}
          />

          {safeItems.map((item, i) => {
            const flipInStart = i * interval;
            const flipOutStart = (i + 1) * interval;

            let rotX = 0;
            let y = 0;
            let opacity = 1;

            if (i > 0) {
              const pIn = interpolate(t, [flipInStart, flipInStart + flipDur], [0, 1], {
                ...CLAMP,
                easing: Easing.out(Easing.cubic),
              });
              rotX = (1 - pIn) * -86;
              y = (1 - pIn) * 34;
              opacity = pIn;
            }
            if (i < count - 1) {
              const pOut = interpolate(
                t,
                [flipOutStart - flipDur * 0.45, flipOutStart + flipDur * 0.55],
                [0, 1],
                { ...CLAMP, easing: Easing.in(Easing.cubic) },
              );
              rotX += pOut * 86;
              y -= pOut * 34;
              opacity *= 1 - pOut;
            }

            if (opacity <= 0.005) return null;

            return (
              <div
                key={`${i}-${item.text}`}
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 24,
                  backgroundColor: palette.surface,
                  border: item.accent
                    ? `2.5px solid ${palette.accent}`
                    : `1.5px solid ${palette.surfaceBorder}`,
                  boxShadow: palette.shadow,
                  padding: '48px 76px',
                  boxSizing: 'border-box',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  gap: 20,
                  opacity,
                  transform: `translateY(${y.toFixed(2)}px) rotateX(${rotX.toFixed(2)}deg)`,
                  transformOrigin: '50% 50%',
                  backfaceVisibility: 'hidden',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: '50%',
                    height: 1,
                    backgroundColor: palette.surfaceBorder,
                    opacity: 0.7,
                    pointerEvents: 'none',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: -10,
                    top: '50%',
                    width: 20,
                    height: 36,
                    marginTop: -18,
                    borderRadius: 10,
                    backgroundColor: palette.bg,
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    right: -10,
                    top: '50%',
                    width: 20,
                    height: 36,
                    marginTop: -18,
                    borderRadius: 10,
                    backgroundColor: palette.bg,
                  }}
                />

                <div
                  style={{
                    fontSize: 58,
                    fontWeight: 900,
                    lineHeight: 1.24,
                    color: item.accent ? palette.accent : palette.ink,
                  }}
                >
                  {item.text}
                </div>
                {item.subtext ? (
                  <div
                    style={{
                      fontSize: 30,
                      fontWeight: 500,
                      color: palette.muted,
                      lineHeight: 1.45,
                    }}
                  >
                    {item.subtext}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
}
