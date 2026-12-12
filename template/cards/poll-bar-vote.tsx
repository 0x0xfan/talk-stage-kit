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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  eyebrow: '互动投票站队 · POLL RESULT',
  question: '同样做轻资产副业，你会优先选哪一条路？',
  optionA: {
    badge: '选项 A',
    label: '打低价价格战，每天人工回复接单',
    pct: 18,
  },
  optionB: {
    badge: '选项 B',
    label: '锁定高频刚需品 + 全自动履约收复购',
    pct: 82,
  },
  totalVotes: 2840,
  footerHint: '评论区扣 1 或 2，看看大家选哪边',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function PollBarVote(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const cardPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  // Vote bars race from f22..64
  const fillProg = interpolate(frame, [22, 64], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const lockPhase = interpolate(frame, [62, 80], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const curA = Math.round(cfg.optionA.pct * fillProg);
  const curB = Math.round(cfg.optionB.pct * fillProg);
  const curVotes = Math.round(cfg.totalVotes * fillProg);

  const cursorX = interpolate(frame, [10, 22], [1360, 1180], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const cursorY = interpolate(frame, [10, 22], [780, 620], {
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
          background:
            'radial-gradient(ellipse 80% 75% at 50% 48%, #17233E 0%, #0B1120 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Center Interactive Poll Card */}
        <div
          style={{
            position: 'absolute',
            left: 260,
            top: 144,
            width: 1400,
            height: 792,
            borderRadius: 32,
            background: '#FFFFFF',
            border: '2px solid #E2E8F0',
            boxShadow: '0 32px 80px rgba(0, 0, 0, 0.45)',
            padding: '58px 66px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: cardPop,
            transform: `scale(${0.88 + 0.12 * cardPop})`,
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span
                style={{
                  padding: '8px 22px',
                  borderRadius: 999,
                  background: '#EFF6FF',
                  color: '#2563EB',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 21,
                  fontWeight: 900,
                }}
              >
                {cfg.eyebrow}
              </span>
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 24,
                  fontWeight: 800,
                  color: '#64748B',
                }}
              >
                已有 {curVotes.toLocaleString()} 人参与投票
              </span>
            </div>

            <div
              style={{
                fontSize: 52,
                fontWeight: 900,
                color: '#0F172A',
                marginTop: 26,
                letterSpacing: '-0.02em',
              }}
            >
              {cfg.question}
            </div>
          </div>

          {/* Two poll bars */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
            {[
              { opt: cfg.optionA, pct: curA, isWin: false },
              { opt: cfg.optionB, pct: curB, isWin: true },
            ].map((row, ri) => {
              const dim = row.isWin ? 1 : 1 - lockPhase * 0.35;
              const barColor = row.isWin ? '#10B981' : '#94A3B8';
              const bgFill = row.isWin
                ? 'rgba(16, 185, 129, 0.14)'
                : 'rgba(148, 163, 184, 0.16)';

              return (
                <div
                  key={`pb-${ri}`}
                  style={{
                    position: 'relative',
                    height: 152,
                    borderRadius: 22,
                    background: '#F8FAFC',
                    border: row.isWin
                      ? `3px solid rgba(16, 185, 129, ${0.35 + lockPhase * 0.65})`
                      : '2px solid #E2E8F0',
                    overflow: 'hidden',
                    opacity: dim,
                  }}
                >
                  {/* Progress bar fill */}
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: `${(row.opt.pct * fillProg).toFixed(1)}%`,
                      background: bgFill,
                      borderRight:
                        fillProg > 0.05 ? `4px solid ${barColor}` : 'none',
                    }}
                  />

                  <div
                    style={{
                      position: 'relative',
                      zIndex: 2,
                      height: '100%',
                      padding: '0 40px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
                      <span
                        style={{
                          padding: '8px 18px',
                          borderRadius: 12,
                          background: row.isWin ? '#059669' : '#E2E8F0',
                          color: row.isWin ? '#FFFFFF' : '#475569',
                          fontSize: 22,
                          fontWeight: 900,
                        }}
                      >
                        {row.opt.badge}
                      </span>
                      <span
                        style={{
                          fontSize: 32,
                          fontWeight: 900,
                          color: '#0F172A',
                        }}
                      >
                        {row.opt.label}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                      {row.isWin && lockPhase > 0.3 && (
                        <span
                          style={{
                            padding: '6px 18px',
                            borderRadius: 999,
                            background: '#059669',
                            color: '#FFFFFF',
                            fontSize: 21,
                            fontWeight: 900,
                            opacity: lockPhase,
                          }}
                        >
                          ✓ 压倒性共识
                        </span>
                      )}
                      <span
                        style={{
                          fontFamily: cfg.monoFontFamily,
                          fontSize: 56,
                          fontWeight: 900,
                          color: row.isWin ? '#059669' : '#64748B',
                        }}
                      >
                        {row.pct}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 24,
              fontWeight: 700,
              color: '#64748B',
            }}
          >
            <span>💬 {cfg.footerHint}</span>
            <span style={{ color: '#059669', fontWeight: 900 }}>
              82% 实战派选了全自动复购
            </span>
          </div>
        </div>

        {/* Click cursor animation */}
        {frame >= 10 && frame <= 34 && (
          <svg
            width={44}
            height={44}
            viewBox="0 0 24 24"
            style={{
              position: 'absolute',
              left: cursorX,
              top: cursorY,
              zIndex: 30,
              filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.4))',
              opacity: interpolate(frame, [24, 34], [1, 0], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            <path
              d="M4 2 L20 11 L13 13 L10 20 Z"
              fill="#FFFFFF"
              stroke="#0F172A"
              strokeWidth={1.8}
            />
          </svg>
        )}
      </div>
    </AbsoluteFill>
  );
}
