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
};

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
    </AbsoluteFill>
  );
}
