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
  title: '别挤在中心红海原地内卷：把半径扩出去，蓝海大十倍',
  rings: [
    { tag: '第 1 圈 · 核心试跑区', title: '单点打穿前 50 个样本', stat: '验证利润 1×', color: '#FBBF24', r: 105 },
    { tag: '第 2 圈 · 同城辐射带', title: '标准化复制周边同业', stat: '规模放大 4.5×', color: '#38BDF8', r: 215 },
    { tag: '第 3 圈 · 下沉广域蓝海', title: '空缺市场低成本通吃', stat: '盘子扩至 18×', color: '#34D399', r: 325 },
  ],
  blips: [
    { r: 65, deg: -35, ring: 0 },
    { r: 80, deg: 120, ring: 0 },
    { r: 165, deg: 28, ring: 1 },
    { r: 175, deg: -115, ring: 1 },
    { r: 185, deg: 155, ring: 1 },
    { r: 270, deg: -65, ring: 2 },
    { r: 285, deg: 55, ring: 2 },
    { r: 265, deg: 135, ring: 2 },
    { r: 295, deg: -150, ring: 2 },
  ],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.68,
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
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'radar_ping', frame: 16, vol: 0.56, rate: 0.92 }, // 第 1 圈核心试水雷达脉冲扩张
  { name: 'radar_ping', frame: 38, vol: 0.62 }, // 第 2 圈区域辐射雷达脉冲扩张
  { name: 'radar_ping', frame: 60, vol: 0.68, rate: 1.08 }, // 第 3 圈全域蓝海商机节点扫亮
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
}> = ({ volume = 0.68, overrides }) => {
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

export default function RadarTerritoryExpand(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const sweepDeg = interpolate(frame, [10, 135], [0, 360], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cx = 560;
  const cy = 560;

  return (
    <AbsoluteFill style={{ background: '#061112', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 32% 52%, #0E2B2E 0%, #050C0E 100%)',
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

        {/* Left Radar Concentric Stage */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <linearGradient id="radarSweep" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(52, 211, 153, 0.36)" />
              <stop offset="100%" stopColor="rgba(52, 211, 153, 0)" />
            </linearGradient>
          </defs>

          {/* Polar crosshairs */}
          <line x1={cx - 360} y1={cy} x2={cx + 360} y2={cy} stroke="rgba(148, 163, 184, 0.18)" strokeWidth="2" />
          <line x1={cx} y1={cy - 360} x2={cx} y2={cy + 360} stroke="rgba(148, 163, 184, 0.18)" strokeWidth="2" />

          {/* 3 Concentric Territory Rings */}
          {cfg.rings.map((rg, ri) => {
            const rp = spring({
              frame: Math.max(0, frame - (16 + ri * 22)),
              fps,
              config: { damping: 16, stiffness: 140 },
            });
            return (
              <g key={ri} opacity={rp}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={rg.r * rp}
                  fill={`${rg.color}12`}
                  stroke={rg.color}
                  strokeWidth={ri === 2 ? 4 : 3}
                  strokeDasharray={ri === 1 ? '10 8' : undefined}
                />
              </g>
            );
          })}

          {/* Rotating radar sweep sector */}
          <g transform={`translate(${cx}, ${cy}) rotate(${sweepDeg})`}>
            <path d="M 0 0 L 325 0 A 325 325 0 0 1 230 230 Z" fill="url(#radarSweep)" />
            <line x1="0" y1="0" x2="325" y2="0" stroke="#34D399" strokeWidth="3.5" />
          </g>

          {/* Blip Opportunity Pins */}
          {cfg.blips.map((b, bi) => {
            const rp = spring({
              frame: Math.max(0, frame - (22 + b.ring * 22)),
              fps,
              config: { damping: 14, stiffness: 185 },
            });
            const rad = (b.deg * Math.PI) / 180;
            const bx = cx + Math.cos(rad) * b.r;
            const by = cy + Math.sin(rad) * b.r;
            const col = cfg.rings[b.ring].color;
            return (
              <g key={bi} opacity={rp}>
                <circle cx={bx} cy={by} r={16 * rp} fill={`${col}33`} />
                <circle cx={bx} cy={by} r={8 * rp} fill={col} stroke="#FFFFFF" strokeWidth="2.5" />
              </g>
            );
          })}

          {/* Center Anchor */}
          <circle cx={cx} cy={cy} r="14" fill="#FBBF24" stroke="#FFFFFF" strokeWidth="3" />
        </svg>

        {/* Right Tier Expansion Cards */}
        <div
          style={{
            position: 'absolute',
            left: 1010,
            right: 110,
            top: 225,
            display: 'flex',
            flexDirection: 'column',
            gap: 36,
          }}
        >
          {cfg.rings.map((rg, ri) => {
            const rp = spring({
              frame: Math.max(0, frame - (20 + ri * 22)),
              fps,
              config: { damping: 16, stiffness: 165 },
            });
            return (
              <div
                key={ri}
                style={{
                  padding: '32px 36px',
                  borderRadius: 22,
                  background: ri === 2
                    ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(15, 23, 42, 0.94))'
                    : 'rgba(15, 23, 42, 0.88)',
                  border: `2.5px solid ${rg.color}`,
                  boxShadow: '0 18px 42px rgba(0, 0, 0, 0.38)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  opacity: rp,
                  transform: `translateX(${(1 - rp) * 30}px)`,
                }}
              >
                <div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: rg.color, marginBottom: 8 }}>
                    {rg.tag}
                  </div>
                  <div style={{ fontSize: 33, fontWeight: 900, color: '#F8FAFC' }}>
                    {rg.title}
                  </div>
                </div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 30,
                    fontWeight: 900,
                    color: rg.color,
                    padding: '10px 22px',
                    borderRadius: 12,
                    background: `${rg.color}22`,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {rg.stat}
                </div>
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
