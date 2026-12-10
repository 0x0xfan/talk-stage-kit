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

const DIGIT_STRIP = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
];

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export const CONFIG = {
  title: '把隐形通道费全剥掉，真实结算底价惊人',
  value: '0.58',
  prefix: '¥',
  suffix: '元 / 天',
  subtitle: '对照前台 ¥38.00/月，单日真实拿货成本不到六毛钱',
  startFrame: 6,
  baseStopFrame: 32,
  staggerFrames: 8,
  accentColor: '#D9481E',
  background: '#0F172A',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function SlotMachinePrice(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const chars = String(cfg.value).split('');
  const digitIndices = chars
    .map((c, idx) => (/\d/.test(c) ? idx : -1))
    .filter((idx) => idx >= 0);

  const lastStopFrame =
    cfg.baseStopFrame + Math.max(0, digitIndices.length - 1) * cfg.staggerFrames;

  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const slamImpact = spring({
    frame: Math.max(0, frame - (lastStopFrame + 4)),
    fps,
    config: { damping: 11, stiffness: 260 },
  });

  const subtitleProgress = spring({
    frame: Math.max(0, frame - (lastStopFrame + 10)),
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  const digitCount = Math.max(1, chars.length);
  const cellHeight = digitCount > 6 ? 180 : 216;
  const cellWidth = digitCount > 6 ? 116 : 148;
  const fontSize = digitCount > 6 ? 128 : 156;

  const housingScale =
    frame >= lastStopFrame + 4
      ? 1 + Math.sin(clamp01(slamImpact) * Math.PI) * 0.035
      : 0.94 + enterProgress * 0.06;

  let digitRank = 0;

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
          background: cfg.background,
          overflow: 'hidden',
          fontFamily: cfg.fontFamily,
        }}
      >
        {cfg.title ? (
          <div
            style={{
              position: 'absolute',
              top: 96,
              left: 120,
              right: 120,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 56,
              fontWeight: 900,
              color: '#F8FAFC',
              letterSpacing: '0.02em',
              opacity: enterProgress,
              transform: `translateY(${(1 - enterProgress) * 18}px)`,
            }}
          >
            {cfg.title}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: cfg.title ? 40 : 0,
            paddingBottom: 70,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              padding: '38px 54px',
              borderRadius: 34,
              background: '#182234',
              border: `3px solid ${
                frame >= lastStopFrame ? cfg.accentColor : 'rgba(248, 250, 252, 0.14)'
              }`,
              boxShadow:
                frame >= lastStopFrame
                  ? `0 32px 84px rgba(0, 0, 0, 0.55), 0 0 60px ${cfg.accentColor}38`
                  : '0 28px 72px rgba(0, 0, 0, 0.45)',
              transform: `scale(${housingScale})`,
              opacity: enterProgress,
            }}
          >
            {cfg.prefix ? (
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: Math.round(fontSize * 0.68),
                  fontWeight: 900,
                  color: '#FACC15',
                  marginRight: 6,
                  lineHeight: 1,
                }}
              >
                {cfg.prefix}
              </div>
            ) : null}

            {chars.map((char, idx) => {
              const isDigit = /\d/.test(char);
              if (!isDigit) {
                return (
                  <div
                    key={`sep-${idx}`}
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: Math.round(fontSize * 0.85),
                      fontWeight: 900,
                      color: '#F8FAFC',
                      lineHeight: 1,
                      padding: '0 4px',
                      alignSelf: 'flex-end',
                      marginBottom: 24,
                    }}
                  >
                    {char}
                  </div>
                );
              }

              const rank = digitRank;
              digitRank += 1;
              const targetDigit = Number(char);
              const stopFrame = cfg.baseStopFrame + rank * cfg.staggerFrames;
              const targetRow = 20 + targetDigit;

              const spinProgress = interpolate(
                frame,
                [cfg.startFrame, stopFrame],
                [0, 1],
                {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                  easing: Easing.out(Easing.cubic),
                },
              );

              const bounceSpring = spring({
                frame: Math.max(0, frame - stopFrame),
                fps,
                config: { damping: 10, stiffness: 320 },
              });

              const overshootOffset =
                frame >= stopFrame
                  ? (1 - bounceSpring) *
                    18 *
                    Math.sin(clamp01((frame - stopFrame) / 8) * Math.PI)
                  : 0;

              const translateY = -(spinProgress * targetRow * cellHeight) + overshootOffset;
              const isLocked = frame >= stopFrame;
              const lockFlash = isLocked
                ? interpolate(frame, [stopFrame, stopFrame + 10], [0.55, 0], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  })
                : 0;

              return (
                <div
                  key={`reel-${idx}`}
                  style={{
                    width: cellWidth,
                    height: cellHeight,
                    borderRadius: 20,
                    background: '#0B1220',
                    border: isLocked
                      ? `2.5px solid ${cfg.accentColor}`
                      : '2px solid rgba(255, 255, 255, 0.12)',
                    position: 'relative',
                    overflow: 'hidden',
                    boxShadow:
                      'inset 0 14px 24px rgba(0,0,0,0.65), inset 0 -14px 24px rgba(0,0,0,0.65)',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 0,
                      transform: `translateY(${translateY}px)`,
                    }}
                  >
                    {DIGIT_STRIP.map((d, dIdx) => (
                      <div
                        key={`d-${dIdx}`}
                        style={{
                          height: cellHeight,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontFamily: cfg.monoFontFamily,
                          fontSize,
                          fontWeight: 900,
                          fontVariantNumeric: 'tabular-nums',
                          color: isLocked ? '#FACC15' : '#F8FAFC',
                        }}
                      >
                        {d}
                      </div>
                    ))}
                  </div>

                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(180deg, rgba(11,18,32,0.78) 0%, rgba(11,18,32,0) 24%, rgba(11,18,32,0) 76%, rgba(11,18,32,0.78) 100%)',
                      pointerEvents: 'none',
                    }}
                  />

                  {lockFlash > 0.01 ? (
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background: cfg.accentColor,
                        opacity: lockFlash * 0.35,
                        pointerEvents: 'none',
                      }}
                    />
                  ) : null}
                </div>
              );
            })}

            {cfg.suffix ? (
              <div
                style={{
                  fontFamily: cfg.fontFamily,
                  fontSize: Math.round(fontSize * 0.44),
                  fontWeight: 800,
                  color: '#F8FAFC',
                  marginLeft: 6,
                  alignSelf: 'flex-end',
                  marginBottom: 22,
                }}
              >
                {cfg.suffix}
              </div>
            ) : null}
          </div>

          {cfg.subtitle ? (
            <div
              style={{
                marginTop: 44,
                fontFamily: cfg.fontFamily,
                fontSize: 38,
                fontWeight: 700,
                color: '#F8FAFC',
                opacity: subtitleProgress,
                transform: `translateY(${(1 - subtitleProgress) * 20}px)`,
                letterSpacing: '0.02em',
              }}
            >
              {cfg.subtitle}
            </div>
          ) : null}
        </div>
      </div>
    </AbsoluteFill>
  );
}
