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
  statusTag: '核心锁定 · 选品铁律',
  headline: '毛利不过 50%，绝不碰重人工交付',
  subNote: '低毛利叠加高售后，单量越大越容易把利润赔光',
  accentColor: '#FACC15',
  background: '#090D16',
  startFrame: 2,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function BracketReticleCallout(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const textPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const lockP = spring({
    frame: Math.max(0, frame - 16),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  const scanY = interpolate(frame, [26, 48], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const tagPop = spring({
    frame: Math.max(0, frame - 36),
    fps,
    config: { damping: 15, stiffness: 175 },
  });

  const targetW = 1320;
  const targetH = 310;
  const expand = (1 - lockP) * 140;
  const boxW = targetW + expand * 2;
  const boxH = targetH + expand;
  const boxL = 960 - boxW / 2;
  const boxT = 510 - boxH / 2;
  const arm = 48;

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
          background: 'radial-gradient(ellipse 80% 70% at 50% 48%, #151F33 0%, #070A12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'linear-gradient(rgba(148,163,184,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.05) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        {/* Top Lock Badge */}
        <div
          style={{
            position: 'absolute',
            left: 960 - 200,
            top: boxT - 78,
            width: 400,
            display: 'flex',
            justifyContent: 'center',
            opacity: tagPop,
            transform: `translateY(${(1 - tagPop) * 12}px)`,
          }}
        >
          <span
            style={{
              padding: '8px 26px',
              borderRadius: 999,
              background: cfg.accentColor,
              color: '#18181B',
              fontSize: 26,
              fontWeight: 900,
            }}
          >
            {cfg.statusTag}
          </span>
        </div>

        {/* Center Headline */}
        <div
          style={{
            position: 'absolute',
            left: 300,
            right: 300,
            top: 510 - 90,
            height: 180,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            fontSize: 74,
            fontWeight: 900,
            color: '#F8FAFC',
            lineHeight: 1.25,
            opacity: textPop,
            transform: `scale(${0.94 + 0.06 * textPop})`,
          }}
        >
          {cfg.headline}
        </div>

        {/* Bottom SubNote */}
        <div
          style={{
            position: 'absolute',
            left: 240,
            right: 240,
            top: 720,
            textAlign: 'center',
            fontSize: 34,
            fontWeight: 700,
            color: '#94A3B8',
            opacity: tagPop,
            transform: `translateY(${(1 - tagPop) * 14}px)`,
          }}
        >
          {cfg.subNote}
        </div>

        {/* 4 Corner Brackets SVG */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <g stroke={cfg.accentColor} strokeWidth={7} fill="none" strokeLinecap="square" opacity={textPop}>
            {/* Top-left */}
            <path d={`M ${boxL} ${boxT + arm} L ${boxL} ${boxT} L ${boxL + arm} ${boxT}`} />
            {/* Top-right */}
            <path d={`M ${boxL + boxW - arm} ${boxT} L ${boxL + boxW} ${boxT} L ${boxL + boxW} ${boxT + arm}`} />
            {/* Bottom-left */}
            <path d={`M ${boxL} ${boxT + boxH - arm} L ${boxL} ${boxT + boxH} L ${boxL + arm} ${boxT + boxH}`} />
            {/* Bottom-right */}
            <path d={`M ${boxL + boxW - arm} ${boxT + boxH} L ${boxL + boxW} ${boxT + boxH} L ${boxL + boxW} ${boxT + boxH - arm}`} />
          </g>

          {/* Laser Scanline */}
          {scanY > 0.01 && scanY < 0.99 && (
            <line
              x1={boxL + 14}
              y1={boxT + boxH * scanY}
              x2={boxL + boxW - 14}
              y2={boxT + boxH * scanY}
              stroke="#38BDF8"
              strokeWidth={3}
              opacity={0.85}
            />
          )}
        </svg>
      </div>
    </AbsoluteFill>
  );
}
