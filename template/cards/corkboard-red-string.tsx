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
  durationInFrames: 144,
};

export type CorkClue = {
  tag: string;
  text: string;
  tilt: number;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

export const CONFIG = {
  title: '四条反常信号背后的同一条暗线',
  clues: [
    { tag: '线索 01 · 流量端', text: '大词竞价三月内暴涨 240%', tilt: -2.4 },
    { tag: '线索 02 · 转化端', text: '低价引流品退货率冲破 41%', tilt: 2.1 },
    { tag: '线索 03 · 复购端', text: '老客首单后二次触达几乎归零', tilt: 1.8 },
    { tag: '线索 04 · 利润端', text: '月流水翻倍但现金净留存反降', tilt: -2.0 },
  ] as CorkClue[],
  truthTag: '核心归因锁定',
  truthTitle: '表面拼前端获客\n实则失守后端复购定价权',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
};

const CLUE_POS = [
  { x: 110, y: 200, pinX: 350, pinY: 222 },
  { x: 1330, y: 200, pinX: 1570, pinY: 222 },
  { x: 110, y: 690, pinX: 350, pinY: 712 },
  { x: 1330, y: 690, pinX: 1570, pinY: 712 },
];

export default function CorkboardRedString(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const clues = cfg.clues.slice(0, 4);

  const headerPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const truthPop = spring({
    frame: Math.max(0, frame - 92),
    fps,
    config: { damping: 16, stiffness: 185 },
  });

  const camScale = interpolate(frame, [0, 144], [1.0, 1.035], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cx = 960;
  const cy = 550;

  return (
    <AbsoluteFill style={{ background: '#6A472C', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 1920,
          height: 1080,
          marginLeft: -960,
          marginTop: -540,
          transform: `scale(${scale * camScale})`,
          transformOrigin: 'center center',
          background:
            'radial-gradient(ellipse at 50% 45%, #B98759 0%, #8D623D 58%, #634125 100%)',
          fontFamily: cfg.fontFamily,
          border: '24px solid #3C2414',
          boxSizing: 'border-box',
        }}
      >
        {/* Subtle cork grain */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.22,
            backgroundImage:
              'radial-gradient(#422611 1.6px, transparent 1.6px), radial-gradient(#E8C89E 1.2px, transparent 1.2px)',
            backgroundSize: '26px 26px',
            backgroundPosition: '0 0, 13px 13px',
          }}
        />

        {/* Top taped title strip */}
        <div
          style={{
            position: 'absolute',
            top: 48,
            left: '50%',
            transform: `translate(-50%, ${(1 - headerPop) * -28}px) rotate(-0.6deg)`,
            opacity: headerPop,
            background: '#FBF4E4',
            padding: '16px 52px',
            borderRadius: 6,
            boxShadow: '0 14px 28px rgba(30, 16, 6, 0.38)',
            borderBottom: '4px solid #E2D2B5',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: -12,
              left: 34,
              width: 90,
              height: 22,
              background: 'rgba(245, 224, 150, 0.78)',
              transform: 'rotate(-8deg)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: -12,
              right: 34,
              width: 90,
              height: 22,
              background: 'rgba(245, 224, 150, 0.78)',
              transform: 'rotate(7deg)',
            }}
          />
          <span
            style={{
              fontSize: 44,
              fontWeight: 900,
              color: '#1F1711',
              letterSpacing: '-0.02em',
            }}
          >
            {cfg.title}
          </span>
        </div>

        {/* Red string SVG layer */}
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 3 }}
        >
          {CLUE_POS.map((pos, idx) => {
            const lineStart = 58 + idx * 10;
            const prog = interpolate(frame, [lineStart, lineStart + 18], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const dx = cx - pos.pinX;
            const dy = cy - pos.pinY;
            const len = Math.hypot(dx, dy);
            const midX = (pos.pinX + cx) / 2;
            const midY = (pos.pinY + cy) / 2 + (idx < 2 ? 26 : -26);
            return (
              <g key={idx}>
                <path
                  d={`M ${pos.pinX} ${pos.pinY} Q ${midX} ${midY} ${cx} ${cy}`}
                  fill="none"
                  stroke="rgba(35, 10, 8, 0.35)"
                  strokeWidth={7}
                  strokeLinecap="round"
                  strokeDasharray={len * 1.15}
                  strokeDashoffset={(1 - prog) * len * 1.15}
                  transform="translate(0, 6)"
                />
                <path
                  d={`M ${pos.pinX} ${pos.pinY} Q ${midX} ${midY} ${cx} ${cy}`}
                  fill="none"
                  stroke="#DC2626"
                  strokeWidth={5}
                  strokeLinecap="round"
                  strokeDasharray={len * 1.15}
                  strokeDashoffset={(1 - prog) * len * 1.15}
                />
              </g>
            );
          })}
        </svg>

        {/* Four clue cards */}
        {clues.map((clue, idx) => {
          const pos = CLUE_POS[idx];
          const p = spring({
            frame: Math.max(0, frame - (14 + idx * 10)),
            fps,
            config: { damping: 15, stiffness: 170 },
          });
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: pos.x,
                top: pos.y,
                width: 480,
                padding: '38px 32px 30px',
                background: idx % 2 === 0 ? '#FFFDF7' : '#FBF3DF',
                borderRadius: 6,
                boxShadow: '0 18px 34px rgba(32, 16, 4, 0.42)',
                transform: `scale(${0.86 + p * 0.14}) rotate(${clue.tilt}deg)`,
                opacity: p,
                zIndex: 2,
              }}
            >
              {/* Red pushpin */}
              <div
                style={{
                  position: 'absolute',
                  top: 10,
                  left: '50%',
                  marginLeft: -12,
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  background: 'radial-gradient(circle at 35% 35%, #FCA5A5 0%, #DC2626 65%, #7F1D1D 100%)',
                  boxShadow: '0 5px 8px rgba(0,0,0,0.45)',
                  zIndex: 5,
                }}
              />
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  color: '#B91C1C',
                  marginBottom: 10,
                  letterSpacing: '0.02em',
                }}
              >
                {clue.tag}
              </div>
              <div
                style={{
                  fontSize: 32,
                  fontWeight: 800,
                  color: '#1E293B',
                  lineHeight: 1.38,
                }}
              >
                {clue.text}
              </div>
            </div>
          );
        })}

        {/* Central Truth Card */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: cy,
            width: 620,
            padding: '44px 42px 38px',
            background: '#18181B',
            border: '4px solid #EF4444',
            borderRadius: 12,
            boxShadow: '0 28px 64px rgba(0, 0, 0, 0.58)',
            transform: `translate(-50%, -50%) scale(${0.8 + truthPop * 0.2})`,
            opacity: truthPop,
            zIndex: 4,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: -15,
              left: '50%',
              marginLeft: -15,
              width: 30,
              height: 30,
              borderRadius: '50%',
              background: 'radial-gradient(circle at 35% 35%, #FEF08A 0%, #EAB308 65%, #854D0E 100%)',
              boxShadow: '0 6px 12px rgba(0,0,0,0.5)',
            }}
          />
          <div
            style={{
              display: 'inline-block',
              padding: '6px 18px',
              borderRadius: 6,
              background: '#DC2626',
              color: '#FFFFFF',
              fontSize: 22,
              fontWeight: 900,
              marginBottom: 18,
            }}
          >
            {cfg.truthTag}
          </div>
          <div
            style={{
              fontSize: 40,
              fontWeight: 900,
              color: '#FEFCE8',
              lineHeight: 1.35,
              whiteSpace: 'pre-line',
            }}
          >
            {cfg.truthTitle}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
