import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
};

export const CONFIG = {
  bg: '#110F0E',
  paper: '#F5F2EB',
  muted: '#A8A29E',
  accent: '#F59E0B',
  kicker: 'EDITORIAL STATEMENT · 核心判断',
  risePx: 64,
  lines: [
    { prefix: '真正拉开内容差距的', accentWord: '', enterFrame: 10 },
    { prefix: '从来不是素材堆多满', accentWord: '', enterFrame: 22 },
    { prefix: '而是 ', accentWord: '前三秒的视觉定调', enterFrame: 34 },
  ],
  footnote: '少即是多 · 用行高遮罩与留白让观点自然破土',

  sfxVolume: 0 as number,
  sfxOverrides: {} as Record<string, string>,
} as const;

// 音效设计：克制留白（零主动音效，保留口播与情绪呼吸感）

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const MaskLine: React.FC<{
  enterFrame: number;
  risePx: number;
  children: React.ReactNode;
}> = ({ enterFrame, risePx, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enterP =
    frame < enterFrame
      ? 0
      : spring({
          frame: frame - enterFrame,
          fps,
          config: { damping: 18, stiffness: 152, mass: 0.9 },
        });

  const yOffset = (1 - enterP) * risePx;

  return (
    <div style={{ overflow: 'hidden', paddingTop: 4, paddingBottom: 10 }}>
      <div
        style={{
          transform: `translate3d(0, ${yOffset.toFixed(2)}px, 0)`,
          opacity: clamp01(enterP),
        }}
      >
        {children}
      </div>
    </div>
  );
};

export default function MaskRevealHeadline(props?: Omit<Partial<typeof CONFIG>, 'muted'> & { muted?: boolean; sfxVolume?: number; sfxOverrides?: Record<string, string> }) {
  const frame = useCurrentFrame();

  const ruleW = interpolate(frame, [2, 20], [0, 56], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const kickerP = interpolate(frame, [4, 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const footP = interpolate(frame, [54, 74], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const underlineP = interpolate(frame, [42, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const breath = 0.88 + 0.12 * Math.sin(frame * 0.045);

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        backgroundColor: CONFIG.bg,
        overflow: 'hidden',
        fontFamily: '"HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '0 88px',
        boxSizing: 'border-box',
      }}
    >
      {/* 暗房环境光 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 52% 44%, rgba(245, 158, 11, 0.12) 0%, rgba(17, 15, 14, 0) 68%)',
          pointerEvents: 'none',
        }}
      />

      {/* 顶部引导线与 Kicker */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          marginBottom: 24,
          opacity: kickerP,
        }}
      >
        <div
          style={{
            width: ruleW,
            height: 3,
            borderRadius: 2,
            backgroundColor: CONFIG.accent,
          }}
        />
        <span
          style={{
            fontSize: 13,
            fontWeight: 800,
            letterSpacing: 2.2,
            color: CONFIG.accent,
          }}
        >
          {CONFIG.kicker}
        </span>
      </div>

      {/* 三行遮罩破土标题 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, zIndex: 10 }}>
        {CONFIG.lines.map((line, idx) => (
          <MaskLine key={idx} enterFrame={line.enterFrame} risePx={CONFIG.risePx}>
            <div
              style={{
                fontSize: idx === 2 ? 50 : 46,
                fontWeight: 900,
                lineHeight: 1.2,
                letterSpacing: 1,
                color: CONFIG.paper,
              }}
            >
              <span>{line.prefix}</span>
              {line.accentWord && (
                <span
                  style={{
                    position: 'relative',
                    display: 'inline-block',
                    color: CONFIG.accent,
                  }}
                >
                  {line.accentWord}
                  <span
                    style={{
                      position: 'absolute',
                      left: 0,
                      bottom: -4,
                      width: `${(underlineP * 100).toFixed(1)}%`,
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: CONFIG.accent,
                      opacity: 0.72,
                    }}
                  />
                </span>
              )}
            </div>
          </MaskLine>
        ))}
      </div>

      {/* 底部极简脚注 */}
      <div
        style={{
          marginTop: 30,
          paddingTop: 18,
          borderTop: '1px solid rgba(245, 242, 235, 0.14)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: footP,
          transform: `translate3d(0, ${((1 - footP) * 10).toFixed(2)}px, 0)`,
          zIndex: 10,
        }}
      >
        <span style={{ fontSize: 17, fontWeight: 600, color: CONFIG.muted }}>
          {CONFIG.footnote}
        </span>
        <span
          style={{
            fontSize: 12,
            fontWeight: 800,
            letterSpacing: 1.6,
            color: 'rgba(245, 242, 235, 0.48)',
          }}
        >
          MASK REVEAL · 30FPS
        </span>
      </div>

      {/* 呼吸暗角 + 确定性 SVG 微颗粒 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: breath,
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 54%, rgba(10,8,7,0.44) 100%)',
          zIndex: 80,
        }}
      />
      <svg
        width="100%"
        height="100%"
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.04,
          mixBlendMode: 'overlay',
          pointerEvents: 'none',
          zIndex: 85,
        }}
      >
        <defs>
          <filter id="mrh-grain" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.75"
              numOctaves={3}
              seed={19}
              stitchTiles="stitch"
            />
          </filter>
        </defs>
        <rect width="100%" height="100%" filter="url(#mrh-grain)" />
      </svg>
    </div>
  );
}
