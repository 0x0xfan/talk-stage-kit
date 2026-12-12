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
  beforeTag: 'BEFORE · 表面苦力玩法',
  beforeTitle: '盲目铺货打价格战，累死一天赚几十',
  beforeMetric: '毛利 11%',
  afterTag: 'AFTER · 自动化标准品',
  afterTitle: '卡住刚需高频词 + API 秒发，躺着稳收复购',
  afterMetric: '毛利 64%',
  afterNote: '单单自动回执 · 零囤货零客服扯皮',
  background: '#090D16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function LouverBlindsWipe(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const strips = 8;
  const stripW = 1920 / strips;

  const badgePop = spring({
    frame: Math.max(0, frame - 72),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  const renderBeforeScene = () => (
    <div
      style={{
        width: 1920,
        height: 1080,
        background: 'radial-gradient(ellipse 80% 70% at 50% 45%, #272226 0%, #111319 80%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 220px',
        boxSizing: 'border-box',
        fontFamily: cfg.fontFamily,
      }}
    >
      <span
        style={{
          padding: '8px 24px',
          borderRadius: 999,
          background: 'rgba(239,68,68,0.18)',
          border: '1.5px solid rgba(248,113,113,0.5)',
          color: '#FCA5A5',
          fontFamily: cfg.monoFontFamily,
          fontSize: 22,
          fontWeight: 900,
        }}
      >
        {cfg.beforeTag}
      </span>
      <div
        style={{
          fontSize: 64,
          fontWeight: 900,
          color: '#E2E8F0',
          textAlign: 'center',
          marginTop: 32,
          lineHeight: 1.24,
        }}
      >
        {cfg.beforeTitle}
      </div>
      <div
        style={{
          fontFamily: cfg.monoFontFamily,
          fontSize: 132,
          fontWeight: 900,
          color: '#F87171',
          marginTop: 40,
          lineHeight: 1,
        }}
      >
        {cfg.beforeMetric}
      </div>
    </div>
  );

  const renderAfterScene = () => (
    <div
      style={{
        width: 1920,
        height: 1080,
        background: 'radial-gradient(ellipse 80% 70% at 50% 45%, #0F2B28 0%, #07131A 80%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 200px',
        boxSizing: 'border-box',
        fontFamily: cfg.fontFamily,
      }}
    >
      <span
        style={{
          padding: '10px 28px',
          borderRadius: 999,
          background: 'rgba(16,185,129,0.2)',
          border: '2px solid #34D399',
          color: '#34D399',
          fontFamily: cfg.monoFontFamily,
          fontSize: 24,
          fontWeight: 900,
        }}
      >
        {cfg.afterTag}
      </span>
      <div
        style={{
          fontSize: 66,
          fontWeight: 900,
          color: '#F8FAFC',
          textAlign: 'center',
          marginTop: 34,
          lineHeight: 1.24,
        }}
      >
        {cfg.afterTitle}
      </div>
      <div
        style={{
          fontFamily: cfg.monoFontFamily,
          fontSize: 146,
          fontWeight: 900,
          color: '#34D399',
          marginTop: 36,
          lineHeight: 1,
          textShadow: '0 12px 44px rgba(16,185,129,0.35)',
        }}
      >
        {cfg.afterMetric}
      </div>
      <div
        style={{
          marginTop: 36,
          padding: '12px 32px',
          borderRadius: 999,
          background: '#10B981',
          color: '#062018',
          fontSize: 26,
          fontWeight: 900,
          opacity: frame >= 72 ? badgePop : 1,
          transform: `scale(${frame >= 72 ? 0.88 + 0.12 * badgePop : 1})`,
        }}
      >
        ✓ {cfg.afterNote}
      </div>
    </div>
  );

  // Once all strips complete flipping (>= 76), render seamless whole scene
  const allFlipped = frame >= 76;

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
          overflow: 'hidden',
        }}
      >
        {allFlipped ? (
          renderAfterScene()
        ) : (
          <div style={{ position: 'absolute', inset: 0, perspective: 2000 }}>
            {Array.from({ length: strips }).map((_, i) => {
              const st = 24 + i * 4;
              const flip = interpolate(frame, [st, st + 22], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: Easing.inOut(Easing.cubic),
              });
              const deg = flip * 180;
              const isBack = deg >= 90;
              // Keep text upright when flipped past 90deg
              const displayRot = isBack ? deg - 180 : deg;

              return (
                <div
                  key={`lb-${i}`}
                  style={{
                    position: 'absolute',
                    left: i * stripW,
                    top: 0,
                    width: stripW + 1,
                    height: 1080,
                    overflow: 'hidden',
                    transform: `rotateY(${displayRot.toFixed(2)}deg)`,
                    boxShadow:
                      flip > 0.05 && flip < 0.95
                        ? '0 0 24px rgba(0,0,0,0.65)'
                        : 'none',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      left: -i * stripW,
                      top: 0,
                      width: 1920,
                      height: 1080,
                    }}
                  >
                    {isBack ? renderAfterScene() : renderBeforeScene()}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}
