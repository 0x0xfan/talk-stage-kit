import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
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

export type TactileTheme = 'darkroom' | 'paper';
export type ScanDirection = 'horizontal' | 'vertical';

export type XRayLayerContent = {
  label: string;
  price: string;
  note?: string;
  src?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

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
  surface: {
    label: '前台标价',
    price: '¥199',
    note: '包装成“官方年度特惠尊享包”，单次买断看似省心',
  } as XRayLayerContent,
  xray: {
    label: '源头拿货底价',
    price: '¥14.8',
    note: '真实成本不到一折，差价全花在信息差与话术包装上',
  } as XRayLayerContent,
  direction: 'horizontal' as ScanDirection,
  theme: 'darkroom' as TactileTheme,
  accentColor: '#38BDF8',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
  startFrame: 0,
};

export default function XRayScanReveal(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);

  const isDark = cfg.theme === 'darkroom';
  const palette = isDark
    ? {
        bgGradient:
          'radial-gradient(ellipse 82% 70% at 50% 42%, #1C202A 0%, #0A0C10 80%)',
        surfaceBorder: 'rgba(255, 255, 255, 0.12)',
        ink: '#F5F5F7',
        muted: 'rgba(245, 245, 247, 0.66)',
        accent: cfg.accentColor || '#38BDF8',
        shadow: '0 26px 70px rgba(0, 0, 0, 0.52)',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 85% 75% at 50% 38%, #FAF9F4 0%, #E9E5DB 84%)',
        surfaceBorder: 'rgba(24, 24, 27, 0.10)',
        ink: '#18181B',
        muted: '#52525B',
        accent: cfg.accentColor || '#38BDF8',
        shadow: '0 22px 60px rgba(24, 24, 27, 0.14)',
      };

  const scanP = interpolate(t, [total * 0.14, total * 0.78], [0, 1], {
    ...CLAMP,
    easing: Easing.inOut(Easing.cubic),
  });
  const pct = scanP * 100;
  const beamVisible = scanP > 0.005 && scanP < 0.995;
  const isHoriz = cfg.direction === 'horizontal';

  const xrayClip = isHoriz
    ? `inset(0 ${(100 - pct).toFixed(3)}% 0 0)`
    : `inset(0 0 ${(100 - pct).toFixed(3)}% 0)`;

  const exitDur = Math.min(12, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  const renderCard = (layer: XRayLayerContent, isXray: boolean) => {
    const bg = isXray ? '#070B12' : isDark ? '#1B1F29' : '#FFFFFF';
    const textPrimary = isXray ? '#F8FAFC' : palette.ink;
    const textMuted = isXray ? 'rgba(186, 230, 253, 0.76)' : palette.muted;
    const priceColor = isXray ? palette.accent : palette.ink;

    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: bg,
          backgroundImage: isXray
            ? 'linear-gradient(rgba(56,189,248,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.08) 1px, transparent 1px)'
            : undefined,
          backgroundSize: isXray ? '42px 42px' : undefined,
          display: 'flex',
          flexDirection: layer.src ? 'row' : 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: layer.src ? 68 : 24,
          padding: '56px 72px',
          boxSizing: 'border-box',
        }}
      >
        {layer.src ? (
          <div
            style={{
              width: 380,
              height: 540,
              borderRadius: 16,
              overflow: 'hidden',
              backgroundColor: isXray ? 'rgba(15, 23, 42, 0.9)' : '#12141A',
              border: isXray
                ? `1.5px solid ${palette.accent}`
                : `1px solid ${palette.surfaceBorder}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Img
              src={resolveMediaSrc(layer.src)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                filter: isXray ? 'contrast(1.12) saturate(0.85)' : undefined,
              }}
            />
          </div>
        ) : null}

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: layer.src ? 'flex-start' : 'center',
            textAlign: layer.src ? 'left' : 'center',
            gap: 20,
          }}
        >
          <div
            style={{
              padding: '8px 22px',
              borderRadius: 999,
              backgroundColor: isXray
                ? 'rgba(56, 189, 248, 0.16)'
                : isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'rgba(24, 24, 27, 0.07)',
              border: isXray ? `1px solid ${palette.accent}` : 'none',
              color: isXray ? palette.accent : textMuted,
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            {layer.label}
          </div>

          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: layer.src ? 116 : 148,
              fontWeight: 900,
              letterSpacing: '-0.03em',
              color: priceColor,
              lineHeight: 1.05,
              textShadow: isXray ? `0 0 36px ${palette.accent}55` : undefined,
            }}
          >
            {layer.price}
          </div>

          {layer.note ? (
            <div
              style={{
                fontSize: 34,
                fontWeight: 600,
                color: textPrimary,
                opacity: 0.9,
                maxWidth: 740,
                lineHeight: 1.4,
              }}
            >
              {layer.note}
            </div>
          ) : null}
        </div>
      </div>
    );
  };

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
          alignItems: 'center',
          justifyContent: 'center',
          padding: '74px 160px 156px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            borderRadius: 26,
            overflow: 'hidden',
            border: `1.5px solid ${palette.surfaceBorder}`,
            boxShadow: palette.shadow,
          }}
        >
          <AbsoluteFill>{renderCard(cfg.surface, false)}</AbsoluteFill>
          <AbsoluteFill style={{ clipPath: xrayClip }}>
            {renderCard(cfg.xray, true)}
          </AbsoluteFill>

          {beamVisible ? (
            isHoriz ? (
              <>
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `${pct.toFixed(3)}%`,
                    width: 140,
                    marginLeft: -140,
                    background: `linear-gradient(90deg, transparent 0%, ${palette.accent}33 78%, ${palette.accent}77 100%)`,
                    pointerEvents: 'none',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `${pct.toFixed(3)}%`,
                    width: 4,
                    marginLeft: -2,
                    backgroundColor: '#FFFFFF',
                    boxShadow: `0 0 18px ${palette.accent}, 0 0 42px ${palette.accent}`,
                  }}
                />
              </>
            ) : (
              <>
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: `${pct.toFixed(3)}%`,
                    height: 120,
                    marginTop: -120,
                    background: `linear-gradient(180deg, transparent 0%, ${palette.accent}33 78%, ${palette.accent}77 100%)`,
                    pointerEvents: 'none',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: `${pct.toFixed(3)}%`,
                    height: 4,
                    marginTop: -2,
                    backgroundColor: '#FFFFFF',
                    boxShadow: `0 0 18px ${palette.accent}, 0 0 42px ${palette.accent}`,
                  }}
                />
              </>
            )
          ) : null}
        </div>
      </div>
    </AbsoluteFill>
  );
}
