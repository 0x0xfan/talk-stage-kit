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
  durationInFrames: 126,
};

export type GanttTrack = {
  label: string;
  barText: string;
  startCol: number; // 0..4
  spanCols: number; // e.g. 1.5
  color: string;
  note: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_TRACKS: GanttTrack[] = [
  {
    label: '01 选品与测算',
    barText: '跑通单品利润模型',
    startCol: 0,
    spanCols: 1.4,
    color: '#38BDF8',
    note: '锁 2~3 个高频刚需标品',
  },
  {
    label: '02 接口与自动化',
    barText: '配置毫秒自动回调',
    startCol: 0.6,
    spanCols: 1.9,
    color: '#34D399',
    note: '实测 24h 无人值守交付',
  },
  {
    label: '03 首轮实操内容',
    barText: '日更实证拆解与挂车',
    startCol: 1.3,
    spanCols: 2.2,
    color: '#FBBF24',
    note: '用真后台录屏吃自然流量',
  },
  {
    label: '04 复购与矩阵复制',
    barText: '老客续费 + 多店放大',
    startCol: 2.2,
    spanCols: 1.8,
    color: '#F472B6',
    note: '跑通复利飞轮放量',
  },
];

export const CONFIG = {
  title: '30 天冷启动不是排队干，而是四条线并行跑',
  weeks: ['第 1 周', '第 2 周', '第 3 周', '第 4 周'],
  tracks: DEFAULT_TRACKS,
  milestoneLabel: '四线交汇 · 放量临界点',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function GanttParallelTracks(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const gridLeft = 480;
  const gridRight = 1790;
  const gridW = gridRight - gridLeft;
  const colW = gridW / 4;
  const headerTop = 216;
  const rowStart = 286;
  const rowH = 162;

  const scanProg = interpolate(frame, [58, 92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const scanX = gridLeft + scanProg * (colW * 2.55);

  const badgePop = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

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
            'radial-gradient(ellipse 85% 75% at 50% 40%, #162238 0%, #0B1120 78%)',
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

        {/* Week column headers & vertical grid lines */}
        {cfg.weeks.slice(0, 4).map((wk, wi) => {
          const x = gridLeft + wi * colW;
          return (
            <React.Fragment key={`wk-${wi}`}>
              <div
                style={{
                  position: 'absolute',
                  left: x,
                  top: headerTop,
                  width: colW,
                  textAlign: 'center',
                  fontSize: 25,
                  fontWeight: 800,
                  color: '#94A3B8',
                  fontFamily: cfg.monoFontFamily,
                }}
              >
                {wk}
              </div>
              <div
                style={{
                  position: 'absolute',
                  left: x,
                  top: rowStart - 16,
                  width: 1.5,
                  height: cfg.tracks.length * rowH,
                  background: 'rgba(148,163,184,0.16)',
                }}
              />
            </React.Fragment>
          );
        })}
        <div
          style={{
            position: 'absolute',
            left: gridRight,
            top: rowStart - 16,
            width: 1.5,
            height: cfg.tracks.length * rowH,
            background: 'rgba(148,163,184,0.16)',
          }}
        />

        {/* 4 Gantt rows */}
        {cfg.tracks.slice(0, 4).map((tr, idx) => {
          const y = rowStart + idx * rowH;
          const rowPop = spring({
            frame: Math.max(0, frame - (8 + idx * 7)),
            fps,
            config: { damping: 16, stiffness: 160 },
          });
          const barGrow = interpolate(
            frame,
            [14 + idx * 10, 44 + idx * 10],
            [0, 1],
            {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            },
          );

          const bx = gridLeft + tr.startCol * colW + 10;
          const fullBw = tr.spanCols * colW - 20;
          const bw = Math.max(24, fullBw * barGrow);

          return (
            <React.Fragment key={`gt-${idx}`}>
              <div
                style={{
                  position: 'absolute',
                  left: 120,
                  top: y,
                  width: gridRight - 120,
                  height: 1.5,
                  background: 'rgba(148,163,184,0.12)',
                }}
              />

              {/* Left label */}
              <div
                style={{
                  position: 'absolute',
                  left: 120,
                  top: y + 26,
                  width: 340,
                  opacity: rowPop,
                  transform: `translateX(${(1 - rowPop) * -18}px)`,
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 900, color: '#F1F5F9' }}>
                  {tr.label}
                </div>
                <div
                  style={{
                    fontSize: 20,
                    fontWeight: 600,
                    color: '#94A3B8',
                    marginTop: 6,
                  }}
                >
                  {tr.note}
                </div>
              </div>

              {/* Track bar */}
              <div
                style={{
                  position: 'absolute',
                  left: bx,
                  top: y + 34,
                  width: bw,
                  height: 78,
                  borderRadius: 16,
                  background: `linear-gradient(90deg, ${tr.color}CC, ${tr.color})`,
                  boxShadow: `0 10px 26px ${tr.color}38`,
                  display: 'flex',
                  alignItems: 'center',
                  paddingLeft: 24,
                  paddingRight: 20,
                  boxSizing: 'border-box',
                  overflow: 'hidden',
                  opacity: rowPop,
                }}
              >
                <span
                  style={{
                    fontSize: 24,
                    fontWeight: 900,
                    color: '#0B1120',
                    whiteSpace: 'nowrap',
                    opacity: barGrow > 0.35 ? 1 : 0,
                  }}
                >
                  {tr.barText}
                </span>
              </div>
            </React.Fragment>
          );
        })}

        {/* Vertical milestone scan line */}
        {scanProg > 0.02 && (
          <div
            style={{
              position: 'absolute',
              left: scanX,
              top: rowStart - 22,
              width: 3,
              height: cfg.tracks.length * rowH + 20,
              background: '#FACC15',
              boxShadow: '0 0 18px rgba(250, 204, 21, 0.7)',
              opacity: scanProg,
            }}
          >
            <div
              style={{
                position: 'absolute',
                bottom: -54,
                left: '50%',
                transform: `translateX(-50%) scale(${badgePop})`,
                opacity: badgePop,
                padding: '8px 22px',
                borderRadius: 999,
                background: '#FACC15',
                color: '#0B1120',
                fontSize: 22,
                fontWeight: 900,
                whiteSpace: 'nowrap',
                boxShadow: '0 8px 24px rgba(250,204,21,0.4)',
              }}
            >
              {cfg.milestoneLabel}
            </div>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}
