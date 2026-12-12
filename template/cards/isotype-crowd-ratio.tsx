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
  durationInFrames: 138,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '同在一条赛道里做生意，真正赚走大头利润的有多少人？',
  highlightCount: 8,
  heroNum: '8%',
  heroSub: '仅 8 个高频复购玩家',
  verdictTitle: '拿走了全行业 80% 的净利润',
  verdictDesc: '其余 92% 停留在一次性比价卖货阶段，\n每天忙着发单却几乎留不下现金流。',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

function PersonGlyph({ color, glow }: { color: string; glow?: boolean }) {
  return (
    <svg
      width="38"
      height="54"
      viewBox="0 0 38 54"
      style={{
        filter: glow ? 'drop-shadow(0 0 12px rgba(249, 115, 22, 0.72))' : 'none',
      }}
    >
      <circle cx="19" cy="11" r="7.5" fill={color} />
      <path d="M 6 48 C 6 30, 10 23, 19 23 C 28 23, 32 30, 32 48 Z" fill={color} />
    </svg>
  );
}

export default function IsotypeCrowdRatio(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const rightP = spring({
    frame: Math.max(0, frame - 66),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const lineP = interpolate(frame, [52, 74], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const total = 100;
  const hlStartIdx = total - Math.min(99, Math.max(1, cfg.highlightCount));

  return (
    <AbsoluteFill style={{ background: '#0B111B', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 28% 48%, #18263B 0%, #090E16 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 62,
            left: 110,
            right: 110,
            fontSize: 46,
            fontWeight: 900,
            color: '#F8FAFC',
            textAlign: 'center',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left: 10x10 Isotype Human Grid */}
        <div
          style={{
            position: 'absolute',
            left: 130,
            top: 196,
            width: 820,
            height: 760,
            background: 'rgba(15, 23, 42, 0.72)',
            border: '2px solid rgba(148, 163, 184, 0.2)',
            borderRadius: 28,
            padding: '44px 52px',
            boxSizing: 'border-box',
            display: 'grid',
            gridTemplateColumns: 'repeat(10, 1fr)',
            gridTemplateRows: 'repeat(10, 1fr)',
            alignItems: 'center',
            justifyItems: 'center',
          }}
        >
          {Array.from({ length: total }).map((_, idx) => {
            const row = Math.floor(idx / 10);
            const col = idx % 10;
            const enterDelay = 8 + row * 2 + col * 1.2;
            const pop = interpolate(frame, [enterDelay, enterDelay + 10], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const isHero = idx >= hlStartIdx;
            const hlOrder = idx - hlStartIdx;
            const hlP = isHero
              ? spring({
                  frame: Math.max(0, frame - (36 + hlOrder * 3)),
                  fps,
                  config: { damping: 14, stiffness: 200 },
                })
              : 0;
            const dimFactor = isHero
              ? 1
              : interpolate(frame, [38, 60], [0.85, 0.34], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                });

            return (
              <div
                key={idx}
                style={{
                  transform: `scale(${pop * (isHero ? 1 + hlP * 0.22 : 0.92)})`,
                  opacity: pop * (isHero ? 1 : dimFactor),
                }}
              >
                <PersonGlyph
                  color={isHero && hlP > 0.2 ? '#FB923C' : '#64748B'}
                  glow={isHero && hlP > 0.4}
                />
              </div>
            );
          })}
        </div>

        {/* Connector line from bottom-right hero cluster to right panel */}
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <path
            d="M 885 880 L 990 880 L 990 540 L 1065 540"
            fill="none"
            stroke="#F97316"
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={600}
            strokeDashoffset={(1 - lineP) * 600}
          />
          <circle cx="885" cy="880" r={9} fill="#F97316" opacity={lineP} />
        </svg>

        {/* Right: Insight readout */}
        <div
          style={{
            position: 'absolute',
            left: 1085,
            top: 230,
            right: 120,
            bottom: 130,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 26,
            opacity: rightP,
            transform: `translateX(${(1 - rightP) * 34}px)`,
          }}
        >
          <div
            style={{
              alignSelf: 'flex-start',
              padding: '10px 24px',
              borderRadius: 999,
              background: 'rgba(249, 115, 22, 0.16)',
              border: '2px solid rgba(251, 146, 60, 0.6)',
              color: '#FDBA74',
              fontSize: 26,
              fontWeight: 900,
            }}
          >
            {cfg.heroSub}
          </div>

          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 184,
              fontWeight: 900,
              lineHeight: 0.95,
              color: '#FB923C',
              letterSpacing: '-0.04em',
              textShadow: '0 14px 36px rgba(249, 115, 22, 0.3)',
            }}
          >
            {cfg.heroNum}
          </div>

          <div
            style={{
              fontSize: 48,
              fontWeight: 900,
              color: '#F8FAFC',
              lineHeight: 1.25,
            }}
          >
            {cfg.verdictTitle}
          </div>

          <div
            style={{
              padding: '26px 32px',
              borderRadius: 18,
              background: 'rgba(30, 41, 59, 0.75)',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              fontSize: 28,
              fontWeight: 600,
              color: '#CBD5E1',
              lineHeight: 1.6,
              whiteSpace: 'pre-line',
            }}
          >
            {cfg.verdictDesc}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
