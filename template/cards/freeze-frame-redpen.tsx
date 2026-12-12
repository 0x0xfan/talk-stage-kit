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
  durationInFrames: 135,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  promoBadge: '表面高回报宣传单',
  promoTitle: '零经验轻资产 · 承诺月入过万方案',
  rows: [
    '✔ 宣称：不用自己找客户，总部包分配流量',
    '✔ 宣称：三天快速上手，当天就能回本盈利',
    '• 附注：需先缴纳 ¥9,800 履约保证金锁定区域权',
  ],
  pauseLabel: '⏸ 等等！停在这里看清猫腻',
  calloutTitle: '真相：根本不指望你卖货，赚的就是你的押金！',
  startFrame: 4,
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
  shutter_snap: {"dur":0.11,"f0":920,"f1":280,"wave":"triangle","toneVol":0.32,"toneDecay":45,"f2":1250,"f2End":420,"f2Vol":0.28,"f2Delay":0.042,"f2Decay":52,"noiseF0":2800,"noiseF1":950,"noiseQ":1.4,"noiseVol":0.48,"noiseDecay":48,"gain":0.76},
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
  alert_warn: {"dur":0.26,"f0":620,"f1":520,"wave":"triangle","toneVol":0.44,"toneDecay":12,"f2":310,"f2Vol":0.22,"f2Delay":0,"f2Decay":14,"pulseHz":11,"gain":0.74},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'shutter_snap', frame: 44, vol: 0.76 }, // 画面突然定格降饱和并压上暂停章
  { name: 'pen_scribble', frame: 58, vol: 0.68 }, // 粗红马克笔疾笔圈死隐形陷阱
  { name: 'alert_warn', frame: 84, vol: 0.66 }, // 异常破绽警报红批定格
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

export default function FreezeFrameRedpen(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const cardIn = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 160 },
  });

  const isFrozen = frame >= 44;
  const freezeP = interpolate(frame, [44, 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const penP = interpolate(frame, [58, 92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const noteP = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 15, stiffness: 180 },
  });

  return (
    <AbsoluteFill style={{ background: '#0F141D', overflow: 'hidden' }}>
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
          background: isFrozen
            ? 'radial-gradient(ellipse at 50% 45%, #1E2028 0%, #09090B 100%)'
            : 'radial-gradient(ellipse at 50% 45%, #1E3A5F 0%, #0B1424 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Main Promo Sheet (Desaturates when frozen) */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 155,
            width: 1260,
            padding: '54px 66px',
            borderRadius: 28,
            background: '#FFFFFF',
            boxShadow: '0 36px 86px rgba(0, 0, 0, 0.55)',
            transform: `translateX(-50%) scale(${(0.92 + cardIn * 0.08) * (1 - freezeP * 0.03)}) rotate(${freezeP * -0.8}deg)`,
            opacity: cardIn,
            filter: `grayscale(${freezeP * 85}%) brightness(${1 - freezeP * 0.06})`,
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '8px 22px',
              borderRadius: 999,
              background: '#DBEAFE',
              color: '#1D4ED8',
              fontSize: 22,
              fontWeight: 900,
              marginBottom: 18,
            }}
          >
            {cfg.promoBadge}
          </div>

          <div style={{ fontSize: 48, fontWeight: 900, color: '#0F172A', marginBottom: 34 }}>
            {cfg.promoTitle}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {cfg.rows.map((r, ri) => (
              <div
                key={ri}
                style={{
                  padding: '24px 30px',
                  borderRadius: 16,
                  background: ri === 2 ? '#F8FAFC' : '#F0FDF4',
                  border: ri === 2 ? '2px solid #E2E8F0' : '2px solid #BBF7D0',
                  fontSize: ri === 2 ? 27 : 31,
                  fontWeight: ri === 2 ? 800 : 800,
                  color: ri === 2 ? '#475569' : '#166534',
                }}
              >
                {r}
              </div>
            ))}
          </div>
        </div>

        {/* Freeze Overlay: Pause Stamp + Red Marker Oval & Arrow */}
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}
        >
          {/* Red Oval circling Row 3 trap clause */}
          <path
            d="M 388 682 C 388 584, 1528 580, 1532 682 C 1536 780, 392 784, 388 688"
            fill="none"
            stroke="#EF4444"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={2600}
            strokeDashoffset={(1 - penP) * 2600}
          />

          {/* Red Curved Arrow pointing down from Row 3 to Truth Box */}
          <path
            d="M 960 756 Q 928 796 960 832"
            fill="none"
            stroke="#EF4444"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={260}
            strokeDashoffset={(1 - penP) * 260}
          />
          <polygon points="942,820 962,848 982,820" fill="#EF4444" opacity={penP > 0.75 ? 1 : 0} />
        </svg>

        {/* Top-Right PAUSE Stamp */}
        <div
          style={{
            position: 'absolute',
            right: 160,
            top: 84,
            padding: '16px 36px',
            borderRadius: 14,
            background: '#DC2626',
            color: '#FFFFFF',
            fontSize: 32,
            fontWeight: 900,
            letterSpacing: '0.06em',
            boxShadow: '0 18px 42px rgba(220, 38, 38, 0.45)',
            transform: `rotate(3deg) scale(${0.84 + freezeP * 0.16})`,
            opacity: freezeP,
            zIndex: 8,
          }}
        >
          {cfg.pauseLabel}
        </div>

        {/* Bottom Exposed Trap Truth Banner */}
        <div
          style={{
            position: 'absolute',
            left: 220,
            right: 220,
            bottom: 84,
            padding: '26px 44px',
            borderRadius: 20,
            background: '#DC2626',
            border: '4px solid #FEF08A',
            color: '#FFFFFF',
            textAlign: 'center',
            fontSize: 38,
            fontWeight: 900,
            boxShadow: '0 24px 60px rgba(220, 38, 38, 0.5)',
            opacity: noteP,
            transform: `translateY(${(1 - noteP) * 24}px)`,
            zIndex: 8,
          }}
        >
          ⚠ {cfg.calloutTitle}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
