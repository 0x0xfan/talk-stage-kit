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
  title: '拉高利润十倍的真正底牌，外行从来没留意过这一行',
  unlockPrompt: '正在解密核心底牌…',
  cardBadge: '核心底层底牌 · 已解锁',
  bigStat: '78.4% 净利留存',
  headline: '锁定高频消耗刚需 + 自动化复购唤醒闭环',
  bullets: ['首单几乎零人工客服介入', '90 天内自然复购率高达 3.6 次'],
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
  meter_rise: {"dur":0.26,"f0":280,"f1":920,"wave":"triangle","toneVol":0.34,"toneDecay":10,"noiseF0":700,"noiseF1":2100,"noiseQ":1.8,"noiseVol":0.22,"noiseDecay":13,"gain":0.64},
  glass_shatter: {"dur":0.26,"f0":3100,"f1":1800,"wave":"sine","toneVol":0.22,"toneDecay":18,"f2":4700,"f2Vol":0.18,"f2Delay":0.012,"f2Decay":20,"noiseF0":4800,"noiseF1":1700,"noiseQ":1.2,"noiseVol":0.58,"noiseDecay":16,"gain":0.78},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'meter_rise', frame: 14, vol: 0.46 }, // 密码锁倒数读条紧张蓄能
  { name: 'glass_shatter', frame: 50, vol: 0.7 }, // 密码锁扣满格弹开解锁
  { name: 'coin_cash', frame: 68, vol: 0.68 }, // 磨砂雾面消散露出终极底牌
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

export default function CliffhangerBlurUnlock(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  // Lock loading progress [10..50]
  const loadP = interpolate(frame, [10, 50], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  // Unblur reveal [52..76]
  const unlockP = interpolate(frame, [52, 76], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const lockHide = interpolate(frame, [50, 66], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const blurPx = interpolate(unlockP, [0, 1], [24, 0]);
  const cardScale = interpolate(unlockP, [0, 1], [0.96, 1.02]);

  return (
    <AbsoluteFill style={{ background: '#070B12', overflow: 'hidden' }}>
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
          background:
            unlockP > 0.5
              ? 'radial-gradient(ellipse at 50% 50%, rgba(16, 185, 129, 0.16) 0%, #060A10 70%)'
              : 'radial-gradient(ellipse at 50% 50%, #172033 0%, #060A10 74%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 62,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 46,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Underlying Secret Card (Blurred -> Sharp) */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 560,
            width: 1180,
            padding: '62px 72px',
            borderRadius: 32,
            background: 'linear-gradient(155deg, #0E2924 0%, #0F172A 100%)',
            border: `3.5px solid ${unlockP > 0.6 ? '#34D399' : '#334155'}`,
            boxShadow: unlockP > 0.6
              ? '0 34px 88px rgba(16, 185, 129, 0.35)'
              : '0 24px 60px rgba(0, 0, 0, 0.6)',
            transform: `translate(-50%, -50%) scale(${cardScale})`,
            filter: `blur(${blurPx}px)`,
            textAlign: 'center',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '8px 24px',
              borderRadius: 999,
              background: '#10B981',
              color: '#022C22',
              fontSize: 23,
              fontWeight: 900,
              marginBottom: 24,
            }}
          >
            {cfg.cardBadge}
          </div>

          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 108,
              fontWeight: 900,
              color: '#34D399',
              lineHeight: 1.08,
              marginBottom: 20,
              textShadow: '0 10px 32px rgba(16, 185, 129, 0.35)',
            }}
          >
            {cfg.bigStat}
          </div>

          <div style={{ fontSize: 42, fontWeight: 900, color: '#F8FAFC', marginBottom: 34 }}>
            {cfg.headline}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 26 }}>
            {cfg.bullets.map((b, bi) => (
              <div
                key={bi}
                style={{
                  padding: '18px 32px',
                  borderRadius: 16,
                  background: 'rgba(16, 185, 129, 0.14)',
                  border: '1.5px solid rgba(52, 211, 153, 0.45)',
                  fontSize: 27,
                  fontWeight: 800,
                  color: '#D1FAE5',
                }}
              >
                ✓ {b}
              </div>
            ))}
          </div>
        </div>

        {/* Crisp Forefront Lock Shield Overlay */}
        {lockHide > 0.02 && (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: 560,
              transform: `translate(-50%, -50%) scale(${1 + (1 - lockHide) * 0.2})`,
              opacity: lockHide,
              padding: '44px 66px',
              borderRadius: 28,
              background: 'rgba(15, 23, 42, 0.88)',
              border: '2.5px solid #38BDF8',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 22,
              zIndex: 6,
            }}
          >
            <svg width="86" height="86" viewBox="0 0 86 86">
              <path
                d="M 25 38 V 26 A 18 18 0 0 1 61 26 V 38"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <rect x="16" y="38" width="54" height="38" rx="10" fill="#0EA5E9" />
              <circle cx="43" cy="57" r="6" fill="#0F172A" />
            </svg>
            <div style={{ fontSize: 32, fontWeight: 900, color: '#E0F2FE' }}>
              {cfg.unlockPrompt}
            </div>
            <div
              style={{
                width: 420,
                height: 16,
                borderRadius: 999,
                background: '#1E293B',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${loadP * 100}%`,
                  borderRadius: 999,
                  background: 'linear-gradient(90deg, #38BDF8, #34D399)',
                }}
              />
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
