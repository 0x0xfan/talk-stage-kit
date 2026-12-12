import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  Audio,
  Sequence,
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

  muted: false,
  sfxVolume: 0.6,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  scan_laser: 'data:audio/mpeg;base64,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',
  coin_cash: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  scan_laser: 0.52,
  coin_cash: 0.48,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'scan_laser', frame: 20, vol: 0.56 }, // X 光透视扫描束启动穿透表层报价
  { name: 'coin_cash', frame: 98, vol: 0.58 }, // 底层真实拿货底价完全显露
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.6, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (volume <= 0 || CARD_SFX_CUES.length === 0) return null;
  return (
    <>
      {CARD_SFX_CUES.map((c, idx) => {
        const src = overrides?.[c.name] ?? CARD_SFX_URIS[c.name];
        if (!src) return null;
        const durFrames = Math.min(
          Math.max(4, Math.ceil(((CARD_SFX_DURATIONS[c.name] ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        );
        return (
          <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={durFrames} layout="none">
            <Audio src={src} volume={Math.max(0, Math.min(1, c.vol * volume))} playbackRate={c.rate ?? 1} />
          </Sequence>
        );
      })}
    </>
  );
};
// === END SFX ENGINE ===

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
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
