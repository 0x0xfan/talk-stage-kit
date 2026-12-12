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
  title: '多少单能回本？跨过盈亏交叉点后每单纯赚',
  costLabel: '累计总成本（固定投入 + 拿货）',
  revLabel: '累计总营收（单价 ¥89）',
  breakEvenTitle: '第 24 单 · 正式回本',
  lossZone: '回本爬坡期',
  profitZone: '纯利释放区（+68% 净利）',
  background: '#EEF2F7',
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
  meter_rise: {"dur":0.26,"f0":280,"f1":920,"wave":"triangle","toneVol":0.34,"toneDecay":10,"noiseF0":700,"noiseF1":2100,"noiseQ":1.8,"noiseVol":0.22,"noiseDecay":13,"gain":0.64},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'meter_rise', frame: 16, vol: 0.44 }, // 成本线与营收线双线推进
  { name: 'check_ok', frame: 42, vol: 0.62 }, // 穿过盈亏平衡交叉拐点
  { name: 'coin_cash', frame: 78, vol: 0.68 }, // 翠绿纯利扇区展开定格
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

export default function BreakEvenCrossChart(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const drawProg = interpolate(frame, [14, 78], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const crossPop = spring({
    frame: Math.max(0, frame - 42),
    fps,
    config: { damping: 13, stiffness: 185 },
  });

  const endPop = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 14, stiffness: 175 },
  });

  const x0 = 220;
  const x1 = 1720;
  const yB = 880;
  const yT = 240;

  // Cost line: starts at (x0, 710) -> ends at (x1, 460)
  // Rev line: starts at (x0, 880) -> ends at (x1, 250)
  const cY0 = 710;
  const cY1 = 460;
  const rY0 = 880;
  const rY1 = 250;

  // Solve intersection u: 710 - 250*u = 880 - 630*u => 380*u = 170 => u = 0.447368
  const uCross = 170 / 380;
  const cx = x0 + (x1 - x0) * uCross;
  const cy = cY0 + (cY1 - cY0) * uCross;

  const curX = x0 + (x1 - x0) * drawProg;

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
          background: '#EEF2F7',
          backgroundImage:
            'linear-gradient(rgba(15,23,42,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.045) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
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
            color: '#0F172A',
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
            top: 168,
            left: 220,
            display: 'flex',
            gap: 44,
            fontSize: 23,
            fontWeight: 800,
            opacity: titlePop,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12, color: '#047857' }}>
            <span style={{ width: 32, height: 6, borderRadius: 3, background: '#10B981' }} />
            {cfg.revLabel}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12, color: '#DC2626' }}>
            <span style={{ width: 32, height: 6, borderRadius: 3, background: '#EF4444' }} />
            {cfg.costLabel}
          </span>
        </div>

        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <defs>
            <clipPath id="beClip">
              <rect x={x0 - 10} y={yT - 20} width={(x1 - x0) * drawProg + 20} height={yB - yT + 40} />
            </clipPath>
          </defs>

          {/* Grid */}
          {[0.25, 0.5, 0.75, 1].map((g, gi) => {
            const gy = yB - g * (yB - yT);
            return (
              <line
                key={`bg-${gi}`}
                x1={x0}
                y1={gy}
                x2={x1}
                y2={gy}
                stroke="rgba(15,23,42,0.08)"
                strokeWidth={1.5}
              />
            );
          })}
          <line x1={x0} y1={yT} x2={x0} y2={yB} stroke="#64748B" strokeWidth={3} />
          <line x1={x0} y1={yB} x2={x1} y2={yB} stroke="#64748B" strokeWidth={3} />

          <g clipPath="url(#beClip)">
            {/* Loss triangle before crossing */}
            <polygon
              points={`${x0},${cY0} ${cx},${cy} ${x0},${rY0}`}
              fill="rgba(239, 68, 68, 0.14)"
            />
            {/* Profit wedge after crossing */}
            <polygon
              points={`${cx},${cy} ${x1},${rY1} ${x1},${cY1}`}
              fill="rgba(16, 185, 129, 0.2)"
            />

            {/* Cost line */}
            <line
              x1={x0}
              y1={cY0}
              x2={x1}
              y2={cY1}
              stroke="#EF4444"
              strokeWidth={7}
              strokeLinecap="round"
            />
            {/* Revenue line */}
            <line
              x1={x0}
              y1={rY0}
              x2={x1}
              y2={rY1}
              stroke="#10B981"
              strokeWidth={9}
              strokeLinecap="round"
            />
          </g>

          {/* Vertical drop line at break-even */}
          <line
            x1={cx}
            y1={cy}
            x2={cx}
            y2={yB}
            stroke="#0F172A"
            strokeWidth={3}
            strokeDasharray="10 8"
            opacity={crossPop}
          />
          <circle
            cx={cx}
            cy={cy}
            r={16 * crossPop}
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth={6}
            opacity={crossPop}
          />

          {/* Moving tip */}
          {drawProg > 0.02 && (
            <circle
              cx={curX}
              cy={rY0 + (rY1 - rY0) * drawProg}
              r={11}
              fill="#10B981"
            />
          )}
        </svg>

        {/* Zone labels */}
        <div
          style={{
            position: 'absolute',
            left: x0 + 60,
            top: 720,
            fontSize: 24,
            fontWeight: 900,
            color: '#DC2626',
            opacity: drawProg > 0.25 ? 0.9 : 0,
          }}
        >
          {cfg.lossZone}
        </div>

        <div
          style={{
            position: 'absolute',
            left: 1210,
            top: 380,
            padding: '12px 26px',
            borderRadius: 16,
            background: '#059669',
            color: '#FFFFFF',
            fontSize: 27,
            fontWeight: 900,
            boxShadow: '0 12px 28px rgba(5,150,105,0.32)',
            opacity: endPop,
            transform: `scale(${0.86 + 0.14 * endPop})`,
          }}
        >
          {cfg.profitZone}
        </div>

        {/* Break-even callout card */}
        <div
          style={{
            position: 'absolute',
            left: cx - 160,
            top: cy - 110,
            width: 320,
            textAlign: 'center',
            padding: '12px 20px',
            borderRadius: 999,
            background: '#0F172A',
            color: '#FACC15',
            fontSize: 24,
            fontWeight: 900,
            boxShadow: '0 12px 28px rgba(15,23,42,0.28)',
            opacity: crossPop,
            transform: `scale(${crossPop})`,
          }}
        >
          {cfg.breakEvenTitle}
        </div>

        {/* X axis ticks */}
        {['0 单', '24 单（回本）', '50 单', '80 单'].map((tk, ti) => {
          const u = ti === 0 ? 0 : ti === 1 ? uCross : ti === 2 ? 0.72 : 1;
          return (
            <div
              key={`xt-${ti}`}
              style={{
                position: 'absolute',
                left: x0 + (x1 - x0) * u - 90,
                top: yB + 22,
                width: 180,
                textAlign: 'center',
                fontFamily: cfg.monoFontFamily,
                fontSize: 22,
                fontWeight: ti === 1 ? 900 : 700,
                color: ti === 1 ? '#0F172A' : '#64748B',
              }}
            >
              {tk}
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
