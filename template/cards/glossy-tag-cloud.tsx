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
  durationInFrames: 126,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '市面上玩法热词这么多，普通人真正能跑通的就这 1 个',
  noiseTags: [
    '重资产囤货',
    '盲目打价格战',
    '纯人工做定制',
    '追短期热点',
    '高投入烧投流',
    '靠运气等爆单',
    '低客单内卷',
    '复杂线下门店',
  ],
  heroTag: '高频刚需 · 自动履约标品',
  heroSub: '✓ 低启动门槛  ·  ✓ 高老客复购  ·  ✓ 零人工盯盘',
  background: '#080D18',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

const NOISE_SLOTS = [
  { x: 180, y: 240, dx: -90, dy: -40 },
  { x: 760, y: 215, dx: 0, dy: -60 },
  { x: 1360, y: 235, dx: 90, dy: -40 },
  { x: 150, y: 500, dx: -110, dy: 0 },
  { x: 1410, y: 515, dx: 110, dy: 0 },
  { x: 220, y: 790, dx: -90, dy: 50 },
  { x: 780, y: 830, dx: 0, dy: 60 },
  { x: 1350, y: 785, dx: 90, dy: 50 },
];

export default function GlossyTagCloud(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const filterPhase = interpolate(frame, [40, 74], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const heroPop = spring({
    frame: Math.max(0, frame - 22),
    fps,
    config: { damping: 14, stiffness: 170 },
  });

  const subPop = spring({
    frame: Math.max(0, frame - 72),
    fps,
    config: { damping: 15, stiffness: 170 },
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
          background:
            'radial-gradient(ellipse 75% 65% at 50% 52%, #16233E 0%, #080D18 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '54%',
            width: 960,
            height: 460,
            marginLeft: -480,
            marginTop: -230,
            background:
              'radial-gradient(ellipse, rgba(245,158,11,0.22) 0%, transparent 70%)',
            opacity: filterPhase,
            pointerEvents: 'none',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 52,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* 8 noise tag pills fading & drifting away */}
        {cfg.noiseTags.slice(0, 8).map((tag, idx) => {
          const sl = NOISE_SLOTS[idx];
          const pop = spring({
            frame: Math.max(0, frame - (8 + idx * 3)),
            fps,
            config: { damping: 15, stiffness: 175 },
          });
          const fadeOut = 1 - filterPhase * 0.78;
          const sc = (0.86 + 0.14 * pop) * (1 - filterPhase * 0.12);

          return (
            <div
              key={`nt-${idx}`}
              style={{
                position: 'absolute',
                left: sl.x + sl.dx * filterPhase,
                top: sl.y + sl.dy * filterPhase,
                padding: '18px 34px',
                borderRadius: 999,
                background: 'rgba(30, 41, 59, 0.78)',
                border: '1.5px solid rgba(148, 163, 184, 0.25)',
                color: '#CBD5E1',
                fontSize: 28,
                fontWeight: 800,
                whiteSpace: 'nowrap',
                opacity: pop * fadeOut,
                transform: `scale(${sc})`,
                textDecoration: filterPhase > 0.5 ? 'line-through' : 'none',
              }}
            >
              {tag}
            </div>
          );
        })}

        {/* Center hero glossy pill */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '53%',
            transform: `translate(-50%, -50%) scale(${(0.84 + 0.16 * heroPop) * (1 + filterPhase * 0.28)})`,
            opacity: heroPop,
            padding: '38px 66px',
            borderRadius: 999,
            background:
              'linear-gradient(135deg, rgba(245,158,11,0.28) 0%, rgba(15,23,42,0.96) 80%)',
            border: `3.5px solid rgba(250, 204, 21, ${0.4 + filterPhase * 0.6})`,
            boxShadow: `0 24px 64px rgba(245, 158, 11, ${0.14 + filterPhase * 0.3})`,
            whiteSpace: 'nowrap',
            zIndex: 10,
          }}
        >
          <div
            style={{
              fontSize: 56,
              fontWeight: 900,
              color: '#FACC15',
              letterSpacing: '-0.01em',
            }}
          >
            ★ {cfg.heroTag}
          </div>
        </div>

        {/* Bottom hero summary strip */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 720,
            transform: `translateX(-50%) scale(${0.88 + 0.12 * subPop})`,
            opacity: subPop,
            padding: '14px 36px',
            borderRadius: 999,
            background: 'rgba(16, 185, 129, 0.16)',
            border: '1.5px solid rgba(52, 211, 153, 0.5)',
            color: '#6EE7B7',
            fontSize: 27,
            fontWeight: 900,
            whiteSpace: 'nowrap',
            zIndex: 10,
          }}
        >
          {cfg.heroSub}
        </div>
      </div>
    </AbsoluteFill>
  );
}
