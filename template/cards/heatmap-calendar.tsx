import React from 'react';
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
  sfxVolume: 0.56,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  reveal_chime: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  reveal_chime: 0.52,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'reveal_chime', frame: 56, vol: 0.58 }, // 峰值格脉冲金光汇总大数落定
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.56, overrides }) => {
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
