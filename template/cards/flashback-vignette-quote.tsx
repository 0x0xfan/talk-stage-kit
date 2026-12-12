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
  durationInFrames: 132,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_SERIF =
  '"Noto Serif SC", "Songti SC", "SimSun", Georgia, serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  archiveTag: '实录片段 · 转型前夜复盘',
  quoteTop: '“那天凌晨三点核对完一整月流水，我盯着屏幕发了半天呆：',
  quoteHighlight: '看似天天爆单忙到飞起，其实利润早被售后和人工啃得一干二净。”',
  speakerName: '林先生 · 实操三年卖家自述',
  subtitleLine: '—— 真正让他决定砍掉低价杂货、切入高复购垂直品类的那个夜晚',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  serifFamily: SYSTEM_SERIF,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

// 音效设计：克制留白（零主动音效，保留口播与情绪呼吸感）

export default function FlashbackVignetteQuote(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const tagP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const q1P = interpolate(frame, [16, 46], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const q2P = interpolate(frame, [42, 74], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const subP = spring({
    frame: Math.max(0, frame - 74),
    fps,
    config: { damping: 18, stiffness: 160 },
  });

  const flareX = interpolate(frame, [0, 132], [-200, 1800], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const camDrift = interpolate(frame, [0, 132], [1.0, 1.045], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ background: '#0E0A07', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 1920,
          height: 1080,
          marginLeft: -960,
          marginTop: -540,
          transform: `scale(${scale * camDrift})`,
          transformOrigin: 'center center',
          background:
            'radial-gradient(ellipse 68% 58% at 50% 46%, #362518 0%, #19120D 56%, #080605 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Warm Cinema Bokeh Flare Sweeping */}
        <div
          style={{
            position: 'absolute',
            left: flareX,
            top: 120,
            width: 520,
            height: 520,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(245, 158, 11, 0.14) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        {/* Heavy outer vignette */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            boxShadow: 'inset 0 0 180px rgba(0, 0, 0, 0.85)',
            pointerEvents: 'none',
          }}
        />

        {/* Top-left film archive stamp */}
        <div
          style={{
            position: 'absolute',
            left: 130,
            top: 90,
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            opacity: tagP,
          }}
        >
          <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#F59E0B' }} />
          <span
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 24,
              fontWeight: 900,
              color: '#FCD34D',
              letterSpacing: '0.14em',
            }}
          >
            {cfg.archiveTag}
          </span>
        </div>

        {/* Central Serif Quote Card */}
        <div
          style={{
            position: 'absolute',
            left: 190,
            right: 190,
            top: 255,
            padding: '64px 78px',
            borderRadius: 24,
            background: 'rgba(20, 14, 10, 0.62)',
            border: '1.5px solid rgba(251, 191, 36, 0.28)',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              fontFamily: cfg.serifFamily,
              fontSize: 42,
              fontWeight: 700,
              color: '#E7E0D6',
              lineHeight: 1.55,
              marginBottom: 24,
              opacity: q1P,
              transform: `translateY(${(1 - q1P) * 18}px)`,
            }}
          >
            {cfg.quoteTop}
          </div>

          <div
            style={{
              fontFamily: cfg.serifFamily,
              fontSize: 54,
              fontWeight: 900,
              color: '#FDE047',
              lineHeight: 1.45,
              opacity: q2P,
              transform: `translateY(${(1 - q2P) * 20}px)`,
            }}
          >
            {cfg.quoteHighlight}
          </div>

          <div
            style={{
              marginTop: 34,
              display: 'flex',
              justifyContent: 'flex-end',
              fontSize: 27,
              fontWeight: 800,
              color: '#D6CFC7',
              opacity: subP,
            }}
          >
            —— {cfg.speakerName}
          </div>
        </div>

        {/* Classic Documentary Yellow Subtitle Bar at Bottom */}
        <div
          style={{
            position: 'absolute',
            left: 180,
            right: 180,
            bottom: 84,
            textAlign: 'center',
            opacity: subP,
            transform: `translateY(${(1 - subP) * 16}px)`,
          }}
        >
          <span
            style={{
              display: 'inline-block',
              padding: '14px 36px',
              borderRadius: 10,
              background: 'rgba(0, 0, 0, 0.72)',
              fontSize: 31,
              fontWeight: 800,
              color: '#FACC15',
              letterSpacing: '0.03em',
            }}
          >
            {cfg.subtitleLine}
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
}
