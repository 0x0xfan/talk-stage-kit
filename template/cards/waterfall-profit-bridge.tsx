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

export type WaterfallStep = {
  label: string;
  delta: number;
  kind: 'total' | 'minus' | 'plus' | 'net';
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_STEPS: WaterfallStep[] = [
  { label: '单笔实付', delta: 298, kind: 'total' },
  { label: '拿货成本', delta: -68, kind: 'minus' },
  { label: '投流获客', delta: -54, kind: 'minus' },
  { label: '平台与售后', delta: -30, kind: 'minus' },
  { label: '实收净利', delta: 146, kind: 'net' },
];

export const CONFIG = {
  title: '一单 298 元，实际落袋剩多少？',
  steps: DEFAULT_STEPS,
  unit: '¥',
  netBadge: '净利率 49.0%',
  background: '#0B1120',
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
  heavy_press: {"dur":0.28,"f0":120,"f1":36,"wave":"sine","toneVol":0.78,"toneDecay":12,"noiseF0":620,"noiseF1":140,"noiseQ":0.85,"noiseVol":0.44,"noiseDecay":18,"gain":0.9},
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'heavy_press', frame: 16, vol: 0.56 }, // 总售价立柱基准立起
  { name: 'num_tick', frame: 30, vol: 0.44, rate: 1.06 }, // 第 1 项成本瀑布扣除
  { name: 'num_tick', frame: 44, vol: 0.44, rate: 0.98 }, // 第 2 项成本瀑布扣除
  { name: 'num_tick', frame: 58, vol: 0.44, rate: 0.92 }, // 第 3 项成本瀑布扣除
  { name: 'coin_cash', frame: 82, vol: 0.68 }, // 末柱落地封顶亮出真实净利润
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

export default function WaterfallProfitBridge(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const steps = (cfg.steps.length >= 3 ? cfg.steps : DEFAULT_STEPS).slice(0, 6);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  // Compute cumulative bands
  let running = 0;
  let maxVal = 1;
  const computed = steps.map((s) => {
    if (s.kind === 'total') {
      running = s.delta;
      maxVal = Math.max(maxVal, running);
      return { ...s, from: 0, to: running };
    }
    if (s.kind === 'net') {
      maxVal = Math.max(maxVal, running);
      return { ...s, from: 0, to: running, delta: running };
    }
    const prev = running;
    running = running + s.delta;
    maxVal = Math.max(maxVal, prev, running);
    return { ...s, from: prev, to: running };
  });

  const chartLeft = 170;
  const chartRight = 1750;
  const chartBottom = 850;
  const chartH = 520;
  const colW = (chartRight - chartLeft) / computed.length;
  const barW = Math.min(200, colW * 0.56);

  const yOf = (val: number) => chartBottom - (val / maxVal) * chartH;

  const badgePop = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 13, stiffness: 190 },
  });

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
          background: 'radial-gradient(ellipse 85% 75% at 50% 45%, #162238 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 140,
            right: 140,
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Baseline */}
        <div
          style={{
            position: 'absolute',
            left: chartLeft - 30,
            top: chartBottom,
            width: chartRight - chartLeft + 60,
            height: 3,
            background: 'rgba(148, 163, 184, 0.3)',
          }}
        />

        {/* Bridge dashed connectors */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {computed.slice(0, -1).map((c, idx) => {
            const bridgeY = yOf(c.to);
            const x1 = chartLeft + idx * colW + (colW + barW) / 2;
            const x2 = chartLeft + (idx + 1) * colW + (colW - barW) / 2;
            const grow = interpolate(frame, [16 + idx * 14, 28 + idx * 14], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            return (
              <line
                key={`br-${idx}`}
                x1={x1}
                y1={bridgeY}
                x2={x1 + (x2 - x1) * grow}
                y2={bridgeY}
                stroke="rgba(148, 163, 184, 0.45)"
                strokeWidth={2.5}
                strokeDasharray="8 6"
              />
            );
          })}
        </svg>

        {computed.map((c, idx) => {
          const start = 10 + idx * 14;
          const grow = interpolate(frame, [start, start + 18], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });
          const cx = chartLeft + idx * colW + (colW - barW) / 2;
          const yFrom = yOf(c.from);
          const yTo = yOf(c.to);
          const isDown = c.to < c.from;
          const fullH = Math.max(8, Math.abs(yTo - yFrom));
          const curH = fullH * grow;
          const barTop = isDown ? yFrom : yFrom - curH;

          const fill =
            c.kind === 'total'
              ? 'linear-gradient(180deg, #38BDF8 0%, #2563EB 100%)'
              : c.kind === 'minus'
                ? 'linear-gradient(180deg, #FB7185 0%, #DC2626 100%)'
                : 'linear-gradient(180deg, #34D399 0%, #059669 100%)';

          const valColor =
            c.kind === 'total'
              ? '#7DD3FC'
              : c.kind === 'minus'
                ? '#FCA5A5'
                : '#FACC15';

          const sign = c.kind === 'minus' ? '-' : c.kind === 'plus' ? '+' : '';
          const valStr = `${sign}${cfg.unit}${Math.round(Math.abs(c.delta) * grow)}`;

          return (
            <React.Fragment key={`wf-${idx}`}>
              <div
                style={{
                  position: 'absolute',
                  left: cx,
                  top: barTop,
                  width: barW,
                  height: curH,
                  borderRadius: 14,
                  background: fill,
                  border:
                    c.kind === 'net'
                      ? '2.5px solid #FACC15'
                      : '1.5px solid rgba(255,255,255,0.18)',
                  boxShadow:
                    c.kind === 'net'
                      ? '0 18px 46px rgba(16, 185, 129, 0.34)'
                      : '0 10px 26px rgba(0, 0, 0, 0.32)',
                }}
              />

              {/* Value label above top of bar */}
              <div
                style={{
                  position: 'absolute',
                  left: cx - 35,
                  top: Math.min(yFrom, yTo) - 62,
                  width: barW + 70,
                  textAlign: 'center',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: c.kind === 'net' ? 46 : 38,
                  fontWeight: 900,
                  color: valColor,
                  opacity: grow,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {valStr}
              </div>

              {/* X-axis label */}
              <div
                style={{
                  position: 'absolute',
                  left: cx - 30,
                  top: chartBottom + 24,
                  width: barW + 60,
                  textAlign: 'center',
                  fontSize: 30,
                  fontWeight: c.kind === 'net' ? 900 : 700,
                  color: c.kind === 'net' ? '#FACC15' : '#CBD5E1',
                  opacity: titlePop,
                }}
              >
                {c.label}
              </div>

              {c.kind === 'net' && (
                <div
                  style={{
                    position: 'absolute',
                    left: cx - 30,
                    top: Math.min(yFrom, yTo) - 122,
                    width: barW + 60,
                    display: 'flex',
                    justifyContent: 'center',
                    opacity: badgePop,
                    transform: `scale(${0.75 + 0.25 * badgePop})`,
                  }}
                >
                  <span
                    style={{
                      background: '#FACC15',
                      color: '#18181B',
                      fontSize: 24,
                      fontWeight: 900,
                      padding: '6px 18px',
                      borderRadius: 999,
                    }}
                  >
                    {cfg.netBadge}
                  </span>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
