import React, { useMemo } from 'react';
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
  durationInFrames: 108,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  statusTag: '核心锁定 · 选品铁律',
  headline: '毛利不过 50%，绝不碰重人工交付',
  subNote: '低毛利叠加高售后，单量越大越容易把利润赔光',
  accentColor: '#FACC15',
  background: '#090D16',
  startFrame: 2,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.66,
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
  shutter_snap: {"dur":0.11,"f0":920,"f1":280,"wave":"triangle","toneVol":0.32,"toneDecay":45,"f2":1250,"f2End":420,"f2Vol":0.28,"f2Delay":0.042,"f2Decay":52,"noiseF0":2800,"noiseF1":950,"noiseQ":1.4,"noiseVol":0.48,"noiseDecay":48,"gain":0.76},
  scan_laser: {"dur":0.28,"f0":540,"f1":1280,"wave":"sine","toneVol":0.28,"toneDecay":8,"noiseF0":520,"noiseF1":2600,"noiseQ":3.2,"noiseVol":0.42,"noiseDecay":9,"gain":0.66},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'shutter_snap', frame: 16, vol: 0.62 }, // 四角取景框线向中心收缩咬合
  { name: 'scan_laser', frame: 26, vol: 0.52 }, // 细激光扫描线扫过核验锁定
  { name: 'check_ok', frame: 38, vol: 0.58 }, // 核心条款确认标签亮起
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
}> = ({ volume = 0.66, overrides }) => {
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

export default function BracketReticleCallout(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const textPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const lockP = spring({
    frame: Math.max(0, frame - 16),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  const scanY = interpolate(frame, [26, 48], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const tagPop = spring({
    frame: Math.max(0, frame - 36),
    fps,
    config: { damping: 15, stiffness: 175 },
  });

  const targetW = 1320;
  const targetH = 310;
  const expand = (1 - lockP) * 140;
  const boxW = targetW + expand * 2;
  const boxH = targetH + expand;
  const boxL = 960 - boxW / 2;
  const boxT = 510 - boxH / 2;
  const arm = 48;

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
          background: 'radial-gradient(ellipse 80% 70% at 50% 48%, #151F33 0%, #070A12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'linear-gradient(rgba(148,163,184,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.05) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        {/* Top Lock Badge */}
        <div
          style={{
            position: 'absolute',
            left: 960 - 200,
            top: boxT - 78,
            width: 400,
            display: 'flex',
            justifyContent: 'center',
            opacity: tagPop,
            transform: `translateY(${(1 - tagPop) * 12}px)`,
          }}
        >
          <span
            style={{
              padding: '8px 26px',
              borderRadius: 999,
              background: cfg.accentColor,
              color: '#18181B',
              fontSize: 26,
              fontWeight: 900,
            }}
          >
            {cfg.statusTag}
          </span>
        </div>

        {/* Center Headline */}
        <div
          style={{
            position: 'absolute',
            left: 300,
            right: 300,
            top: 510 - 90,
            height: 180,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            fontSize: 74,
            fontWeight: 900,
            color: '#F8FAFC',
            lineHeight: 1.25,
            opacity: textPop,
            transform: `scale(${0.94 + 0.06 * textPop})`,
          }}
        >
          {cfg.headline}
        </div>

        {/* Bottom SubNote */}
        <div
          style={{
            position: 'absolute',
            left: 240,
            right: 240,
            top: 720,
            textAlign: 'center',
            fontSize: 34,
            fontWeight: 700,
            color: '#94A3B8',
            opacity: tagPop,
            transform: `translateY(${(1 - tagPop) * 14}px)`,
          }}
        >
          {cfg.subNote}
        </div>

        {/* 4 Corner Brackets SVG */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <g stroke={cfg.accentColor} strokeWidth={7} fill="none" strokeLinecap="square" opacity={textPop}>
            {/* Top-left */}
            <path d={`M ${boxL} ${boxT + arm} L ${boxL} ${boxT} L ${boxL + arm} ${boxT}`} />
            {/* Top-right */}
            <path d={`M ${boxL + boxW - arm} ${boxT} L ${boxL + boxW} ${boxT} L ${boxL + boxW} ${boxT + arm}`} />
            {/* Bottom-left */}
            <path d={`M ${boxL} ${boxT + boxH - arm} L ${boxL} ${boxT + boxH} L ${boxL + arm} ${boxT + boxH}`} />
            {/* Bottom-right */}
            <path d={`M ${boxL + boxW - arm} ${boxT + boxH} L ${boxL + boxW} ${boxT + boxH} L ${boxL + boxW} ${boxT + boxH - arm}`} />
          </g>

          {/* Laser Scanline */}
          {scanY > 0.01 && scanY < 0.99 && (
            <line
              x1={boxL + 14}
              y1={boxT + boxH * scanY}
              x2={boxL + boxW - 14}
              y2={boxT + boxH * scanY}
              stroke="#38BDF8"
              strokeWidth={3}
              opacity={0.85}
            />
          )}
        </svg>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
