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
  title: '账号与现金流几乎快死掉时，换对这一个动作直接原地重启',
  leftCrisis: '旧打法濒临拉平 · 日单暴跌至谷底',
  reviveAction: '⚡ 注入重启动作：切换刚需复购结构',
  rightHealthy: '强劲脉搏恢复 · 月现金流重回峰值',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

const FLAT_PATH =
  'M 150 560 L 230 560 L 250 515 L 270 590 L 290 545 L 310 560 L 460 560 L 475 548 L 490 565 L 505 560 L 900 560';

const PULSE_PATH =
  'M 900 560 L 960 560 L 990 360 L 1030 710 L 1065 440 L 1100 560 L 1220 560 L 1250 320 L 1290 730 L 1325 420 L 1360 560 L 1480 560 L 1510 340 L 1550 710 L 1585 430 L 1620 560 L 1760 560';

export default function HeartbeatTensionFlatline(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const leftP = interpolate(frame, [10, 52], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.linear,
  });

  const reviveP = spring({
    frame: Math.max(0, frame - 54),
    fps,
    config: { damping: 15, stiffness: 175 },
  });

  const rightP = interpolate(frame, [62, 108], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const isHealthy = frame >= 66;
  const bpm = isHealthy
    ? Math.round(interpolate(rightP, [0, 1], [14, 96]))
    : Math.round(interpolate(leftP, [0, 1], [54, 12]));

  return (
    <AbsoluteFill style={{ background: '#050B0A', overflow: 'hidden' }}>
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
          background: isHealthy
            ? 'radial-gradient(ellipse at 65% 50%, #092620 0%, #040908 100%)'
            : 'radial-gradient(ellipse at 35% 50%, #260B0E 0%, #050809 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Medical Oscilloscope Grid */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.14,
            backgroundImage:
              'linear-gradient(#34D399 1px, transparent 1px), linear-gradient(90deg, #34D399 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 54,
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

        {/* Top-Right Monitor HUD Readout */}
        <div
          style={{
            position: 'absolute',
            right: 115,
            top: 164,
            padding: '18px 34px',
            borderRadius: 18,
            background: 'rgba(15, 23, 42, 0.92)',
            border: `2.5px solid ${isHealthy ? '#34D399' : '#EF4444'}`,
            display: 'flex',
            alignItems: 'baseline',
            gap: 16,
          }}
        >
          <span style={{ fontSize: 22, fontWeight: 900, color: '#94A3B8' }}>
            现金流活力指数
          </span>
          <span
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 64,
              fontWeight: 900,
              color: isHealthy ? '#34D399' : '#EF4444',
              lineHeight: 1,
            }}
          >
            {bpm}
          </span>
        </div>

        {/* ECG Waveforms SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Center Revival Vertical Shock Marker */}
          <line
            x1="900"
            y1="250"
            x2="900"
            y2="820"
            stroke="#FBBF24"
            strokeWidth="4"
            strokeDasharray="10 10"
            opacity={reviveP}
          />

          {/* Left Flatline Red Wave */}
          <path
            d={FLAT_PATH}
            fill="none"
            stroke="#EF4444"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={950}
            strokeDashoffset={(1 - leftP) * 950}
          />

          {/* Right Revived Emerald Heartbeat */}
          <path
            d={PULSE_PATH}
            fill="none"
            stroke="#10B981"
            strokeWidth="18"
            strokeOpacity="0.22"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={2200}
            strokeDashoffset={(1 - rightP) * 2200}
          />
          <path
            d={PULSE_PATH}
            fill="none"
            stroke="#34D399"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={2200}
            strokeDashoffset={(1 - rightP) * 2200}
          />
        </svg>

        {/* Left Danger Alert Box */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            bottom: 135,
            padding: '18px 32px',
            borderRadius: 16,
            background: 'rgba(127, 29, 29, 0.78)',
            border: '2px solid #EF4444',
            fontSize: 27,
            fontWeight: 900,
            color: '#FECACA',
          }}
        >
          ⚠ {cfg.leftCrisis}
        </div>

        {/* Center Revive Shock Pill */}
        <div
          style={{
            position: 'absolute',
            left: 900,
            top: 220,
            transform: `translateX(-50%) scale(${0.86 + reviveP * 0.14})`,
            padding: '14px 32px',
            borderRadius: 999,
            background: '#F59E0B',
            color: '#111827',
            fontSize: 26,
            fontWeight: 900,
            boxShadow: '0 14px 36px rgba(245, 158, 11, 0.45)',
            opacity: reviveP,
            whiteSpace: 'nowrap',
          }}
        >
          {cfg.reviveAction}
        </div>

        {/* Right Healthy Revived Box */}
        <div
          style={{
            position: 'absolute',
            right: 120,
            bottom: 135,
            padding: '18px 32px',
            borderRadius: 16,
            background: 'rgba(6, 78, 59, 0.85)',
            border: '2.5px solid #34D399',
            fontSize: 27,
            fontWeight: 900,
            color: '#ECFDF5',
            opacity: rightP,
            transform: `translateY(${(1 - rightP) * 14}px)`,
          }}
        >
          ✓ {cfg.rightHealthy}
        </div>
      </div>
    </AbsoluteFill>
  );
}
