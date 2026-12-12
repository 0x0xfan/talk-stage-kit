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
};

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
    </AbsoluteFill>
  );
}
