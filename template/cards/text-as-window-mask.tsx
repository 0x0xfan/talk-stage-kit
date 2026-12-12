import React, { useId } from 'react';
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
  durationInFrames: 114,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  maskWord: '差价',
  eyebrow: '穿破表面噪音 · 直达核心',
  headline: '所有暴利生意的本质，都是结构性信息差',
  metric: '毛利差 5.8×',
  background: '#090B10',
  startFrame: 0,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function TextAsWindowMask(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);
  const uid = useId().replace(/:/g, '');

  const enterPop = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const zoomThrough = interpolate(frame, [38, 68], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });

  const maskScale = 1 + Math.pow(zoomThrough, 2.2) * 22;
  const maskOpacity = interpolate(frame, [62, 72], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const flowShift = interpolate(frame, [0, 72], [0, 180], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const revealPop = spring({
    frame: Math.max(0, frame - 64),
    fps,
    config: { damping: 16, stiffness: 165 },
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
          background: '#090B10',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Inner Rich Layer seen through the masked text & after zoom-through */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(${135 + flowShift * 0.15}deg, #1E3A8A 0%, #D9481E 52%, #F59E0B 100%)`,
          }}
        >
          {/* Flowing diagonal stripes inside the window */}
          <div
            style={{
              position: 'absolute',
              inset: -200,
              backgroundImage:
                'repeating-linear-gradient(45deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 24px, transparent 24px, transparent 56px)',
              transform: `translateX(${flowShift}px)`,
            }}
          />

          {/* Revealed Stage Card after Zoom Through */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'radial-gradient(ellipse 85% 75% at 50% 45%, #FAF9F4 0%, #EAE4D7 90%)',
              opacity: zoomThrough,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 200px 54px',
              boxSizing: 'border-box',
              textAlign: 'center',
              gap: 32,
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
                opacity: revealPop,
              }}
            >
              {cfg.eyebrow}
            </div>
            <div
              style={{
                fontSize: 78,
                fontWeight: 900,
                color: '#18181B',
                lineHeight: 1.2,
                opacity: revealPop,
                transform: `scale(${0.92 + 0.08 * revealPop})`,
              }}
            >
              {cfg.headline}
            </div>
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 108,
                fontWeight: 900,
                color: '#D9481E',
                lineHeight: 1,
                opacity: revealPop,
              }}
            >
              {cfg.metric}
            </div>
          </div>
        </div>

        {/* SVG Cutout Mask Curtain */}
        {maskOpacity > 0.01 && (
          <svg
            width={1920}
            height={1080}
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              opacity: maskOpacity,
            }}
          >
            <defs>
              <mask id={`txt-hole-${uid}`}>
                <rect width={1920} height={1080} fill="#FFFFFF" />
                <g
                  transform={`translate(960, 540) scale(${(maskScale * enterPop).toFixed(3)})`}
                >
                  <text
                    x={0}
                    y={135}
                    textAnchor="middle"
                    fill="#000000"
                    fontFamily={cfg.fontFamily}
                    fontSize={410}
                    fontWeight={900}
                    letterSpacing="0.06em"
                  >
                    {cfg.maskWord}
                  </text>
                </g>
              </mask>
            </defs>
            <rect
              width={1920}
              height={1080}
              fill="#090B10"
              mask={`url(#txt-hole-${uid})`}
            />
          </svg>
        )}
      </div>
    </AbsoluteFill>
  );
}
