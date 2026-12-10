import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  OffthreadVideo,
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

export type ProDemoTheme = 'darkroom' | 'paper';

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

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

const isVideoAsset = (src: string): boolean =>
  /\.(mp4|webm|mov|m4v)(?:[?#]|$)/i.test(src);

export const CONFIG = {
  src: '',
  headline: '实操定位：直接锁定源头低价入口',
  zoom: 2.2,
  focusX: 0.62,
  focusY: 0.44,
  clickAtFrame: undefined as number | undefined,
  clickLabel: '底价直通 · ¥0.42',
  trimBefore: 0,
  theme: 'darkroom' as ProDemoTheme,
  accentColor: '#FACC15',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
  startFrame: 0,
};

export default function ScreenZoomCursor(props?: Partial<typeof CONFIG>) {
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
        surfaceBorder: 'rgba(255, 255, 255, 0.13)',
        ink: '#F8FAFC',
        accent: cfg.accentColor || '#FACC15',
        shadow: '0 26px 72px rgba(0, 0, 0, 0.54)',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 86% 76% at 50% 38%, #FAF9F4 0%, #EAE6DC 84%)',
        surfaceBorder: 'rgba(24, 24, 27, 0.11)',
        ink: '#18181B',
        accent: cfg.accentColor || '#C83E2B',
        shadow: '0 22px 60px rgba(24, 24, 27, 0.14)',
      };

  const resolvedSrc = cfg.src ? resolveMediaSrc(cfg.src) : '';
  const isVideo = resolvedSrc ? isVideoAsset(resolvedSrc) : false;

  const zoomStart = Math.round(total * 0.16);
  const zoomEnd = Math.round(total * 0.46);
  const pullStart = Math.round(total * 0.82);
  const pullEnd = Math.round(total * 0.94);
  const clickAt = cfg.clickAtFrame ?? Math.round(total * 0.52);

  const pushIn = interpolate(t, [zoomStart, zoomEnd], [0, 1], {
    ...CLAMP,
    easing: Easing.inOut(Easing.cubic),
  });
  const pullOut = interpolate(t, [pullStart, pullEnd], [0, 1], {
    ...CLAMP,
    easing: Easing.inOut(Easing.cubic),
  });
  const zoomFactor = clamp01(pushIn - pullOut * 0.35);
  const currentZoom = 1 + (cfg.zoom - 1) * zoomFactor;

  const rawTx = (0.5 - cfg.focusX) * 100 * (currentZoom - 1);
  const rawTy = (0.5 - cfg.focusY) * 100 * (currentZoom - 1);
  const maxShift = ((currentZoom - 1) / 2) * 100;
  const txPct = Math.max(-maxShift, Math.min(maxShift, rawTx));
  const tyPct = Math.max(-maxShift, Math.min(maxShift, rawTy));

  const cursorP = interpolate(t, [Math.round(total * 0.1), clickAt - 4], [0, 1], {
    ...CLAMP,
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const cursorX = 0.24 + (cfg.focusX - 0.24) * cursorP;
  const cursorY = 0.74 + (cfg.focusY - 0.74) * cursorP;

  const clickLocal = t - clickAt;
  const pressScale =
    clickLocal >= 0 && clickLocal <= 10
      ? 1 - Math.sin((clickLocal / 10) * Math.PI) * 0.18
      : 1;
  const rippleP = interpolate(clickLocal, [0, Math.round(fps * 0.65)], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });
  const badgePop = spring({
    frame: Math.max(0, clickLocal - 2),
    fps,
    config: { damping: 16, stiffness: 185, mass: 0.8 },
  });

  const exitDur = Math.min(10, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  const renderFallbackMock = () => (
    <div
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: '#111520',
        padding: '44px 56px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: 28,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255,255,255,0.12)',
          paddingBottom: 22,
        }}
      >
        <div style={{ fontSize: 34, fontWeight: 800, color: '#F8FAFC' }}>
          渠道货源比价面板
        </div>
        <div style={{ fontSize: 32, fontWeight: 600, color: '#94A3B8' }}>
          实时结算口径
        </div>
      </div>
      {[
        { name: '常规零售直充周卡', price: '¥5.80', tag: '公开价' },
        { name: '源头渠道批量周卡', price: '¥0.42', tag: '核心底价', hot: true },
        { name: '散户拼单月卡通道', price: '¥3.60', tag: '二道加价' },
      ].map((row) => (
        <div
          key={row.name}
          style={{
            flex: 1,
            borderRadius: 16,
            padding: '0 36px',
            backgroundColor: row.hot
              ? 'rgba(250, 204, 21, 0.12)'
              : 'rgba(255, 255, 255, 0.04)',
            border: row.hot
              ? `2px solid ${palette.accent}`
              : '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ fontSize: 36, fontWeight: 700, color: '#F8FAFC' }}>
            {row.name}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
            <div style={{ fontSize: 32, fontWeight: 600, color: '#CBD5E1' }}>
              {row.tag}
            </div>
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 44,
                fontWeight: 900,
                color: row.hot ? palette.accent : '#E2E8F0',
              }}
            >
              {row.price}
            </div>
          </div>
        </div>
      ))}
    </div>
  );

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
              fontSize: 54,
              fontWeight: 900,
              color: palette.ink,
              letterSpacing: '-0.02em',
              lineHeight: 1.18,
            }}
          >
            {cfg.headline}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            left: 110,
            right: 110,
            top: cfg.headline ? 126 : 64,
            bottom: 146,
            borderRadius: 24,
            overflow: 'hidden',
            border: `1.5px solid ${palette.surfaceBorder}`,
            boxShadow: palette.shadow,
            backgroundColor: '#0E1118',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              transform: `translate3d(${txPct.toFixed(3)}%, ${tyPct.toFixed(
                3,
              )}%, 0) scale(${currentZoom.toFixed(4)})`,
              transformOrigin: '50% 50%',
            }}
          >
            {resolvedSrc ? (
              <>
                <AbsoluteFill
                  style={{
                    transform: 'scale(1.22)',
                    filter: 'blur(28px) brightness(0.45) saturate(0.85)',
                  }}
                >
                  {isVideo ? (
                    <OffthreadVideo
                      src={resolvedSrc}
                      muted
                      trimBefore={cfg.trimBefore}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <Img
                      src={resolvedSrc}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  )}
                </AbsoluteFill>
                <AbsoluteFill
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 12,
                    boxSizing: 'border-box',
                  }}
                >
                  {isVideo ? (
                    <OffthreadVideo
                      src={resolvedSrc}
                      muted
                      trimBefore={cfg.trimBefore}
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  ) : (
                    <Img
                      src={resolvedSrc}
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  )}
                </AbsoluteFill>
              </>
            ) : (
              renderFallbackMock()
            )}

            {clickLocal >= 0 && rippleP < 1 ? (
              <>
                <div
                  style={{
                    position: 'absolute',
                    left: `${(cfg.focusX * 100).toFixed(2)}%`,
                    top: `${(cfg.focusY * 100).toFixed(2)}%`,
                    width: 24 + rippleP * 120,
                    height: 24 + rippleP * 120,
                    marginLeft: -(12 + rippleP * 60),
                    marginTop: -(12 + rippleP * 60),
                    borderRadius: '50%',
                    border: `3px solid ${palette.accent}`,
                    opacity: 1 - rippleP,
                    pointerEvents: 'none',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: `${(cfg.focusX * 100).toFixed(2)}%`,
                    top: `${(cfg.focusY * 100).toFixed(2)}%`,
                    width: 14 + rippleP * 68,
                    height: 14 + rippleP * 68,
                    marginLeft: -(7 + rippleP * 34),
                    marginTop: -(7 + rippleP * 34),
                    borderRadius: '50%',
                    backgroundColor: `${palette.accent}33`,
                    opacity: (1 - rippleP) * 0.9,
                    pointerEvents: 'none',
                  }}
                />
              </>
            ) : null}

            <div
              style={{
                position: 'absolute',
                left: `${(cursorX * 100).toFixed(2)}%`,
                top: `${(cursorY * 100).toFixed(2)}%`,
                transform: `scale(${(pressScale / Math.sqrt(currentZoom)).toFixed(4)})`,
                transformOrigin: '4px 4px',
                filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.45))',
                pointerEvents: 'none',
              }}
            >
              <svg width={44} height={44} viewBox="0 0 36 36" fill="none">
                <path
                  d="M6 4 L6 28 L13 22 L18 32 L22 30 L17 20 L26 20 Z"
                  fill="#FFFFFF"
                  stroke="#111827"
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>

          {cfg.clickLabel && clickLocal >= 2 ? (
            <div
              style={{
                position: 'absolute',
                right: 34,
                bottom: 30,
                padding: '14px 28px',
                borderRadius: 14,
                backgroundColor: 'rgba(12, 14, 20, 0.90)',
                border: `2px solid ${palette.accent}`,
                color: palette.accent,
                fontSize: 34,
                fontWeight: 800,
                boxShadow: '0 14px 36px rgba(0, 0, 0, 0.42)',
                opacity: badgePop,
                transform: `translateY(${((1 - badgePop) * 18).toFixed(
                  2,
                )}px) scale(${(0.92 + 0.08 * badgePop).toFixed(4)})`,
              }}
            >
              {cfg.clickLabel}
            </div>
          ) : null}
        </div>
      </div>
    </AbsoluteFill>
  );
}
