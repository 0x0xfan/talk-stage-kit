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
const SYSTEM_SERIF =
  '"Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif';

export const CONFIG = {
  eyebrow: '商业底层公理 · EDITORIAL INSIGHT',
  line1: '普通人做副业，真正值钱的从来不是',
  line2Prefix: '单次苦力钱，而是',
  line2Highlight: '高频刚需的自动复购结构',
  line3: '让老客每月自己回头，利润才会越滚越厚。',
  source: '—— 商业复盘长周期实战结论',
  background: '#FAF7F0',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  serifFamily: SYSTEM_SERIF,

  muted: false,
  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

// 音效设计：克制留白（零主动音效，保留口播与情绪呼吸感）

export default function EditorialPullQuote(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const markPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  const barGrow = interpolate(frame, [6, 32], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const l1Pop = spring({ frame: Math.max(0, frame - 14), fps, config: { damping: 17, stiffness: 155 } });
  const l2Pop = spring({ frame: Math.max(0, frame - 24), fps, config: { damping: 17, stiffness: 155 } });
  const l3Pop = spring({ frame: Math.max(0, frame - 34), fps, config: { damping: 17, stiffness: 155 } });

  const hlSweep = interpolate(frame, [52, 74], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const footPop = spring({
    frame: Math.max(0, frame - 66),
    fps,
    config: { damping: 17, stiffness: 150 },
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
          background: '#FAF7F0',
          backgroundImage:
            'radial-gradient(rgba(15,23,42,0.05) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Giant editorial opening quotation mark */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            top: 90,
            fontFamily: cfg.serifFamily,
            fontSize: 340,
            fontWeight: 900,
            color: 'rgba(217, 72, 30, 0.16)',
            lineHeight: 0.85,
            userSelect: 'none',
            opacity: markPop,
            transform: `translateY(${(1 - markPop) * 24}px)`,
          }}
        >
          “
        </div>

        {/* Left vermilion accent vertical bar */}
        <div
          style={{
            position: 'absolute',
            left: 220,
            top: 264,
            width: 10,
            height: 516 * barGrow,
            borderRadius: 5,
            background: '#D9481E',
          }}
        />

        {/* Editorial text body */}
        <div
          style={{
            position: 'absolute',
            left: 290,
            top: 256,
            right: 170,
          }}
        >
          <div
            style={{
              fontSize: 23,
              fontWeight: 900,
              color: '#D9481E',
              letterSpacing: '0.1em',
              marginBottom: 34,
              opacity: markPop,
            }}
          >
            {cfg.eyebrow}
          </div>

          <div
            style={{
              fontFamily: cfg.serifFamily,
              fontSize: 58,
              fontWeight: 900,
              color: '#111827',
              lineHeight: 1.56,
              letterSpacing: '-0.01em',
            }}
          >
            <div
              style={{
                opacity: l1Pop,
                transform: `translateY(${(1 - l1Pop) * 22}px)`,
              }}
            >
              {cfg.line1}
            </div>

            <div
              style={{
                opacity: l2Pop,
                transform: `translateY(${(1 - l2Pop) * 22}px)`,
              }}
            >
              <span>{cfg.line2Prefix}</span>
              <span style={{ position: 'relative', display: 'inline-block', padding: '0 8px' }}>
                <span
                  style={{
                    position: 'absolute',
                    left: 0,
                    bottom: 8,
                    height: 36,
                    width: `${hlSweep * 100}%`,
                    background: 'rgba(250, 204, 21, 0.62)',
                    borderRadius: 6,
                    zIndex: 0,
                  }}
                />
                <span style={{ position: 'relative', zIndex: 1 }}>
                  {cfg.line2Highlight}
                </span>
              </span>
              <span>，</span>
            </div>

            <div
              style={{
                opacity: l3Pop,
                transform: `translateY(${(1 - l3Pop) * 22}px)`,
              }}
            >
              {cfg.line3}
            </div>
          </div>

          {/* Author & dividing line */}
          <div
            style={{
              marginTop: 58,
              display: 'flex',
              alignItems: 'center',
              gap: 28,
              opacity: footPop,
              transform: `translateY(${(1 - footPop) * 14}px)`,
            }}
          >
            <div style={{ width: 96, height: 3, background: '#111827' }} />
            <span style={{ fontSize: 27, fontWeight: 800, color: '#475569' }}>
              {cfg.source}
            </span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
