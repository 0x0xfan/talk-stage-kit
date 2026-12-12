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
  durationInFrames: 108,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  preLabel: '自动化交付倒计时',
  steps: ['3', '2', '1'],
  burstTag: '✓ 交付完成',
  burstHeadline: '3 秒钟跑完原本 15 分钟的人工活',
  burstSub: '时间省下来做选品与复盘，单产效率直接拉满',
  accentColor: '#F59E0B',
  background: '#090D16',
  startFrame: 0,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function CountdownArcBurst(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  // 0..54 countdown (18 frames per beat: 3, 2, 1)
  // 54..108 burst reveal
  const countEnd = 54;
  const isBurst = frame >= countEnd;
  const stepIdx = Math.min(2, Math.floor(frame / 18));
  const localBeat = frame - stepIdx * 18;
  const beatPop = spring({
    frame: localBeat,
    fps,
    config: { damping: 12, stiffness: 220, mass: 0.7 },
  });

  const arcP = interpolate(frame, [0, countEnd], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const ringExpand = interpolate(frame, [countEnd, countEnd + 16], [1, 1.85], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const ringFade = interpolate(frame, [countEnd, countEnd + 14], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const burstPop = spring({
    frame: Math.max(0, frame - countEnd),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  const cx = 960;
  const cy = 530;
  const r = 190;
  const circ = 2 * Math.PI * r;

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
          background: 'radial-gradient(ellipse 80% 70% at 50% 48%, #18233A 0%, #070A12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Countdown Arc Phase */}
        {ringFade > 0.01 && (
          <div style={{ position: 'absolute', inset: 0, opacity: ringFade }}>
            <div
              style={{
                position: 'absolute',
                top: 165,
                left: 0,
                right: 0,
                textAlign: 'center',
                fontSize: 36,
                fontWeight: 800,
                color: '#94A3B8',
              }}
            >
              {cfg.preLabel}
            </div>

            <svg
              width={1920}
              height={1080}
              style={{
                position: 'absolute',
                inset: 0,
                transform: `scale(${ringExpand})`,
                transformOrigin: `${cx}px ${cy}px`,
              }}
            >
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke="rgba(148, 163, 184, 0.16)"
                strokeWidth={20}
              />
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={cfg.accentColor}
                strokeWidth={20}
                strokeLinecap="round"
                strokeDasharray={`${(circ * arcP).toFixed(2)} ${circ.toFixed(2)}`}
                transform={`rotate(-90 ${cx} ${cy})`}
              />
            </svg>

            <div
              style={{
                position: 'absolute',
                left: cx - 150,
                top: cy - 115,
                width: 300,
                height: 230,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: cfg.monoFontFamily,
                fontSize: 200,
                fontWeight: 900,
                color: '#FACC15',
                transform: `scale(${0.7 + 0.3 * beatPop})`,
              }}
            >
              {cfg.steps[stepIdx]}
            </div>
          </div>
        )}

        {/* Burst Reveal Phase */}
        {isBurst && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 200px 56px',
              boxSizing: 'border-box',
              textAlign: 'center',
              gap: 30,
              opacity: burstPop,
              transform: `scale(${0.86 + 0.14 * burstPop})`,
            }}
          >
            <div
              style={{
                padding: '12px 34px',
                borderRadius: 999,
                background: '#10B981',
                color: '#052E16',
                fontSize: 32,
                fontWeight: 900,
                boxShadow: '0 14px 36px rgba(16, 185, 129, 0.35)',
              }}
            >
              {cfg.burstTag}
            </div>
            <div
              style={{
                fontSize: 82,
                fontWeight: 900,
                color: '#FFFFFF',
                lineHeight: 1.2,
              }}
            >
              {cfg.burstHeadline}
            </div>
            <div
              style={{
                fontSize: 34,
                fontWeight: 700,
                color: '#CBD5E1',
              }}
            >
              {cfg.burstSub}
            </div>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}
