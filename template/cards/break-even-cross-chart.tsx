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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '多少单能回本？跨过盈亏交叉点后每单纯赚',
  costLabel: '累计总成本（固定投入 + 拿货）',
  revLabel: '累计总营收（单价 ¥89）',
  breakEvenTitle: '第 24 单 · 正式回本',
  lossZone: '回本爬坡期',
  profitZone: '纯利释放区（+68% 净利）',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function BreakEvenCrossChart(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const drawProg = interpolate(frame, [14, 78], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const crossPop = spring({
    frame: Math.max(0, frame - 42),
    fps,
    config: { damping: 13, stiffness: 185 },
  });

  const endPop = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 14, stiffness: 175 },
  });

  const x0 = 220;
  const x1 = 1720;
  const yB = 880;
  const yT = 240;

  // Cost line: starts at (x0, 710) -> ends at (x1, 460)
  // Rev line: starts at (x0, 880) -> ends at (x1, 250)
  const cY0 = 710;
  const cY1 = 460;
  const rY0 = 880;
  const rY1 = 250;

  // Solve intersection u: 710 - 250*u = 880 - 630*u => 380*u = 170 => u = 0.447368
  const uCross = 170 / 380;
  const cx = x0 + (x1 - x0) * uCross;
  const cy = cY0 + (cY1 - cY0) * uCross;

  const curX = x0 + (x1 - x0) * drawProg;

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
            right: 110,
            fontSize: 54,
            fontWeight: 900,
            color: '#0F172A',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Legends */}
        <div
          style={{
            position: 'absolute',
            top: 168,
            left: 220,
            display: 'flex',
            gap: 44,
            fontSize: 23,
            fontWeight: 800,
            opacity: titlePop,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12, color: '#047857' }}>
            <span style={{ width: 32, height: 6, borderRadius: 3, background: '#10B981' }} />
            {cfg.revLabel}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12, color: '#DC2626' }}>
            <span style={{ width: 32, height: 6, borderRadius: 3, background: '#EF4444' }} />
            {cfg.costLabel}
          </span>
        </div>

        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <defs>
            <clipPath id="beClip">
              <rect x={x0 - 10} y={yT - 20} width={(x1 - x0) * drawProg + 20} height={yB - yT + 40} />
            </clipPath>
          </defs>

          {/* Grid */}
          {[0.25, 0.5, 0.75, 1].map((g, gi) => {
            const gy = yB - g * (yB - yT);
            return (
              <line
                key={`bg-${gi}`}
                x1={x0}
                y1={gy}
                x2={x1}
                y2={gy}
                stroke="rgba(15,23,42,0.08)"
                strokeWidth={1.5}
              />
            );
          })}
          <line x1={x0} y1={yT} x2={x0} y2={yB} stroke="#64748B" strokeWidth={3} />
          <line x1={x0} y1={yB} x2={x1} y2={yB} stroke="#64748B" strokeWidth={3} />

          <g clipPath="url(#beClip)">
            {/* Loss triangle before crossing */}
            <polygon
              points={`${x0},${cY0} ${cx},${cy} ${x0},${rY0}`}
              fill="rgba(239, 68, 68, 0.14)"
            />
            {/* Profit wedge after crossing */}
            <polygon
              points={`${cx},${cy} ${x1},${rY1} ${x1},${cY1}`}
              fill="rgba(16, 185, 129, 0.2)"
            />

            {/* Cost line */}
            <line
              x1={x0}
              y1={cY0}
              x2={x1}
              y2={cY1}
              stroke="#EF4444"
              strokeWidth={7}
              strokeLinecap="round"
            />
            {/* Revenue line */}
            <line
              x1={x0}
              y1={rY0}
              x2={x1}
              y2={rY1}
              stroke="#10B981"
              strokeWidth={9}
              strokeLinecap="round"
            />
          </g>

          {/* Vertical drop line at break-even */}
          <line
            x1={cx}
            y1={cy}
            x2={cx}
            y2={yB}
            stroke="#0F172A"
            strokeWidth={3}
            strokeDasharray="10 8"
            opacity={crossPop}
          />
          <circle
            cx={cx}
            cy={cy}
            r={16 * crossPop}
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth={6}
            opacity={crossPop}
          />

          {/* Moving tip */}
          {drawProg > 0.02 && (
            <circle
              cx={curX}
              cy={rY0 + (rY1 - rY0) * drawProg}
              r={11}
              fill="#10B981"
            />
          )}
        </svg>

        {/* Zone labels */}
        <div
          style={{
            position: 'absolute',
            left: x0 + 60,
            top: 720,
            fontSize: 24,
            fontWeight: 900,
            color: '#DC2626',
            opacity: drawProg > 0.25 ? 0.9 : 0,
          }}
        >
          {cfg.lossZone}
        </div>

        <div
          style={{
            position: 'absolute',
            left: 1210,
            top: 380,
            padding: '12px 26px',
            borderRadius: 16,
            background: '#059669',
            color: '#FFFFFF',
            fontSize: 27,
            fontWeight: 900,
            boxShadow: '0 12px 28px rgba(5,150,105,0.32)',
            opacity: endPop,
            transform: `scale(${0.86 + 0.14 * endPop})`,
          }}
        >
          {cfg.profitZone}
        </div>

        {/* Break-even callout card */}
        <div
          style={{
            position: 'absolute',
            left: cx - 160,
            top: cy - 110,
            width: 320,
            textAlign: 'center',
            padding: '12px 20px',
            borderRadius: 999,
            background: '#0F172A',
            color: '#FACC15',
            fontSize: 24,
            fontWeight: 900,
            boxShadow: '0 12px 28px rgba(15,23,42,0.28)',
            opacity: crossPop,
            transform: `scale(${crossPop})`,
          }}
        >
          {cfg.breakEvenTitle}
        </div>

        {/* X axis ticks */}
        {['0 单', '24 单（回本）', '50 单', '80 单'].map((tk, ti) => {
          const u = ti === 0 ? 0 : ti === 1 ? uCross : ti === 2 ? 0.72 : 1;
          return (
            <div
              key={`xt-${ti}`}
              style={{
                position: 'absolute',
                left: x0 + (x1 - x0) * u - 90,
                top: yB + 22,
                width: 180,
                textAlign: 'center',
                fontFamily: cfg.monoFontFamily,
                fontSize: 22,
                fontWeight: ti === 1 ? 900 : 700,
                color: ti === 1 ? '#0F172A' : '#64748B',
              }}
            >
              {tk}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
