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

export type PrismPillar = {
  tag: string;
  title: string;
  note: string;
  color: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_PILLARS: PrismPillar[] = [
  { tag: '01 资质', title: '一级官方直采通道', note: '跳过中间商加价，成本低 42%', color: '#38BDF8' },
  { tag: '02 速度', title: '1.8 秒毫秒级回执', note: '高并发不卡单，体验断层领先', color: '#34D399' },
  { tag: '03 风控', title: '全自动异常熔断', note: '黑号与恶意刷单秒级自动拦截', color: '#FBBF24' },
  { tag: '04 复利', title: '52% 老客自然续费', note: '沉淀私域资产不靠投流续命', color: '#A78BFA' },
];

export const CONFIG = {
  title: '这套模式真正抄不走的四道核心护城河',
  badgeTag: 'VERIFIED MOAT',
  badgeMain: '4× 壁垒',
  badgeSub: '稳态自动护城河',
  pillars: DEFAULT_PILLARS,
  background: '#050811',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function HoloPrismBadge(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const pillars = (cfg.pillars.length >= 4 ? cfg.pillars : DEFAULT_PILLARS).slice(0, 4);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 14, stiffness: 165 },
  });

  const rotY = Math.sin(frame * 0.065) * 11;
  const rotX = Math.cos(frame * 0.05) * 6;
  const sheen = interpolate(frame, [20, 96], [-240, 420], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cx = 960;
  const cy = 570;
  const cardPos = [
    { x: 110, y: 230, lx: 560, ly: 340 },
    { x: 1360, y: 230, lx: 1360, ly: 340 },
    { x: 110, y: 690, lx: 560, ly: 780 },
    { x: 1360, y: 690, lx: 1360, ly: 780 },
  ];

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
            'radial-gradient(ellipse 75% 70% at 50% 53%, #172342 0%, #050811 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 120,
            right: 120,
            textAlign: 'center',
            fontSize: 54,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Radial beam lines */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {cardPos.map((cp, idx) => {
            const draw = interpolate(frame, [20 + idx * 7, 38 + idx * 7], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            return (
              <line
                key={`hl-${idx}`}
                x1={cx}
                y1={cy}
                x2={cx + (cp.lx - cx) * draw}
                y2={cy + (cp.ly - cy) * draw}
                stroke={pillars[idx].color}
                strokeWidth={3.5}
                strokeDasharray="10 7"
                opacity={draw * 0.72}
              />
            );
          })}
        </svg>

        {/* Center 3D Holo Prism Shield Badge */}
        <div
          style={{
            position: 'absolute',
            left: cx - 195,
            top: cy - 195,
            width: 390,
            height: 390,
            perspective: 1200,
            zIndex: 10,
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              background:
                'conic-gradient(from 45deg, #38BDF8, #818CF8, #F472B6, #FBBF24, #34D399, #38BDF8)',
              padding: 5,
              boxSizing: 'border-box',
              boxShadow: '0 0 70px rgba(96, 165, 250, 0.35)',
              opacity: badgePop,
              transform: `scale(${0.75 + 0.25 * badgePop}) rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg)`,
            }}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: '50%',
                background: 'radial-gradient(circle at 35% 30%, #1E293B 0%, #090E1A 82%)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: -60,
                  left: sheen,
                  width: 90,
                  height: 520,
                  background:
                    'linear-gradient(90deg, transparent, rgba(255,255,255,0.18), transparent)',
                  transform: 'rotate(24deg)',
                }}
              />
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 19,
                  fontWeight: 900,
                  color: '#93C5FD',
                  letterSpacing: '0.1em',
                }}
              >
                {cfg.badgeTag}
              </span>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 64,
                  fontWeight: 900,
                  color: '#FFFFFF',
                  marginTop: 8,
                }}
              >
                {cfg.badgeMain}
              </div>
              <div
                style={{
                  fontSize: 23,
                  fontWeight: 800,
                  color: '#34D399',
                  marginTop: 8,
                }}
              >
                {cfg.badgeSub}
              </div>
            </div>
          </div>
        </div>

        {/* 4 Corner Pillar Cards */}
        {pillars.map((pl, idx) => {
          const cp = cardPos[idx];
          const pop = spring({
            frame: Math.max(0, frame - (22 + idx * 7)),
            fps,
            config: { damping: 14, stiffness: 175 },
          });
          return (
            <div
              key={`hp-${idx}`}
              style={{
                position: 'absolute',
                left: cp.x,
                top: cp.y,
                width: 450,
                height: 220,
                borderRadius: 24,
                background: 'rgba(15, 23, 42, 0.92)',
                border: `2px solid ${pl.color}66`,
                boxShadow: `0 16px 40px rgba(0,0,0,0.45)`,
                padding: '28px 32px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: pop,
                transform: `scale(${0.86 + 0.14 * pop})`,
              }}
            >
              <span
                style={{
                  alignSelf: 'flex-start',
                  padding: '4px 14px',
                  borderRadius: 999,
                  background: `${pl.color}22`,
                  color: pl.color,
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 19,
                  fontWeight: 900,
                }}
              >
                {pl.tag}
              </span>
              <div>
                <div style={{ fontSize: 32, fontWeight: 900, color: '#F8FAFC' }}>
                  {pl.title}
                </div>
                <div
                  style={{
                    fontSize: 21,
                    fontWeight: 600,
                    color: '#94A3B8',
                    marginTop: 8,
                  }}
                >
                  {pl.note}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
