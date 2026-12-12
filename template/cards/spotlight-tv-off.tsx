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
  radar_ping: {"dur":0.34,"f0":1046.5,"f1":1040,"wave":"sine","toneVol":0.46,"toneDecay":8,"f2":2093,"f2Vol":0.14,"f2Delay":0,"f2Decay":12,"gain":0.68},
  tv_poweroff: {"dur":0.28,"f0":3200,"f1":140,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":110,"f2End":45,"f2Vol":0.48,"f2Delay":0.04,"f2Decay":16,"gain":0.74},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'radar_ping', frame: 28, vol: 0.48 }, // 聚光灯弹簧锁定中心金句
  { name: 'tv_poweroff', frame: 114, vol: 0.82 }, // 老式 CRT 电视压成荧光横线闪灭关机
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
