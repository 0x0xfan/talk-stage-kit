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
  durationInFrames: 132,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const MONTHS = ['01 月', '03 月', '05 月', '07 月', '09 月', '12 月'];
const DAYS = ['04', '11', '19', '08', '23', '18'];
const SUBS = ['起步试水', '打磨模型', '验证复购', '放大投放', '结构优化', '利润跨线爆发'];

export const CONFIG = {
  yearText: '实操跟踪日历 · 全年周期',
  badge: '拐点日期锁定',
  verdictTitle: '熬过前 9 个月平缓期\n第 12 个月复利才开始爆发',
  verdictPoints: [
    '前 3 个月：持续积累真实老客档案与标签',
    '第 6 个月：老带新占比首次突破 35%',
    '第 12 个月：净现金流达成单月翻倍收官',
  ],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function DeskCalendarFlip(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const calEnter = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  // Flip progress across 5 page turns from frame 16 to 76
  const flipTotal = interpolate(frame, [16, 78], [0, 5], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const stepIdx = Math.min(5, Math.floor(flipTotal));
  const localFrac = flipTotal - Math.floor(flipTotal);
  const activeMonth = MONTHS[stepIdx];
  const activeDay = DAYS[stepIdx];
  const activeSub = SUBS[stepIdx];
  const isFinal = flipTotal >= 4.98;

  const circleP = interpolate(frame, [80, 100], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const rightP = spring({
    frame: Math.max(0, frame - 76),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const flippingAngle = flipTotal < 4.98 ? -localFrac * 86 : 0;
  const flippingOpacity = flipTotal < 4.98 ? 1 - localFrac * 0.85 : 0;

  return (
    <AbsoluteFill style={{ background: '#261C15', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 35% 45%, #3E2D22 0%, #1E1510 100%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 84,
          padding: '0 130px',
          boxSizing: 'border-box',
        }}
      >
        {/* Left: Desk Calendar */}
        <div
          style={{
            position: 'relative',
            width: 680,
            height: 700,
            transform: `translateY(${(1 - calEnter) * 70}px) scale(${0.92 + calEnter * 0.08})`,
            opacity: calEnter,
          }}
        >
          {/* Calendar stand shadow */}
          <div
            style={{
              position: 'absolute',
              left: 30,
              right: 30,
              bottom: -24,
              height: 44,
              background: 'rgba(0,0,0,0.48)',
              borderRadius: '50%',
              filter: 'blur(10px)',
            }}
          />

          {/* Main calendar body */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              background: '#FDFCF8',
              borderRadius: 24,
              border: '3px solid #E5DEC9',
              boxShadow: '0 28px 60px rgba(0,0,0,0.52)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Top spiral binding strip */}
            <div
              style={{
                height: 176,
                background: isFinal ? '#B91C1C' : '#1E293B',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                alignItems: 'center',
                paddingBottom: 18,
                position: 'relative',
              }}
            >
              {/* Wire rings */}
              <div
                style={{
                  position: 'absolute',
                  top: -12,
                  left: 72,
                  right: 72,
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                {[0, 1, 2, 3, 4, 5, 6].map((r) => (
                  <div
                    key={r}
                    style={{
                      width: 24,
                      height: 54,
                      borderRadius: 12,
                      border: '6px solid #CBD5E1',
                      background: '#334155',
                    }}
                  />
                ))}
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'rgba(255,255,255,0.8)', marginBottom: 4 }}>
                {cfg.yearText}
              </div>
              <div style={{ fontSize: 44, fontWeight: 900, color: '#FFFFFF', letterSpacing: '0.06em' }}>
                {activeMonth}
              </div>
            </div>

            {/* Day number area */}
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                backgroundImage:
                  'linear-gradient(#F1EFE9 1px, transparent 1px), linear-gradient(90deg, #F1EFE9 1px, transparent 1px)',
                backgroundSize: '68px 68px',
              }}
            >
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 220,
                  fontWeight: 900,
                  color: isFinal ? '#111827' : '#334155',
                  lineHeight: 1,
                  letterSpacing: '-0.04em',
                }}
              >
                {activeDay}
              </div>
              <div
                style={{
                  marginTop: 22,
                  padding: '10px 28px',
                  borderRadius: 999,
                  background: isFinal ? '#FEE2E2' : '#F1F5F9',
                  color: isFinal ? '#B91C1C' : '#475569',
                  fontSize: 28,
                  fontWeight: 800,
                }}
              >
                {activeSub}
              </div>

              {/* Hand-drawn red ring when final settles */}
              {isFinal && (
                <svg
                  width="360"
                  height="320"
                  viewBox="0 0 360 320"
                  style={{ position: 'absolute', top: 68, pointerEvents: 'none' }}
                >
                  <path
                    d="M 180 28 C 296 28, 336 100, 332 162 C 328 242, 272 292, 174 290 C 66 288, 26 226, 30 156 C 34 84, 96 34, 198 32"
                    fill="none"
                    stroke="#DC2626"
                    strokeWidth={9}
                    strokeLinecap="round"
                    strokeDasharray={1100}
                    strokeDashoffset={(1 - circleP) * 1100}
                  />
                </svg>
              )}

              {/* Animated lifting page overlay during fast flip */}
              {flipTotal < 4.98 && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'rgba(255,255,255,0.88)',
                    borderTop: '2px solid #CBD5E1',
                    transformOrigin: 'top center',
                    transform: `perspective(1200px) rotateX(${flippingAngle}deg)`,
                    opacity: flippingOpacity,
                  }}
                />
              )}
            </div>
          </div>
        </div>

        {/* Right: Verdict panel */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 28,
            opacity: rightP,
            transform: `translateX(${(1 - rightP) * 36}px)`,
          }}
        >
          <div
            style={{
              alignSelf: 'flex-start',
              padding: '8px 22px',
              borderRadius: 999,
              background: 'rgba(239, 68, 68, 0.22)',
              border: '2px solid #EF4444',
              color: '#FCA5A5',
              fontSize: 24,
              fontWeight: 900,
            }}
          >
            {cfg.badge}
          </div>

          <div
            style={{
              fontSize: 54,
              fontWeight: 900,
              color: '#FAF6F0',
              lineHeight: 1.28,
              whiteSpace: 'pre-line',
            }}
          >
            {cfg.verdictTitle}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 10 }}>
            {cfg.verdictPoints.map((pt, i) => {
              const p = spring({
                frame: Math.max(0, frame - (86 + i * 9)),
                fps,
                config: { damping: 18, stiffness: 165 },
              });
              return (
                <div
                  key={i}
                  style={{
                    padding: '22px 26px',
                    borderRadius: 14,
                    background: i === 2 ? 'rgba(220, 38, 38, 0.18)' : 'rgba(255,255,255,0.06)',
                    border: i === 2 ? '2px solid #EF4444' : '1px solid rgba(255,255,255,0.14)',
                    fontSize: 28,
                    fontWeight: 700,
                    color: i === 2 ? '#FEF2F2' : '#E7E5E4',
                    opacity: p,
                    transform: `translateY(${(1 - p) * 16}px)`,
                  }}
                >
                  {pt}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
