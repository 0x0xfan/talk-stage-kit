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
  title: '好生意自带「棘轮效应」：每次增量都被死死锁住防回撤',
  steps: [
    { step: '+01', title: '沉淀第一批复购老客', val: '底盘稳固 30%' },
    { step: '+02', title: '跑通自动化交付流程', val: '效率稳固 65%' },
    { step: '+03', title: '触发老带新自然口碑网', val: '资产锁死 100%' },
  ],
  lockLabel: '止回棘爪死锁 · 遇到淡季也不退回起点',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.74,
  sfxOverrides: {} as Record<string, string>,
};

function buildRatchetPath(teeth: number, outerR: number, innerR: number): string {
  const step = (Math.PI * 2) / teeth;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.85;
    pts.push(
      `${i === 0 ? 'M' : 'L'} ${(Math.cos(a0) * innerR).toFixed(2)} ${(Math.sin(a0) * innerR).toFixed(2)}`,
      `L ${(Math.cos(a1) * outerR).toFixed(2)} ${(Math.sin(a1) * outerR).toFixed(2)}`,
    );
  }
  return pts.join(' ') + ' Z';
}

const RATCHET_PATH = buildRatchetPath(12, 235, 178);


// === TALK-STAGE-KIT SFX ENGINE ===
type _SfxSpec = {
  dur: number; f0: number; f1: number; wave: string; toneVol: number; toneDecay: number;
  f2?: number; f2End?: number; f2Vol?: number; f2Delay?: number; f2Decay?: number;
  f3?: number; f3Vol?: number; f3Delay?: number; f3Decay?: number;
  noiseF0?: number; noiseF1?: number; noiseQ?: number; noiseVol?: number; noiseDecay?: number;
  pulseHz?: number; gain?: number;
};

const CARD_SFX_PRESETS: Record<string, _SfxSpec> = {
  gear_ratchet: {"dur":0.068,"f0":1450,"f1":480,"wave":"triangle","toneVol":0.42,"toneDecay":44,"noiseF0":2600,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.36,"noiseDecay":55,"gain":0.72},
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'gear_ratchet', frame: 18, vol: 0.6, rate: 0.94 }, // 棘轮顺时针第 1 格咔哒锁死推进
  { name: 'gear_ratchet', frame: 36, vol: 0.64 }, // 棘轮顺时针第 2 格咔哒锁死推进
  { name: 'gear_ratchet', frame: 54, vol: 0.68, rate: 1.08 }, // 棘轮顺时针第 3 格咔哒锁死推进
  { name: 'stamp_thud', frame: 74, vol: 0.82 }, // 逆向冲击被钢制棘爪死死卡锁弹回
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

