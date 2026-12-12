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
  durationInFrames: 126,
};

export type KpiSparkItem = {
  label: string;
  targetNum: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  delta: string;
  good: boolean;
  color: string;
  points: number[]; // normalized 0..1
  sub: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_KPIS: KpiSparkItem[] = [
  {
    label: '单日自动成交单量',
    targetNum: 86,
    suffix: ' 单',
    delta: '↑ +184%',
    good: true,
    color: '#38BDF8',
    points: [0.18, 0.24, 0.31, 0.42, 0.39, 0.56, 0.72, 0.85, 0.96],
    sub: '近 30 天稳步爬坡趋势',
  },
  {
    label: '单笔实收综合净利率',
    targetNum: 49.4,
    suffix: '%',
    decimals: 1,
    delta: '↑ +16.2pp',
    good: true,
    color: '#34D399',
    points: [0.35, 0.38, 0.44, 0.52, 0.59, 0.68, 0.76, 0.86, 0.94],
    sub: '剔除投流与接口成本后',
  },
  {
    label: '单单人工介入耗时',
    targetNum: 0.4,
    suffix: ' 分',
    decimals: 1,
    delta: '↓ -91% 省时',
    good: true,
    color: '#FBBF24',
    points: [0.92, 0.84, 0.72, 0.58, 0.44, 0.3, 0.22, 0.14, 0.1],
    sub: '从 4.5 分钟降至几乎零介入',
  },
  {
    label: '30 天老客复购占比',
    targetNum: 52,
    suffix: '%',
    delta: '↑ +2.6×',
    good: true,
    color: '#A78BFA',
    points: [0.22, 0.28, 0.34, 0.45, 0.53, 0.62, 0.74, 0.83, 0.92],
    sub: '超过一半营收来自自然回头客',
  },
];

export const CONFIG = {
  title: '跑通自动化第 30 天，四项核心经营指标走势',
  kpis: DEFAULT_KPIS,
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.6,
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
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 12, vol: 0.34, rate: 0.95 }, // KPI 面板 #1 数值滚动
  { name: 'num_tick', frame: 20, vol: 0.34, rate: 0.99 }, // KPI 面板 #2 数值滚动
  { name: 'num_tick', frame: 28, vol: 0.34, rate: 1.03 }, // KPI 面板 #3 数值滚动
  { name: 'num_tick', frame: 36, vol: 0.34, rate: 1.07 }, // KPI 面板 #4 数值滚动
  { name: 'check_ok', frame: 68, vol: 0.58 }, // 四条微趋势折线全部抵达最新峰值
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
}> = ({ volume = 0.6, overrides }) => {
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

export default function SparklineKpiStrip(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const kpis = (cfg.kpis.length >= 4 ? cfg.kpis : DEFAULT_KPIS).slice(0, 4);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const cardW = 824;
  const cardH = 356;
  const gapX = 52;
  const gapY = 44;
  const startX = 110;
  const startY = 210;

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
          background:
            'radial-gradient(ellipse 85% 75% at 50% 45%, #162238 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 110,
            right: 110,
            fontSize: 54,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {kpis.map((kpi, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const x = startX + col * (cardW + gapX);
          const y = startY + row * (cardH + gapY);

          const pop = spring({
            frame: Math.max(0, frame - (8 + idx * 7)),
            fps,
            config: { damping: 15, stiffness: 165 },
          });

          const draw = interpolate(frame, [16 + idx * 8, 66 + idx * 8], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });

          const badgePop = spring({
            frame: Math.max(0, frame - (54 + idx * 7)),
            fps,
            config: { damping: 13, stiffness: 190 },
          });

          const val = kpi.targetNum * draw;
          const valStr =
            (kpi.prefix || '') +
            (kpi.decimals ? val.toFixed(kpi.decimals) : Math.round(val).toString()) +
            (kpi.suffix || '');

          const svgW = 740;
          const svgH = 112;
          const pts = kpi.points;
          const coords = pts.map((p, pi) => ({
            px: (pi / (pts.length - 1)) * (svgW - 24) + 12,
            py: svgH - 14 - p * (svgH - 28),
          }));
          const lineD =
            'M ' + coords.map((c) => `${c.px.toFixed(1)} ${c.py.toFixed(1)}`).join(' L ');
          const areaD = `${lineD} L ${coords[coords.length - 1].px.toFixed(1)} ${svgH} L ${coords[0].px.toFixed(1)} ${svgH} Z`;
          const lastPt = coords[coords.length - 1];

          return (
            <div
              key={`sk-${idx}`}
              style={{
                position: 'absolute',
                left: x,
                top: y,
                width: cardW,
                height: cardH,
                borderRadius: 26,
                background: 'rgba(15, 23, 42, 0.9)',
                border: `1.5px solid ${kpi.color}44`,
                boxShadow: '0 16px 40px rgba(0,0,0,0.38)',
                padding: '32px 40px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: pop,
                transform: `translateY(${(1 - pop) * 20}px) scale(${0.93 + 0.07 * pop})`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 27, fontWeight: 800, color: '#CBD5E1' }}>
                  {kpi.label}
                </span>
                <span
                  style={{
                    padding: '6px 18px',
                    borderRadius: 999,
                    background: 'rgba(16,185,129,0.16)',
                    border: '1px solid rgba(52,211,153,0.4)',
                    color: '#34D399',
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 22,
                    fontWeight: 900,
                    opacity: badgePop,
                    transform: `scale(${0.8 + 0.2 * badgePop})`,
                  }}
                >
                  {kpi.delta}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 78,
                    fontWeight: 900,
                    color: '#F8FAFC',
                    lineHeight: 1,
                  }}
                >
                  {valStr}
                </div>
                <div style={{ fontSize: 21, fontWeight: 600, color: '#64748B' }}>
                  {kpi.sub}
                </div>
              </div>

              <svg width={svgW} height={svgH} style={{ overflow: 'visible' }}>
                <defs>
                  <linearGradient id={`sg-${idx}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={kpi.color} stopOpacity="0.34" />
                    <stop offset="100%" stopColor={kpi.color} stopOpacity="0.0" />
                  </linearGradient>
                  <clipPath id={`sc-${idx}`}>
                    <rect x={0} y={-10} width={svgW * draw} height={svgH + 20} />
                  </clipPath>
                </defs>
                <g clipPath={`url(#sc-${idx})`}>
                  <path d={areaD} fill={`url(#sg-${idx})`} />
                  <path
                    d={lineD}
                    fill="none"
                    stroke={kpi.color}
                    strokeWidth={5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
                {draw > 0.92 && (
                  <circle
                    cx={lastPt.px}
                    cy={lastPt.py}
                    r={9}
                    fill="#FFFFFF"
                    stroke={kpi.color}
                    strokeWidth={4}
                  />
                )}
              </svg>
            </div>
          );
        })}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
