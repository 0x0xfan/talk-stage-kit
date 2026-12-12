import React, { useId, useMemo } from 'react';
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
  durationInFrames: 120,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export const CONFIG = {
  title: '实测跑通整套复购链路后，真实净毛利率有多高',
  value: 82,
  minValue: 0,
  maxValue: 100,
  valuePrefix: '+',
  unit: '%',
  decimals: 0,
  metricLabel: '后台实测综合毛利率',
  zones: ['#16A34A', '#FACC15', '#DC2626'] as [string, string, string],
  startFrame: 8,
  background: '#0F172A',
  accentColor: '#D9481E',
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
  reel_stop: {"dur":0.095,"f0":320,"f1":92,"wave":"triangle","toneVol":0.56,"toneDecay":30,"f2":1480,"f2End":740,"f2Vol":0.26,"f2Decay":48,"noiseF0":1900,"noiseF1":700,"noiseQ":1.4,"noiseVol":0.28,"noiseDecay":52,"gain":0.8},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'meter_rise', frame: 10, vol: 0.6 }, // 低阻尼仪表盘指针猛然飙升
  { name: 'reel_stop', frame: 42, vol: 0.68 }, // 指针超调回落锁定实测分值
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

export default function GaugeMeterSurge(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);
  const uid = useId().replace(/:/g, '');

  const span = Math.max(0.0001, cfg.maxValue - cfg.minValue);
  const targetRatio = clamp01((cfg.value - cfg.minValue) / span);

  const needleSpring = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 9, stiffness: 115, mass: 0.95 },
  });

  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const rawRatio = targetRatio * needleSpring;
  const clampedRatio = clamp01(rawRatio);
  const startDeg = -125;
  const sweepDeg = 250;
  const needleDeg = startDeg + rawRatio * sweepDeg;

  const cx = 340;
  const cy = 320;
  const r = 240;

  const polarToCartesian = (deg: number, radiusPx: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return {
      x: cx + radiusPx * Math.cos(rad),
      y: cy + radiusPx * Math.sin(rad),
    };
  };

  const arcStart = polarToCartesian(startDeg, r);
  const arcEnd = polarToCartesian(startDeg + sweepDeg, r);
  const arcPath = `M ${arcStart.x.toFixed(2)} ${arcStart.y.toFixed(
    2,
  )} A ${r} ${r} 0 1 1 ${arcEnd.x.toFixed(2)} ${arcEnd.y.toFixed(2)}`;
  const arcTotalLen = (sweepDeg / 360) * 2 * Math.PI * r;

  const displayNum = (cfg.minValue + span * clampedRatio).toFixed(cfg.decimals);
  const ticks = [0, 0.25, 0.5, 0.75, 1];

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
          background: cfg.background,
          overflow: 'hidden',
          fontFamily: cfg.fontFamily,
        }}
      >
        {cfg.title ? (
          <div
            style={{
              position: 'absolute',
              top: 82,
              left: 120,
              right: 120,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 54,
              fontWeight: 900,
              color: '#F8FAFC',
              letterSpacing: '0.02em',
              opacity: enterProgress,
              transform: `translateY(${(1 - enterProgress) * 18}px)`,
            }}
          >
            {cfg.title}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: cfg.title ? 56 : 0,
            paddingBottom: 60,
            opacity: enterProgress,
            transform: `scale(${0.94 + enterProgress * 0.06})`,
          }}
        >
          <div style={{ position: 'relative', width: 680, height: 560 }}>
            <svg
              width={680}
              height={560}
              viewBox="0 0 680 560"
              style={{ overflow: 'visible' }}
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={`gauge-grad-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={cfg.zones[0]} />
                  <stop offset="50%" stopColor={cfg.zones[1]} />
                  <stop offset="100%" stopColor={cfg.zones[2]} />
                </linearGradient>
              </defs>

              <path
                d={arcPath}
                fill="none"
                stroke="rgba(248, 250, 252, 0.12)"
                strokeWidth={34}
                strokeLinecap="round"
              />

              <path
                d={arcPath}
                fill="none"
                stroke={`url(#gauge-grad-${uid})`}
                strokeWidth={34}
                strokeLinecap="round"
                strokeDasharray={`${(clampedRatio * arcTotalLen).toFixed(
                  1,
                )} ${arcTotalLen.toFixed(1)}`}
              />

              {ticks.map((tickFrac) => {
                const deg = startDeg + tickFrac * sweepDeg;
                const p1 = polarToCartesian(deg, r - 38);
                const p2 = polarToCartesian(deg, r - 22);
                const labelPos = polarToCartesian(deg, r - 64);
                const tickVal = Math.round(cfg.minValue + span * tickFrac);
                return (
                  <g key={`tick-${tickFrac}`}>
                    <line
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke="rgba(248, 250, 252, 0.45)"
                      strokeWidth={3}
                      strokeLinecap="round"
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y + 7}
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize={22}
                      fontWeight={700}
                      fontFamily={cfg.monoFontFamily}
                    >
                      {tickVal}
                    </text>
                  </g>
                );
              })}

              <g transform={`translate(${cx}, ${cy}) rotate(${needleDeg})`}>
                <polygon points="-8,24 8,24 3,-198 -3,-198" fill="#F8FAFC" />
                <circle cx={0} cy={0} r={22} fill="#F8FAFC" />
                <circle cx={0} cy={0} r={10} fill={cfg.accentColor} />
              </g>
            </svg>

            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 376,
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 108,
                  fontWeight: 900,
                  lineHeight: 1.05,
                  fontVariantNumeric: 'tabular-nums',
                  color: '#FACC15',
                  textShadow: '0 8px 32px rgba(250, 204, 21, 0.28)',
                }}
              >
                {cfg.valuePrefix}
                {displayNum}
                <span style={{ fontSize: 52, marginLeft: 6, color: '#F8FAFC' }}>
                  {cfg.unit}
                </span>
              </div>
              {cfg.metricLabel ? (
                <div
                  style={{
                    marginTop: 12,
                    fontFamily: cfg.fontFamily,
                    fontSize: 34,
                    fontWeight: 700,
                    color: '#94A3B8',
                    letterSpacing: '0.03em',
                  }}
                >
                  {cfg.metricLabel}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