export default function RatchetLockGrowth(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  // 3 forward clicks during [16..70], then small reverse bounce against pawl at [76..92]
  const s1 = interpolate(frame, [16, 30], [0, 30], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const s2 = interpolate(frame, [34, 48], [0, 30], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const s3 = interpolate(frame, [52, 66], [0, 30], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const kickBack = interpolate(frame, [74, 81, 90], [0, -5, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const wheelDeg = s1 + s2 + s3 + kickBack;

  // Pawl lifts slightly during each tooth passage
  const lift1 = Math.sin(interpolate(frame, [16, 30], [0, Math.PI], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })) * 12;
  const lift2 = Math.sin(interpolate(frame, [34, 48], [0, Math.PI], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })) * 12;
  const lift3 = Math.sin(interpolate(frame, [52, 66], [0, Math.PI], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })) * 12;
  const pawlRot = -(lift1 + lift2 + lift3);

  const lockGlow = interpolate(frame, [74, 82, 102], [0, 1, 0.75], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ background: '#0A0F17', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 36% 48%, #182336 0%, #080C12 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 56,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left: Ratchet Wheel + Locking Pawl SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Guide rotation arc */}
          <path
            d="M 330 330 A 280 280 0 0 1 780 350"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="5"
            strokeDasharray="12 10"
            opacity="0.7"
          />
          <polygon points="786,362 764,342 794,332" fill="#38BDF8" opacity="0.85" />
          <text x="550" y="242" textAnchor="middle" fill="#7DD3FC" fontSize="24" fontWeight="900">
            复利单向推进 ↻
          </text>

          {/* Ratchet wheel at (550, 560) */}
          <g transform={`translate(550, 560) rotate(${wheelDeg})`}>
            <path d={RATCHET_PATH} fill="#1E293B" stroke="#38BDF8" strokeWidth="6" />
            <circle r="118" fill="#0F172A" stroke="#7DD3FC" strokeWidth="4" />
            <circle r="34" fill="#38BDF8" />
          </g>

          {/* Locking Pawl anchored at (820, 440) engaging wheel tooth */}
          <g transform={`translate(835, 445) rotate(${pawlRot})`}>
            <path
              d="M 0 0 L -116 34 L -102 68 L 16 26 Z"
              fill={lockGlow > 0.2 ? '#10B981' : '#F59E0B'}
              stroke="#FEFCE8"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <circle cx="0" cy="12" r="20" fill="#334155" stroke="#E2E8F0" strokeWidth="4" />
          </g>

          {/* Impact Shield Flash at Pawl tip when kickback hits */}
          <circle
            cx="725"
            cy="486"
            r={24 + lockGlow * 34}
            fill="none"
            stroke="#34D399"
            strokeWidth="6"
            opacity={lockGlow}
          />
        </svg>

        {/* Pawl Lock Status Callout below wheel */}
        <div
          style={{
            position: 'absolute',
            left: 245,
            bottom: 84,
            width: 620,
            padding: '18px 30px',
            borderRadius: 16,
            background: lockGlow > 0.2 ? 'rgba(16, 185, 129, 0.18)' : 'rgba(245, 158, 11, 0.14)',
            border: `2px solid ${lockGlow > 0.2 ? '#34D399' : '#FBBF24'}`,
            textAlign: 'center',
            fontSize: 27,
            fontWeight: 900,
            color: lockGlow > 0.2 ? '#ECFDF5' : '#FEF3C7',
          }}
        >
          🔒 {cfg.lockLabel}
        </div>

        {/* Right: 3 Locked Asset Tiers */}
        <div
          style={{
            position: 'absolute',
            left: 980,
            top: 230,
            right: 120,
            display: 'flex',
            flexDirection: 'column',
            gap: 32,
          }}
        >
          {cfg.steps.map((st, idx) => {
            const trig = 20 + idx * 18;
            const p = spring({
              frame: Math.max(0, frame - trig),
              fps,
              config: { damping: 16, stiffness: 170 },
            });
            return (
              <div
                key={idx}
                style={{
                  padding: '32px 36px',
                  borderRadius: 22,
                  background: idx === 2 ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.22), rgba(15, 23, 42, 0.94))' : 'rgba(30, 41, 59, 0.85)',
                  border: `2.5px solid ${idx === 2 ? '#34D399' : '#38BDF8'}`,
                  boxShadow: '0 18px 42px rgba(0, 0, 0, 0.38)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  opacity: p,
                  transform: `translateX(${(1 - p) * 32}px)`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
                  <span
                    style={{
                      padding: '8px 18px',
                      borderRadius: 12,
                      background: idx === 2 ? '#10B981' : '#0EA5E9',
                      color: '#090D14',
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 24,
                      fontWeight: 900,
                    }}
                  >
                    {st.step}
                  </span>
                  <span style={{ fontSize: 33, fontWeight: 900, color: '#F8FAFC' }}>
                    {st.title}
                  </span>
                </div>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 27,
                    fontWeight: 900,
                    color: idx === 2 ? '#34D399' : '#7DD3FC',
                  }}
                >
                  🔒 {st.val}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
