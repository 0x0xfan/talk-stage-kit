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
  durationInFrames: 135,
};

export type MatrixCellVal = {
  kind: 'yes' | 'no' | 'mid';
  text: string;
};

export type MatrixColumn = {
  name: string;
  sub: string;
  winner?: boolean;
  cells: MatrixCellVal[];
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_CRITERIA = [
  '启动资金门槛',
  '24h 自动履约',
  '单客复购率',
  '零囤货风险',
  '单人可承载',
];

const DEFAULT_COLUMNS: MatrixColumn[] = [
  {
    name: '纯人工搬砖',
    sub: '低门槛苦力',
    cells: [
      { kind: 'yes', text: '极低' },
      { kind: 'no', text: '全人工' },
      { kind: 'no', text: '< 8%' },
      { kind: 'yes', text: '无囤货' },
      { kind: 'no', text: '极易崩' },
    ],
  },
  {
    name: '重资产压货',
    sub: '传统铺货模式',
    cells: [
      { kind: 'no', text: '3 万+' },
      { kind: 'mid', text: '半自动' },
      { kind: 'mid', text: '18%' },
      { kind: 'no', text: '压库存' },
      { kind: 'no', text: '需客服' },
    ],
  },
  {
    name: 'API 自动中枢',
    sub: '轻量化标准品',
    winner: true,
    cells: [
      { kind: 'yes', text: '百元级' },
      { kind: 'yes', text: '3 秒达' },
      { kind: 'yes', text: '46%+' },
      { kind: 'yes', text: '零库存' },
      { kind: 'yes', text: '可多开' },
    ],
  },
  {
    name: '定制外包团',
    sub: '高客单非标',
    cells: [
      { kind: 'mid', text: '中偏高' },
      { kind: 'no', text: '难标准' },
      { kind: 'mid', text: '22%' },
      { kind: 'yes', text: '按单接' },
      { kind: 'no', text: '上限低' },
    ],
  },
];

export const CONFIG = {
  title: '四套冷启动方案硬指标横评',
  criteria: DEFAULT_CRITERIA,
  columns: DEFAULT_COLUMNS,
  winnerBadge: '综合首选',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.54,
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
  { name: 'num_tick', frame: 44, vol: 0.36 }, // 矩阵指标横评逐项打分亮灯
  { name: 'reveal_chime', frame: 78, vol: 0.58 }, // 金色高亮整列锁定满贯王牌
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.54, overrides }) => {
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

export default function FeatureMatrixPk(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const criteria = cfg.criteria.slice(0, 5);
  const columns = cfg.columns.slice(0, 4);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const lockPhase = interpolate(frame, [72, 92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 13, stiffness: 190 },
  });

  const tableLeft = 110;
  const labelW = 360;
  const colW = 335;
  const headerTop = 216;
  const rowStart = 342;
  const rowH = 122;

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
            top: 76,
            left: 110,
            right: 110,
            fontSize: 58,
            fontWeight: 900,
            color: '#0F172A',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Winner column highlight frame */}
        {columns.map((col, ci) => {
          if (!col.winner) return null;
          const x = tableLeft + labelW + ci * colW;
          return (
            <div
              key={`win-bg-${ci}`}
              style={{
                position: 'absolute',
                left: x - 6,
                top: headerTop - 16,
                width: colW + 12,
                height: 126 + criteria.length * rowH + 22,
                borderRadius: 22,
                background: `rgba(255, 255, 255, ${0.4 + lockPhase * 0.56})`,
                border: `3px solid rgba(217, 72, 30, ${lockPhase})`,
                boxShadow: `0 22px 54px rgba(217, 72, 30, ${lockPhase * 0.18})`,
                transform: `scale(${1 + lockPhase * 0.014})`,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: -22,
                  left: '50%',
                  transform: `translateX(-50%) scale(${badgePop})`,
                  opacity: badgePop,
                  background: '#D9481E',
                  color: '#FFFFFF',
                  fontSize: 22,
                  fontWeight: 900,
                  padding: '6px 22px',
                  borderRadius: 999,
                  whiteSpace: 'nowrap',
                  boxShadow: '0 6px 18px rgba(217,72,30,0.35)',
                }}
              >
                {cfg.winnerBadge}
              </div>
            </div>
          );
        })}

        {/* Column headers */}
        {columns.map((col, ci) => {
          const x = tableLeft + labelW + ci * colW;
          const colPop = spring({
            frame: Math.max(0, frame - (8 + ci * 4)),
            fps,
            config: { damping: 16, stiffness: 165 },
          });
          const dim = col.winner ? 1 : 1 - lockPhase * 0.36;
          return (
            <div
              key={`col-h-${ci}`}
              style={{
                position: 'absolute',
                left: x,
                top: headerTop,
                width: colW,
                height: 108,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: colPop * dim,
                transform: `translateY(${(1 - colPop) * 16}px)`,
              }}
            >
              <div
                style={{
                  fontSize: 32,
                  fontWeight: 900,
                  color: col.winner ? '#D9481E' : '#0F172A',
                }}
              >
                {col.name}
              </div>
              <div
                style={{
                  fontSize: 21,
                  fontWeight: 600,
                  color: '#64748B',
                  marginTop: 4,
                }}
              >
                {col.sub}
              </div>
            </div>
          );
        })}

        {/* Rows & cells */}
        {criteria.map((crit, ri) => {
          const y = rowStart + ri * rowH;
          const rowPop = spring({
            frame: Math.max(0, frame - (12 + ri * 7)),
            fps,
            config: { damping: 16, stiffness: 160 },
          });

          return (
            <React.Fragment key={`row-${ri}`}>
              <div
                style={{
                  position: 'absolute',
                  left: tableLeft,
                  top: y,
                  width: labelW + columns.length * colW,
                  height: 1.5,
                  background: 'rgba(15,23,42,0.09)',
                  opacity: rowPop,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: tableLeft,
                  top: y,
                  width: labelW,
                  height: rowH,
                  display: 'flex',
                  alignItems: 'center',
                  fontSize: 28,
                  fontWeight: 800,
                  color: '#1E293B',
                  opacity: rowPop,
                  transform: `translateX(${(1 - rowPop) * -18}px)`,
                }}
              >
                {crit}
              </div>

              {columns.map((col, ci) => {
                const cell = col.cells[ri] || { kind: 'mid', text: '—' };
                const cellDelay = 16 + ri * 7 + ci * 3;
                const cellPop = spring({
                  frame: Math.max(0, frame - cellDelay),
                  fps,
                  config: { damping: 14, stiffness: 185 },
                });
                const dim = col.winner ? 1 : 1 - lockPhase * 0.42;
                const x = tableLeft + labelW + ci * colW;
                const isYes = cell.kind === 'yes';
                const isNo = cell.kind === 'no';
                const badgeBg = isYes
                  ? 'rgba(16, 185, 129, 0.14)'
                  : isNo
                    ? 'rgba(239, 68, 68, 0.11)'
                    : 'rgba(100, 116, 139, 0.12)';
                const badgeColor = isYes
                  ? '#047857'
                  : isNo
                    ? '#DC2626'
                    : '#475569';
                const icon = isYes ? '✓' : isNo ? '✕' : '•';

                return (
                  <div
                    key={`cell-${ri}-${ci}`}
                    style={{
                      position: 'absolute',
                      left: x,
                      top: y,
                      width: colW,
                      height: rowH,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: cellPop * dim,
                      transform: `scale(${0.82 + 0.18 * cellPop})`,
                    }}
                  >
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '10px 22px',
                        borderRadius: 999,
                        background: badgeBg,
                        color: badgeColor,
                        fontSize: 25,
                        fontWeight: 800,
                      }}
                    >
                      <span style={{ fontWeight: 900 }}>{icon}</span>
                      <span>{cell.text}</span>
                    </div>
                  </div>
                );
              })}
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
