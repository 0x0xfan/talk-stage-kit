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
  durationInFrames: 138,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '人可以休息关灯，但自动化服务系统 24 小时跨时区接力运转',
  zones: [
    { name: '美洲活跃窗口', tz: 'UTC -5', hours: '00:00 ~ 08:00', task: '夜间自动接单 142 笔', x: 390, trig: 20, color: '#38BDF8' },
    { name: '欧洲黄金时段', tz: 'UTC +1', hours: '08:00 ~ 16:00', task: '日间自动校验 218 笔', x: 960, trig: 48, color: '#FBBF24' },
    { name: '亚太峰值爆发', tz: 'UTC +8', hours: '16:00 ~ 24:00', task: '晚高峰自动回款 365 笔', x: 1530, trig: 76, color: '#34D399' },
  ],
  footerBar: '三班时区无缝交棒 · 725 笔全自动结算 · 零值守人工盯盘成本',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function TimezoneGlobalRelay(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const beamX = interpolate(frame, [14, 102], [220, 1700], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const footP = spring({
    frame: Math.max(0, frame - 92),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  return (
    <AbsoluteFill style={{ background: '#070B14', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 45%, #121F3A 0%, #060A12 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 52,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* 24H Meridian Map Strip Container */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            right: 110,
            top: 170,
            height: 690,
            borderRadius: 28,
            background: '#0A1221',
            border: '2px solid rgba(56, 189, 248, 0.25)',
            overflow: 'hidden',
          }}
        >
          {/* Moving Daylight Sweeping Beam */}
          <div
            style={{
              position: 'absolute',
              left: beamX - 110 - 240,
              top: 0,
              width: 480,
              height: '100%',
              background:
                'linear-gradient(90deg, transparent 0%, rgba(251, 191, 36, 0.22) 50%, transparent 100%)',
              pointerEvents: 'none',
            }}
          />

          <svg width="1700" height="690" viewBox="0 0 1700 690" style={{ position: 'absolute', inset: 0 }}>
            {/* 12 Vertical Meridian Grid Lines */}
            {Array.from({ length: 13 }).map((_, i) => {
              const x = 100 + i * 125;
              return (
                <line
                  key={i}
                  x1={x}
                  y1="40"
                  x2={x}
                  y2="600"
                  stroke="rgba(148, 163, 184, 0.14)"
                  strokeWidth="2"
                  strokeDasharray="8 8"
                />
              );
            })}

            {/* Day/Night Sine Terminator Curve */}
            <path
              d="M 100 320 Q 460 120 850 320 T 1600 320"
              fill="none"
              stroke="rgba(251, 191, 36, 0.45)"
              strokeWidth="4"
              strokeDasharray="12 10"
            />

            {/* Relay Arcs between 3 Timezones */}
            <path
              d="M 280 280 Q 565 130 850 280"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="5"
              opacity={frame >= 46 ? 0.85 : 0.2}
            />
            <path
              d="M 850 280 Q 1135 130 1420 280"
              fill="none"
              stroke="#34D399"
              strokeWidth="5"
              opacity={frame >= 76 ? 0.85 : 0.2}
            />

            {/* Bottom 24-hour ruler */}
            <line x1="100" y1="615" x2="1600" y2="615" stroke="#475569" strokeWidth="3" />
            {['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '24:00'].map((hr, hi) => (
              <g key={hi}>
                <line x1={100 + hi * 250} y1="605" x2={100 + hi * 250} y2="625" stroke="#94A3B8" strokeWidth="3" />
                <text
                  x={100 + hi * 250}
                  y="658"
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize="21"
                  fontWeight="800"
                >
                  {hr}
                </text>
              </g>
            ))}
          </svg>

          {/* 3 Zone Cards inside Strip */}
          {cfg.zones.map((z, zi) => {
            const p = spring({
              frame: Math.max(0, frame - z.trig),
              fps,
              config: { damping: 16, stiffness: 170 },
            });
            const relX = z.x - 110;
            return (
              <div
                key={zi}
                style={{
                  position: 'absolute',
                  left: relX - 235,
                  top: 295,
                  width: 470,
                  padding: '30px 32px',
                  borderRadius: 22,
                  background: 'rgba(15, 23, 42, 0.94)',
                  border: `2.5px solid ${z.color}`,
                  boxShadow: `0 20px 48px rgba(0, 0, 0, 0.5)`,
                  boxSizing: 'border-box',
                  opacity: 0.35 + p * 0.65,
                  transform: `translateY(${(1 - p) * 18}px)`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span style={{ fontSize: 30, fontWeight: 900, color: '#F8FAFC' }}>{z.name}</span>
                  <span
                    style={{
                      padding: '5px 14px',
                      borderRadius: 8,
                      background: `${z.color}28`,
                      color: z.color,
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 20,
                      fontWeight: 900,
                    }}
                  >
                    {z.tz}
                  </span>
                </div>
                <div style={{ fontFamily: cfg.monoFontFamily, fontSize: 22, fontWeight: 700, color: '#94A3B8', marginBottom: 12 }}>
                  接力窗口：{z.hours}
                </div>
                <div style={{ fontSize: 28, fontWeight: 900, color: z.color }}>
                  ● {z.task}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom 24/7 Summary */}
        <div
          style={{
            position: 'absolute',
            left: 220,
            right: 220,
            bottom: 54,
            padding: '20px 44px',
            borderRadius: 18,
            background: 'rgba(251, 191, 36, 0.16)',
            border: '2px solid #FBBF24',
            textAlign: 'center',
            fontSize: 30,
            fontWeight: 900,
            color: '#FEFCE8',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 18}px)`,
          }}
        >
          {cfg.footerBar}
        </div>
      </div>
    </AbsoluteFill>
  );
}
