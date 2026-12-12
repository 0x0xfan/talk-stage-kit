import React, { useId, useMemo } from 'react';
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

  muted: false,
  sfxVolume: 0.72,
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
  { name: 'curtain_whoosh', frame: 10, vol: 0.58, rate: 0.94 }, // Z 轴穿越第 1 层关键词
  { name: 'curtain_whoosh', frame: 34, vol: 0.62, rate: 1.04 }, // Z 轴穿越第 2 层关键词
  { name: 'curtain_whoosh', frame: 60, vol: 0.66, rate: 1.12 }, // Z 轴穿越第 3 层关键词
  { name: 'heavy_press', frame: 82, vol: 0.76 }, // 定格于最终核心金句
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
}> = ({ volume = 0.72, overrides }) => {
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
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
