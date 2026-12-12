import React from 'react';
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
  sfxVolume: 0.58,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  num_tick: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAEAAADKQBqampqampqampqampqampqampqampqamqcnJycnJycnJycnJycnJycnJycnJycnJyczs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv////////////////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAXcAAAAAAAAAylXgWbDAAAAAAD/+zDEAAAGkO9PlBEAAS6c7rMQgAB3VJoAAABg3JRuMfLMn0qQn8hPSpCN+RuepyNO9JwAQyvRpCf////nO5AMWBDgnLv4fwfW+0K22y1IJMYBAAABRHKn0uQypRCh7PMighiZVeSKcf/SGFzKwVMmy7vKyv8fTno8pM1///K9RNxRkdU3Yy4/enQYtyvChMoB9MIs9ap5qamZeGn/+zLEAwBIXMd7/MEAMPoLsLyQpk4kBKYXuqDpkUsUKwUlYSlxOOUrRk0w4ERzlNldm2iuyalrRfvyopP//cpSnOQUcr0mUEY9Ia0kgTYOZs8hE1VRERD3Wghkrg+eIBQQmEBYcaXUbd7JgiPCyJDsjmA2OHuFnRECp4KqQaOAzFj4mO//mtlYrWK1NQLJGpM1Z4iXiYdo9Y2wA/PN//syxAYACNDjdeSIcXEUnyRA8KAAtzdAkFQFEpYmtkKsrG0KwMT9DGMYy/5iCuZXmda5TJ/6rNf9l5k3DKykyzhS9I1DRywh4yKkTISq1qGEMZ6aTVa1r+Va1/a5b5QWdVZrVZFVAFD7lVGC1/K18ODV6uoKFh4qNHMtfPrTTDatyKm/IrNataqHIsUcohB9MXw3kmoAFgAIMBiCaP/7MsQEA8ZwKMpDBGhAAAA0gAAABC1VR9MoIFQzFRQWqFhUi7xUVFvwKKizYsLiN31C+Kios2LC4qRd4qKNgsJKTEFNRTMuMTAxIChiZXRhIDMpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=',
  reveal_chime: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  num_tick: 0.057,
  reveal_chime: 0.52,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 36, vol: 0.4 }, // 赛跑条形图反超换位瞬间
  { name: 'reveal_chime', frame: 76, vol: 0.58 }, // 黑马赛道登顶第一锁定
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.58, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (volume <= 0 || CARD_SFX_CUES.length === 0) return null;
  return (
    <>
      {CARD_SFX_CUES.map((c, idx) => {
        const src = overrides?.[c.name] ?? CARD_SFX_URIS[c.name];
        if (!src) return null;
        const durFrames = Math.min(
          Math.max(4, Math.ceil(((CARD_SFX_DURATIONS[c.name] ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        );
        return (
          <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={durFrames} layout="none">
            <Audio src={src} volume={Math.max(0, Math.min(1, c.vol * volume))} playbackRate={c.rate ?? 1} />
          </Sequence>
        );
      })}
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
