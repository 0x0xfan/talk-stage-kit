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
  durationInFrames: 108,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  preLabel: '聚焦核心答案',
  headline: '把 80% 精力收拢到高复购单品',
  metric: 'ROI 4.6×',
  note: '少做泛流量杂活，只做刚需垂直深耕',
  accentColor: '#D9481E',
  background: '#090D16',
  startFrame: 0,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function IrisApertureFocus(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  // Phase 1: shrink to center focus ring (0..22), Phase 2: burst open (24..54)
  const shrinkR = interpolate(frame, [0, 22], [440, 155], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const openR = interpolate(frame, [24, 54], [155, 1180], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.poly(4)),
  });
  const irisR = frame < 24 ? shrinkR : openR;

  const ringRot = interpolate(frame, [0, 54], [0, 75], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const heroPop = spring({
    frame: Math.max(0, frame - 34),
    fps,
    config: { damping: 16, stiffness: 165 },
  });

  const cx = 960;
  const cy = 540;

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
          background: '#090D16',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Dark Outer Backdrop */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(circle at 50% 50%, #1E293B 0%, #090D16 70%)',
          }}
        />

        {/* Revealed Bright Editorial Stage clipped by circular iris */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            clipPath: `circle(${irisR.toFixed(1)}px at ${cx}px ${cy}px)`,
            background: 'linear-gradient(155deg, #FAF9F4 0%, #EFECE3 100%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 220px',
            boxSizing: 'border-box',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              padding: '10px 28px',
              borderRadius: 999,
              background: '#18181B',
              color: '#FACC15',
              fontSize: 28,
              fontWeight: 900,
              marginBottom: 34,
            }}
          >
            {cfg.preLabel}
          </div>

          <div
            style={{
              fontSize: 82,
              fontWeight: 900,
              color: '#18181B',
              lineHeight: 1.18,
              opacity: heroPop,
              transform: `scale(${0.9 + 0.1 * heroPop})`,
            }}
          >
            {cfg.headline}
          </div>

          <div
            style={{
              marginTop: 38,
              fontFamily: cfg.monoFontFamily,
              fontSize: 120,
              fontWeight: 900,
              lineHeight: 1,
              color: cfg.accentColor,
              opacity: heroPop,
              transform: `translateY(${(1 - heroPop) * 20}px)`,
            }}
          >
            {cfg.metric}
          </div>

          <div
            style={{
              marginTop: 28,
              fontSize: 34,
              fontWeight: 700,
              color: '#475569',
              opacity: heroPop,
            }}
          >
            {cfg.note}
          </div>
        </div>

        {/* Mechanical Aperture Ring Overlay */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <g transform={`rotate(${ringRot.toFixed(1)} ${cx} ${cy})`}>
            <circle
              cx={cx}
              cy={cy}
              r={irisR + 12}
              fill="none"
              stroke="rgba(250, 204, 21, 0.72)"
              strokeWidth={4}
              strokeDasharray="24 14"
            />
            <circle
              cx={cx}
              cy={cy}
              r={Math.max(40, irisR - 8)}
              fill="none"
              stroke="rgba(24, 24, 27, 0.35)"
              strokeWidth={3}
            />
          </g>
        </svg>
      </div>
    </AbsoluteFill>
  );
}
