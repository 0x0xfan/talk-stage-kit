import React from 'react';
import {
  AbsoluteFill,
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
};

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
    </AbsoluteFill>
  );
}
