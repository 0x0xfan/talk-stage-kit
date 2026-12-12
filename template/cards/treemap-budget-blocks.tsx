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

export type TreemapBlock = {
  title: string;
  pct: string;
  note: string;
  highlight?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_BLOCKS: TreemapBlock[] = [
  { title: '头部大厂通吃红海', pct: '58%', note: '重资金烧投流打价格战，新人进场即炮灰' },
  { title: '腰部常规标准化产品', pct: '22%', note: '比价严重，毛利被压到不足 10%' },
  { title: '垂直刚需细分切口', pct: '14%', note: '客单稳 · 净利超 60%', highlight: true },
  { title: '长尾零散定制', pct: '6%', note: '非标人力成本过高' },
];

export const CONFIG = {
  title: '别去大盘硬刚，吃下这块 14% 的肥肉就够了',
  blocks: DEFAULT_BLOCKS,
  accentColor: '#F59E0B',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

// Total bounding box: left 140, top 215, width 1640, height 680
// 58% left col (w=951), right col (w=669, gap=20) -> top 22/(22+20)=52.4% (h=346), bottom (h=314) split 14:6 -> w=454 / 195
const BLOCK_RECTS = [
  { left: 140, top: 215, width: 950, height: 680 },
  { left: 1110, top: 215, width: 670, height: 344 },
  { left: 1110, top: 579, width: 452, height: 316 },
  { left: 1582, top: 579, width: 198, height: 316 },
];

export default function TreemapBudgetBlocks(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const blocks = (cfg.blocks.length >= 4 ? cfg.blocks : DEFAULT_BLOCKS).slice(0, 4);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const focusP = interpolate(frame, [54, 74], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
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
          background: 'radial-gradient(ellipse 85% 75% at 60% 55%, #162238 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 140,
            right: 140,
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {blocks.map((b, idx) => {
          const r = BLOCK_RECTS[idx];
          const pop = spring({
            frame: Math.max(0, frame - (10 + idx * 9)),
            fps,
            config: { damping: 15, stiffness: 165 },
          });
          const isH = Boolean(b.highlight);
          const isTiny = idx === 3;
          const opacity = pop * (isH ? 1 : 1 - focusP * 0.42);
          const sc = (0.9 + 0.1 * pop) * (isH ? 1 + focusP * 0.04 : 1);

          return (
            <div
              key={`tm-${idx}`}
              style={{
                position: 'absolute',
                left: r.left,
                top: r.top,
                width: r.width,
                height: r.height,
                borderRadius: 22,
                background: isH
                  ? 'linear-gradient(145deg, #D97706 0%, #B45309 100%)'
                  : idx === 0
                    ? '#1E293B'
                    : '#162033',
                border: isH
                  ? `3.5px solid #FACC15`
                  : '1.5px solid rgba(148, 163, 184, 0.22)',
                boxShadow: isH
                  ? `0 24px 64px rgba(245, 158, 11, ${0.22 + focusP * 0.25})`
                  : '0 12px 30px rgba(0, 0, 0, 0.35)',
                padding: isTiny ? '24px 18px' : '34px 38px',
                boxSizing: 'border-box',
                opacity,
                transform: `scale(${sc})`,
                zIndex: isH ? 10 : 1,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: idx === 0 ? 96 : isH ? 74 : isTiny ? 44 : 62,
                    fontWeight: 900,
                    lineHeight: 1,
                    color: isH ? '#FEF08A' : '#94A3B8',
                  }}
                >
                  {b.pct}
                </div>
                <div
                  style={{
                    fontSize: idx === 0 ? 44 : isH ? 36 : isTiny ? 24 : 34,
                    fontWeight: 900,
                    color: isH ? '#FFFFFF' : '#E2E8F0',
                    marginTop: 14,
                    lineHeight: 1.2,
                  }}
                >
                  {b.title}
                </div>
              </div>

              {!isTiny && (
                <div
                  style={{
                    fontSize: isH ? 26 : 28,
                    fontWeight: 600,
                    color: isH ? '#FEF3C7' : '#94A3B8',
                    lineHeight: 1.35,
                  }}
                >
                  {b.note}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
