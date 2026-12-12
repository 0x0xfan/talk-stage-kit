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

export type DonutSegment = {
  label: string;
  pct: number;
  note: string;
  color: string;
  highlight?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_SEGMENTS: DonutSegment[] = [
  { label: '老客自动复购', pct: 54, note: '零投流纯利润基本盘', color: '#D9481E', highlight: true },
  { label: '搜索自然成交', pct: 24, note: '长尾蓝海词免费流量', color: '#2563EB' },
  { label: '老带新转介绍', pct: 14, note: '交付口碑自然裂变', color: '#15803D' },
  { label: '付费测试流量', pct: 8, note: '仅用于新品前期测款', color: '#64748B' },
];

export const CONFIG = {
  title: '高利润盘子的真实构成比例',
  centerValue: '78%',
  centerLabel: '零投流自然净利',
  segments: DEFAULT_SEGMENTS,
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function DonutShareBreakdown(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const segments = (cfg.segments.length >= 2 ? cfg.segments : DEFAULT_SEGMENTS).slice(0, 4);
  const totalPct = segments.reduce((a, s) => a + Math.max(1, s.pct), 0);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const sweepP = interpolate(frame, [12, 60], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const popOut = spring({
    frame: Math.max(0, frame - 64),
    fps,
    config: { damping: 14, stiffness: 175 },
  });

  const cx = 560;
  const cy = 570;
  const r = 240;
  const circ = 2 * Math.PI * r;
  const gapPx = 10;

  let accFrac = 0;
  const arcs = segments.map((s) => {
    const frac = Math.max(1, s.pct) / totalPct;
    const startFrac = accFrac;
    accFrac += frac;
    return { seg: s, frac, startFrac };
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
          background: 'linear-gradient(155deg, #F7F9FC 0%, #EEF2F7 55%, #E3EAF3 100%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 130,
            right: 130,
            fontSize: 58,
            fontWeight: 900,
            color: '#18181B',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {/* Base Ring */}
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="rgba(100, 116, 139, 0.14)"
            strokeWidth={78}
          />

          {arcs.map((a, idx) => {
            const visibleFrac = Math.max(0, Math.min(a.frac, sweepP - a.startFrac));
            const rawLen = Math.max(0, visibleFrac * circ - (visibleFrac > 0.01 ? gapPx : 0));
            const rotDeg = -90 + a.startFrac * 360;
            const midAngle = ((-90 + (a.startFrac + a.frac / 2) * 360) * Math.PI) / 180;
            const push = a.seg.highlight ? popOut * 22 : 0;
            const ox = Math.cos(midAngle) * push;
            const oy = Math.sin(midAngle) * push;

            return (
              <circle
                key={`arc-${idx}`}
                cx={cx + ox}
                cy={cy + oy}
                r={r}
                fill="none"
                stroke={a.seg.color}
                strokeWidth={a.seg.highlight ? 88 : 76}
                strokeDasharray={`${rawLen.toFixed(2)} ${circ.toFixed(2)}`}
                transform={`rotate(${rotDeg.toFixed(2)} ${(cx + ox).toFixed(1)} ${(cy + oy).toFixed(1)})`}
                strokeLinecap="butt"
              />
            );
          })}
        </svg>

        {/* Donut Center Readout */}
        <div
          style={{
            position: 'absolute',
            left: cx - 180,
            top: cy - 82,
            width: 360,
            textAlign: 'center',
            opacity: popOut > 0.05 ? 1 : sweepP,
          }}
        >
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 98,
              fontWeight: 900,
              lineHeight: 1,
              color: '#18181B',
            }}
          >
            {cfg.centerValue}
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#475569', marginTop: 10 }}>
            {cfg.centerLabel}
          </div>
        </div>

        {/* Right Side Legend Cards */}
        <div
          style={{
            position: 'absolute',
            left: 1000,
            top: 255,
            right: 130,
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
          }}
        >
          {segments.map((s, idx) => {
            const itemPop = spring({
              frame: Math.max(0, frame - (16 + idx * 10)),
              fps,
              config: { damping: 16, stiffness: 170 },
            });
            const isH = Boolean(s.highlight);

            return (
              <div
                key={`leg-${idx}`}
                style={{
                  borderRadius: 20,
                  background: isH ? '#18181B' : '#FFFFFF',
                  border: isH
                    ? `2.5px solid ${s.color}`
                    : '1.5px solid rgba(24, 24, 27, 0.08)',
                  boxShadow: isH
                    ? '0 20px 44px rgba(217, 72, 30, 0.22)'
                    : '0 8px 24px rgba(15, 23, 42, 0.06)',
                  padding: '24px 32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 24,
                  opacity: itemPop,
                  transform: `translateX(${(1 - itemPop) * 28}px)`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                  <span
                    style={{
                      width: 22,
                      height: 54,
                      borderRadius: 8,
                      background: s.color,
                      flexShrink: 0,
                    }}
                  />
                  <div>
                    <div
                      style={{
                        fontSize: 34,
                        fontWeight: 900,
                        color: isH ? '#FFFFFF' : '#18181B',
                      }}
                    >
                      {s.label}
                    </div>
                    <div
                      style={{
                        fontSize: 24,
                        fontWeight: 600,
                        color: isH ? '#CBD5E1' : '#64748B',
                        marginTop: 4,
                      }}
                    >
                      {s.note}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 48,
                    fontWeight: 900,
                    color: isH ? '#FACC15' : s.color,
                    fontVariantNumeric: 'tabular-nums',
                    flexShrink: 0,
                  }}
                >
                  {s.pct}%
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
}
