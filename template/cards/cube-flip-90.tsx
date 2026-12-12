import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Img,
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

  muted: false,
  sfxVolume: 0.76,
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
  curtain_whoosh: {"dur":0.26,"f0":140,"f1":72,"wave":"sine","toneVol":0.3,"toneDecay":12,"noiseF0":260,"noiseF1":1550,"noiseQ":1.1,"noiseVol":0.56,"noiseDecay":11,"gain":0.74},
  heavy_press: {"dur":0.28,"f0":120,"f1":36,"wave":"sine","toneVol":0.78,"toneDecay":12,"noiseF0":620,"noiseF1":140,"noiseQ":0.85,"noiseVol":0.44,"noiseDecay":18,"gain":0.9},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 38, vol: 0.64 }, // 立方体启动 90° 硬朗翻转切入底面
  { name: 'heavy_press', frame: 54, vol: 0.78 }, // 深色底层真相面锁死定格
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
}> = ({ volume = 0.76, overrides }) => {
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
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
