import React from 'react';
import {
  AbsoluteFill,
  Img,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
};

export type CubeFlipAxis = 'y' | 'x';

export type CubeFaceSpec = {
  heading: string;
  value?: string;
  detail?: string;
  imageSrc?: string;
  background?: string;
  textColor?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function resolveAssetSrc(src: string): string {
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
  title: '同一款爆单商品，翻到背面才知道谁在赚钱',
  front: {
    heading: '表面宣传的爆款售价',
    value: '¥19.9',
    detail: '前台看着薄利多销，看似只是交个朋友引流量',
  } as CubeFaceSpec,
  side: {
    heading: '源头后台真实结算底价',
    value: '¥1.80',
    detail: '叠加自动履约与后续升级包，单客净毛利翻 11 倍',
  } as CubeFaceSpec,
  flipStartFrame: 38,
  axis: 'y' as CubeFlipAxis,
  cubeWidth: 1080,
  cubeHeight: 560,
  accentColor: '#D9481E',
  background: '#EEF2F7',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function CubeFlip90(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 130 },
  });

  const flipProgress = spring({
    frame: Math.max(0, frame - cfg.flipStartFrame),
    fps,
    config: { damping: 16, stiffness: 105, mass: 1.05 },
  });

  const angle = flipProgress * 90;
  const midPullback = Math.sin(clamp01(flipProgress) * Math.PI) * 140;
  const halfDepth = cfg.axis === 'y' ? cfg.cubeWidth / 2 : cfg.cubeHeight / 2;

  const sidePop = spring({
    frame: Math.max(0, frame - (cfg.flipStartFrame + 16)),
    fps,
    config: { damping: 13, stiffness: 200 },
  });

  const renderFaceContent = (
    face: CubeFaceSpec,
    isRevealedSide: boolean,
    shadeOpacity: number,
  ) => {
    const faceBg = face.background ?? (isRevealedSide ? '#0F172A' : '#FFFFFF');
    const faceColor = face.textColor ?? (isRevealedSide ? '#F8FAFC' : '#18181B');
    const mutedColor = isRevealedSide ? '#94A3B8' : '#64748B';
    const hasImg = Boolean(face.imageSrc);

    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: faceBg,
          color: faceColor,
          borderRadius: 28,
          padding: hasImg ? '44px 52px' : '56px 72px',
          boxSizing: 'border-box',
          border: isRevealedSide
            ? `3px solid ${cfg.accentColor}`
            : '2px solid rgba(15, 23, 42, 0.10)',
          boxShadow: '0 32px 72px rgba(15, 23, 42, 0.22)',
          display: 'flex',
          flexDirection: hasImg ? 'row' : 'column',
          alignItems: 'center',
          justifyContent: hasImg ? 'space-between' : 'center',
          gap: hasImg ? 48 : 22,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: hasImg ? 'flex-start' : 'center',
            textAlign: hasImg ? 'left' : 'center',
            gap: 18,
          }}
        >
          <div
            style={{
              fontFamily: cfg.fontFamily,
              fontSize: hasImg ? 48 : 56,
              fontWeight: 900,
              lineHeight: 1.2,
              letterSpacing: '0.01em',
            }}
          >
            {face.heading}
          </div>

          {face.value ? (
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: hasImg ? 82 : 112,
                fontWeight: 900,
                lineHeight: 1.05,
                fontVariantNumeric: 'tabular-nums',
                color: isRevealedSide ? '#FACC15' : cfg.accentColor,
                transform: isRevealedSide ? `scale(${0.9 + sidePop * 0.1})` : undefined,
              }}
            >
              {face.value}
            </div>
          ) : null}

          {face.detail ? (
            <div
              style={{
                fontFamily: cfg.fontFamily,
                fontSize: 30,
                fontWeight: 600,
                lineHeight: 1.45,
                color: mutedColor,
                maxWidth: hasImg ? 480 : 820,
              }}
            >
              {face.detail}
            </div>
          ) : null}
        </div>

        {face.imageSrc ? (
          <div
            style={{
              width: Math.round(cfg.cubeWidth * 0.42),
              height: Math.round(cfg.cubeHeight * 0.78),
              borderRadius: 18,
              background: isRevealedSide ? 'rgba(255, 255, 255, 0.06)' : '#F8FAFC',
              padding: 12,
              boxSizing: 'border-box',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Img
              src={resolveAssetSrc(face.imageSrc)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
              }}
            />
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: '#000000',
            opacity: shadeOpacity,
            pointerEvents: 'none',
          }}
        />
      </div>
    );
  };

  const cubeTransform =
    cfg.axis === 'y'
      ? `translateZ(${-halfDepth - midPullback}px) rotateY(${-angle}deg)`
      : `translateZ(${-halfDepth - midPullback}px) rotateX(${angle}deg)`;

  const frontFaceTransform = `translateZ(${halfDepth}px)`;
  const sideFaceTransform =
    cfg.axis === 'y'
      ? `rotateY(90deg) translateZ(${halfDepth}px)`
      : `rotateX(-90deg) translateZ(${halfDepth}px)`;

  const frontShade = clamp01(flipProgress) * 0.36;
  const sideShade = (1 - clamp01(flipProgress)) * 0.36;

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
          background: cfg.background,
          overflow: 'hidden',
          fontFamily: cfg.fontFamily,
        }}
      >
        {cfg.title ? (
          <div
            style={{
              position: 'absolute',
              top: 84,
              left: 120,
              right: 120,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 54,
              fontWeight: 900,
              color: '#18181B',
              opacity: enterProgress,
              transform: `translateY(${(1 - enterProgress) * 18}px)`,
              zIndex: 20,
            }}
          >
            {cfg.title}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: cfg.title ? 56 : 0,
            paddingBottom: 60,
            perspective: '1900px',
          }}
        >
          <div
            style={{
              width: cfg.cubeWidth,
              height: cfg.cubeHeight,
              position: 'relative',
              transformStyle: 'preserve-3d',
              transform: `scale(${0.92 + enterProgress * 0.08}) ${cubeTransform}`,
              opacity: enterProgress,
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                transform: frontFaceTransform,
                backfaceVisibility: 'hidden',
              }}
            >
              {renderFaceContent(cfg.front, false, frontShade)}
            </div>

            <div
              style={{
                position: 'absolute',
                inset: 0,
                transform: sideFaceTransform,
                backfaceVisibility: 'hidden',
              }}
            >
              {renderFaceContent(cfg.side, true, sideShade)}
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
