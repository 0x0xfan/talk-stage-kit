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

export type StackedSeg = {
  label: string;
  pct: number;
  color: string;
  isProfit?: boolean;
};

export type StackedCol = {
  name: string;
  sub: string;
  hero?: boolean;
  segments: StackedSeg[];
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_COLS: StackedCol[] = [
  {
    name: '传统线下门店',
    sub: '房租人工重压',
    segments: [
      { label: '房租与水电', pct: 34, color: '#64748B' },
      { label: '员工与耗材', pct: 32, color: '#94A3B8' },
      { label: '货源采购成本', pct: 22, color: '#FB7185' },
      { label: '纯利润', pct: 12, color: '#10B981', isProfit: true },
    ],
  },
  {
    name: '常规铺货电商',
    sub: '投流退货内卷',
    segments: [
      { label: '投流获客费', pct: 38, color: '#F59E0B' },
      { label: '退货与客服', pct: 18, color: '#94A3B8' },
      { label: '货源采购成本', pct: 24, color: '#FB7185' },
      { label: '纯利润', pct: 20, color: '#10B981', isProfit: true },
    ],
  },
  {
    name: '轻量自动化标品',
    sub: '零房租零人工',
    hero: true,
    segments: [
      { label: '平台技术费', pct: 12, color: '#64748B' },
      { label: 'API 直采成本', pct: 34, color: '#38BDF8' },
      { label: '纯利润落袋', pct: 54, color: '#10B981', isProfit: true },
    ],
  },
];

export const CONFIG = {
  title: '同样卖 100 块，三种模式真正装进口袋剩多少？',
  columns: DEFAULT_COLS,
  verdictBadge: '净利空间拉出 4.5×',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function StackedBarCostSplit(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const cols = (cfg.columns.length >= 3 ? cfg.columns : DEFAULT_COLS).slice(0, 3);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const lockPhase = interpolate(frame, [66, 86], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 72),
    fps,
    config: { damping: 13, stiffness: 190 },
  });

  const barBottom = 860;
  const barMaxH = 610;
  const barW = 310;
  const colCenters = [390, 910, 1430];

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
            top: 72,
            left: 110,
            right: 480,
            fontSize: 52,
            fontWeight: 900,
            color: '#0F172A',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Verdict badge */}
        <div
          style={{
            position: 'absolute',
            top: 82,
            right: 110,
            padding: '12px 26px',
            borderRadius: 999,
            background: '#059669',
            color: '#FFFFFF',
            fontSize: 24,
            fontWeight: 900,
            boxShadow: '0 8px 24px rgba(5,150,105,0.32)',
            opacity: badgePop,
            transform: `scale(${badgePop})`,
          }}
        >
          {cfg.verdictBadge}
        </div>

        {/* Baseline */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            right: 160,
            top: barBottom,
            height: 3,
            background: '#94A3B8',
          }}
        />

        {/* 100% reference line */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            right: 160,
            top: barBottom - barMaxH,
            height: 1.5,
            borderTop: '2px dashed rgba(100,116,139,0.35)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: barBottom - barMaxH - 16,
            fontFamily: cfg.monoFontFamily,
            fontSize: 22,
            fontWeight: 800,
            color: '#64748B',
          }}
        >
          100%
        </div>

        {cols.map((col, ci) => {
          const cx = colCenters[ci];
          const isHero = Boolean(col.hero);
          const dim = isHero ? 1 : 1 - lockPhase * 0.25;
          const colGrow = interpolate(frame, [14 + ci * 12, 54 + ci * 12], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });

          let accY = 0;
          return (
            <React.Fragment key={`sb-${ci}`}>
              {/* Column segments stacked bottom to top */}
              {col.segments.map((seg, si) => {
                const segH = (seg.pct / 100) * barMaxH * colGrow;
                const bottomOffset = accY;
                accY += segH;
                const isLast = si === col.segments.length - 1;
                const isProfit = Boolean(seg.isProfit);

                return (
                  <div
                    key={`seg-${ci}-${si}`}
                    style={{
                      position: 'absolute',
                      left: cx - barW / 2,
                      top: barBottom - accY,
                      width: barW,
                      height: Math.max(0, segH - 3),
                      borderTopLeftRadius: isLast ? 18 : 6,
                      borderTopRightRadius: isLast ? 18 : 6,
                      borderBottomLeftRadius: si === 0 ? 12 : 6,
                      borderBottomRightRadius: si === 0 ? 12 : 6,
                      background: isProfit
                        ? isHero
                          ? 'linear-gradient(180deg, #10B981 0%, #047857 100%)'
                          : '#10B981'
                        : seg.color,
                      border:
                        isHero && isProfit && lockPhase > 0.1
                          ? `3.5px solid rgba(250, 204, 21, ${lockPhase})`
                          : 'none',
                      boxShadow:
                        isHero && isProfit
                          ? `0 12px 32px rgba(5,150,105,${0.25 * lockPhase})`
                          : 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0 14px',
                      boxSizing: 'border-box',
                      opacity: (colGrow > 0.05 ? 1 : 0) * dim,
                      overflow: 'hidden',
                    }}
                  >
                    {segH > 46 && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          width: '100%',
                          color: '#FFFFFF',
                          fontSize: isProfit && isHero ? 26 : 21,
                          fontWeight: 900,
                        }}
                      >
                        <span>{seg.label}</span>
                        <span style={{ fontFamily: cfg.monoFontFamily }}>
                          {seg.pct}%
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Column footer label */}
              <div
                style={{
                  position: 'absolute',
                  left: cx - 210,
                  top: barBottom + 24,
                  width: 420,
                  textAlign: 'center',
                  opacity: dim,
                }}
              >
                <div
                  style={{
                    fontSize: 32,
                    fontWeight: 900,
                    color: isHero ? '#047857' : '#0F172A',
                  }}
                >
                  {col.name}
                </div>
                <div
                  style={{
                    fontSize: 22,
                    fontWeight: 700,
                    color: '#64748B',
                    marginTop: 6,
                  }}
                >
                  {col.sub}
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
