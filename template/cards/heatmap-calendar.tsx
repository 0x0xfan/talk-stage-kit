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
  durationInFrames: 120,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_HEATMAP_CELLS: number[] = [
  1, 1, 2, 1, 2, 2, 3,
  1, 2, 2, 3, 2, 3, 3,
  2, 2, 3, 3, 4, 3, 4,
  2, 3, 3, 4, 3, 4, 4,
  3, 3, 4, 3, 4, 4, 3,
];

const HEAT_COLORS = ['#1E293B', '#14532D', '#15803D', '#22C55E', '#FACC15'] as const;

export const CONFIG = {
  title: '实测三十五天稳定出单热力分布',
  cells: DEFAULT_HEATMAP_CELLS,
  columns: 7,
  totalValue: '486 单',
  totalLabel: '单月累计成交',
  peakCallout: '峰值单日净利 ¥1,680',
  startFrame: 6,
  accentColor: '#FACC15',
  background: '#0B1120',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.62,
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
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 12, vol: 0.34, rate: 0.92 }, // 热力日历对角波浪点亮 #1
  { name: 'num_tick', frame: 20, vol: 0.34, rate: 0.97 }, // 热力日历对角波浪点亮 #2
  { name: 'num_tick', frame: 28, vol: 0.34, rate: 1.02 }, // 热力日历对角波浪点亮 #3
  { name: 'num_tick', frame: 36, vol: 0.34, rate: 1.07 }, // 热力日历对角波浪点亮 #4
  { name: 'num_tick', frame: 44, vol: 0.34, rate: 1.12 }, // 热力日历对角波浪点亮 #5
  { name: 'coin_cash', frame: 56, vol: 0.64 }, // 峰值格脉冲金光汇总大数落定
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
}> = ({ volume = 0.62, overrides }) => {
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

export default function HeatmapCalendar(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const safeCells = cfg.cells.length > 0 ? cfg.cells : DEFAULT_HEATMAP_CELLS;
  const cols = Math.max(4, Math.min(10, cfg.columns));
  const rows = Math.ceil(safeCells.length / cols);

  const cellSize = rows > 5 ? 74 : 92;
  const cellGap = 16;

  const titleEnter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const waveEndFrame = cfg.startFrame + (cols + rows) * 2.4 + 12;
  const summaryPop = spring({
    frame: Math.max(0, frame - (waveEndFrame - 6)),
    fps,
    config: { damping: 13, stiffness: 170 },
  });

  const peakPulse =
    frame >= waveEndFrame
      ? 0.5 + 0.5 * Math.sin(((frame - waveEndFrame) / 14) * Math.PI)
      : 0;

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
              top: 80,
              left: 110,
              right: 110,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 56,
              fontWeight: 900,
              color: '#F8FAFC',
              letterSpacing: '0.02em',
              opacity: titleEnter,
              transform: `translateY(${(1 - titleEnter) * 18}px)`,
            }}
          >
            {cfg.title}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '190px 110px 140px',
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 88,
          }}
        >
          <div
            style={{
              padding: 34,
              borderRadius: 30,
              background: '#131C2E',
              border: '2px solid rgba(248, 250, 252, 0.12)',
              boxShadow: '0 28px 72px rgba(0, 0, 0, 0.48)',
              display: 'grid',
              gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
              gap: cellGap,
            }}
          >
            {safeCells.map((rawLevel, idx) => {
              const c = idx % cols;
              const r = Math.floor(idx / cols);
              const level = Math.max(0, Math.min(4, Math.round(rawLevel)));
              const isPeak = level === 4;

              const delay = cfg.startFrame + (c + r) * 2.4;
              const pop = spring({
                frame: Math.max(0, frame - delay),
                fps,
                config: { damping: 14, stiffness: 210 },
              });

              const fill = isPeak ? cfg.accentColor : HEAT_COLORS[level];

              return (
                <div
                  key={`heat-${idx}`}
                  style={{
                    width: cellSize,
                    height: cellSize,
                    borderRadius: 16,
                    background: fill,
                    opacity: pop,
                    transform: `scale(${
                      0.35 + pop * 0.65 + (isPeak ? peakPulse * 0.05 : 0)
                    })`,
                    boxShadow: isPeak
                      ? `0 0 ${Math.round(18 + peakPulse * 18)}px ${cfg.accentColor}AA`
                      : 'inset 0 1px 0 rgba(255, 255, 255, 0.14)',
                    border: isPeak
                      ? '2.5px solid #FEF08A'
                      : '1px solid rgba(255, 255, 255, 0.06)',
                  }}
                />
              );
            })}
          </div>

          <div
            style={{
              width: 560,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 24,
              opacity: summaryPop,
              transform: `translateY(${(1 - summaryPop) * 32}px)`,
            }}
          >
            <div
              style={{
                fontFamily: cfg.fontFamily,
                fontSize: 36,
                fontWeight: 700,
                color: '#94A3B8',
              }}
            >
              {cfg.totalLabel}
            </div>

            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 108,
                fontWeight: 900,
                lineHeight: 1.04,
                fontVariantNumeric: 'tabular-nums',
                color: cfg.accentColor,
                textShadow: `0 12px 42px ${cfg.accentColor}44`,
              }}
            >
              {cfg.totalValue}
            </div>

            {cfg.peakCallout ? (
              <div
                style={{
                  marginTop: 8,
                  padding: '18px 34px',
                  borderRadius: 20,
                  background: 'rgba(250, 204, 21, 0.12)',
                  border: `2.5px solid ${cfg.accentColor}`,
                  fontFamily: cfg.fontFamily,
                  fontSize: 36,
                  fontWeight: 900,
                  color: '#F8FAFC',
                  lineHeight: 1.3,
                }}
              >
                {cfg.peakCallout}
              </div>
            ) : null}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
