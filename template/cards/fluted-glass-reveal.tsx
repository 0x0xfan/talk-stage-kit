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
  eyebrow: '拨开表面迷雾',
  headline: '看着复杂，底层其实只有三步闭环',
  metric: '成本 ¥1.2 → 售价 ¥29',
  subNote: '所谓高壁垒，90% 都是没人点破的信息差滤镜',
  accentColor: '#F59E0B',
  background: '#090D16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function FlutedGlassReveal(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const enterPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const revealP = interpolate(frame, [20, 68], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const notePop = spring({
    frame: Math.max(0, frame - 64),
    fps,
    config: { damping: 16, stiffness: 165 },
  });

  const panelW = 1600;
  const glassLeft = revealP * panelW;
  const blurPx = (1 - revealP) * 14;
  const fluteCount = 26;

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
          background: 'radial-gradient(ellipse 85% 75% at 50% 45%, #18233A 0%, #070A12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Main Reveal Stage */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            top: 150,
            width: panelW,
            height: 760,
            borderRadius: 28,
            background: 'linear-gradient(145deg, #162033 0%, #0D1422 100%)',
            border: '1.5px solid rgba(148, 163, 184, 0.24)',
            boxShadow: '0 32px 84px rgba(0, 0, 0, 0.56)',
            overflow: 'hidden',
            opacity: enterPop,
          }}
        >
          {/* Underlying Sharp Content */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              padding: '84px 96px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: 32,
              filter: `blur(${blurPx.toFixed(2)}px)`,
            }}
          >
            <div
              style={{
                alignSelf: 'flex-start',
                padding: '10px 26px',
                borderRadius: 999,
                background: 'rgba(245, 158, 11, 0.16)',
                border: '1.5px solid #F59E0B',
                color: '#FACC15',
                fontSize: 28,
                fontWeight: 900,
              }}
            >
              {cfg.eyebrow}
            </div>

            <div
              style={{
                fontSize: 76,
                fontWeight: 900,
                color: '#F8FAFC',
                lineHeight: 1.2,
              }}
            >
              {cfg.headline}
            </div>

            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 82,
                fontWeight: 900,
                color: '#34D399',
                lineHeight: 1.1,
              }}
            >
              {cfg.metric}
            </div>

            <div
              style={{
                fontSize: 34,
                fontWeight: 700,
                color: '#CBD5E1',
                opacity: notePop,
                transform: `translateY(${(1 - notePop) * 14}px)`,
              }}
            >
              {cfg.subNote}
            </div>
          </div>

          {/* Sliding Fluted Glass Curtain */}
          {revealP < 0.99 && (
            <div
              style={{
                position: 'absolute',
                left: glassLeft,
                top: 0,
                right: 0,
                bottom: 0,
                display: 'flex',
                overflow: 'hidden',
                backdropFilter: 'blur(18px)',
                borderLeft: '3px solid rgba(250, 204, 21, 0.85)',
                boxShadow: '-18px 0 42px rgba(250, 204, 21, 0.2)',
              }}
            >
              {Array.from({ length: fluteCount }).map((_, idx) => (
                <div
                  key={`fl-${idx}`}
                  style={{
                    flex: 1,
                    height: '100%',
                    background:
                      'linear-gradient(90deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.18) 38%, rgba(15,23,42,0.45) 75%, rgba(255,255,255,0.06) 100%)',
                    borderRight: '1px solid rgba(255, 255, 255, 0.08)',
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
}
