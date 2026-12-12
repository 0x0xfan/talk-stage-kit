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
  durationInFrames: 132,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  prefix: 'ERA TRANSITION // 时代分水岭',
  years: [2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026],
  oldHeadline: '旧时代：砸广告铺渠道就能野蛮生长',
  newHeadline: '新时代：唯有「高频复购 + 自动化降本」才能活下来',
  subPoints: ['流量获客成本翻了 4 倍', '粗放一次性卖货已彻底失灵'],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.74,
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
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  reel_stop: {"dur":0.095,"f0":320,"f1":92,"wave":"triangle","toneVol":0.56,"toneDecay":30,"f2":1480,"f2End":740,"f2Vol":0.26,"f2Decay":48,"noiseF0":1900,"noiseF1":700,"noiseQ":1.4,"noiseVol":0.28,"noiseDecay":52,"gain":0.8},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 20, vol: 0.42, rate: 0.92 }, // 年份机械滚筒逐年翻越 #1
  { name: 'num_tick', frame: 30, vol: 0.42, rate: 0.96 }, // 年份机械滚筒逐年翻越 #2
  { name: 'num_tick', frame: 40, vol: 0.42 }, // 年份机械滚筒逐年翻越 #3
  { name: 'num_tick', frame: 50, vol: 0.42, rate: 1.04 }, // 年份机械滚筒逐年翻越 #4
  { name: 'num_tick', frame: 60, vol: 0.42, rate: 1.08 }, // 年份机械滚筒逐年翻越 #5
  { name: 'reel_stop', frame: 72, vol: 0.8 }, // 滚筒急停锁定 2026 染成炙金高光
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
}> = ({ volume = 0.74, overrides }) => {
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

export default function YearOdometerJump(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const rollP = interpolate(frame, [20, 74], [0, cfg.years.length - 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const isNew = rollP >= cfg.years.length - 1.05;
  const glowP = interpolate(frame, [68, 90], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const cardP = spring({
    frame: Math.max(0, frame - 74),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const itemH = 260;

  return (
    <AbsoluteFill style={{ background: '#09090B', overflow: 'hidden' }}>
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
          background: isNew
            ? 'radial-gradient(ellipse at 50% 42%, rgba(245, 158, 11, 0.24) 0%, #09090B 68%)'
            : 'radial-gradient(ellipse at 50% 42%, #1E242E 0%, #09090B 72%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Top Cinematic Prefix */}
        <div
          style={{
            fontFamily: cfg.monoFontFamily,
            fontSize: 22,
            fontWeight: 900,
            color: isNew ? '#FBBF24' : '#71717A',
            letterSpacing: '0.24em',
            marginBottom: 26,
          }}
        >
          {cfg.prefix}
        </div>

        {/* Old vs New Top Headline */}
        <div
          style={{
            fontSize: 44,
            fontWeight: 900,
            color: isNew ? '#FEFCE8' : '#A1A1AA',
            marginBottom: 42,
            textAlign: 'center',
          }}
        >
          {isNew ? cfg.newHeadline : cfg.oldHeadline}
        </div>

        {/* Giant Mechanical Year Odometer Drum */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            padding: '28px 56px',
            borderRadius: 30,
            background: '#111318',
            border: `4px solid ${isNew ? '#F59E0B' : '#3F3F46'}`,
            boxShadow: isNew
              ? '0 32px 84px rgba(245, 158, 11, 0.35)'
              : '0 24px 60px rgba(0, 0, 0, 0.6)',
            position: 'relative',
          }}
        >
          {/* Fixed "20" */}
          <div
            style={{
              height: itemH,
              display: 'flex',
              alignItems: 'center',
              fontFamily: cfg.monoFontFamily,
              fontSize: 230,
              fontWeight: 900,
              color: isNew ? '#FEF08A' : '#E4E4E7',
              lineHeight: 1,
            }}
          >
            20
          </div>

          {/* Rolling last 2 digits window */}
          <div
            style={{
              width: 310,
              height: itemH,
              overflow: 'hidden',
              position: 'relative',
              background: '#09090B',
              borderRadius: 20,
              border: '2px solid #27272A',
            }}
          >
            <div
              style={{
                transform: `translateY(${-rollP * itemH}px)`,
              }}
            >
              {cfg.years.map((yr, idx) => (
                <div
                  key={yr}
                  style={{
                    height: itemH,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 230,
                    fontWeight: 900,
                    color: idx === cfg.years.length - 1 ? '#F59E0B' : '#A1A1AA',
                    lineHeight: 1,
                  }}
                >
                  {String(yr).slice(2)}
                </div>
              ))}
            </div>
            {/* Center mechanical split shadow line */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: '50%',
                height: 3,
                background: 'rgba(0, 0, 0, 0.55)',
                pointerEvents: 'none',
              }}
            />
          </div>
        </div>

        {/* Bottom 2 Proof Pills after arrival in 2026 */}
        <div
          style={{
            marginTop: 50,
            display: 'flex',
            gap: 28,
            opacity: cardP * glowP,
            transform: `translateY(${(1 - cardP) * 20}px)`,
          }}
        >
          {cfg.subPoints.map((pt, pi) => (
            <div
              key={pi}
              style={{
                padding: '18px 34px',
                borderRadius: 16,
                background: 'rgba(245, 158, 11, 0.14)',
                border: '2px solid rgba(251, 191, 36, 0.5)',
                fontSize: 28,
                fontWeight: 800,
                color: '#FEF3C7',
              }}
            >
              ▸ {pt}
            </div>
          ))}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
