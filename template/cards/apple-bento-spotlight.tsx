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
  durationInFrames: 135,
};

export type AppleBentoTile = {
  label: string;
  value: string;
  sub: string;
  kind: 'chip' | 'chart' | 'speed' | 'shield' | 'cost' | 'sync';
  hero?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_TILES: AppleBentoTile[] = [
  {
    label: '全链路响应延迟',
    value: '0.8 秒',
    sub: '毫秒级并发调度引擎',
    kind: 'speed',
  },
  {
    label: '核心自动引擎',
    value: '24×7 无人值守',
    sub: '自动接单 · 校验 · 回执闭环',
    kind: 'chip',
    hero: true,
  },
  {
    label: '单人日吞吐',
    value: '1,200+',
    sub: '多店协同不串号',
    kind: 'chart',
  },
  {
    label: '单笔履约成本',
    value: '¥0.06',
    sub: '比人工客服降本 94%',
    kind: 'cost',
  },
  {
    label: '异常拦截率',
    value: '99.9%',
    sub: '自动熔断高危账号',
    kind: 'shield',
  },
  {
    label: '云端实时同步',
    value: '多端互通',
    sub: '账目流水秒级归档',
    kind: 'sync',
  },
];

export const CONFIG = {
  title: '新一代自动化履约底座 · 六项核心突破',
  tiles: DEFAULT_TILES,
  background: '#05070B',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

// 6 asymmetric Apple Bento slots on 1920x1080
const SLOT_RECTS = [
  { x: 120, y: 204, w: 460, h: 350 },
  { x: 604, y: 204, w: 712, h: 350 },
  { x: 1340, y: 204, w: 460, h: 350 },
  { x: 120, y: 578, w: 540, h: 392 },
  { x: 684, y: 578, w: 552, h: 392 },
  { x: 1260, y: 578, w: 540, h: 392 },
];

export default function AppleBentoSpotlight(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const tiles = (cfg.tiles.length >= 6 ? cfg.tiles : DEFAULT_TILES).slice(0, 6);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const spotlightX = interpolate(frame, [46, 118], [100, 1780], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const heroGlow = interpolate(frame, [62, 92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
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
            'radial-gradient(ellipse 80% 60% at 50% 0%, #171D2B 0%, #05070B 75%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Ambient moving Apple spotlight */}
        <div
          style={{
            position: 'absolute',
            left: spotlightX - 380,
            top: 160,
            width: 760,
            height: 760,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(96,165,250,0.14) 0%, rgba(167,139,250,0.06) 40%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 74,
            left: 120,
            right: 120,
            textAlign: 'center',
            fontSize: 56,
            fontWeight: 900,
            background: 'linear-gradient(180deg, #FFFFFF 0%, #94A3B8 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {tiles.map((tile, idx) => {
          const rect = SLOT_RECTS[idx];
          const pop = spring({
            frame: Math.max(0, frame - (10 + idx * 6)),
            fps,
            config: { damping: 15, stiffness: 165 },
          });
          const isHero = Boolean(tile.hero);
          const cx = rect.x + rect.w / 2;
          const dist = Math.abs(spotlightX - cx);
          const beamProximity = Math.max(0, 1 - dist / 420);

          return (
            <div
              key={`ab-${idx}`}
              style={{
                position: 'absolute',
                left: rect.x,
                top: rect.y,
                width: rect.w,
                height: rect.h,
                borderRadius: 30,
                background: isHero
                  ? 'linear-gradient(145deg, rgba(37, 99, 235, 0.24) 0%, rgba(17, 24, 39, 0.96) 65%)'
                  : 'linear-gradient(160deg, rgba(30, 41, 59, 0.56) 0%, rgba(13, 17, 26, 0.94) 100%)',
                border: isHero
                  ? `2px solid rgba(96, 165, 250, ${0.42 + heroGlow * 0.58})`
                  : `1.5px solid rgba(255, 255, 255, ${0.09 + beamProximity * 0.22})`,
                boxShadow: isHero
                  ? `0 22px 60px rgba(59, 130, 246, ${0.15 + heroGlow * 0.2})`
                  : '0 16px 40px rgba(0, 0, 0, 0.45)',
                padding: '32px 36px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                overflow: 'hidden',
                opacity: pop,
                transform: `translateY(${(1 - pop) * 22}px) scale(${0.92 + 0.08 * pop})`,
              }}
            >
              {/* Decorative micro graphic per tile kind */}
              {tile.kind === 'chip' && (
                <div
                  style={{
                    position: 'absolute',
                    right: -24,
                    bottom: -24,
                    width: 220,
                    height: 220,
                    borderRadius: 40,
                    background:
                      'linear-gradient(135deg, rgba(59,130,246,0.34), rgba(168,85,247,0.18))',
                    border: '2px solid rgba(147,197,253,0.45)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: `0 0 ${32 + heroGlow * 36}px rgba(96,165,250,0.45)`,
                  }}
                >
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 40,
                      fontWeight: 900,
                      color: '#E0F2FE',
                    }}
                  >
                    AI CORE
                  </span>
                </div>
              )}

              {tile.kind === 'chart' && (
                <svg
                  width={220}
                  height={110}
                  style={{ position: 'absolute', right: 24, bottom: 20, opacity: 0.78 }}
                >
                  {[28, 46, 40, 68, 86, 102].map((bh, bi) => (
                    <rect
                      key={`bar-${bi}`}
                      x={bi * 34}
                      y={110 - bh}
                      width={22}
                      height={bh}
                      rx={6}
                      fill={bi === 5 ? '#38BDF8' : 'rgba(148,163,184,0.28)'}
                    />
                  ))}
                </svg>
              )}

              {tile.kind === 'speed' && (
                <svg
                  width={180}
                  height={90}
                  style={{ position: 'absolute', right: 26, bottom: 24, opacity: 0.65 }}
                >
                  <path
                    d="M 10 75 Q 60 65, 95 40 T 170 12"
                    fill="none"
                    stroke="#34D399"
                    strokeWidth={6}
                    strokeLinecap="round"
                  />
                  <circle cx={170} cy={12} r={8} fill="#6EE7B7" />
                </svg>
              )}

              {tile.kind === 'shield' && (
                <svg
                  width={130}
                  height={130}
                  style={{ position: 'absolute', right: 24, bottom: 18, opacity: 0.35 }}
                >
                  <circle cx={65} cy={65} r={52} fill="none" stroke="#34D399" strokeWidth={4} />
                  <circle cx={65} cy={65} r={34} fill="none" stroke="#34D399" strokeWidth={3} strokeDasharray="8 6" />
                </svg>
              )}

              {tile.kind === 'cost' && (
                <div
                  style={{
                    position: 'absolute',
                    right: 32,
                    bottom: 28,
                    padding: '8px 18px',
                    borderRadius: 999,
                    background: 'rgba(16, 185, 129, 0.16)',
                    border: '1px solid rgba(16, 185, 129, 0.45)',
                    color: '#34D399',
                    fontSize: 22,
                    fontWeight: 900,
                  }}
                >
                  -94% 降本
                </div>
              )}

              {tile.kind === 'sync' && (
                <div
                  style={{
                    position: 'absolute',
                    right: 34,
                    bottom: 28,
                    display: 'flex',
                    gap: 10,
                  }}
                >
                  {['PC', 'APP', 'API'].map((tag) => (
                    <span
                      key={tag}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 10,
                        background: 'rgba(148,163,184,0.16)',
                        color: '#CBD5E1',
                        fontFamily: cfg.monoFontFamily,
                        fontSize: 20,
                        fontWeight: 800,
                      }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div
                style={{
                  fontSize: 23,
                  fontWeight: 800,
                  color: isHero ? '#93C5FD' : '#94A3B8',
                }}
              >
                {tile.label}
              </div>

              <div style={{ zIndex: 2 }}>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: isHero ? 64 : 58,
                    fontWeight: 900,
                    color: '#F8FAFC',
                    lineHeight: 1.08,
                  }}
                >
                  {tile.value}
                </div>
                <div
                  style={{
                    fontSize: 23,
                    fontWeight: 600,
                    color: '#CBD5E1',
                    marginTop: 10,
                  }}
                >
                  {tile.sub}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
