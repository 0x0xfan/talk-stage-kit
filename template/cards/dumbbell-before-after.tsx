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

export type DumbbellRow = {
  label: string;
  beforePos: number; // 0..100 visual track position
  afterPos: number;
  beforeText: string;
  afterText: string;
  deltaTag: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_ROWS: DumbbellRow[] = [
  {
    label: '首单转化率',
    beforePos: 18,
    afterPos: 74,
    beforeText: '1.4%',
    afterText: '5.6%',
    deltaTag: '4.0×',
  },
  {
    label: '单均耗时',
    beforePos: 22,
    afterPos: 88,
    beforeText: '42 分',
    afterText: '3 分',
    deltaTag: '-93%',
  },
  {
    label: '30 日复购率',
    beforePos: 24,
    afterPos: 68,
    beforeText: '16%',
    afterText: '44%',
    deltaTag: '+28pp',
  },
  {
    label: '单人日承载量',
    beforePos: 14,
    afterPos: 92,
    beforeText: '20 单',
    afterText: '160 单',
    deltaTag: '8.0×',
  },
];

export const CONFIG = {
  title: '流程标准化前后，四项核心指标的跨度',
  beforeLegend: '优化前（纯人工）',
  afterLegend: '优化后（自动化）',
  rows: DEFAULT_ROWS,
  accentColor: '#10B981',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function DumbbellBeforeAfter(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const rows = (cfg.rows.length >= 3 ? cfg.rows : DEFAULT_ROWS).slice(0, 4);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const trackLeft = 460;
  const trackW = 920;
  const rowTop = 270;
  const rowPitch = 162;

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
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          <span style={{ fontSize: 56, fontWeight: 900, color: '#18181B' }}>{cfg.title}</span>
          <div style={{ display: 'flex', gap: 28 }}>
            <span style={{ fontSize: 26, fontWeight: 700, color: '#64748B' }}>
              ● {cfg.beforeLegend}
            </span>
            <span style={{ fontSize: 26, fontWeight: 800, color: '#059669' }}>
              ● {cfg.afterLegend}
            </span>
          </div>
        </div>

        {rows.map((r, idx) => {
          const y = rowTop + idx * rowPitch;
          const bPop = spring({
            frame: Math.max(0, frame - (10 + idx * 5)),
            fps,
            config: { damping: 16, stiffness: 170 },
          });
          const pull = interpolate(frame, [20 + idx * 8, 46 + idx * 8], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });
          const badgePop = spring({
            frame: Math.max(0, frame - (48 + idx * 8)),
            fps,
            config: { damping: 13, stiffness: 190 },
          });

          const x1 = trackLeft + (r.beforePos / 100) * trackW;
          const x2 = trackLeft + (r.afterPos / 100) * trackW;
          const curX2 = x1 + (x2 - x1) * pull;

          return (
            <React.Fragment key={`db-${idx}`}>
              {/* Row label */}
              <div
                style={{
                  position: 'absolute',
                  left: 130,
                  top: y - 22,
                  width: 290,
                  textAlign: 'right',
                  fontSize: 34,
                  fontWeight: 900,
                  color: '#1E293B',
                  opacity: bPop,
                }}
              >
                {r.label}
              </div>

              {/* Background Track */}
              <div
                style={{
                  position: 'absolute',
                  left: trackLeft,
                  top: y - 3,
                  width: trackW,
                  height: 6,
                  borderRadius: 999,
                  background: 'rgba(100, 116, 139, 0.16)',
                  opacity: bPop,
                }}
              />

              {/* Active Barbell Segment */}
              <div
                style={{
                  position: 'absolute',
                  left: x1,
                  top: y - 7,
                  width: Math.max(0, curX2 - x1),
                  height: 14,
                  borderRadius: 999,
                  background: `linear-gradient(90deg, #94A3B8 0%, ${cfg.accentColor} 100%)`,
                }}
              />

              {/* Before Dot + Label */}
              <div
                style={{
                  position: 'absolute',
                  left: x1 - 18,
                  top: y - 18,
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: '#FFFFFF',
                  border: '6px solid #64748B',
                  transform: `scale(${bPop})`,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: x1 - 70,
                  top: y - 64,
                  width: 140,
                  textAlign: 'center',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 28,
                  fontWeight: 800,
                  color: '#64748B',
                  opacity: bPop,
                }}
              >
                {r.beforeText}
              </div>

              {/* After Dot + Label */}
              <div
                style={{
                  position: 'absolute',
                  left: curX2 - 22,
                  top: y - 22,
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  background: cfg.accentColor,
                  border: '6px solid #FFFFFF',
                  boxShadow: '0 10px 26px rgba(16, 185, 129, 0.36)',
                  opacity: pull > 0.05 ? 1 : 0,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: curX2 - 80,
                  top: y - 72,
                  width: 160,
                  textAlign: 'center',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 34,
                  fontWeight: 900,
                  color: '#065F46',
                  opacity: pull,
                }}
              >
                {r.afterText}
              </div>

              {/* Delta Badge */}
              <div
                style={{
                  position: 'absolute',
                  left: trackLeft + trackW + 48,
                  top: y - 30,
                  width: 220,
                  height: 60,
                  borderRadius: 16,
                  background: '#18181B',
                  color: '#FACC15',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 34,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 12px 28px rgba(24, 24, 27, 0.2)',
                  opacity: badgePop,
                  transform: `scale(${0.75 + 0.25 * badgePop})`,
                }}
              >
                {r.deltaTag}
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
