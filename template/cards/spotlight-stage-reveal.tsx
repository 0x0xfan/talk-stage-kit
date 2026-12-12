import React from 'react';
import {
  AbsoluteFill,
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
  title: '撑起一家高利润轻资产公司的，就是台上这三根支柱',
  pillars: [
    { x: 400, num: 'PILLAR 01', name: '低成本精准钩子', desc: '自带筛选，不浪费投流', color: '#38BDF8', trig: 16 },
    { x: 960, num: 'CORE · 02', name: '高复购后端引擎', desc: '一客多次消费撑出高毛利', color: '#FBBF24', trig: 42, hero: true },
    { x: 1520, num: 'PILLAR 03', name: '全自动履约链路', desc: '不靠加人堆规模，稳步放大', color: '#34D399', trig: 68 },
  ],
  footerBar: '三束强光缺一不可 · 聚光越集中，盈利确定性越强',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function SpotlightStageReveal(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const footP = spring({
    frame: Math.max(0, frame - 88),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  return (
    <AbsoluteFill style={{ background: '#030407', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 80%, #111622 0%, #030407 76%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 54,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 14}px)`,
            zIndex: 6,
          }}
        >
          {cfg.title}
        </div>

        {/* Overhead Stage Spotlights SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          <defs>
            {cfg.pillars.map((pl, pi) => (
              <linearGradient key={pi} id={`beam-${pi}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={pl.color} stopOpacity={pl.hero ? 0.55 : 0.4} />
                <stop offset="80%" stopColor={pl.color} stopOpacity={pl.hero ? 0.16 : 0.1} />
                <stop offset="100%" stopColor={pl.color} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>

          {/* Stage floor arc */}
          <ellipse cx="960" cy="845" rx="820" ry="72" fill="rgba(30, 41, 59, 0.35)" stroke="rgba(148, 163, 184, 0.18)" strokeWidth="2" />

          {cfg.pillars.map((pl, pi) => {
            const onP = interpolate(frame, [pl.trig, pl.trig + 10], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const beamHalfW = pl.hero ? 255 : 210;
            return (
              <g key={pi} opacity={onP}>
                {/* Fixture housing at top */}
                <rect x={pl.x - 24} y="140" width="48" height="18" rx="6" fill="#334155" />
                {/* Cone Light Beam */}
                <polygon
                  points={`${pl.x - 18},158 ${pl.x + 18},158 ${pl.x + beamHalfW},845 ${pl.x - beamHalfW},845`}
                  fill={`url(#beam-${pi})`}
                />
                {/* Floor Spotlight Ellipse */}
                <ellipse
                  cx={pl.x}
                  cy="842"
                  rx={beamHalfW * 0.92}
                  ry="32"
                  fill={pl.color}
                  fillOpacity={pl.hero ? 0.28 : 0.18}
                />
              </g>
            );
          })}
        </svg>

        {/* 3 Illuminated Pillar Cards */}
        {cfg.pillars.map((pl, pi) => {
          const p = spring({
            frame: Math.max(0, frame - pl.trig),
            fps,
            config: { damping: 16, stiffness: 175 },
          });
          const litOpacity = interpolate(p, [0, 1], [0.12, 1]);
          return (
            <div
              key={pi}
              style={{
                position: 'absolute',
                left: pl.x - 215,
                top: pl.hero ? 395 : 445,
                width: 430,
                height: pl.hero ? 360 : 310,
                borderRadius: 24,
                background: pl.hero
                  ? 'linear-gradient(170deg, rgba(245, 158, 11, 0.24) 0%, rgba(15, 23, 42, 0.94) 100%)'
                  : 'rgba(15, 23, 42, 0.88)',
                border: `${pl.hero ? 3 : 2}px solid ${p > 0.2 ? pl.color : '#1E293B'}`,
                boxShadow: p > 0.4 ? `0 24px 60px ${pl.color}36` : 'none',
                padding: '38px 34px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                textAlign: 'center',
                opacity: litOpacity,
                transform: `translateY(${(1 - p) * 20}px)`,
              }}
            >
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 20,
                  fontWeight: 900,
                  color: pl.color,
                  letterSpacing: '0.12em',
                  marginBottom: 18,
                }}
              >
                {pl.num}
              </div>
              <div style={{ fontSize: 38, fontWeight: 900, color: '#FFFFFF', marginBottom: 16 }}>
                {pl.name}
              </div>
              <div style={{ fontSize: 25, fontWeight: 700, color: '#CBD5E1', lineHeight: 1.5 }}>
                {pl.desc}
              </div>
            </div>
          );
        })}

        {/* Bottom Theater Summary */}
        <div
          style={{
            position: 'absolute',
            left: 260,
            right: 260,
            bottom: 66,
            padding: '20px 44px',
            borderRadius: 18,
            background: 'rgba(251, 191, 36, 0.14)',
            border: '2px solid rgba(251, 191, 36, 0.6)',
            textAlign: 'center',
            fontSize: 30,
            fontWeight: 900,
            color: '#FEFCE8',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 16}px)`,
          }}
        >
          {cfg.footerBar}
        </div>
      </div>
    </AbsoluteFill>
  );
}
