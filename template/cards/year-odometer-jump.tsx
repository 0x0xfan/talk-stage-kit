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
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  prefix: 'ERA TRANSITION // 时代分水岭',
  years: [2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026],
  oldHeadline: '旧时代：砸广告铺渠道就能野蛮生长',
  newHeadline: '新时代：唯有「高频复购 + 自动化降本」才能活下来',
  subPoints: ['流量获客成本翻了 4 倍', '粗放一次性卖货已彻底失灵'],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function YearOdometerJump(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const rollP = interpolate(frame, [20, 74], [0, cfg.years.length - 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const isNew = rollP >= cfg.years.length - 1.05;
  const glowP = interpolate(frame, [68, 90], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const cardP = spring({
    frame: Math.max(0, frame - 74),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const itemH = 260;

  return (
    <AbsoluteFill style={{ background: '#09090B', overflow: 'hidden' }}>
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
          background: isNew
            ? 'radial-gradient(ellipse at 50% 42%, rgba(245, 158, 11, 0.24) 0%, #09090B 68%)'
            : 'radial-gradient(ellipse at 50% 42%, #1E242E 0%, #09090B 72%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Top Cinematic Prefix */}
        <div
          style={{
            fontFamily: cfg.monoFontFamily,
            fontSize: 22,
            fontWeight: 900,
            color: isNew ? '#FBBF24' : '#71717A',
            letterSpacing: '0.24em',
            marginBottom: 26,
          }}
        >
          {cfg.prefix}
        </div>

        {/* Old vs New Top Headline */}
        <div
          style={{
            fontSize: 44,
            fontWeight: 900,
            color: isNew ? '#FEFCE8' : '#A1A1AA',
            marginBottom: 42,
            textAlign: 'center',
          }}
        >
          {isNew ? cfg.newHeadline : cfg.oldHeadline}
        </div>

        {/* Giant Mechanical Year Odometer Drum */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            padding: '28px 56px',
            borderRadius: 30,
            background: '#111318',
            border: `4px solid ${isNew ? '#F59E0B' : '#3F3F46'}`,
            boxShadow: isNew
              ? '0 32px 84px rgba(245, 158, 11, 0.35)'
              : '0 24px 60px rgba(0, 0, 0, 0.6)',
            position: 'relative',
          }}
        >
          {/* Fixed "20" */}
          <div
            style={{
              height: itemH,
              display: 'flex',
              alignItems: 'center',
              fontFamily: cfg.monoFontFamily,
              fontSize: 230,
              fontWeight: 900,
              color: isNew ? '#FEF08A' : '#E4E4E7',
              lineHeight: 1,
            }}
          >
            20
          </div>

          {/* Rolling last 2 digits window */}
          <div
            style={{
              width: 310,
              height: itemH,
              overflow: 'hidden',
              position: 'relative',
              background: '#09090B',
              borderRadius: 20,
              border: '2px solid #27272A',
            }}
          >
            <div
              style={{
                transform: `translateY(${-rollP * itemH}px)`,
              }}
            >
              {cfg.years.map((yr, idx) => (
                <div
                  key={yr}
                  style={{
                    height: itemH,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 230,
                    fontWeight: 900,
                    color: idx === cfg.years.length - 1 ? '#F59E0B' : '#A1A1AA',
                    lineHeight: 1,
                  }}
                >
                  {String(yr).slice(2)}
                </div>
              ))}
            </div>
            {/* Center mechanical split shadow line */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: '50%',
                height: 3,
                background: 'rgba(0, 0, 0, 0.55)',
                pointerEvents: 'none',
              }}
            />
          </div>
        </div>

        {/* Bottom 2 Proof Pills after arrival in 2026 */}
        <div
          style={{
            marginTop: 50,
            display: 'flex',
            gap: 28,
            opacity: cardP * glowP,
            transform: `translateY(${(1 - cardP) * 20}px)`,
          }}
        >
          {cfg.subPoints.map((pt, pi) => (
            <div
              key={pi}
              style={{
                padding: '18px 34px',
                borderRadius: 16,
                background: 'rgba(245, 158, 11, 0.14)',
                border: '2px solid rgba(251, 191, 36, 0.5)',
                fontSize: 28,
                fontWeight: 800,
                color: '#FEF3C7',
              }}
            >
              ▸ {pt}
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
}
