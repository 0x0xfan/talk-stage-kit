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
  durationInFrames: 150,
};

export type ProDemoTheme = 'paper' | 'darkroom';

export type PhoneStackItem = {
  src?: string;
  role: string;
  caption: string;
  fallbackPrice?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const DEFAULT_PHONES: PhoneStackItem[] = [
  { role: '买家端', caption: '前台标价 ¥19.9', fallbackPrice: '¥19.9' },
  { role: '卖家端', caption: '零售挂单 ¥2.9', fallbackPrice: '¥2.9' },
  { role: '货源端', caption: '渠道拿货 ¥0.42', fallbackPrice: '¥0.42' },
];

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
  phones: DEFAULT_PHONES,
  headline: '三端同屏对照，一眼看透中间价差',
  theme: 'paper' as ProDemoTheme,
  accentColor: '#C83E2B',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
  startFrame: 0,
};

export default function PhoneStackShowcase(props?: Partial<typeof CONFIG>) {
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
        ink: '#F8FAFC',
        accent: cfg.accentColor || '#FACC15',
        shadow: '0 26px 72px rgba(0, 0, 0, 0.54)',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 86% 76% at 50% 38%, #FAF9F4 0%, #EAE6DC 84%)',
        surface: '#FFFFFF',
        ink: '#18181B',
        accent: cfg.accentColor || '#C83E2B',
        shadow: '0 22px 60px rgba(24, 24, 27, 0.14)',
      };

  const safePhones = (cfg.phones.length ? cfg.phones : DEFAULT_PHONES).slice(0, 3);
  const count = Math.max(1, safePhones.length);
  const stepDur = total / count;

  const activeIdx = Math.min(count - 1, Math.floor(t / Math.max(1, stepDur)));
  const localInStep = t - activeIdx * stepDur;
  const focusEase = spring({
    frame: localInStep,
    fps,
    config: { damping: 17, stiffness: 140, mass: 0.9 },
  });

  const exitDur = Math.min(10, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  const phoneW = 340;
  const phoneH = 610;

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
          overflow: 'hidden',
        }}
      >
        {cfg.headline ? (
          <div
            style={{
              position: 'absolute',
              top: 40,
              left: 110,
              right: 110,
              textAlign: 'center',
              fontSize: 56,
              fontWeight: 900,
              color: palette.ink,
              letterSpacing: '-0.02em',
            }}
          >
            {cfg.headline}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: 52,
            paddingBottom: 112,
            perspective: 1600,
          }}
        >
          <div
            style={{
              position: 'relative',
              width: 1480,
              height: phoneH + 92,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {safePhones.map((phone, i) => {
              const rel = ((i - activeIdx + count + 1) % count) - 1;
              const isCenter = i === activeIdx;

              const slotX = rel * 470;
              const slotScale = isCenter ? 1.0 + 0.06 * focusEase : 0.86;
              const slotRotY = rel * -16;
              const slotY = isCenter ? -16 * focusEase : 22;
              const brightness = isCenter ? 1 : 0.68;
              const resolvedUrl = phone.src ? resolveMediaSrc(phone.src) : '';

              return (
                <div
                  key={`${phone.role}-${i}`}
                  style={{
                    position: 'absolute',
                    width: phoneW,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 16,
                    zIndex: isCenter ? 20 : 10,
                    filter: `brightness(${brightness.toFixed(3)})`,
                    transform: `translate3d(${slotX.toFixed(1)}px, ${slotY.toFixed(
                      1,
                    )}px, 0) rotateY(${slotRotY.toFixed(1)}deg) scale(${slotScale.toFixed(
                      4,
                    )})`,
                    backfaceVisibility: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: phoneW,
                      height: phoneH,
                      borderRadius: 42,
                      padding: 12,
                      boxSizing: 'border-box',
                      backgroundColor: '#171920',
                      border: isCenter
                        ? `3px solid ${palette.accent}`
                        : '2px solid rgba(255,255,255,0.16)',
                      boxShadow: isCenter
                        ? `0 30px 76px rgba(0, 0, 0, ${isDark ? '0.62' : '0.26'})`
                        : palette.shadow,
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <div
                      style={{
                        height: 44,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <div
                        style={{
                          padding: '4px 18px',
                          borderRadius: 999,
                          backgroundColor: isCenter
                            ? palette.accent
                            : 'rgba(255,255,255,0.12)',
                          color: isCenter
                            ? isDark
                              ? '#111827'
                              : '#FFFFFF'
                            : '#E4E4E7',
                          fontSize: 22,
                          fontWeight: 800,
                        }}
                      >
                        {phone.role}
                      </div>
                    </div>

                    <div
                      style={{
                        flex: 1,
                        minHeight: 0,
                        borderRadius: 28,
                        overflow: 'hidden',
                        backgroundColor: '#0E1015',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: 6,
                        boxSizing: 'border-box',
                      }}
                    >
                      {resolvedUrl ? (
                        <Img
                          src={resolvedUrl}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'contain',
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 18,
                            padding: 24,
                            boxSizing: 'border-box',
                            background:
                              'linear-gradient(160deg, #1E2432 0%, #11141C 100%)',
                          }}
                        >
                          <div
                            style={{
                              fontSize: 32,
                              fontWeight: 700,
                              color: '#CBD5E1',
                            }}
                          >
                            {phone.role}实测
                          </div>
                          <div
                            style={{
                              fontFamily: cfg.monoFontFamily,
                              fontSize: 64,
                              fontWeight: 900,
                              color: isCenter ? palette.accent : '#F8FAFC',
                            }}
                          >
                            {phone.fallbackPrice ?? '¥0.42'}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '10px 24px',
                      borderRadius: 12,
                      backgroundColor: isCenter ? palette.surface : 'transparent',
                      border: isCenter
                        ? `1.5px solid ${palette.accent}`
                        : '1px solid transparent',
                      color: palette.ink,
                      fontSize: 32,
                      fontWeight: 800,
                      whiteSpace: 'nowrap',
                      boxShadow: isCenter ? '0 10px 28px rgba(0,0,0,0.14)' : undefined,
                    }}
                  >
                    {phone.caption}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
