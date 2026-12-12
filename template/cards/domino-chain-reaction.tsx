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

export type DominoBlock = {
  tag: string;
  label: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_BLOCKS: DominoBlock[] = [
  { tag: '第 1 环', label: '单品低价破冰' },
  { tag: '第 2 环', label: '自动引导好评' },
  { tag: '第 3 环', label: '触发自然搜量' },
  { tag: '第 4 环', label: '高毛利复购收割' },
];

export const CONFIG = {
  title: '一个微小切口引发的连锁放大',
  blocks: DEFAULT_BLOCKS,
  multiplier: '10×',
  multiplierSub: '总产出放大倍数',
  verdict: '前期只需推倒第一块标准动作，后面每一步都在借力放大',
  accentColor: '#D9481E',
  background: '#0F172A',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function DominoChainReaction(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const blocks = (cfg.blocks.length >= 4 ? cfg.blocks : DEFAULT_BLOCKS).slice(0, 4);
  const heights = [180, 260, 355, 465];
  const widths = [110, 134, 158, 184];
  const xs = [260, 510, 790, 1110];
  const baseBottom = 830;

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const finalPop = spring({
    frame: Math.max(0, frame - 68),
    fps,
    config: { damping: 12, stiffness: 190 },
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
          background: 'radial-gradient(ellipse 85% 75% at 60% 45%, #1E293B 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 110,
            right: 110,
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Baseline */}
        <div
          style={{
            position: 'absolute',
            left: 180,
            top: baseBottom,
            width: 1560,
            height: 4,
            background: 'rgba(148, 163, 184, 0.28)',
            borderRadius: 4,
          }}
        />

        {blocks.map((b, idx) => {
          const hitFrame = 16 + idx * 14;
          const enterPop = spring({
            frame: Math.max(0, frame - (cfg.startFrame + idx * 3)),
            fps,
            config: { damping: 16, stiffness: 170 },
          });
          const tiltP = interpolate(frame, [hitFrame, hitFrame + 14], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.back(1.25)),
          });
          const angle = tiltP * (idx === 3 ? 18 : 26);
          const h = heights[idx];
          const w = widths[idx];
          const x = xs[idx];
          const isLast = idx === 3;
          const active = frame >= hitFrame;

          return (
            <React.Fragment key={`domino-${idx}`}>
              <div
                style={{
                  position: 'absolute',
                  left: x,
                  top: baseBottom - h,
                  width: w,
                  height: h,
                  borderRadius: 18,
                  background: isLast
                    ? 'linear-gradient(180deg, #F97316 0%, #D9481E 100%)'
                    : active
                      ? 'linear-gradient(180deg, #38BDF8 0%, #2563EB 100%)'
                      : '#1E293B',
                  border: isLast
                    ? '3px solid #FACC15'
                    : active
                      ? '2px solid #93C5FD'
                      : '2px solid rgba(148,163,184,0.28)',
                  boxShadow: active
                    ? `0 20px 44px ${isLast ? 'rgba(217,72,30,0.4)' : 'rgba(37,99,235,0.28)'}`
                    : '0 10px 24px rgba(0,0,0,0.35)',
                  transformOrigin: 'bottom right',
                  transform: `scaleY(${enterPop}) rotate(${angle}deg)`,
                  opacity: enterPop,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: '20px 18px',
                  boxSizing: 'border-box',
                }}
              >
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 22,
                    fontWeight: 900,
                    color: active ? '#FEF08A' : '#94A3B8',
                  }}
                >
                  {b.tag}
                </div>
                <div
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: '50%',
                    background: 'rgba(255,255,255,0.28)',
                    alignSelf: 'center',
                  }}
                />
              </div>

              {/* Horizontal readable label above each domino */}
              <div
                style={{
                  position: 'absolute',
                  left: x - 40,
                  top: baseBottom - h - 76,
                  width: w + 80,
                  textAlign: 'center',
                  fontSize: 28,
                  fontWeight: 800,
                  color: active ? '#F8FAFC' : '#64748B',
                  opacity: enterPop,
                }}
              >
                {b.label}
              </div>
            </React.Fragment>
          );
        })}

        {/* Final Impact Output */}
        <div
          style={{
            position: 'absolute',
            right: 120,
            top: 340,
            width: 410,
            opacity: finalPop,
            transform: `scale(${0.75 + 0.25 * finalPop})`,
          }}
        >
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 168,
              fontWeight: 900,
              lineHeight: 0.95,
              color: '#FACC15',
              textShadow: '0 16px 46px rgba(250, 204, 21, 0.28)',
            }}
          >
            {cfg.multiplier}
          </div>
          <div style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC', marginTop: 18 }}>
            {cfg.multiplierSub}
          </div>
          <div
            style={{
              fontSize: 26,
              fontWeight: 600,
              color: '#94A3B8',
              marginTop: 14,
              lineHeight: 1.4,
            }}
          >
            {cfg.verdict}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
