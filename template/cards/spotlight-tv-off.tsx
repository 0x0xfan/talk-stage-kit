import React, { useId } from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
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

  muted: false,
  sfxVolume: 0.64,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  radar_ping: 'data:audio/mpeg;base64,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',
  tv_poweroff: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAPAAAJ5QAiIiIiIiIyMjIyMjIyQUFBQUFBUVFRUVFRUWFhYWFhYWFxcXFxcXGBgYGBgYGBkZGRkZGRkaCgoKCgoLCwsLCwsLDAwMDAwMDA0NDQ0NDQ4ODg4ODg4PDw8PDw8PD///////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAM8AAAAAAAACeV98aItAAAAAAD/+zDEAAAHGLc3FAMAARuOcL8GkAIAADQA///7e///fMJrMIIHgMBpvvsmAwGFsAwvYj3cEyetEf+73tER4j/tGOYGC74glw+XP8H/8EHB4CIiIiIdTQrrLLbbcMADL4bn6rOmgqL26WaYcb6Axcr9kb/gofh6t1mUrDb+j2SIDBTvTESjQSF0pviJR5HTfkesV/8tYgzu3suXIEn/+zLEA4AIGE1n/JYAARaIrX6Y8AApwD+CxKCAiJQwMhp5IQGFJCVmhScUWMxr/l4TgmZE0ow8ytaKGChBIXYB1IS1r1UMa9dFt+Uk7vxR879zKZQAJLlAnbHMC15ST8FlyKrrGwd50r29VqdLFW3GXjKmVVpzoVWXSggwVcasY4eulDGVrpntNlyqUtuGKQlrXqUhFaqqmoiEIwEi//syxAQACJh7cfiWgAENhqz/kvAFNCBRmBQAAAFHsEaLSGLZGhViAxYDESIdoGCcHC5kJ2qOY+gasxkiiq2pBVaKKkv/NohO8PyoiCoK/xEepe+zKliAAAUxAPVNi4YMh+RfDK6M4pjepX7VFKI2WTBk8RXmeIj5vtn4+Bt9udHwNCI+DgDM8RRZfn//////4Zvge6OqFttsIFVVBv/7MsQDgAgUj3uAmQp5EImwcDyI32iYUSZzRx+DamGB8o7r/OZSYJHQdkqjVtytM21ytW3F9LlXGOBYTykVxxLrudGoeDZ/myK2mcdx7ub/ffEHruwlCOUsuyuxTPzDyIYoseVgYSpBY0u3jAQMQKDHRTWZRTFdykkok0kllJMaswmmOJJZrMf8pJvdv//43vXt8t/rCiQKjU4H+5n/+zDEBQAIeC91dPGAORgKsHcesAJ0NE80MiNi7P6aENwUAEimAIhYh4KxGkJWDyMFZZHTT66MDppFqqu/6v9ZZJVXT/////Kr/71gyqukbatI6oNBoJBsMCQWgD+O/bGXsMcWzJ3EaR56Fe2q4PgdOAFos/Pm5ubNr/Ps7SBU7gg6sRfBAKgr8//4f6gaEp39M5xKdqWVd3fqRQT/+zLEA4AIgJNGGaeAAQkPqHe4YAQnpdtMQzj459ooxdvHQZIETimSjWZ5NMYvHc4B5E+U8jdG3qa+3BQsE/9c+9NU7FeDBr8b////8AJDn/1oFgAAdY1YoAG9rtUpb1mLrOVRraMAgIx3JDzRXMBAMMALXZ3p4Y9AuQkiR+/f5NIuRRI5Pl6qm3/v/3NIkZO/+jUHahsgAXK5bIAB//syxAQACHyff6Ek0TkPj651hJlltZ3JIoZkzu050aNG2kAcAYGw3sECBhtHOfggQIANhtulBQKBQgbJk078ECADCyae9oi7u7Jpj44eHh4Z/6QA9ldrQAOX6tJTy2uFZpXy5kr/BqaFDkhShZjlLBYAQZZWCxJKu9EiRIkSJU5wCAQUSJa816o4kSo6EFBR3/8IJBZ0BbknGgAFnv/7MsQEAAhko09E7MTxEwrr1DwkeXg+SgezkCR57qAYQFiAARGuP90lNjjE+CmEn95ea3rM1i8/z7F47eshPLZ6IpB0E4vNi5bNyp1AMnK0gP/CECAH8Q/OMQS0KKWUlCoO0RprN1BFg2lM2bxibgPi/0CwsCAoNliE0YbYRrqJyc+BYJWfyukJWDCNISMXRgdNN/2rwDP0ATcpgWv/+zDEBAAIYJNY1YMAORGPK3cy0AK8Sh5seHBd2IxyNwLGqGxLoyJQtVSzlGJ5QKYFErLjZZ8/drMTz0aXC5o1iyjE1JTUnGlgaqIlb4PaJoRUBuLhsNhsBQAAAAAHqTEh0AmyowG2KeDo4uUVxr/btVFdTIWzdQmAP3NDziJC0ifegaLjWVkoS/93ksXTIyM/wwaCSkAGgExCB8b/+zLEA4PHICsgPeEAAOgHIsGvaBAN4FwsDyYIbLJ+Sn8GZqNUYdYWwYF+MgamCIBqYGwGpgIAEq000antuGAh7gabXgrlbjdUTb/jBKDpMJEigx4Pjz60ymMaogMwXQxgrLEq5xgpvxR2ABMRkVJ3n4813/+92zO+z0f1/2//0+omHDJxkzxGNvnTBGgm81uQZ/P8ZjVxcyYSMIEA//syxA4DxtAxGg3/YgDQhGLBr2QQCFgQCMbGG4v9FZFOTlPSV6l0OJMgmKirEp6TOrjDTQSEoIxbTDeaIMbdLMxeRQDAyB/BGARYEnG8Ka4CrqWviwPTwr6//Zvt6/q/9n8bXS3wYRAz46SsxHTdDY3LsMQcC8wTgCAPJwBSgOAFuwsVNky4/+o//zD0Ed1dWu9Gyn6Kf9QUBABIwf/7MsQcggZ8TRQNemJAxYcjKrQgACmDFligYmlnPlGMDrYfeXyaXS3m63PpemP8+MrkfV6/uTuRyAMM/9LLWad61V5mFwwxcmBIxZGI2Ah4FArLHciJtMVyyLECwLcRoeTNlV2ImxSKKo8N3ORhrG3O8epR+1DTRk1Md4S7LW2uXjIyhMEcczs3bu8K1sz/MqaVPed//3WMZACBYvD/+zDELYAMQPUKGdMAAZ+RZJs80AAOskhmFSYYAACAAQgQAMDYHowBAzDAQBuMll6EwTQATOcGJFhqDAcAMMNUDIwGgLTNRCNeJluAUAOLjuDeI49ACsHVFp4vhzAuo+K7oMMsRokyAu1k3dAkTA+Xk/23njFgM/0wCAiLvbGrGJq/d9QwEQHjAlBYMKEMww4xMDHBHQPy0mYyRRf/+zLEDAPHAB0WHeAAANYEIgG/YEijDzC4MH8EQwJAQzA+AvMCYBcLABzg5+y/xnp9P///6zABUQkxApmHchhls6mWyyQYVQc5gAgmGXYK2RhDNAfrHe1sZWP885bJNC9Dfd4v7Pb6vs8w2gABMWMNAJPqWMew/c0xj1zHIAqMHEAU4UEDh0o6ZGqIyynuA6eQpp5+V9p7/nfka9n///syxBkDxqgjDg17AkDPh1xBrLAoyOj6TXSRC0Cr4owOsjjBYdEdgp6S8mo4HbiyqfTJQHAiKi4frF7kbq5mGgOGgZFA8aNBVv/1ilVMQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  radar_ping: 0.46,
  tv_poweroff: 0.36,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'radar_ping', frame: 28, vol: 0.42 }, // 聚光灯弹簧锁定中心金句
  { name: 'tv_poweroff', frame: 114, vol: 0.72 }, // 老式 CRT 电视压成荧光横线闪灭关机
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.64, overrides }) => {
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
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
