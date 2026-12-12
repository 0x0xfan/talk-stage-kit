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
  sfxVolume: 0.8,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
type _SfxSpec = {
  dur: number; f0: number; f1: number; wave: string; toneVol: number; toneDecay: number;
  f2?: number; f2End?: number; f2Vol?: number; f2Delay?: number; f2Decay?: number;
  f3?: number; f3Vol?: number; f3Delay?: number; f3Decay?: number;
  noiseF0?: number; noiseF1?: number; noiseQ?: number; noiseVol?: number; noiseDecay?: number;
  pulseHz?: number; gain?: number;
};

const CARD_SFX_PRESETS: Record<string, _SfxSpec> = {
  paper_tear: {"dur":0.22,"f0":240,"f1":120,"wave":"triangle","toneVol":0.15,"toneDecay":20,"noiseF0":1100,"noiseF1":2900,"noiseQ":1.5,"noiseVol":0.58,"noiseDecay":15,"pulseHz":26,"gain":0.74},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_tear', frame: 47, vol: 0.86 }, // 表层话术纸面沿锯齿劈开翻卷撕裂
  { name: 'coin_cash', frame: 68, vol: 0.64 }, // 底层真实底牌彻底露出定格
];

const _CARD_SFX_URI_CACHE: Record<string, string> = {};

function _buildCardSfxUri(name: string): string {
  if (_CARD_SFX_URI_CACHE[name]) return _CARD_SFX_URI_CACHE[name];
  const spec = CARD_SFX_PRESETS[name];
  if (!spec) return '';
  const sr = 22050;
  const n = Math.max(1, Math.floor(sr * spec.dur));
  const pcm = new Float32Array(n);
  let seed = 1337, x1 = 0, x2 = 0, y1 = 0, y2 = 0, p1 = 0, p2 = 0, p3 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, prog = t / spec.dur;
    const attack = Math.min(1, t / 0.003), tail = Math.min(1, (spec.dur - t) / 0.008);
    const gate = spec.pulseHz ? 0.45 + 0.55 * Math.max(0, Math.sin(2 * Math.PI * spec.pulseHz * t)) : 1;
    let s = 0;
    if (spec.f0 > 0 && spec.toneVol > 0) {
      const freq = spec.f1 && spec.f1 !== spec.f0 ? spec.f0 * Math.pow(spec.f1 / spec.f0, Math.min(1, prog * 1.35)) : spec.f0;
      p1 += (2 * Math.PI * freq) / sr;
      const osc = spec.wave === 'triangle' ? (2 / Math.PI) * Math.asin(Math.sin(p1)) : spec.wave === 'sawtooth' ? ((p1 / Math.PI) % 2) - 1 : Math.sin(p1);
      s += osc * spec.toneVol * Math.exp(-t * (spec.toneDecay || 18)) * gate;
    }
    if (spec.f2 && t >= (spec.f2Delay ?? 0)) {
      const dt2 = t - (spec.f2Delay ?? 0);
      const f2Now = spec.f2End ? spec.f2 * Math.pow(spec.f2End / spec.f2, dt2 / Math.max(0.01, spec.dur - (spec.f2Delay ?? 0))) : spec.f2;
      p2 += (2 * Math.PI * f2Now) / sr;
      s += Math.sin(p2) * (spec.f2Vol ?? 0.2) * Math.exp(-dt2 * (spec.f2Decay ?? 16));
    }
    if (spec.f3 && t >= (spec.f3Delay ?? 0)) {
      const dt3 = t - (spec.f3Delay ?? 0);
      p3 += (2 * Math.PI * spec.f3) / sr;
      s += Math.sin(p3) * (spec.f3Vol ?? 0.12) * Math.exp(-dt3 * (spec.f3Decay ?? 20));
    }
    if (spec.noiseVol && spec.noiseVol > 0 && spec.noiseF0 && spec.noiseF1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const white = (seed / 4294967296) * 2 - 1;
      const nf = spec.noiseF0 * Math.pow(spec.noiseF1 / spec.noiseF0, prog);
      const w0 = (2 * Math.PI * Math.min(nf, sr * 0.42)) / sr;
      const alpha = Math.sin(w0) / (2 * (spec.noiseQ ?? 1.4));
      const yn = (alpha * white - alpha * x2 + 2 * Math.cos(w0) * y1 - (1 - alpha) * y2) / (1 + alpha);
      x2 = x1; x1 = white; y2 = y1; y1 = yn;
      s += yn * spec.noiseVol * Math.exp(-t * (spec.noiseDecay ?? 20)) * gate;
    }
    pcm[i] = Math.tanh(s * 1.15) * attack * tail * (spec.gain ?? 0.72);
  }
  let peak = 0;
  for (let i = 0; i < n; i++) { const a = Math.abs(pcm[i]); if (a > peak) peak = a; }
  const targetPeak = 0.707 * (spec.gain ?? 0.75);
  if (peak > 0.001) { const sc = Math.min(2.2, targetPeak / peak); for (let i = 0; i < n; i++) pcm[i] *= sc; }
  const bytes = new Uint8Array(44 + n * 2);
  const view = new DataView(bytes.buffer);
  const ws = (o: number, str: string) => { for (let i = 0; i < str.length; i++) bytes[o + i] = str.charCodeAt(i); };
  ws(0, 'RIFF'); view.setUint32(4, 36 + n * 2, true); ws(8, 'WAVE'); ws(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sr, true); view.setUint32(28, sr * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  ws(36, 'data'); view.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) view.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, pcm[i])) * 32767), true);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const uri = 'data:audio/wav;base64,' + btoa(bin);
  _CARD_SFX_URI_CACHE[name] = uri;
  return uri;
}

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.8, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const items = useMemo(
    () =>
      CARD_SFX_CUES.map((c) => ({
        ...c,
        src: overrides?.[c.name] ?? _buildCardSfxUri(c.name),
        durFrames: Math.min(
          Math.max(4, Math.ceil(((CARD_SFX_PRESETS[c.name]?.dur ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        ),
      })),
    [fps, durationInFrames, overrides],
  );
  if (volume <= 0 || items.length === 0) return null;
  return (
    <>
      {items.map((c, idx) => (
        <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={c.durFrames} layout="none">
          <Audio src={c.src} volume={Math.max(0, Math.min(1, c.vol * volume))} playbackRate={c.rate ?? 1} />
        </Sequence>
      ))}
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
