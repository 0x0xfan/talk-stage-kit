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
  durationInFrames: 120,
};

export type BarRaceItem = {
  label: string;
  color?: string;
  highlight?: boolean;
};

export type BarRaceStage = {
  stageLabel: string;
  values: number[];
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_RACE_ITEMS: BarRaceItem[] = [
  { label: '卡券代下', color: '#D9481E', highlight: true },
  { label: '办公会员', color: '#3B82F6' },
  { label: '数码配件', color: '#64748B' },
  { label: '虚拟模板', color: '#0EA5E9' },
  { label: '本地团购', color: '#475569' },
];

const DEFAULT_RACE_STAGES: BarRaceStage[] = [
  { stageLabel: '第 1 周', values: [120, 310, 260, 190, 150] },
  { stageLabel: '第 2 周', values: [340, 380, 310, 250, 210] },
  { stageLabel: '第 3 周', values: [690, 470, 360, 340, 260] },
  { stageLabel: '第 4 周', values: [1180, 560, 420, 460, 310] },
];

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const computeRanks = (vals: number[]): number[] => {
  const indexed = vals.map((v, i) => ({ v, i }));
  indexed.sort((a, b) => b.v - a.v || a.i - b.i);
  const ranks = new Array<number>(vals.length).fill(0);
  indexed.forEach((entry, rank) => {
    ranks[entry.i] = rank;
  });
  return ranks;
};

export const CONFIG = {
  title: '细分赛道四周出单量反超排行',
  items: DEFAULT_RACE_ITEMS,
  stages: DEFAULT_RACE_STAGES,
  unit: '单',
  startFrame: 6,
  raceDurationFrames: 64,
  accentColor: '#D9481E',
  background: '#0F172A',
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
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 10, vol: 0.36, rate: 0.92 }, // 排位条形图反超跳数节拍 #1
  { name: 'num_tick', frame: 22, vol: 0.36, rate: 0.96 }, // 排位条形图反超跳数节拍 #2
  { name: 'num_tick', frame: 34, vol: 0.36 }, // 排位条形图反超跳数节拍 #3
  { name: 'num_tick', frame: 46, vol: 0.36, rate: 1.04 }, // 排位条形图反超跳数节拍 #4
  { name: 'num_tick', frame: 58, vol: 0.36, rate: 1.08 }, // 排位条形图反超跳数节拍 #5
  { name: 'num_tick', frame: 70, vol: 0.36, rate: 1.12 }, // 排位条形图反超跳数节拍 #6
  { name: 'coin_cash', frame: 76, vol: 0.66 }, // 黑马赛道登顶第一锁定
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

export default function BarChartRace(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const safeItems = (
    cfg.items.length > 0 ? cfg.items : DEFAULT_RACE_ITEMS
  ).slice(0, 5);
  const safeStages =
    cfg.stages.length >= 2 ? cfg.stages : DEFAULT_RACE_STAGES;
  const stageSegments = safeStages.length - 1;

  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const raceProgress = interpolate(
    frame,
    [cfg.startFrame, cfg.startFrame + Math.max(12, cfg.raceDurationFrames)],
    [0, stageSegments],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    },
  );

  const s0 = Math.min(stageSegments - 1, Math.floor(raceProgress));
  const s1 = s0 + 1;
  const localT = Easing.inOut(Easing.cubic)(clamp01(raceProgress - s0));

  const vals0 = safeItems.map((_, i) => safeStages[s0].values[i] ?? 0);
  const vals1 = safeItems.map((_, i) => safeStages[s1].values[i] ?? 0);
  const ranks0 = computeRanks(vals0);
  const ranks1 = computeRanks(vals1);

  const currentValues = safeItems.map(
    (_, i) => vals0[i] + (vals1[i] - vals0[i]) * localT,
  );
  const interpolatedRanks = safeItems.map(
    (_, i) => ranks0[i] + (ranks1[i] - ranks0[i]) * localT,
  );

  const maxVal = Math.max(...currentValues, 1);
  const activeStageLabel =
    localT >= 0.5 ? safeStages[s1].stageLabel : safeStages[s0].stageLabel;

  const chartLeft = 110;
  const labelW = 240;
  const maxBarW = 1180;
  const chartTop = 228;
  const rowPitch = safeItems.length >= 5 ? 128 : 152;
  const barH = safeItems.length >= 5 ? 92 : 108;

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
              top: 78,
              left: 110,
              right: 110,
              fontFamily: cfg.fontFamily,
              fontSize: 56,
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
            right: 110,
            bottom: 132,
            fontFamily: cfg.fontFamily,
            fontSize: 84,
            fontWeight: 900,
            color: 'rgba(248, 250, 252, 0.14)',
            letterSpacing: '0.04em',
            pointerEvents: 'none',
          }}
        >
          {activeStageLabel}
        </div>

        <div
          style={{
            position: 'absolute',
            left: chartLeft,
            top: chartTop,
            right: 110,
            height: rowPitch * safeItems.length,
            opacity: enterProgress,
          }}
        >
          {safeItems.map((item, idx) => {
            const val = currentValues[idx];
            const rank = interpolatedRanks[idx];
            const widthPx = Math.max(88, (val / maxVal) * maxBarW);
            const yPx = rank * rowPitch;
            const isLeader = rank < 0.35;
            const barColor = item.highlight
              ? cfg.accentColor
              : item.color ?? '#3B82F6';

            return (
              <div
                key={`race-row-${idx}`}
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 0,
                  height: barH,
                  transform: `translateY(${yPx.toFixed(1)}px)`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 24,
                }}
              >
                <div
                  style={{
                    width: labelW,
                    textAlign: 'right',
                    fontFamily: cfg.fontFamily,
                    fontSize: 38,
                    fontWeight: item.highlight || isLeader ? 900 : 700,
                    color: item.highlight || isLeader ? '#FACC15' : '#F8FAFC',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {item.label}
                </div>

                <div
                  style={{
                    width: widthPx,
                    height: barH,
                    borderRadius: 18,
                    background: item.highlight
                      ? `linear-gradient(90deg, ${barColor} 0%, #F97316 100%)`
                      : barColor,
                    boxShadow: item.highlight
                      ? `0 14px 40px ${barColor}55`
                      : '0 10px 24px rgba(0, 0, 0, 0.25)',
                    border: item.highlight
                      ? '2.5px solid #FACC15'
                      : '1.5px solid rgba(255, 255, 255, 0.14)',
                    flexShrink: 0,
                  }}
                />

                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 42,
                    fontWeight: 900,
                    fontVariantNumeric: 'tabular-nums',
                    color: item.highlight || isLeader ? '#FACC15' : '#F8FAFC',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {Math.round(val).toLocaleString('zh-CN')}
                  <span
                    style={{
                      fontFamily: cfg.fontFamily,
                      fontSize: 32,
                      fontWeight: 700,
                      marginLeft: 6,
                      color: '#94A3B8',
                    }}
                  >
                    {cfg.unit}
                  </span>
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
