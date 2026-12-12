import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 126,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_SERIF =
  '"Noto Serif SC", "Songti SC", "SimSun", Georgia, serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  actLabel: '第二幕 · 底层逻辑拆解',
  headline: '为什么拼尽全力去努力\n却始终跨不过那道利润线？',
  epigraph: '看清「线性卖时间」与「系统复制杠杆」的分水岭',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  serifFamily: SYSTEM_SERIF,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

// 音效设计：克制留白（零主动音效，保留口播与情绪呼吸感）

export default function DocumentaryActTitle(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const barP = interpolate(frame, [0, 26], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const lineP = interpolate(frame, [14, 48], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const titleOp = interpolate(frame, [24, 58], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const epiOp = interpolate(frame, [52, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const trackEm = interpolate(frame, [24, 126], [-0.01, 0.055], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const camZoom = interpolate(frame, [0, 126], [0.985, 1.035], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const barH = interpolate(barP, [0, 1], [0, 118]);

  return (
    <AbsoluteFill style={{ background: '#040405', overflow: 'hidden' }}>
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
          background:
            'radial-gradient(ellipse 65% 50% at 50% 50%, rgba(180, 130, 62, 0.14) 0%, #050507 70%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Top & Bottom 2.39:1 Anamorphic Black Letterbox Bars */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: barH,
            background: '#000000',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            zIndex: 4,
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: barH,
            background: '#000000',
            borderTop: '1px solid rgba(255,255,255,0.08)',
            zIndex: 4,
          }}
        />

        {/* Center Minimal Editorial Typography */}
        <div
          style={{
            width: 1520,
            textAlign: 'center',
            transform: `scale(${camZoom})`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 25,
              fontWeight: 800,
              color: '#D4A359',
              letterSpacing: '0.32em',
              opacity: lineP,
              marginBottom: 28,
            }}
          >
            {cfg.actLabel}
          </div>

          <div
            style={{
              width: lineP * 340,
              height: 2,
              background: 'linear-gradient(90deg, transparent, #D4A359, transparent)',
              marginBottom: 46,
            }}
          />

          <div
            style={{
              fontFamily: cfg.serifFamily,
              fontSize: 78,
              fontWeight: 900,
              color: '#F5EFE6',
              lineHeight: 1.32,
              letterSpacing: `${trackEm}em`,
              whiteSpace: 'pre-line',
              opacity: titleOp,
              textShadow: '0 14px 48px rgba(0, 0, 0, 0.8)',
            }}
          >
            {cfg.headline}
          </div>

          <div
            style={{
              marginTop: 48,
              fontSize: 30,
              fontWeight: 600,
              color: '#A1998E',
              letterSpacing: '0.08em',
              opacity: epiOp,
            }}
          >
            {cfg.epigraph}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
