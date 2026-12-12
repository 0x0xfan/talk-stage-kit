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

const AMBIENT_BULLETS = [
  { text: '新手没技术背景能跑通吗？', row: 0, startX: 1620, speed: 620 },
  { text: '同行已经卷成那样还有肉吃？', row: 2, startX: 1740, speed: 680 },
  { text: '前期需要投多少推广预算？', row: 0, startX: 2380, speed: 620 },
  { text: '这套流程会不会很快失效？', row: 2, startX: 2480, speed: 680 },
];

export const CONFIG = {
  title: '评论区被问爆的一个真实顾虑',
  ambientBullets: AMBIENT_BULLETS,
  heroQuestion: '“同行已经这么多了，现在做是不是早就晚了？”',
  heroAnswer: '卷的是纯体力搬运，把交付做成标准化工具，每天都有新缺口',
  accentColor: '#F59E0B',
  background: '#090D16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
};

export default function DanmuConsensusStream(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  // Hero question glides from right to center (f10..44) then scales up
  const qSlide = interpolate(frame, [10, 44], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const qLockPop = spring({
    frame: Math.max(0, frame - 44),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  const ambientFade = interpolate(frame, [42, 62], [1, 0.14], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const ansPop = spring({
    frame: Math.max(0, frame - 54),
    fps,
    config: { damping: 15, stiffness: 170 },
  });

  const rowTops = [228, 392, 610];
  const heroX = interpolate(qSlide, [0, 1], [1920, 320]);
  const heroY = rowTops[1] - qLockPop * 56;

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
          background: 'radial-gradient(ellipse 85% 75% at 50% 45%, #162238 0%, #070A12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 160,
            right: 160,
            textAlign: 'center',
            fontSize: 54,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Ambient Danmu Bubbles */}
        {cfg.ambientBullets.map((b, idx) => {
          const tSec = frame / 30;
          const x = b.startX - tSec * b.speed;
          return (
            <div
              key={`dm-${idx}`}
              style={{
                position: 'absolute',
                left: x,
                top: rowTops[b.row] ?? 228,
                padding: '18px 34px',
                borderRadius: 999,
                background: 'rgba(30, 41, 59, 0.78)',
                border: '1.5px solid rgba(148, 163, 184, 0.25)',
                fontSize: 32,
                fontWeight: 700,
                color: '#CBD5E1',
                whiteSpace: 'nowrap',
                opacity: ambientFade,
              }}
            >
              {b.text}
            </div>
          );
        })}

        {/* Hero Locked Question Bubble */}
        <div
          style={{
            position: 'absolute',
            left: heroX,
            top: heroY,
            width: 1280,
            padding: '30px 44px',
            borderRadius: 28,
            background: '#1E293B',
            border: `3px solid ${cfg.accentColor}`,
            boxShadow: '0 24px 64px rgba(245, 158, 11, 0.28)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            fontSize: 44,
            fontWeight: 900,
            color: '#FEF08A',
            transform: `scale(${1 + qLockPop * 0.04})`,
            zIndex: 10,
          }}
        >
          {cfg.heroQuestion}
        </div>

        {/* Answer Response Card */}
        <div
          style={{
            position: 'absolute',
            left: 260,
            right: 260,
            top: 545,
            padding: '44px 56px',
            borderRadius: 28,
            background: 'linear-gradient(135deg, #FAF9F4 0%, #EFECE3 100%)',
            border: '3px solid #10B981',
            boxShadow: '0 28px 72px rgba(0, 0, 0, 0.5)',
            opacity: ansPop,
            transform: `translateY(${(1 - ansPop) * 30}px)`,
            zIndex: 12,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '6px 20px',
              borderRadius: 999,
              background: '#15803D',
              color: '#FFFFFF',
              fontSize: 24,
              fontWeight: 900,
              marginBottom: 18,
            }}
          >
            实战结论直答
          </div>
          <div
            style={{
              fontSize: 44,
              fontWeight: 900,
              color: '#18181B',
              lineHeight: 1.38,
            }}
          >
            {cfg.heroAnswer}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
