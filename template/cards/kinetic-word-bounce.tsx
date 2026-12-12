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
  durationInFrames: 114,
};

export type WordChunk = {
  text: string;
  accent?: 'none' | 'yellow' | 'red';
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_ROW1: WordChunk[] = [
  { text: '别去', accent: 'none' },
  { text: '死磕', accent: 'none' },
  { text: '低价苦力，', accent: 'red' },
];

const DEFAULT_ROW2: WordChunk[] = [
  { text: '直接', accent: 'none' },
  { text: '卡住', accent: 'none' },
  { text: '自动复购！', accent: 'yellow' },
];

export const CONFIG = {
  eyebrow: '破局第一原则 · KEY INSIGHT',
  row1: DEFAULT_ROW1,
  row2: DEFAULT_ROW2,
  subline: '选对高频复利结构，比每天多干 4 小时有用十倍',
  background: '#090D16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function KineticWordBounce(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const eyePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const subPop = spring({
    frame: Math.max(0, frame - 68),
    fps,
    config: { damping: 16, stiffness: 155 },
  });

  const camZoom = interpolate(frame, [0, 114], [1.0, 1.045], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const allWords = [
    ...cfg.row1.map((w, i) => ({ ...w, row: 1, idx: i })),
    ...cfg.row2.map((w, i) => ({ ...w, row: 2, idx: i + cfg.row1.length })),
  ];

  const renderRow = (rowIdx: 1 | 2) => (
    <div
      style={{
        display: 'flex',
        flexWrap: 'nowrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 28,
      }}
    >
      {allWords
        .filter((w) => w.row === rowIdx)
        .map((w) => {
          const delay = 10 + w.idx * 8;
          const pop = spring({
            frame: Math.max(0, frame - delay),
            fps,
            config: { damping: 12, stiffness: 205, mass: 0.78 },
          });
          const hlSweep = interpolate(frame, [delay + 8, delay + 20], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });
          const isY = w.accent === 'yellow';
          const isR = w.accent === 'red';

          return (
            <div
              key={`kw-${w.idx}`}
              style={{
                position: 'relative',
                padding: isY || isR ? '12px 32px' : '12px 6px',
                borderRadius: 20,
                opacity: pop,
                transform: `translateY(${(1 - pop) * 54}px) scale(${0.78 + 0.22 * pop})`,
              }}
            >
              {(isY || isR) && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 20,
                    background: isY ? '#FACC15' : '#DC2626',
                    transformOrigin: 'left center',
                    transform: `scaleX(${hlSweep})`,
                    boxShadow: isY
                      ? '0 16px 40px rgba(250, 204, 21, 0.32)'
                      : '0 16px 40px rgba(220, 38, 38, 0.35)',
                  }}
                />
              )}
              <span
                style={{
                  position: 'relative',
                  zIndex: 2,
                  fontSize: 112,
                  fontWeight: 900,
                  color: isY ? '#090D16' : '#F8FAFC',
                  letterSpacing: '-0.03em',
                  lineHeight: 1.1,
                }}
              >
                {w.text}
              </span>
            </div>
          );
        })}
    </div>
  );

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
          transform: `scale(${scale * camZoom})`,
          transformOrigin: 'center center',
          background:
            'radial-gradient(ellipse 80% 70% at 50% 48%, #18223A 0%, #090D16 78%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '8px 26px',
            borderRadius: 999,
            background: 'rgba(148, 163, 184, 0.14)',
            border: '1px solid rgba(148, 163, 184, 0.3)',
            color: '#94A3B8',
            fontFamily: cfg.monoFontFamily,
            fontSize: 22,
            fontWeight: 900,
            letterSpacing: '0.08em',
            marginBottom: 54,
            opacity: eyePop,
            transform: `translateY(${(1 - eyePop) * 14}px)`,
          }}
        >
          {cfg.eyebrow}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 38 }}>
          {renderRow(1)}
          {renderRow(2)}
        </div>

        <div
          style={{
            marginTop: 64,
            fontSize: 32,
            fontWeight: 700,
            color: '#94A3B8',
            opacity: subPop,
            transform: `translateY(${(1 - subPop) * 16}px)`,
          }}
        >
          {cfg.subline}
        </div>
      </div>
    </AbsoluteFill>
  );
}
