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

export type BentoCell = {
  title: string;
  metric: string;
  note: string;
  highlight?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_CELLS: BentoCell[] = [
  {
    title: '自动化履约中枢',
    metric: '99.4%',
    note: '订单 3 秒内自动回调交付，零人工盯盘',
    highlight: true,
  },
  {
    title: '高频刚需入口',
    metric: '12 万+',
    note: '月搜索基数稳定刚需',
  },
  {
    title: '阶梯复购设计',
    metric: '3.4×',
    note: '首单引流后转高毛利订阅',
  },
  {
    title: '零边际交付成本',
    metric: '¥0.08',
    note: '标准化数字凭证单次开销',
  },
  {
    title: '异常风控拦截',
    metric: '0 漏单',
    note: '自动校验账号与额度状态',
  },
];

export const CONFIG = {
  title: '高复利产品底座的五个拼图',
  cells: DEFAULT_CELLS,
  accentColor: '#F59E0B',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

const CELL_RECTS = [
  { left: 120, top: 224, width: 760, height: 420 },
  { left: 912, top: 224, width: 428, height: 200 },
  { left: 1372, top: 224, width: 428, height: 200 },
  { left: 912, top: 444, width: 888, height: 200 },
  { left: 120, top: 676, width: 1680, height: 230 },
];

export default function BentoGridBuild(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const cells = (cfg.cells.length >= 5 ? cfg.cells : DEFAULT_CELLS).slice(0, 5);

  const titleEnter = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const focusPhase = interpolate(frame, [50, 72], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const beamSweep = interpolate(frame, [56, 110], [-220, 980], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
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
            'radial-gradient(ellipse 85% 70% at 50% 35%, #162038 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'linear-gradient(rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.06) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 120,
            right: 120,
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titleEnter,
            transform: `translateY(${(1 - titleEnter) * 20}px)`,
          }}
        >
          {cfg.title}
        </div>

        {cells.map((cell, idx) => {
          const rect = CELL_RECTS[idx];
          const delay = cfg.startFrame + 8 + idx * 7;
          const pop = spring({
            frame: Math.max(0, frame - delay),
            fps,
            config: { damping: 14, stiffness: 165, mass: 0.85 },
          });
          const isHero = Boolean(cell.highlight);
          const dimFactor = isHero ? 1 : 1 - focusPhase * 0.24;
          const cardScale = (0.88 + 0.12 * pop) * (isHero ? 1 + focusPhase * 0.018 : 1);
          const isBottomWide = idx === 4;

          return (
            <div
              key={`bento-${idx}`}
              style={{
                position: 'absolute',
                left: rect.left,
                top: rect.top,
                width: rect.width,
                height: rect.height,
                borderRadius: 24,
                background: isHero
                  ? 'linear-gradient(145deg, rgba(245, 158, 11, 0.18) 0%, rgba(21, 30, 50, 0.96) 65%)'
                  : 'rgba(21, 30, 50, 0.88)',
                border: isHero
                  ? `2.5px solid rgba(245, 158, 11, ${0.35 + focusPhase * 0.65})`
                  : '1.5px solid rgba(148, 163, 184, 0.18)',
                boxShadow: isHero
                  ? `0 20px 60px rgba(245, 158, 11, ${0.12 + focusPhase * 0.22})`
                  : '0 14px 36px rgba(0, 0, 0, 0.35)',
                padding: isHero ? '42px 44px' : '28px 36px',
                boxSizing: 'border-box',
                opacity: pop * dimFactor,
                transform: `translateY(${(1 - pop) * 28}px) scale(${cardScale})`,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: isBottomWide ? 'row' : 'column',
                alignItems: isBottomWide ? 'center' : 'flex-start',
                justifyContent: 'space-between',
                gap: isBottomWide ? 48 : 10,
              }}
            >
              {isHero && (
                <div
                  style={{
                    position: 'absolute',
                    top: -60,
                    left: beamSweep,
                    width: 140,
                    height: 540,
                    background:
                      'linear-gradient(90deg, transparent, rgba(250, 204, 21, 0.2), transparent)',
                    transform: 'rotate(18deg)',
                    pointerEvents: 'none',
                  }}
                />
              )}

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: isHero ? 14 : 6,
                }}
              >
                <div
                  style={{
                    fontSize: isHero ? 36 : 30,
                    fontWeight: 800,
                    color: isHero ? '#FEF3C7' : '#E2E8F0',
                  }}
                >
                  {cell.title}
                </div>
                <div
                  style={{
                    fontSize: isHero ? 28 : 24,
                    fontWeight: 600,
                    color: isHero ? '#FDE68A' : '#94A3B8',
                    lineHeight: 1.35,
                  }}
                >
                  {cell.note}
                </div>
              </div>

              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: isHero ? 112 : isBottomWide ? 76 : 56,
                  fontWeight: 900,
                  lineHeight: 1,
                  color: isHero ? cfg.accentColor : '#38BDF8',
                  fontVariantNumeric: 'tabular-nums',
                  flexShrink: 0,
                }}
              >
                {cell.metric}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
