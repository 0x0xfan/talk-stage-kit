import React, { useMemo } from 'react';
import {
  AbsoluteFill,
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
  durationInFrames: 126,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '新旧两种打法的六维能力碾压',
  axes: ['毛利率', '交付速度', '抗风控', '复购率', '上手门槛', '收入上限'],
  baseLabel: '纯人工老路子',
  baseValues: [44, 32, 48, 30, 56, 38],
  heroLabel: '自动化标准方案',
  heroValues: [90, 94, 86, 88, 82, 95],
  highlights: [
    { label: '交付效率', delta: '+62 分', note: '脚本自动闭环，摆脱人盯人' },
    { label: '复购留存', delta: '+58 分', note: '标准化体验稳定承接续费' },
    { label: '收入天花板', delta: '+57 分', note: '边际成本归零支持并发放大' },
  ],
  heroColor: '#F59E0B',
  baseColor: '#64748B',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.64,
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
  data_flow: {"dur":0.24,"f0":420,"f1":880,"wave":"sine","toneVol":0.26,"toneDecay":11,"noiseF0":420,"noiseF1":1750,"noiseQ":2,"noiseVol":0.38,"noiseDecay":12,"gain":0.66},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'radar_ping', frame: 18, vol: 0.42 }, // 旧方案灰虚线蛛网落位
  { name: 'data_flow', frame: 36, vol: 0.56 }, // 新方案高光六维多边形弹性张开
  { name: 'check_ok', frame: 54, vol: 0.48, rate: 0.96 }, // 领先维度指标 #1 标亮
  { name: 'check_ok', frame: 63, vol: 0.48, rate: 1.02 }, // 领先维度指标 #2 标亮
  { name: 'check_ok', frame: 72, vol: 0.48, rate: 1.08 }, // 领先维度指标 #3 标亮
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
}> = ({ volume = 0.64, overrides }) => {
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

export default function RadarSixDimension(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const gridPop = spring({
    frame: Math.max(0, frame - (cfg.startFrame + 4)),
    fps,
    config: { damping: 18, stiffness: 145 },
  });

  const basePop = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 16, stiffness: 155 },
  });

  const heroPop = spring({
    frame: Math.max(0, frame - 36),
    fps,
    config: { damping: 13, stiffness: 165 },
  });

  const cx = 620;
  const cy = 585;
  const maxR = 275;
  const axes = cfg.axes.slice(0, 6);

  const ptAt = (idx: number, val01: number) => {
    const angle = -Math.PI / 2 + (idx * Math.PI * 2) / 6;
    return {
      x: cx + Math.cos(angle) * maxR * val01,
      y: cy + Math.sin(angle) * maxR * val01,
    };
  };

  const ringPoints = (r01: number) =>
    axes
      .map((_, i) => {
        const p = ptAt(i, r01);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ');

  const polyPoints = (vals: number[], prog: number) =>
    axes
      .map((_, i) => {
        const v = ((vals[i] ?? 50) / 100) * prog;
        const p = ptAt(i, v);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ');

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
          background: 'radial-gradient(ellipse 85% 75% at 38% 50%, #162238 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 110,
            right: 110,
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <g opacity={gridPop}>
            {[0.33, 0.66, 1].map((r, idx) => (
              <polygon
                key={`ring-${idx}`}
                points={ringPoints(r)}
                fill="none"
                stroke="rgba(148, 163, 184, 0.24)"
                strokeWidth={idx === 2 ? 2.5 : 1.5}
              />
            ))}
            {axes.map((_, i) => {
              const p = ptAt(i, 1);
              return (
                <line
                  key={`ax-${i}`}
                  x1={cx}
                  y1={cy}
                  x2={p.x}
                  y2={p.y}
                  stroke="rgba(148, 163, 184, 0.22)"
                  strokeWidth={1.5}
                />
              );
            })}
          </g>

          {/* Base polygon */}
          <polygon
            points={polyPoints(cfg.baseValues, basePop)}
            fill="rgba(100, 116, 139, 0.2)"
            stroke={cfg.baseColor}
            strokeWidth={3}
            strokeDasharray="10 7"
            opacity={basePop}
          />

          {/* Hero polygon */}
          <polygon
            points={polyPoints(cfg.heroValues, heroPop)}
            fill="rgba(245, 158, 11, 0.28)"
            stroke={cfg.heroColor}
            strokeWidth={4.5}
            opacity={heroPop}
          />

          {axes.map((_, i) => {
            const v = ((cfg.heroValues[i] ?? 80) / 100) * heroPop;
            const p = ptAt(i, v);
            return (
              <circle
                key={`dot-${i}`}
                cx={p.x}
                cy={p.y}
                r={8}
                fill="#FACC15"
                stroke="#0B1120"
                strokeWidth={3}
                opacity={heroPop}
              />
            );
          })}
        </svg>

        {/* Axis labels */}
        {axes.map((lbl, i) => {
          const p = ptAt(i, 1.2);
          return (
            <div
              key={`lbl-${i}`}
              style={{
                position: 'absolute',
                left: p.x - 100,
                top: p.y - 24,
                width: 200,
                textAlign: 'center',
                fontSize: 30,
                fontWeight: 800,
                color: '#E2E8F0',
                opacity: gridPop,
              }}
            >
              {lbl}
            </div>
          );
        })}

        {/* Right Side Legend & Highlights */}
        <div
          style={{
            position: 'absolute',
            left: 1120,
            top: 230,
            right: 120,
            display: 'flex',
            flexDirection: 'column',
            gap: 28,
          }}
        >
          <div style={{ display: 'flex', gap: 36, opacity: basePop }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  background: cfg.heroColor,
                  display: 'inline-block',
                }}
              />
              <span style={{ fontSize: 30, fontWeight: 900, color: '#FEF3C7' }}>
                {cfg.heroLabel}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  border: `3px dashed ${cfg.baseColor}`,
                  display: 'inline-block',
                }}
              />
              <span style={{ fontSize: 28, fontWeight: 700, color: '#94A3B8' }}>
                {cfg.baseLabel}
              </span>
            </div>
          </div>

          {cfg.highlights.map((h, idx) => {
            const hPop = spring({
              frame: Math.max(0, frame - (54 + idx * 9)),
              fps,
              config: { damping: 16, stiffness: 165 },
            });
            return (
              <div
                key={`hi-${idx}`}
                style={{
                  borderRadius: 20,
                  background: 'rgba(30, 41, 59, 0.85)',
                  border: '1.5px solid rgba(245, 158, 11, 0.35)',
                  padding: '26px 32px',
                  opacity: hPop,
                  transform: `translateX(${(1 - hPop) * 28}px)`,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC' }}>
                    {h.label}
                  </span>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 40,
                      fontWeight: 900,
                      color: '#FACC15',
                    }}
                  >
                    {h.delta}
                  </span>
                </div>
                <div style={{ fontSize: 25, fontWeight: 600, color: '#94A3B8', marginTop: 8 }}>
                  {h.note}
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
