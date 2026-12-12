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
  title: '为什么前 3 个月看不出差别，半年后直接拉开 6.4 倍？',
  linearLabel: '无复购纯搬砖（线性封顶）',
  linearEnd: '¥6,200 / 月',
  compoundLabel: '高复购自动化（复利雪球）',
  compoundEnd: '¥39,800 / 月',
  gapBadge: '12 个月剪刀差 6.4×',
  crossLabel: '第 4 月反超拐点',
  background: '#0B1120',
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
  meter_rise: {"dur":0.26,"f0":280,"f1":920,"wave":"triangle","toneVol":0.34,"toneDecay":10,"noiseF0":700,"noiseF1":2100,"noiseQ":1.8,"noiseVol":0.22,"noiseDecay":13,"gain":0.64},
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'meter_rise', frame: 16, vol: 0.46 }, // 线性与复利曲线同步起跑
  { name: 'toast_notify', frame: 42, vol: 0.56 }, // 第 3 月交叉拐点反超瞬间
  { name: 'coin_cash', frame: 78, vol: 0.72 }, // 指数一飞冲天拉出 6.4 倍剪刀差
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

export default function CompoundSnowballCurve(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const drawProg = interpolate(frame, [14, 80], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const endPop = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 13, stiffness: 185 },
  });

  const crossPop = spring({
    frame: Math.max(0, frame - 42),
    fps,
    config: { damping: 14, stiffness: 190 },
  });

  const x0 = 160;
  const x1 = 1440;
  const yBase = 880;
  const chartH = 620;

  // Sample 24 points for smooth curves
  const pts = 24;
  const linPts: string[] = [];
  const expPts: string[] = [];
  const areaPts: string[] = [];

  for (let i = 0; i <= pts; i++) {
    const u = i / pts;
    const x = x0 + (x1 - x0) * u;
    const yLin = yBase - (0.04 + u * 0.24) * chartH;
    const yExp = yBase - (0.02 + Math.pow(u, 2.45) * 0.94) * chartH;
    linPts.push(`${x.toFixed(1)},${yLin.toFixed(1)}`);
    expPts.push(`${x.toFixed(1)},${yExp.toFixed(1)}`);
  }

  const areaPath = `M ${expPts.join(' L ')} L ${[...linPts].reverse().join(' L ')} Z`;
  const linD = `M ${linPts.join(' L ')}`;
  const expD = `M ${expPts.join(' L ')}`;

  // Crossing point roughly at u ~ 0.31
  const crossU = 0.31;
  const crossX = x0 + (x1 - x0) * crossU;
  const crossY = yBase - (0.04 + crossU * 0.24) * chartH;

  const expHeadU = drawProg;
  const headX = x0 + (x1 - x0) * expHeadU;
  const headY = yBase - (0.02 + Math.pow(expHeadU, 2.45) * 0.94) * chartH;
  const linHeadY = yBase - (0.04 + expHeadU * 0.24) * chartH;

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
            'radial-gradient(ellipse 85% 75% at 65% 40%, #17233B 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 120,
            right: 120,
            fontSize: 52,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Legends */}
        <div
          style={{
            position: 'absolute',
            top: 170,
            left: 160,
            display: 'flex',
            gap: 44,
            fontSize: 23,
            fontWeight: 800,
            opacity: titlePop,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12, color: '#FACC15' }}>
            <span style={{ width: 32, height: 6, borderRadius: 3, background: '#FACC15' }} />
            {cfg.compoundLabel}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12, color: '#94A3B8' }}>
            <span style={{ width: 32, height: 5, borderRadius: 3, background: '#64748B' }} />
            {cfg.linearLabel}
          </span>
        </div>

        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <defs>
            <linearGradient id="csArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.03" />
            </linearGradient>
            <clipPath id="csClip">
              <rect
                x={x0 - 10}
                y={180}
                width={(x1 - x0) * drawProg + 20}
                height={740}
              />
            </clipPath>
          </defs>

          {/* Grid lines */}
          {[0.25, 0.5, 0.75, 1].map((g, gi) => {
            const gy = yBase - g * chartH;
            return (
              <line
                key={`g-${gi}`}
                x1={x0}
                y1={gy}
                x2={x1}
                y2={gy}
                stroke="rgba(148,163,184,0.12)"
                strokeWidth={1.5}
              />
            );
          })}
          <line x1={x0} y1={yBase} x2={x1} y2={yBase} stroke="rgba(148,163,184,0.45)" strokeWidth={2.5} />

          {/* Clipped curves & scissor area */}
          <g clipPath="url(#csClip)">
            <path d={areaPath} fill="url(#csArea)" />
            <path
              d={linD}
              fill="none"
              stroke="#64748B"
              strokeWidth={6}
              strokeDasharray="12 10"
              strokeLinecap="round"
            />
            <path
              d={expD}
              fill="none"
              stroke="#FACC15"
              strokeWidth={10}
              strokeLinecap="round"
            />
          </g>

          {/* Moving heads */}
          {drawProg > 0.02 && (
            <>
              <circle cx={headX} cy={linHeadY} r={10} fill="#94A3B8" />
              <circle
                cx={headX}
                cy={headY}
                r={14}
                fill="#FFFFFF"
                stroke="#F59E0B"
                strokeWidth={6}
              />
            </>
          )}

          {/* Inflection cross ring */}
          <circle
            cx={crossX}
            cy={crossY}
            r={26 * crossPop}
            fill="none"
            stroke="#34D399"
            strokeWidth={4}
            opacity={crossPop}
          />
        </svg>

        {/* Inflection callout */}
        <div
          style={{
            position: 'absolute',
            left: crossX - 105,
            top: crossY - 106,
            padding: '7px 18px',
            borderRadius: 999,
            background: 'rgba(16, 185, 129, 0.2)',
            border: '1.5px solid #34D399',
            color: '#6EE7B7',
            fontSize: 22,
            fontWeight: 900,
            opacity: crossPop,
            transform: `scale(${crossPop})`,
            whiteSpace: 'nowrap',
          }}
        >
          {cfg.crossLabel}
        </div>

        {/* Month axis labels */}
        {['第 1 月', '第 4 月', '第 8 月', '第 12 月'].map((ml, mi) => {
          const u = mi === 0 ? 0 : mi === 1 ? 0.31 : mi === 2 ? 0.66 : 1;
          return (
            <div
              key={`ml-${mi}`}
              style={{
                position: 'absolute',
                left: x0 + (x1 - x0) * u - 60,
                top: yBase + 22,
                width: 120,
                textAlign: 'center',
                fontSize: 22,
                fontWeight: 700,
                color: '#94A3B8',
              }}
            >
              {ml}
            </div>
          );
        })}

        {/* Right endpoint readouts */}
        <div
          style={{
            position: 'absolute',
            left: x1 + 28,
            top: yBase - 0.96 * chartH - 36,
            opacity: endPop,
            transform: `translateX(${(1 - endPop) * 20}px)`,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '6px 18px',
              borderRadius: 999,
              background: '#F59E0B',
              color: '#0B1120',
              fontSize: 21,
              fontWeight: 900,
              marginBottom: 10,
            }}
          >
            {cfg.gapBadge}
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 48,
              fontWeight: 900,
              color: '#FACC15',
              lineHeight: 1.05,
            }}
          >
            {cfg.compoundEnd}
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            left: x1 + 28,
            top: yBase - 0.28 * chartH - 28,
            opacity: endPop,
            transform: `translateX(${(1 - endPop) * 20}px)`,
          }}
        >
          <div style={{ fontSize: 21, fontWeight: 700, color: '#94A3B8' }}>
            体力天花板
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 38,
              fontWeight: 900,
              color: '#94A3B8',
              marginTop: 4,
            }}
          >
            {cfg.linearEnd}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
