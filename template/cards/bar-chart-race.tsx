import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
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
};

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
    </AbsoluteFill>
  );
}
