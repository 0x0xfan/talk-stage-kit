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

// Deterministic stylized continental dot grid (38 x 16)
const DOT_COORDS: Array<{ x: number; y: number }> = (() => {
  const pts: Array<{ x: number; y: number }> = [];
  for (let row = 0; row < 16; row++) {
    for (let col = 0; col < 38; col++) {
      const n = Math.sin(row * 0.48 + col * 0.27) + Math.cos(col * 0.35 - row * 0.22);
      const inWest = col >= 3 && col <= 15 && row >= 2 && row <= 13 && n > -0.35;
      const inEast = col >= 19 && col <= 35 && row >= 1 && row <= 12 && n > -0.45;
      if (inWest || inEast) {
        pts.push({ x: 170 + col * 42, y: 205 + row * 42 });
      }
    }
  }
  return pts;
})();

export const CONFIG = {
  title: '打通源头直连履约航线：绕开中间层，直接对接高需求枢纽',
  origin: { x: 475, y: 515, label: '核心源头供应基地', sub: '源头集采低成本' },
  routes: [
    { tx: 1095, ty: 345, cx: 790, cy: 195, label: '一线高净值圈', stat: '溢价 +180%', color: '#38BDF8', delay: 32 },
    { tx: 1475, ty: 440, cx: 985, cy: 235, label: '海外直发枢纽', stat: '直达 48h 签收', color: '#FBBF24', delay: 46 },
    { tx: 1315, ty: 685, cx: 905, cy: 650, label: '新兴高增长市场', stat: '复购飙升 3.1×', color: '#34D399', delay: 60 },
  ],
  footerBar: '3 条直线航线跳过 4 层中间经销 · 平均履约时效压缩 65%',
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
  data_flow: {"dur":0.24,"f0":420,"f1":880,"wave":"sine","toneVol":0.26,"toneDecay":11,"noiseF0":420,"noiseF1":1750,"noiseQ":2,"noiseVol":0.38,"noiseDecay":12,"gain":0.66},
  radar_ping: {"dur":0.34,"f0":1046.5,"f1":1040,"wave":"sine","toneVol":0.46,"toneDecay":8,"f2":2093,"f2Vol":0.14,"f2Delay":0,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'data_flow', frame: 32, vol: 0.5, rate: 0.95 }, // 第 1 条直连航线从源头起飞
  { name: 'data_flow', frame: 46, vol: 0.52, rate: 1.02 }, // 第 2 条海外直发航线凌空飞跃
  { name: 'data_flow', frame: 60, vol: 0.54, rate: 1.09 }, // 第 3 条新兴市场航线凌空飞跃
  { name: 'radar_ping', frame: 92, vol: 0.66 }, // 三条航线抵达枢纽荡开波纹总结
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

export default function GeoFlightArcs(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const footP = spring({
    frame: Math.max(0, frame - 92),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const ping = (frame % 36) / 36;

  return (
    <AbsoluteFill style={{ background: '#070D17', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 48%, #0F213B 0%, #060B14 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Latitude / Longitude Cartography Grid */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {[260, 420, 580, 740].map((y, i) => (
            <line key={`lat-${i}`} x1="120" y1={y} x2="1800" y2={y} stroke="rgba(56, 189, 248, 0.1)" strokeWidth="1.5" strokeDasharray="8 8" />
          ))}
          {[320, 640, 960, 1280, 1600].map((x, i) => (
            <line key={`lon-${i}`} x1={x} y1="170" x2={x} y2="870" stroke="rgba(56, 189, 248, 0.1)" strokeWidth="1.5" strokeDasharray="8 8" />
          ))}

          {/* Dot-matrix continents */}
          {DOT_COORDS.map((pt, idx) => (
            <circle key={idx} cx={pt.x} cy={pt.y} r="5.5" fill="rgba(148, 163, 184, 0.26)" />
          ))}

          {/* Flight Arcs */}
          {cfg.routes.map((r, idx) => {
            const p = interpolate(frame, [r.delay, r.delay + 34], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.inOut(Easing.cubic),
            });
            const d = `M ${cfg.origin.x} ${cfg.origin.y} Q ${r.cx} ${r.cy} ${r.tx} ${r.ty}`;
            const curX = (1 - p) * (1 - p) * cfg.origin.x + 2 * (1 - p) * p * r.cx + p * p * r.tx;
            const curY = (1 - p) * (1 - p) * cfg.origin.y + 2 * (1 - p) * p * r.cy + p * p * r.ty;

            return (
              <g key={idx}>
                <path
                  d={d}
                  fill="none"
                  stroke={r.color}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={1400}
                  strokeDashoffset={(1 - p) * 1400}
                />
                {p > 0.02 && p < 0.99 && (
                  <circle cx={curX} cy={curY} r="10" fill="#FFFFFF" />
                )}
                {/* Destination Ripple */}
                {p > 0.88 && (
                  <>
                    <circle cx={r.tx} cy={r.ty} r={14 + ping * 36} fill="none" stroke={r.color} strokeWidth="3" opacity={1 - ping} />
                    <circle cx={r.tx} cy={r.ty} r="13" fill={r.color} stroke="#FFFFFF" strokeWidth="3" />
                  </>
                )}
              </g>
            );
          })}

          {/* Origin Hub Pulse */}
          <circle cx={cfg.origin.x} cy={cfg.origin.y} r={22 + ping * 44} fill="none" stroke="#F59E0B" strokeWidth="4" opacity={1 - ping} />
          <circle cx={cfg.origin.x} cy={cfg.origin.y} r="18" fill="#F59E0B" stroke="#FEF08A" strokeWidth="4" />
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

        {/* Origin Label Card */}
        <div
          style={{
            position: 'absolute',
            left: cfg.origin.x - 165,
            top: cfg.origin.y + 38,
            width: 330,
            padding: '18px 24px',
            borderRadius: 16,
            background: 'rgba(15, 23, 42, 0.92)',
            border: '2.5px solid #F59E0B',
            boxShadow: '0 16px 36px rgba(0, 0, 0, 0.45)',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 27, fontWeight: 900, color: '#FDE047', marginBottom: 4 }}>
            ★ {cfg.origin.label}
          </div>
          <div style={{ fontSize: 21, fontWeight: 700, color: '#CBD5E1' }}>
            {cfg.origin.sub}
          </div>
        </div>

        {/* Destination Labels */}
        {cfg.routes.map((r, idx) => {
          const p = spring({
            frame: Math.max(0, frame - (r.delay + 24)),
            fps,
            config: { damping: 16, stiffness: 170 },
          });
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: r.tx + 28,
                top: r.ty - 46,
                padding: '14px 24px',
                borderRadius: 14,
                background: 'rgba(15, 23, 42, 0.94)',
                border: `2px solid ${r.color}`,
                boxShadow: '0 14px 32px rgba(0, 0, 0, 0.45)',
                opacity: p,
                transform: `translateY(${(1 - p) * 12}px)`,
              }}
            >
              <div style={{ fontSize: 25, fontWeight: 900, color: '#F8FAFC', marginBottom: 4 }}>
                {r.label}
              </div>
              <div style={{ fontFamily: cfg.monoFontFamily, fontSize: 21, fontWeight: 900, color: r.color }}>
                {r.stat}
              </div>
            </div>
          );
        })}

        {/* Bottom Verdict */}
        <div
          style={{
            position: 'absolute',
            left: 240,
            right: 240,
            bottom: 54,
            padding: '20px 44px',
            borderRadius: 18,
            background: 'rgba(56, 189, 248, 0.14)',
            border: '2px solid #38BDF8',
            textAlign: 'center',
            fontSize: 30,
            fontWeight: 900,
            color: '#E0F2FE',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 18}px)`,
          }}
        >
          {cfg.footerBar}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
