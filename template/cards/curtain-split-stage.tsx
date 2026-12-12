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
  curtainTag: '核心答案就在门后',
  curtainTitle: '拉开这扇门，看清真正拉开十倍差距的开关',
  revealBadge: '终极底牌 · CORE UNLOCKED',
  revealHeadline: '高频标准品 × API 自动履约',
  revealMetric: '单人净赚 ¥4.8 万/月',
  revealNote: '省掉 90% 人工盯盘时间，把精力全砸在选品与复购上',
  background: '#080B12',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function CurtainSplitStage(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  // Seam glow builds f4..22, doors split open f24..56
  const seamGlow = interpolate(frame, [4, 24], [0.2, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const openProg = interpolate(frame, [24, 58], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const stageScale = interpolate(frame, [24, 90], [0.9, 1.02], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const metricPop = spring({
    frame: Math.max(0, frame - 44),
    fps,
    config: { damping: 13, stiffness: 180 },
  });

  const curtainTextOp = interpolate(frame, [22, 34], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const doorShift = openProg * 980;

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
          background: '#080B12',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Inner high-energy reveal stage */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(ellipse 80% 75% at 50% 48%, #FFFBEB 0%, #EEF2F7 70%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 180px',
            boxSizing: 'border-box',
            transform: `scale(${stageScale})`,
          }}
        >
          <span
            style={{
              padding: '10px 28px',
              borderRadius: 999,
              background: '#0F172A',
              color: '#FACC15',
              fontFamily: cfg.monoFontFamily,
              fontSize: 22,
              fontWeight: 900,
              letterSpacing: '0.06em',
            }}
          >
            {cfg.revealBadge}
          </span>

          <div
            style={{
              fontSize: 70,
              fontWeight: 900,
              color: '#0F172A',
              textAlign: 'center',
              marginTop: 34,
              letterSpacing: '-0.02em',
            }}
          >
            {cfg.revealHeadline}
          </div>

          <div
            style={{
              marginTop: 36,
              padding: '28px 56px',
              borderRadius: 26,
              background: '#D9481E',
              color: '#FFFFFF',
              fontFamily: cfg.monoFontFamily,
              fontSize: 84,
              fontWeight: 900,
              boxShadow: '0 24px 56px rgba(217, 72, 30, 0.35)',
              transform: `scale(${0.82 + 0.18 * metricPop})`,
              opacity: metricPop,
            }}
          >
            {cfg.revealMetric}
          </div>

          <div
            style={{
              fontSize: 30,
              fontWeight: 700,
              color: '#475569',
              marginTop: 36,
              textAlign: 'center',
            }}
          >
            {cfg.revealNote}
          </div>
        </div>

        {/* Left metallic door */}
        <div
          style={{
            position: 'absolute',
            left: -doorShift,
            top: 0,
            width: 960,
            height: 1080,
            background:
              'linear-gradient(90deg, #0B0F1A 0%, #172033 88%, #26324B 100%)',
            borderRight: '4px solid #F59E0B',
            boxShadow: '24px 0 60px rgba(0,0,0,0.65)',
            zIndex: 10,
          }}
        />

        {/* Right metallic door */}
        <div
          style={{
            position: 'absolute',
            left: 960 + doorShift,
            top: 0,
            width: 960,
            height: 1080,
            background:
              'linear-gradient(270deg, #0B0F1A 0%, #172033 88%, #26324B 100%)',
            borderLeft: '4px solid #F59E0B',
            boxShadow: '-24px 0 60px rgba(0,0,0,0.65)',
            zIndex: 10,
          }}
        />

        {/* Center seam light & pre-open caption */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 15,
            textAlign: 'center',
            opacity: curtainTextOp,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '10px 26px',
              borderRadius: 999,
              background: '#F59E0B',
              color: '#0B0F1A',
              fontSize: 22,
              fontWeight: 900,
              boxShadow: `0 0 ${24 * seamGlow}px rgba(245,158,11,0.7)`,
            }}
          >
            {cfg.curtainTag}
          </div>
          <div
            style={{
              fontSize: 48,
              fontWeight: 900,
              color: '#F8FAFC',
              marginTop: 22,
              textShadow: '0 8px 24px rgba(0,0,0,0.8)',
              whiteSpace: 'nowrap',
            }}
          >
            {cfg.curtainTitle}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
