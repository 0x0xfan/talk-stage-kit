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
  durationInFrames: 105,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

export const CONFIG = {
  lines: ['不卷低价。', '不压库存。', '只赚自动化差价。'],
  caption: '选品大于努力 · 结构决定毛利上限',
  accentColor: '#D9481E',
  background: '#090D16',
  startFrame: 2,
  fontFamily: SYSTEM_SANS,
};

export default function SlabImpactStack(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const lines = (cfg.lines.length >= 2 ? cfg.lines : ['不卷低价。', '只赚差价。']).slice(0, 3);
  const hitFrames = [4, 22, 42];

  const highlightSweep = interpolate(frame, [44, 60], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const captionPop = spring({
    frame: Math.max(0, frame - 56),
    fps,
    config: { damping: 18, stiffness: 155 },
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
          background: 'radial-gradient(ellipse 80% 70% at 50% 45%, #161E2E 0%, #070A12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 140px 60px',
          boxSizing: 'border-box',
          gap: 28,
        }}
      >
        {lines.map((line, idx) => {
          const hit = hitFrames[idx] ?? 4 + idx * 18;
          const p = spring({
            frame: Math.max(0, frame - hit),
            fps,
            config: { damping: 14, stiffness: 210, mass: 0.78 },
          });
          const isLast = idx === lines.length - 1;
          const scaleDrop = 1.28 - 0.28 * p;

          return (
            <div
              key={`sis-${idx}`}
              style={{
                position: 'relative',
                padding: isLast ? '14px 48px' : '4px 16px',
                borderRadius: isLast ? 22 : 0,
                opacity: p,
                transform: `scale(${scaleDrop}) translateY(${(1 - p) * -32}px)`,
                overflow: 'hidden',
              }}
            >
              {isLast && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: cfg.accentColor,
                    transformOrigin: 'left center',
                    transform: `scaleX(${highlightSweep})`,
                    borderRadius: 22,
                  }}
                />
              )}
              <div
                style={{
                  position: 'relative',
                  fontSize: isLast ? 132 : 124,
                  fontWeight: 900,
                  lineHeight: 1.06,
                  letterSpacing: '-0.02em',
                  color: isLast ? '#FFFFFF' : idx === 0 ? '#E2E8F0' : '#FACC15',
                  whiteSpace: 'nowrap',
                }}
              >
                {line}
              </div>
            </div>
          );
        })}

        <div
          style={{
            marginTop: 22,
            fontSize: 34,
            fontWeight: 700,
            color: '#94A3B8',
            letterSpacing: '0.08em',
            opacity: captionPop,
            transform: `translateY(${(1 - captionPop) * 14}px)`,
          }}
        >
          {cfg.caption}
        </div>
      </div>
    </AbsoluteFill>
  );
}
