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
  durationInFrames: 138,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

type ParticleSpec = {
  id: number;
  sx: number;
  delay: number;
  exitGate: 0 | 1 | 2; // 0 = exit at gate1, 1 = exit at gate2, 2 = pass to pool
  exitSide: -1 | 1;
  endX: number;
};

const PARTICLES: ParticleSpec[] = Array.from({ length: 24 }).map((_, i) => {
  const exitGate: 0 | 1 | 2 = i % 5 === 0 ? 2 : i % 2 === 0 ? 0 : 1;
  const exitSide: -1 | 1 = i % 2 === 0 ? 1 : -1;
  const sx = 620 + ((i * 61) % 680);
  const endX =
    exitGate === 2
      ? 850 + (i % 5) * 55
      : exitSide === -1
        ? 300 - ((i * 23) % 120)
        : 1620 + ((i * 23) % 120);
  return { id: i, sx, delay: 14 + (i % 8) * 5, exitGate, exitSide, endX };
});

export const CONFIG = {
  title: '赚钱从不是讨好所有人，而是用三道筛网把对的人留下来',
  gates: [
    { y: 315, title: '第一筛：过滤爱占便宜的白嫖流量', sideNote: '淘汰 60% 泛粉' },
    { y: 515, title: '第二筛：过滤只问不下的犹豫过客', sideNote: '再筛掉 25% 杂音' },
    { y: 715, title: '第三筛：沉淀高认同高复购客', sideNote: '留存高价值铁粉' },
  ],
  poolBadge: '精准筛选结果 · 高复购蓄水池',
  poolText: '1,000 名路人 → 精准留存 48 名贡献 80% 利润的铁客',
  startFrame: 4,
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
  data_flow: {"dur":0.24,"f0":420,"f1":880,"wave":"sine","toneVol":0.26,"toneDecay":11,"noiseF0":420,"noiseF1":1750,"noiseQ":2,"noiseVol":0.38,"noiseDecay":12,"gain":0.66},
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'data_flow', frame: 18, vol: 0.48 }, // 泛流量小人粒子下落进入三道筛栅
  { name: 'num_tick', frame: 52, vol: 0.4 }, // 经过筛选栅淘汰灰化分流
  { name: 'coin_cash', frame: 88, vol: 0.68 }, // 高价值核心人群精准落入底部金池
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

export default function CrowdFunnelFilter(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const poolP = spring({
    frame: Math.max(0, frame - 88),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  return (
    <AbsoluteFill style={{ background: '#0B111C', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 40%, #162238 0%, #090E16 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 52,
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

        {/* Funnel Silhouette + Gates SVG */}
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0 }}
        >
          {/* Tapered funnel walls */}
          <polygon
            points="520,210 1400,210 1160,790 760,790"
            fill="rgba(30, 41, 59, 0.42)"
            stroke="#334155"
            strokeWidth={4}
          />
          {/* Gate Sieve Lines */}
          {cfg.gates.map((g, gi) => {
            const wHalf = 420 - gi * 85;
            return (
              <g key={gi}>
                <line
                  x1={960 - wHalf}
                  y1={g.y}
                  x2={960 + wHalf}
                  y2={g.y}
                  stroke={gi === 2 ? '#F59E0B' : '#38BDF8'}
                  strokeWidth={5}
                  strokeDasharray="16 10"
                />
              </g>
            );
          })}

          {/* Deterministic Crowd Particles */}
          {PARTICLES.map((pt) => {
            const p = interpolate(frame, [pt.delay, pt.delay + 56], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.inOut(Easing.cubic),
            });
            if (p <= 0) return null;

            let px = pt.sx;
            let py = interpolate(p, [0, 1], [175, 835]);
            let color = '#60A5FA';
            let op = 1;

            if (pt.exitGate === 0) {
              const split = interpolate(p, [0.24, 0.72], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              px = interpolate(split, [0, 1], [pt.sx, pt.endX]);
              py = interpolate(p, [0, 0.24, 1], [175, 305, 420]);
              color = split > 0.1 ? '#64748B' : '#60A5FA';
              op = interpolate(split, [0.55, 1], [0.95, 0.25], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
            } else if (pt.exitGate === 1) {
              const split = interpolate(p, [0.52, 0.92], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              px = interpolate(split, [0, 1], [interpolate(p, [0, 0.52], [pt.sx, 960 + (pt.sx - 960) * 0.5]), pt.endX]);
              py = interpolate(p, [0, 0.52, 1], [175, 505, 620]);
              color = split > 0.1 ? '#64748B' : '#38BDF8';
              op = interpolate(split, [0.55, 1], [0.95, 0.25], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
            } else {
              px = interpolate(p, [0, 1], [pt.sx, pt.endX]);
              py = interpolate(p, [0, 1], [175, 845]);
              color = p > 0.65 ? '#FACC15' : '#38BDF8';
            }

            return (
              <g key={pt.id} opacity={op}>
                <circle cx={px} cy={py - 10} r={8} fill={color} />
                <path
                  d={`M ${px - 10} ${py + 12} C ${px - 10} ${py}, ${px + 10} ${py}, ${px + 10} ${py + 12} Z`}
                  fill={color}
                />
              </g>
            );
          })}
        </svg>

        {/* Gate Label Pills on Right/Left */}
        {cfg.gates.map((g, gi) => (
          <div
            key={gi}
            style={{
              position: 'absolute',
              left: 110,
              top: g.y - 30,
              width: 375,
              padding: '12px 20px',
              borderRadius: 12,
              background: 'rgba(15, 23, 42, 0.88)',
              border: `1.5px solid ${gi === 2 ? '#F59E0B' : 'rgba(56, 189, 248, 0.45)'}`,
              color: '#E2E8F0',
              fontSize: 22,
              fontWeight: 800,
              textAlign: 'right',
            }}
          >
            {g.title}
          </div>
        ))}

        {cfg.gates.map((g, gi) => (
          <div
            key={`r-${gi}`}
            style={{
              position: 'absolute',
              right: 110,
              top: g.y - 28,
              width: 360,
              padding: '12px 22px',
              borderRadius: 12,
              background: gi === 2 ? 'rgba(245, 158, 11, 0.16)' : 'rgba(30, 41, 59, 0.78)',
              border: gi === 2 ? '1.5px solid #F59E0B' : '1px solid rgba(148, 163, 184, 0.25)',
              color: gi === 2 ? '#FDE047' : '#94A3B8',
              fontSize: 23,
              fontWeight: 900,
            }}
          >
            {g.sideNote}
          </div>
        ))}

        {/* Bottom Gold Pool Bar */}
        <div
          style={{
            position: 'absolute',
            left: 240,
            right: 240,
            bottom: 62,
            padding: '24px 44px',
            borderRadius: 20,
            background: 'linear-gradient(90deg, rgba(245, 158, 11, 0.24) 0%, rgba(15, 23, 42, 0.95) 55%)',
            border: '2.5px solid #FBBF24',
            boxShadow: '0 18px 46px rgba(245, 158, 11, 0.28)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            opacity: poolP,
            transform: `translateY(${(1 - poolP) * 20}px)`,
          }}
        >
          <span
            style={{
              padding: '8px 20px',
              borderRadius: 10,
              background: '#F59E0B',
              color: '#111827',
              fontSize: 22,
              fontWeight: 900,
            }}
          >
            {cfg.poolBadge}
          </span>
          <span style={{ fontSize: 32, fontWeight: 900, color: '#FEFCE8' }}>
            {cfg.poolText}
          </span>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
