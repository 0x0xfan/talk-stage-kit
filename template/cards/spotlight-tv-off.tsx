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
  durationInFrames: 135,
};

export type TactileTheme = 'darkroom' | 'paper';

const SYSTEM_SERIF =
  '"Noto Serif SC", "Songti SC", "Source Han Serif SC", serif';
const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

export const CONFIG = {
  quote: '真正值钱的从来不是信息本身，而是你能比别人先走一步。',
  subquote: '所有可复制的拆解结论，看懂只是起点，跑通才是分水岭',
  tvPowerOff: true,
  beamColor: '#FFFBEB',
  theme: 'darkroom' as TactileTheme,
  fontFamily: SYSTEM_SERIF,
  sansFontFamily: SYSTEM_SANS,
  startFrame: 0,
};

export default function SpotlightTvOff(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const uid = `spot-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const W = 1920;
  const H = 1080;
  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);

  const searchEnd = Math.round(fps * 0.45);
  const swingEnd = Math.round(fps * 0.95);

  let targetXFrac = 0.5;
  if (t < searchEnd) {
    targetXFrac = interpolate(t, [0, searchEnd], [0.16, 0.28], {
      ...CLAMP,
      easing: Easing.inOut(Easing.sin),
    });
  } else if (t < swingEnd) {
    targetXFrac = interpolate(t, [searchEnd, swingEnd], [0.28, 0.72], {
      ...CLAMP,
      easing: Easing.inOut(Easing.cubic),
    });
  } else {
    const land = spring({
      frame: t - swingEnd,
      fps,
      config: { damping: 12, stiffness: 125, mass: 0.82 },
    });
    targetXFrac = 0.72 + (0.5 - 0.72) * land;
  }

  const beamOn = interpolate(t, [0, Math.round(fps * 0.2)], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.quad),
  });
  const coverage = Math.max(0, 1 - Math.abs(targetXFrac - 0.5) / 0.32);
  const lit = Math.max(
    0.14,
    0.14 + 0.86 * Easing.inOut(Easing.quad)(coverage) * beamOn,
  );

  const tx = targetXFrac * W;
  const apexX = W / 2;
  const apexY = -H * 0.12;
  const floorY = H * 0.84;
  const spread = W * 0.26;
  const apexHalf = W * 0.014;

  const tvDur = Math.min(20, Math.max(14, Math.round(fps * 0.6)));
  const tvStart = Math.max(swingEnd + 15, total - tvDur);
  const tvP = cfg.tvPowerOff ? clamp01((t - tvStart) / tvDur) : 0;

  const collapse = clamp01(tvP / 0.55);
  const pinch = clamp01((tvP - 0.55) / 0.28);
  const decay = clamp01((tvP - 0.83) / 0.17);

  const scaleY = tvP > 0 ? Math.max(0.004, Math.pow(0.005, collapse)) : 1;
  const scaleX = tvP > 0 ? Math.max(0.006, Math.pow(0.006, pinch)) : 1;
  const sceneOpacity = tvP > 0 ? Math.pow(1 - decay, 2.2) : 1;
  const phosphorLineOpacity =
    tvP > 0
      ? interpolate(collapse, [0.35, 0.9], [0, 1], CLAMP) * (1 - decay)
      : 0;
  const centerDotOpacity =
    tvP > 0
      ? interpolate(pinch, [0.2, 0.85], [0, 1], CLAMP) * Math.pow(1 - decay, 1.8)
      : 0;

  const stageBg = cfg.theme === 'paper' ? '#171614' : '#090A0E';

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000', overflow: 'hidden' }}>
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
          backgroundColor: '#000000',
          overflow: 'hidden',
        }}
      >
        <AbsoluteFill
          style={{
            backgroundColor: stageBg,
            opacity: sceneOpacity,
            transform: `scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`,
            transformOrigin: '50% 50%',
          }}
        >
          <svg
            width={W}
            height={H}
            viewBox={`0 0 ${W} ${H}`}
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          >
            <defs>
              <linearGradient id={`${uid}-cone`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={cfg.beamColor} stopOpacity={0.34 * beamOn} />
                <stop offset="68%" stopColor={cfg.beamColor} stopOpacity={0.14 * beamOn} />
                <stop offset="100%" stopColor={cfg.beamColor} stopOpacity={0} />
              </linearGradient>
              <radialGradient id={`${uid}-pool`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={cfg.beamColor} stopOpacity={0.28 * beamOn} />
                <stop offset="100%" stopColor={cfg.beamColor} stopOpacity={0} />
              </radialGradient>
              <filter id={`${uid}-blur`} x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="24" />
              </filter>
            </defs>
            <polygon
              points={`${apexX - apexHalf},${apexY} ${apexX + apexHalf},${apexY} ${
                tx + spread
              },${floorY} ${tx - spread},${floorY}`}
              fill={`url(#${uid}-cone)`}
              filter={`url(#${uid}-blur)`}
            />
            <ellipse
              cx={tx}
              cy={floorY}
              rx={spread * 0.92}
              ry={H * 0.08}
              fill={`url(#${uid}-pool)`}
              filter={`url(#${uid}-blur)`}
            />
          </svg>

          <AbsoluteFill
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 200px 90px',
              boxSizing: 'border-box',
              gap: 28,
              opacity: lit,
              filter: `brightness(${(0.55 + 0.65 * lit).toFixed(3)})`,
            }}
          >
            <div
              style={{
                fontFamily: cfg.fontFamily,
                fontSize: 72,
                fontWeight: 800,
                lineHeight: 1.32,
                textAlign: 'center',
                color: '#FAF9F5',
                letterSpacing: '0.02em',
                textShadow: `0 0 42px ${cfg.beamColor}44`,
              }}
            >
              {cfg.quote}
            </div>
            {cfg.subquote ? (
              <div
                style={{
                  fontFamily: cfg.sansFontFamily,
                  fontSize: 30,
                  fontWeight: 500,
                  color: 'rgba(250, 249, 245, 0.72)',
                  textAlign: 'center',
                }}
              >
                {cfg.subquote}
              </div>
            ) : null}
          </AbsoluteFill>
        </AbsoluteFill>

        {phosphorLineOpacity > 0.005 ? (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: `${(scaleX * 100).toFixed(3)}%`,
              height: 4,
              transform: 'translate(-50%, -50%)',
              backgroundColor: '#EAF6FF',
              boxShadow: '0 0 22px #BFDBFE, 0 0 56px #93C5FD',
              opacity: phosphorLineOpacity,
            }}
          />
        ) : null}

        {centerDotOpacity > 0.005 ? (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: 32,
              height: 32,
              borderRadius: '50%',
              transform: 'translate(-50%, -50%)',
              background:
                'radial-gradient(circle, #FFFFFF 0%, #BAE6FD 45%, transparent 75%)',
              boxShadow: '0 0 36px #BAE6FD',
              opacity: centerDotOpacity,
            }}
          />
        ) : null}
      </div>
    </AbsoluteFill>
  );
}
