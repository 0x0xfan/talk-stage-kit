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
  durationInFrames: 120,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  curtainTag: '核心答案就在门后',
  curtainTitle: '拉开这扇门，看清真正拉开十倍差距的开关',
  revealBadge: '终极底牌 · CORE UNLOCKED',
  revealHeadline: '高频标准品 × API 自动履约',
  revealMetric: '单人净赚 ¥4.8 万/月',
  revealNote: '省掉 90% 人工盯盘时间，把精力全砸在选品与复购上',
  background: '#080B12',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.78,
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
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 24, vol: 0.76 }, // 左右双开金属幕门高速滑开
  { name: 'coin_cash', frame: 46, vol: 0.72 }, // 内部核心高能大舞台迎面绽放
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
}> = ({ volume = 0.78, overrides }) => {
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

export default function CurtainSplitStage(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  // Seam glow builds f4..22, doors split open f24..56
  const seamGlow = interpolate(frame, [4, 24], [0.2, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const openProg = interpolate(frame, [24, 58], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const stageScale = interpolate(frame, [24, 90], [0.9, 1.02], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const metricPop = spring({
    frame: Math.max(0, frame - 44),
    fps,
    config: { damping: 13, stiffness: 180 },
  });

  const curtainTextOp = interpolate(frame, [22, 34], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const doorShift = openProg * 980;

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
          background: '#080B12',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Inner high-energy reveal stage */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(ellipse 80% 75% at 50% 48%, #FFFBEB 0%, #EEF2F7 70%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 180px',
            boxSizing: 'border-box',
            transform: `scale(${stageScale})`,
          }}
        >
          <span
            style={{
              padding: '10px 28px',
              borderRadius: 999,
              background: '#0F172A',
              color: '#FACC15',
              fontFamily: cfg.monoFontFamily,
              fontSize: 22,
              fontWeight: 900,
              letterSpacing: '0.06em',
            }}
          >
            {cfg.revealBadge}
          </span>

          <div
            style={{
              fontSize: 70,
              fontWeight: 900,
              color: '#0F172A',
              textAlign: 'center',
              marginTop: 34,
              letterSpacing: '-0.02em',
            }}
          >
            {cfg.revealHeadline}
          </div>

          <div
            style={{
              marginTop: 36,
              padding: '28px 56px',
              borderRadius: 26,
              background: '#D9481E',
              color: '#FFFFFF',
              fontFamily: cfg.monoFontFamily,
              fontSize: 84,
              fontWeight: 900,
              boxShadow: '0 24px 56px rgba(217, 72, 30, 0.35)',
              transform: `scale(${0.82 + 0.18 * metricPop})`,
              opacity: metricPop,
            }}
          >
            {cfg.revealMetric}
          </div>

          <div
            style={{
              fontSize: 30,
              fontWeight: 700,
              color: '#475569',
              marginTop: 36,
              textAlign: 'center',
            }}
          >
            {cfg.revealNote}
          </div>
        </div>

        {/* Left metallic door */}
        <div
          style={{
            position: 'absolute',
            left: -doorShift,
            top: 0,
            width: 960,
            height: 1080,
            background:
              'linear-gradient(90deg, #0B0F1A 0%, #172033 88%, #26324B 100%)',
            borderRight: '4px solid #F59E0B',
            boxShadow: '24px 0 60px rgba(0,0,0,0.65)',
            zIndex: 10,
          }}
        />

        {/* Right metallic door */}
        <div
          style={{
            position: 'absolute',
            left: 960 + doorShift,
            top: 0,
            width: 960,
            height: 1080,
            background:
              'linear-gradient(270deg, #0B0F1A 0%, #172033 88%, #26324B 100%)',
            borderLeft: '4px solid #F59E0B',
            boxShadow: '-24px 0 60px rgba(0,0,0,0.65)',
            zIndex: 10,
          }}
        />

        {/* Center seam light & pre-open caption */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 15,
            textAlign: 'center',
            opacity: curtainTextOp,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '10px 26px',
              borderRadius: 999,
              background: '#F59E0B',
              color: '#0B0F1A',
              fontSize: 22,
              fontWeight: 900,
              boxShadow: `0 0 ${24 * seamGlow}px rgba(245,158,11,0.7)`,
            }}
          >
            {cfg.curtainTag}
          </div>
          <div
            style={{
              fontSize: 48,
              fontWeight: 900,
              color: '#F8FAFC',
              marginTop: 22,
              textShadow: '0 8px 24px rgba(0,0,0,0.8)',
              whiteSpace: 'nowrap',
            }}
          >
            {cfg.curtainTitle}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
