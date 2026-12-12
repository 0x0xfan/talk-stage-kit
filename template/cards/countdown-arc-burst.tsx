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
  preLabel: '自动化交付倒计时',
  steps: ['3', '2', '1'],
  burstTag: '✓ 交付完成',
  burstHeadline: '3 秒钟跑完原本 15 分钟的人工活',
  burstSub: '时间省下来做选品与复盘，单产效率直接拉满',
  accentColor: '#F59E0B',
  background: '#090D16',
  startFrame: 0,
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
  radar_ping: {"dur":0.34,"f0":1046.5,"f1":1040,"wave":"sine","toneVol":0.46,"toneDecay":8,"f2":2093,"f2Vol":0.14,"f2Delay":0,"f2Decay":12,"gain":0.68},
  heavy_press: {"dur":0.28,"f0":120,"f1":36,"wave":"sine","toneVol":0.78,"toneDecay":12,"noiseF0":620,"noiseF1":140,"noiseQ":0.85,"noiseVol":0.44,"noiseDecay":18,"gain":0.9},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'radar_ping', frame: 2, vol: 0.6, rate: 0.92 }, // 倒计时 "3" 脉冲收口
  { name: 'radar_ping', frame: 18, vol: 0.64 }, // 倒计时 "2" 脉冲收口
  { name: 'radar_ping', frame: 36, vol: 0.68, rate: 1.1 }, // 倒计时 "1" 脉冲收口
  { name: 'heavy_press', frame: 54, vol: 0.8 }, // 归零瞬间圆环爆散揭晓大字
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

export default function CountdownArcBurst(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  // 0..54 countdown (18 frames per beat: 3, 2, 1)
  // 54..108 burst reveal
  const countEnd = 54;
  const isBurst = frame >= countEnd;
  const stepIdx = Math.min(2, Math.floor(frame / 18));
  const localBeat = frame - stepIdx * 18;
  const beatPop = spring({
    frame: localBeat,
    fps,
    config: { damping: 12, stiffness: 220, mass: 0.7 },
  });

  const arcP = interpolate(frame, [0, countEnd], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const ringExpand = interpolate(frame, [countEnd, countEnd + 16], [1, 1.85], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const ringFade = interpolate(frame, [countEnd, countEnd + 14], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const burstPop = spring({
    frame: Math.max(0, frame - countEnd),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  const cx = 960;
  const cy = 530;
  const r = 190;
  const circ = 2 * Math.PI * r;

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
          background: 'radial-gradient(ellipse 80% 70% at 50% 48%, #18233A 0%, #070A12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Countdown Arc Phase */}
        {ringFade > 0.01 && (
          <div style={{ position: 'absolute', inset: 0, opacity: ringFade }}>
            <div
              style={{
                position: 'absolute',
                top: 165,
                left: 0,
                right: 0,
                textAlign: 'center',
                fontSize: 36,
                fontWeight: 800,
                color: '#94A3B8',
              }}
            >
              {cfg.preLabel}
            </div>

            <svg
              width={1920}
              height={1080}
              style={{
                position: 'absolute',
                inset: 0,
                transform: `scale(${ringExpand})`,
                transformOrigin: `${cx}px ${cy}px`,
              }}
            >
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke="rgba(148, 163, 184, 0.16)"
                strokeWidth={20}
              />
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={cfg.accentColor}
                strokeWidth={20}
                strokeLinecap="round"
                strokeDasharray={`${(circ * arcP).toFixed(2)} ${circ.toFixed(2)}`}
                transform={`rotate(-90 ${cx} ${cy})`}
              />
            </svg>

            <div
              style={{
                position: 'absolute',
                left: cx - 150,
                top: cy - 115,
                width: 300,
                height: 230,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: cfg.monoFontFamily,
                fontSize: 200,
                fontWeight: 900,
                color: '#FACC15',
                transform: `scale(${0.7 + 0.3 * beatPop})`,
              }}
            >
              {cfg.steps[stepIdx]}
            </div>
          </div>
        )}

        {/* Burst Reveal Phase */}
        {isBurst && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 200px 56px',
              boxSizing: 'border-box',
              textAlign: 'center',
              gap: 30,
              opacity: burstPop,
              transform: `scale(${0.86 + 0.14 * burstPop})`,
            }}
          >
            <div
              style={{
                padding: '12px 34px',
                borderRadius: 999,
                background: '#10B981',
                color: '#052E16',
                fontSize: 32,
                fontWeight: 900,
                boxShadow: '0 14px 36px rgba(16, 185, 129, 0.35)',
              }}
            >
              {cfg.burstTag}
            </div>
            <div
              style={{
                fontSize: 82,
                fontWeight: 900,
                color: '#FFFFFF',
                lineHeight: 1.2,
              }}
            >
              {cfg.burstHeadline}
            </div>
            <div
              style={{
                fontSize: 34,
                fontWeight: 700,
                color: '#CBD5E1',
              }}
            >
              {cfg.burstSub}
            </div>
          </div>
        )}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
