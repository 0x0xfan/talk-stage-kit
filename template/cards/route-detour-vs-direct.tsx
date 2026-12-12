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

export const CONFIG = {
  title: '别人绕过四道弯路熬了半个月，直连方案两点一线直接穿透',
  startPoint: { x: 260, y: 760, label: '起点 · 需求发起' },
  endPoint: { x: 1640, y: 280, label: '终点 · 稳定复购收益' },
  detours: [
    { x: 460, y: 840, name: '人工逐条问价' },
    { x: 890, y: 830, name: '表格来回对账' },
    { x: 1220, y: 775, name: '手动发货等回复' },
    { x: 1510, y: 615, name: '反复核对售后' },
  ],
  directTag: '直连通道 · 省时 92% · 零人工绕路',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.7,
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
  curtain_whoosh: {"dur":0.26,"f0":140,"f1":72,"wave":"sine","toneVol":0.3,"toneDecay":12,"noiseF0":260,"noiseF1":1550,"noiseQ":1.1,"noiseVol":0.56,"noiseDecay":11,"gain":0.74},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 18, vol: 0.38, rate: 0.92 }, // 红线绕行第 1 座低效中转站
  { name: 'num_tick', frame: 30, vol: 0.38, rate: 0.94 }, // 红线绕行第 2 座低效中转站
  { name: 'num_tick', frame: 42, vol: 0.38, rate: 0.96 }, // 红线绕行第 3 座低效中转站
  { name: 'num_tick', frame: 54, vol: 0.38, rate: 0.98 }, // 红线绕行第 4 座低效中转站
  { name: 'curtain_whoosh', frame: 66, vol: 0.64 }, // 青绿直连线一箭穿透绕路障碍
  { name: 'coin_cash', frame: 84, vol: 0.68 }, // 省时 78% 成本减半对比徽章弹出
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
}> = ({ volume = 0.7, overrides }) => {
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

export default function RouteDetourVsDirect(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const detourP = interpolate(frame, [16, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const directP = interpolate(frame, [66, 98], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const badgeP = spring({
    frame: Math.max(0, frame - 84),
    fps,
    config: { damping: 16, stiffness: 175 },
  });

  const detourOpacity = interpolate(frame, [70, 92], [1, 0.45], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ background: '#0B121E', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 48%, #132238 0%, #070C15 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Urban Street Map Grid */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Orthogonal city grid */}
          {[220, 340, 460, 580, 700, 820].map((y, i) => (
            <line key={`hy-${i}`} x1="120" y1={y} x2="1800" y2={y} stroke="rgba(148, 163, 184, 0.1)" strokeWidth="2" />
          ))}
          {[260, 460, 660, 860, 1060, 1260, 1460, 1660].map((x, i) => (
            <line key={`vx-${i}`} x1={x} y1="160" x2={x} y2="920" stroke="rgba(148, 163, 184, 0.1)" strokeWidth="2" />
          ))}

          {/* Red Winding Detour Path */}
          <path
            d="M 260 760 L 460 840 L 890 830 L 1220 775 L 1510 615 L 1640 280"
            fill="none"
            stroke="#EF4444"
            strokeWidth="7"
            strokeDasharray="16 12"
            strokeOpacity={detourOpacity}
            strokeDashoffset={(1 - detourP) * 1800}
          />
          {cfg.detours.map((d, di) => {
            const p = interpolate(detourP, [0.15 + di * 0.18, 0.25 + di * 0.18], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            return (
              <circle
                key={di}
                cx={d.x}
                cy={d.y}
                r="14"
                fill="#1E293B"
                stroke="#EF4444"
                strokeWidth="5"
                opacity={p * detourOpacity}
              />
            );
          })}

          {/* Direct Laser Beam Route (A -> B) */}
          <line
            x1={cfg.startPoint.x}
            y1={cfg.startPoint.y}
            x2={interpolate(directP, [0, 1], [cfg.startPoint.x, cfg.endPoint.x])}
            y2={interpolate(directP, [0, 1], [cfg.startPoint.y, cfg.endPoint.y])}
            stroke="#10B981"
            strokeWidth="26"
            strokeOpacity="0.24"
            strokeLinecap="round"
          />
          <line
            x1={cfg.startPoint.x}
            y1={cfg.startPoint.y}
            x2={interpolate(directP, [0, 1], [cfg.startPoint.x, cfg.endPoint.x])}
            y2={interpolate(directP, [0, 1], [cfg.startPoint.y, cfg.endPoint.y])}
            stroke="#34D399"
            strokeWidth="10"
            strokeLinecap="round"
          />

          {/* Origin & Destination Pins */}
          <circle cx={cfg.startPoint.x} cy={cfg.startPoint.y} r="22" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="5" />
          <circle cx={cfg.endPoint.x} cy={cfg.endPoint.y} r="26" fill="#10B981" stroke="#FFFFFF" strokeWidth="5" />
        </svg>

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

        {/* Start & End Labels */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            top: 635,
            padding: '14px 26px',
            borderRadius: 14,
            background: '#0F172A',
            border: '2px solid #38BDF8',
            fontSize: 27,
            fontWeight: 900,
            color: '#E0F2FE',
          }}
        >
          ● {cfg.startPoint.label}
        </div>

        <div
          style={{
            position: 'absolute',
            right: 110,
            top: 170,
            padding: '14px 28px',
            borderRadius: 14,
            background: '#064E3B',
            border: '2.5px solid #34D399',
            fontSize: 28,
            fontWeight: 900,
            color: '#ECFDF5',
          }}
        >
          ★ {cfg.endPoint.label}
        </div>

        {/* Detour Stop Tags */}
        {cfg.detours.map((d, di) => {
          const p = interpolate(detourP, [0.15 + di * 0.18, 0.25 + di * 0.18], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return (
            <div
              key={di}
              style={{
                position: 'absolute',
                left: d.x - 110,
                top: d.y + 26,
                width: 220,
                padding: '10px 14px',
                borderRadius: 10,
                background: 'rgba(127, 29, 29, 0.85)',
                border: '1.5px solid #EF4444',
                textAlign: 'center',
                fontSize: 22,
                fontWeight: 800,
                color: '#FECACA',
                opacity: p * detourOpacity,
              }}
            >
              {d.name}
            </div>
          );
        })}

        {/* Direct Center Badge on the Straight Line */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 472,
            transform: `translate(-50%, -50%) rotate(-19deg) scale(${0.85 + badgeP * 0.15})`,
            padding: '18px 42px',
            borderRadius: 18,
            background: '#10B981',
            color: '#022C22',
            fontSize: 34,
            fontWeight: 900,
            boxShadow: '0 20px 50px rgba(16, 185, 129, 0.45)',
            opacity: badgeP,
            whiteSpace: 'nowrap',
          }}
        >
          ⚡ {cfg.directTag}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
