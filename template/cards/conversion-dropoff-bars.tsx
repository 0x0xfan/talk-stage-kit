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

export type DropoffStage = {
  label: string;
  countText: string;
  visualPct: number; // 0.1..1 compressed visual scale
  stepConv?: string; // conversion from prev
  alert?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_STAGES: DropoffStage[] = [
  { label: '首页曝光', countText: '10,000', visualPct: 1.0 },
  { label: '点击进店', countText: '1,800', visualPct: 0.66, stepConv: '18.0%' },
  { label: '私聊咨询', countText: '180', visualPct: 0.3, stepConv: '暴跌 -90%', alert: true },
  { label: '拍下付款', countText: '54', visualPct: 0.2, stepConv: '30.0%' },
  { label: '二次复购', countText: '28', visualPct: 0.14, stepConv: '51.8%' },
];

export const CONFIG = {
  title: '一万次曝光只成 54 单，流量卡死在哪一步？',
  stages: DEFAULT_STAGES,
  alertHeadline: '核心断崖：进店后 90% 直接划走',
  background: '#0B1120',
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
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  alert_warn: {"dur":0.26,"f0":620,"f1":520,"wave":"triangle","toneVol":0.44,"toneDecay":12,"f2":310,"f2Vol":0.22,"f2Delay":0,"f2Decay":14,"pulseHz":11,"gain":0.74},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 14, vol: 0.4, rate: 1.08 }, // 第 1 级转化柱阶梯下落
  { name: 'num_tick', frame: 25, vol: 0.4, rate: 1.02 }, // 第 2 级转化柱阶梯下落
  { name: 'num_tick', frame: 36, vol: 0.4, rate: 0.96 }, // 第 3 级转化柱阶梯下落
  { name: 'num_tick', frame: 47, vol: 0.4, rate: 0.9 }, // 第 4 级转化柱阶梯下落
  { name: 'alert_warn', frame: 74, vol: 0.72 }, // 最大转化断崖红框警报锁定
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

export default function ConversionDropoffBars(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const stages = (cfg.stages.length >= 4 ? cfg.stages : DEFAULT_STAGES).slice(0, 5);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const alertPop = spring({
    frame: Math.max(0, frame - 74),
    fps,
    config: { damping: 13, stiffness: 190 },
  });

  const chartL = 160;
  const chartR = 1760;
  const chartB = 870;
  const maxH = 540;
  const colW = (chartR - chartL) / stages.length;
  const barW = 190;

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
            left: 120,
            right: 120,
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

        {/* Baseline */}
        <div
          style={{
            position: 'absolute',
            left: chartL - 20,
            right: 1920 - chartR - 20,
            top: chartB,
            height: 3,
            background: 'rgba(148, 163, 184, 0.35)',
          }}
        />

        {/* Dropoff SVG connectors */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {stages.slice(0, -1).map((st, idx) => {
            const next = stages[idx + 1];
            const x1 = chartL + idx * colW + colW / 2 + barW / 2;
            const y1 = chartB - st.visualPct * maxH;
            const x2 = chartL + (idx + 1) * colW + colW / 2 - barW / 2;
            const y2 = chartB - next.visualPct * maxH;
            const draw = interpolate(frame, [26 + idx * 12, 46 + idx * 12], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const isAlert = Boolean(next.alert);
            return (
              <path
                key={`cd-l-${idx}`}
                d={`M ${x1} ${y1 + 20} C ${(x1 + x2) / 2} ${y1 + 20}, ${(x1 + x2) / 2} ${y2 + 20}, ${x2} ${y2 + 20}`}
                fill="none"
                stroke={isAlert ? '#EF4444' : 'rgba(148,163,184,0.45)'}
                strokeWidth={isAlert ? 5 : 3}
                strokeDasharray="10 6"
                opacity={draw}
              />
            );
          })}
        </svg>

        {stages.map((st, idx) => {
          const cx = chartL + idx * colW + colW / 2;
          const grow = interpolate(frame, [12 + idx * 11, 40 + idx * 11], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });
          const h = st.visualPct * maxH * grow;
          const isAlert = Boolean(st.alert);

          const convPop = spring({
            frame: Math.max(0, frame - (30 + idx * 11)),
            fps,
            config: { damping: 14, stiffness: 185 },
          });

          return (
            <React.Fragment key={`cd-b-${idx}`}>
              {/* Step conversion pill between previous bar and current */}
              {idx > 0 && st.stepConv && (
                <div
                  style={{
                    position: 'absolute',
                    left: cx - colW / 2 - 84,
                    top: isAlert ? 470 : 340 + idx * 50,
                    width: 168,
                    textAlign: 'center',
                    padding: '6px 10px',
                    borderRadius: 999,
                    background: isAlert ? '#DC2626' : 'rgba(30, 41, 59, 0.95)',
                    border: isAlert
                      ? '2px solid #FCA5A5'
                      : '1px solid rgba(148,163,184,0.35)',
                    color: isAlert ? '#FFFFFF' : '#94A3B8',
                    fontFamily: cfg.monoFontFamily,
                    fontSize: isAlert ? 22 : 20,
                    fontWeight: 900,
                    boxShadow: isAlert ? '0 8px 24px rgba(220,38,38,0.45)' : 'none',
                    opacity: convPop,
                    transform: `scale(${0.8 + 0.2 * convPop})`,
                  }}
                >
                  {st.stepConv}
                </div>
              )}

              {/* Column bar */}
              <div
                style={{
                  position: 'absolute',
                  left: cx - barW / 2,
                  top: chartB - h,
                  width: barW,
                  height: h,
                  borderTopLeftRadius: 16,
                  borderTopRightRadius: 16,
                  background: isAlert
                    ? 'linear-gradient(180deg, #FB7185 0%, #DC2626 100%)'
                    : 'linear-gradient(180deg, #38BDF8 0%, #1D4ED8 100%)',
                  border: isAlert
                    ? '2.5px solid #FCA5A5'
                    : '1.5px solid rgba(255,255,255,0.18)',
                  boxShadow: isAlert
                    ? '0 0 34px rgba(239,68,68,0.35)'
                    : '0 8px 22px rgba(0,0,0,0.3)',
                }}
              />

              {/* Top numeric value */}
              <div
                style={{
                  position: 'absolute',
                  left: cx - 120,
                  top: chartB - h - 56,
                  width: 240,
                  textAlign: 'center',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 38,
                  fontWeight: 900,
                  color: isAlert ? '#FDA4AF' : '#F8FAFC',
                  opacity: grow,
                }}
              >
                {st.countText}
              </div>

              {/* Footer stage label */}
              <div
                style={{
                  position: 'absolute',
                  left: cx - 120,
                  top: chartB + 26,
                  width: 240,
                  textAlign: 'center',
                  fontSize: 28,
                  fontWeight: isAlert ? 900 : 700,
                  color: isAlert ? '#FCA5A5' : '#CBD5E1',
                }}
              >
                {st.label}
              </div>
            </React.Fragment>
          );
        })}

        {/* Red dropoff alert callout banner */}
        <div
          style={{
            position: 'absolute',
            right: 130,
            top: 235,
            padding: '18px 30px',
            borderRadius: 18,
            background: 'rgba(220, 38, 38, 0.18)',
            border: '2px solid #EF4444',
            color: '#FECACA',
            fontSize: 27,
            fontWeight: 900,
            boxShadow: '0 14px 36px rgba(220,38,38,0.28)',
            opacity: alertPop,
            transform: `translateY(${(1 - alertPop) * 16}px) scale(${0.92 + 0.08 * alertPop})`,
          }}
        >
          ⚠ {cfg.alertHeadline}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
