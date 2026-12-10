import React, { useId } from 'react';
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
  durationInFrames: 120,
};

export type FlyThroughLayer = {
  text: string;
  subtext?: string;
  accent?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const DEFAULT_LAYERS: FlyThroughLayer[] = [
  { text: '先用低价钩子' },
  { text: '筛选出精准需求' },
  { text: '再交高毛利交付' },
  {
    text: '闭环才是护城河',
    subtext: '单次差价赚快钱，复购链路才撑起长期稳定现金流',
    accent: true,
  },
];

export const CONFIG = {
  layers: DEFAULT_LAYERS,
  layerSpacingZ: 960,
  stepDurationFrames: 26,
  startFrame: 4,
  accentColor: '#D9481E',
  background: '#0B1120',
  fontFamily: SYSTEM_SANS,
};

export default function FlyThroughWords(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);
  const uid = useId().replace(/:/g, '');

  const safeLayers = (cfg.layers.length ? cfg.layers : DEFAULT_LAYERS).slice(0, 5);
  const count = safeLayers.length;

  const finalZ = (count - 1) * cfg.layerSpacingZ;
  const totalFlyDuration = Math.max(18, (count - 1) * cfg.stepDurationFrames);

  const flyProgress = interpolate(
    frame,
    [cfg.startFrame, cfg.startFrame + totalFlyDuration],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.28, 0.05, 0.22, 1),
    },
  );

  const entryZ = interpolate(
    frame,
    [0, Math.max(1, cfg.startFrame)],
    [-260, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const cameraZ = entryZ + flyProgress * finalZ;

  const finalSettle = spring({
    frame: Math.max(0, frame - (cfg.startFrame + totalFlyDuration - 8)),
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  const tunnelRings = [0, 1, 2, 3, 4];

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
        <svg
          width={1920}
          height={1080}
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={`fly-glow-${uid}`} cx="50%" cy="48%" r="55%">
              <stop offset="0%" stopColor={cfg.accentColor} stopOpacity="0.20" />
              <stop offset="55%" stopColor="#1E293B" stopOpacity="0.12" />
              <stop offset="100%" stopColor={cfg.background} stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width={1920} height={1080} fill={`url(#fly-glow-${uid})`} />
        </svg>

        <div
          style={{
            position: 'absolute',
            inset: 0,
            perspective: '920px',
            perspectiveOrigin: '50% 48%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              position: 'relative',
              width: 1920,
              height: 1080,
              transformStyle: 'preserve-3d',
            }}
          >
            {tunnelRings.map((ringIdx) => {
              const ringZ = -ringIdx * cfg.layerSpacingZ + cameraZ;
              const ringOpacity = interpolate(
                ringZ,
                [-cfg.layerSpacingZ * 2.5, -200, 120, 520],
                [0, 0.14, 0.18, 0],
                { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
              );
              if (ringOpacity <= 0.005) {
                return null;
              }
              return (
                <div
                  key={`ring-${ringIdx}`}
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: '48%',
                    width: 1320,
                    height: 700,
                    marginLeft: -660,
                    marginTop: -350,
                    border: '1px solid rgba(248, 250, 252, 0.25)',
                    borderRadius: 24,
                    opacity: ringOpacity,
                    transform: `translateZ(${ringZ}px)`,
                    pointerEvents: 'none',
                  }}
                />
              );
            })}

            {safeLayers.map((layer, idx) => {
              const isLast = idx === count - 1;
              const layerBaseZ = -idx * cfg.layerSpacingZ;
              const relativeZ = layerBaseZ + cameraZ;

              const opacity = isLast
                ? interpolate(
                    relativeZ,
                    [-cfg.layerSpacingZ * 1.8, -420, 0],
                    [0, 0.45, 1],
                    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
                  )
                : interpolate(
                    relativeZ,
                    [-cfg.layerSpacingZ * 1.6, -260, 40, 420],
                    [0, 0.72, 1, 0],
                    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
                  );

              if (opacity <= 0.01) {
                return null;
              }

              const blurPx =
                relativeZ > 110
                  ? interpolate(relativeZ, [110, 420], [0, 14], {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    })
                  : relativeZ < -320
                    ? interpolate(relativeZ, [-cfg.layerSpacingZ * 1.6, -320], [8, 0], {
                        extrapolateLeft: 'clamp',
                        extrapolateRight: 'clamp',
                      })
                    : 0;

              const offsetX = isLast ? 0 : idx % 2 === 0 ? -48 : 48;
              const offsetY = isLast ? -16 : idx % 2 === 0 ? -24 : 20;
              const textColor = layer.accent || isLast ? '#FACC15' : '#F8FAFC';

              return (
                <div
                  key={`fly-word-${idx}`}
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: '48%',
                    transform: `translate(-50%, -50%) translate3d(${offsetX}px, ${offsetY}px, ${relativeZ}px)`,
                    opacity,
                    filter: blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : 'none',
                    textAlign: 'center',
                    whiteSpace: 'nowrap',
                    pointerEvents: 'none',
                  }}
                >
                  <div
                    style={{
                      fontFamily: cfg.fontFamily,
                      fontSize: isLast ? 132 : 116,
                      fontWeight: 900,
                      color: textColor,
                      letterSpacing: '0.04em',
                      lineHeight: 1.1,
                      textShadow:
                        layer.accent || isLast
                          ? `0 12px 48px ${cfg.accentColor}66`
                          : '0 10px 36px rgba(0, 0, 0, 0.45)',
                    }}
                  >
                    {layer.text}
                  </div>

                  {layer.subtext ? (
                    <div
                      style={{
                        marginTop: 26,
                        fontFamily: cfg.fontFamily,
                        fontSize: 36,
                        fontWeight: 600,
                        color: '#F8FAFC',
                        opacity: isLast ? finalSettle : 0.85,
                        transform: isLast
                          ? `translateY(${(1 - finalSettle) * 18}px)`
                          : undefined,
                        letterSpacing: '0.03em',
                      }}
                    >
                      {layer.subtext}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
