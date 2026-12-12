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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '一锤子买卖 vs 高频复购，5 个月后差距有多大？',
  months: ['第 1 月', '第 2 月', '第 3 月', '第 4 月', '第 5 月'],
  badName: '一次性低复购品',
  badNote: '客走茶凉 · 靠不停投流续命',
  badRows: [
    [100, 14, 7, 5, 4],
    [100, 12, 6, 4],
    [100, 15, 8],
  ],
  goodName: '高频刚需复购品',
  goodNote: '越卖越省 · 老客自动续费',
  goodRows: [
    [100, 74, 68, 64, 61],
    [100, 76, 70, 66],
    [100, 78, 72],
  ],
  verdictBadge: '第 5 月留存差距 15.2×',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function CohortRetentionMatrix(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const lockPhase = interpolate(frame, [62, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 70),
    fps,
    config: { damping: 13, stiffness: 185 },
  });

  const leftColX = 580;
  const cellW = 228;
  const cellH = 82;
  const gap = 14;

  const cohorts = ['1 月新客', '2 月新客', '3 月新客'];

  const renderBlock = (
    name: string,
    note: string,
    rows: number[][],
    topY: number,
    isGood: boolean,
  ) => {
    return (
      <div
        style={{
          position: 'absolute',
          left: 110,
          top: topY,
          width: 1700,
          height: 332,
          borderRadius: 24,
          background: '#FFFFFF',
          border: isGood
            ? `2.5px solid rgba(5, 150, 105, ${0.25 + lockPhase * 0.75})`
            : '1.5px solid #DCE3EE',
          boxShadow: isGood
            ? `0 18px 44px rgba(5, 150, 105, ${0.06 + lockPhase * 0.14})`
            : '0 10px 28px rgba(15, 23, 42, 0.05)',
          padding: '28px 34px',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span
              style={{
                padding: '6px 16px',
                borderRadius: 999,
                background: isGood ? 'rgba(16,185,129,0.14)' : 'rgba(239,68,68,0.1)',
                color: isGood ? '#047857' : '#DC2626',
                fontSize: 22,
                fontWeight: 900,
              }}
            >
              {isGood ? '高留存复利' : '低留存衰减'}
            </span>
            <span style={{ fontSize: 32, fontWeight: 900, color: '#0F172A' }}>
              {name}
            </span>
            <span style={{ fontSize: 22, fontWeight: 600, color: '#64748B' }}>
              {note}
            </span>
          </div>
        </div>

        {/* Rows */}
        {rows.map((row, ri) => (
          <React.Fragment key={`cr-${ri}`}>
            <div
              style={{
                position: 'absolute',
                left: 36,
                top: 94 + ri * (cellH + 10),
                height: cellH,
                display: 'flex',
                alignItems: 'center',
                fontSize: 22,
                fontWeight: 800,
                color: '#475569',
              }}
            >
              {cohorts[ri]}
            </div>

            {row.map((val, ci) => {
              const delay = 12 + ri * 5 + ci * 6 + (isGood ? 8 : 0);
              const pop = spring({
                frame: Math.max(0, frame - delay),
                fps,
                config: { damping: 15, stiffness: 185 },
              });
              const x = leftColX - 110 + ci * (cellW + gap);
              const y = 94 + ri * (cellH + 10);

              let bg = '#F1F5F9';
              let fg = '#475569';
              if (ci === 0) {
                bg = '#1E293B';
                fg = '#FFFFFF';
              } else if (isGood) {
                const alpha = 0.16 + (val / 100) * 0.78;
                bg = `rgba(5, 150, 105, ${alpha.toFixed(2)})`;
                fg = val >= 55 ? '#FFFFFF' : '#065F46';
              } else {
                const alpha = 0.08 + (val / 100) * 0.65;
                bg = `rgba(220, 38, 38, ${alpha.toFixed(2)})`;
                fg = val >= 30 ? '#FFFFFF' : '#991B1B';
              }

              const isM5 = ci === 4;

              return (
                <div
                  key={`cell-${ri}-${ci}`}
                  style={{
                    position: 'absolute',
                    left: x,
                    top: y,
                    width: cellW,
                    height: cellH,
                    borderRadius: 12,
                    background: bg,
                    border:
                      isM5 && lockPhase > 0.2
                        ? isGood
                          ? '3px solid #FACC15'
                          : '3px solid #EF4444'
                        : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: cfg.monoFontFamily,
                    fontSize: isM5 ? 32 : 28,
                    fontWeight: 900,
                    color: fg,
                    opacity: pop,
                    transform: `scale(${0.8 + 0.2 * pop})`,
                  }}
                >
                  {val}%
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>
    );
  };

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
            top: 66,
            left: 110,
            right: 540,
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
            top: 74,
            right: 110,
            padding: '12px 26px',
            borderRadius: 999,
            background: '#059669',
            color: '#FFFFFF',
            fontSize: 24,
            fontWeight: 900,
            boxShadow: '0 8px 22px rgba(5,150,105,0.32)',
            opacity: badgePop,
            transform: `scale(${badgePop})`,
          }}
        >
          {cfg.verdictBadge}
        </div>

        {/* Column headers */}
        {cfg.months.map((m, mi) => (
          <div
            key={`mh-${mi}`}
            style={{
              position: 'absolute',
              left: leftColX + mi * (cellW + gap),
              top: 174,
              width: cellW,
              textAlign: 'center',
              fontSize: 22,
              fontWeight: 900,
              color: mi === 4 ? '#059669' : '#64748B',
            }}
          >
            {m}
          </div>
        ))}

        {renderBlock(cfg.badName, cfg.badNote, cfg.badRows, 224, false)}
        {renderBlock(cfg.goodName, cfg.goodNote, cfg.goodRows, 600, true)}
      </div>
    </AbsoluteFill>
  );
}
