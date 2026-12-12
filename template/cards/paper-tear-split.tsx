import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  random,
  spring,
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

export type TactileTheme = 'paper' | 'darkroom';

export type PaperTearLayer = {
  title: string;
  subtitle?: string;
  value?: string;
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

export const CONFIG = {
  surface: {
    value: '¥199',
    title: '表面是“一次性低价买断”',
    subtitle: '看似替买家省去月费，包装成限时补贴福利包',
  } as PaperTearLayer,
  reveal: {
    value: '¥14.8',
    title: '底层真实成本不到一折',
    subtitle: '靠后续升级服务与复购周期赚取 44% 净毛利',
  } as PaperTearLayer,
  tearAtFrame: undefined as number | undefined,
  roughness: 0.58,
  theme: 'paper' as TactileTheme,
  accentColor: '#C83E2B',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
  startFrame: 0,

  muted: false,
  sfxVolume: 0.72,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  paper_tear: 'data:audio/mpeg;base64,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',
  coin_cash: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  paper_tear: 0.26,
  coin_cash: 0.48,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_tear', frame: 47, vol: 0.78 }, // 表层话术纸面沿锯齿劈开翻卷撕裂
  { name: 'coin_cash', frame: 68, vol: 0.58 }, // 底层真实底价彻底露出定格
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.72, overrides }) => {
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

export default function PaperTearSplit(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const W = 1920;
  const H = 1080;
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
        accent: cfg.accentColor || '#FACC15',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 85% 75% at 50% 38%, #FAF9F4 0%, #E9E5DB 84%)',
        surfaceBorder: 'rgba(24, 24, 27, 0.10)',
        ink: '#18181B',
        muted: '#52525B',
        accent: cfg.accentColor || '#C83E2B',
      };

  const tearStart = cfg.tearAtFrame ?? Math.round(total * 0.28);
  const tearDuration = Math.max(22, Math.round(fps * 1.1));
  const p = clamp01((t - tearStart) / tearDuration);

  const STRAIN = 0.2;
  const IMPACT = 0.3;

  const tearPoints = useMemo(() => {
    const segs = 36;
    const r = clamp01(cfg.roughness);
    const unit = Math.min(W, H);
    const fiber = unit * (0.009 + r * 0.012);
    return Array.from({ length: segs + 1 }, (_, i) => {
      const k = i / segs;
      const wander =
        Math.sin(k * Math.PI * 2.2 + 0.7) * W * 0.022 +
        Math.sin(k * Math.PI * 5.1 + 1.9) * W * 0.01;
      const zig = (i % 2 === 0 ? 1 : -1) * random(`tear-${cfg.surface.title}-${i}`);
      return {
        x: W / 2 + wander * (0.45 + r) + zig * unit * 0.022 * r,
        y: -40 + k * (H + 80),
        leftF: fiber * (0.4 + random(`tearl-${i}`) * 1.2),
        rightF: fiber * (0.3 + random(`tearr-${i}`) * 0.9),
      };
    });
  }, [cfg.roughness, cfg.surface.title]);

  const frontY =
    -80 +
    Easing.in(Easing.quad)(clamp01((p - STRAIN) / (IMPACT - STRAIN))) * (H + 200);
  const openAt = (y: number) => interpolate(frontY - y, [0, 120], [0, 1], CLAMP);

  const px = (x: number, y: number) => `${x.toFixed(1)}px ${y.toFixed(1)}px`;
  const pad = 1200;
  const edgePts = tearPoints.map((pt) => px(pt.x, pt.y));
  const leftInkPts = tearPoints.map((pt) => px(pt.x - pt.leftF * openAt(pt.y), pt.y));
  const rightInkPts = tearPoints.map((pt) => px(pt.x + pt.rightF * openAt(pt.y), pt.y));
  const leftOuter = [px(-pad, H + pad), px(-pad, -pad)];
  const rightOuter = [px(W + pad, H + pad), px(W + pad, -pad)];

  const leftPaperPoly = `polygon(${[...edgePts, ...leftOuter].join(',')})`;
  const rightPaperPoly = `polygon(${[...edgePts, ...rightOuter].join(',')})`;
  const leftPrintPoly = `polygon(${[...leftInkPts, ...leftOuter].join(',')})`;
  const rightPrintPoly = `polygon(${[...rightInkPts, ...rightOuter].join(',')})`;

  const strain = interpolate(p, [0, STRAIN, IMPACT], [0, 1, 1], CLAMP);
  const trembleX = p > 0 && p < IMPACT ? Math.sin(p * 240) * 6 * strain : 0;

  const peel = spring({
    frame: Math.max(0, (p - IMPACT) / (1 - IMPACT)) * 28,
    fps,
    durationInFrames: 28,
    config: { damping: 15, stiffness: 155, mass: 0.8 },
  });

  const revealScale = interpolate(p, [IMPACT, 1], [1.06, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });

  const renderLayerView = (layer: PaperTearLayer, isReveal: boolean) => (
    <AbsoluteFill
      style={{
        background: isReveal
          ? isDark
            ? 'radial-gradient(ellipse 80% 70% at 50% 45%, #1E2430 0%, #0C0E14 82%)'
            : 'radial-gradient(ellipse 80% 70% at 50% 45%, #191B22 0%, #0D0F14 82%)'
          : palette.bgGradient,
        display: 'flex',
        flexDirection: layer.src ? 'row' : 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: layer.src ? 72 : 24,
        padding: '72px 150px 156px',
        boxSizing: 'border-box',
      }}
    >
      {layer.src ? (
        <div
          style={{
            height: 620,
            maxWidth: 560,
            minWidth: 340,
            padding: 12,
            borderRadius: 18,
            backgroundColor: isReveal ? '#171B24' : '#FFFFFF',
            border: isReveal
              ? `2px solid ${palette.accent}`
              : `1px solid ${palette.surfaceBorder}`,
            boxShadow: '0 20px 60px rgba(0,0,0,0.28)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Img
            src={resolveMediaSrc(layer.src)}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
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
          maxWidth: 1120,
        }}
      >
        {layer.value ? (
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 122,
              fontWeight: 900,
              color: isReveal ? '#FACC15' : palette.accent,
              lineHeight: 1.05,
            }}
          >
            {layer.value}
          </div>
        ) : null}
        <div
          style={{
            fontSize: 64,
            fontWeight: 900,
            lineHeight: 1.22,
            color: isReveal ? '#F8FAFC' : palette.ink,
          }}
        >
          {layer.title}
        </div>
        {layer.subtitle ? (
          <div
            style={{
              fontSize: 32,
              fontWeight: 500,
              lineHeight: 1.5,
              color: isReveal ? 'rgba(248,250,252,0.72)' : palette.muted,
            }}
          >
            {layer.subtitle}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );

  const leftTravel = W * 0.66;
  const rightTravel = W * 0.66;
  const curl = peel * 22;

  return (
    <AbsoluteFill style={{ backgroundColor: '#0C0E14', overflow: 'hidden' }}>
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
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
          backgroundColor: '#0C0E14',
        }}
      >
        <AbsoluteFill style={{ transform: `scale(${revealScale.toFixed(4)})` }}>
          {renderLayerView(cfg.reveal, true)}
        </AbsoluteFill>

        {peel < 0.995 ? (
          <AbsoluteFill
            style={{
              transformOrigin: '0% 50%',
              transform: `perspective(2400px) translateX(${(trembleX - peel * leftTravel).toFixed(1)}px) rotateY(${curl.toFixed(2)}deg)`,
              filter:
                p >= IMPACT
                  ? 'drop-shadow(12px 14px 36px rgba(0,0,0,0.48))'
                  : undefined,
            }}
          >
            <AbsoluteFill style={{ clipPath: leftPaperPoly, backgroundColor: '#FAF9F5' }} />
            <AbsoluteFill style={{ clipPath: leftPrintPoly }}>
              {renderLayerView(cfg.surface, false)}
            </AbsoluteFill>
          </AbsoluteFill>
        ) : null}

        {peel < 0.995 ? (
          <AbsoluteFill
            style={{
              transformOrigin: '100% 50%',
              transform: `perspective(2400px) translateX(${(trembleX + peel * rightTravel).toFixed(1)}px) rotateY(${(-curl).toFixed(2)}deg)`,
              filter:
                p >= IMPACT
                  ? 'drop-shadow(-12px 14px 36px rgba(0,0,0,0.48))'
                  : undefined,
            }}
          >
            <AbsoluteFill style={{ clipPath: rightPaperPoly, backgroundColor: '#FAF9F5' }} />
            <AbsoluteFill style={{ clipPath: rightPrintPoly }}>
              {renderLayerView(cfg.surface, false)}
            </AbsoluteFill>
          </AbsoluteFill>
        ) : null}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
