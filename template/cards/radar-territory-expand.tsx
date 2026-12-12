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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '别挤在中心红海原地内卷：把半径扩出去，蓝海大十倍',
  rings: [
    { tag: '第 1 圈 · 核心试跑区', title: '单点打穿前 50 个样本', stat: '验证利润 1×', color: '#FBBF24', r: 105 },
    { tag: '第 2 圈 · 同城辐射带', title: '标准化复制周边同业', stat: '规模放大 4.5×', color: '#38BDF8', r: 215 },
    { tag: '第 3 圈 · 下沉广域蓝海', title: '空缺市场低成本通吃', stat: '盘子扩至 18×', color: '#34D399', r: 325 },
  ],
  blips: [
    { r: 65, deg: -35, ring: 0 },
    { r: 80, deg: 120, ring: 0 },
    { r: 165, deg: 28, ring: 1 },
    { r: 175, deg: -115, ring: 1 },
    { r: 185, deg: 155, ring: 1 },
    { r: 270, deg: -65, ring: 2 },
    { r: 285, deg: 55, ring: 2 },
    { r: 265, deg: 135, ring: 2 },
    { r: 295, deg: -150, ring: 2 },
  ],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function RadarTerritoryExpand(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const sweepDeg = interpolate(frame, [10, 135], [0, 360], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cx = 560;
  const cy = 560;

  return (
    <AbsoluteFill style={{ background: '#061112', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 32% 52%, #0E2B2E 0%, #050C0E 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 56,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left Radar Concentric Stage */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <linearGradient id="radarSweep" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(52, 211, 153, 0.36)" />
              <stop offset="100%" stopColor="rgba(52, 211, 153, 0)" />
            </linearGradient>
          </defs>

          {/* Polar crosshairs */}
          <line x1={cx - 360} y1={cy} x2={cx + 360} y2={cy} stroke="rgba(148, 163, 184, 0.18)" strokeWidth="2" />
          <line x1={cx} y1={cy - 360} x2={cx} y2={cy + 360} stroke="rgba(148, 163, 184, 0.18)" strokeWidth="2" />

          {/* 3 Concentric Territory Rings */}
          {cfg.rings.map((rg, ri) => {
            const rp = spring({
              frame: Math.max(0, frame - (16 + ri * 22)),
              fps,
              config: { damping: 16, stiffness: 140 },
            });
            return (
              <g key={ri} opacity={rp}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={rg.r * rp}
                  fill={`${rg.color}12`}
                  stroke={rg.color}
                  strokeWidth={ri === 2 ? 4 : 3}
                  strokeDasharray={ri === 1 ? '10 8' : undefined}
                />
              </g>
            );
          })}

          {/* Rotating radar sweep sector */}
          <g transform={`translate(${cx}, ${cy}) rotate(${sweepDeg})`}>
            <path d="M 0 0 L 325 0 A 325 325 0 0 1 230 230 Z" fill="url(#radarSweep)" />
            <line x1="0" y1="0" x2="325" y2="0" stroke="#34D399" strokeWidth="3.5" />
          </g>

          {/* Blip Opportunity Pins */}
          {cfg.blips.map((b, bi) => {
            const rp = spring({
              frame: Math.max(0, frame - (22 + b.ring * 22)),
              fps,
              config: { damping: 14, stiffness: 185 },
            });
            const rad = (b.deg * Math.PI) / 180;
            const bx = cx + Math.cos(rad) * b.r;
            const by = cy + Math.sin(rad) * b.r;
            const col = cfg.rings[b.ring].color;
            return (
              <g key={bi} opacity={rp}>
                <circle cx={bx} cy={by} r={16 * rp} fill={`${col}33`} />
                <circle cx={bx} cy={by} r={8 * rp} fill={col} stroke="#FFFFFF" strokeWidth="2.5" />
              </g>
            );
          })}

          {/* Center Anchor */}
          <circle cx={cx} cy={cy} r="14" fill="#FBBF24" stroke="#FFFFFF" strokeWidth="3" />
        </svg>

        {/* Right Tier Expansion Cards */}
        <div
          style={{
            position: 'absolute',
            left: 1010,
            right: 110,
            top: 225,
            display: 'flex',
            flexDirection: 'column',
            gap: 36,
          }}
        >
          {cfg.rings.map((rg, ri) => {
            const rp = spring({
              frame: Math.max(0, frame - (20 + ri * 22)),
              fps,
              config: { damping: 16, stiffness: 165 },
            });
            return (
              <div
                key={ri}
                style={{
                  padding: '32px 36px',
                  borderRadius: 22,
                  background: ri === 2
                    ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(15, 23, 42, 0.94))'
                    : 'rgba(15, 23, 42, 0.88)',
                  border: `2.5px solid ${rg.color}`,
                  boxShadow: '0 18px 42px rgba(0, 0, 0, 0.38)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  opacity: rp,
                  transform: `translateX(${(1 - rp) * 30}px)`,
                }}
              >
                <div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: rg.color, marginBottom: 8 }}>
                    {rg.tag}
                  </div>
                  <div style={{ fontSize: 33, fontWeight: 900, color: '#F8FAFC' }}>
                    {rg.title}
                  </div>
                </div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 30,
                    fontWeight: 900,
                    color: rg.color,
                    padding: '10px 22px',
                    borderRadius: 12,
                    background: `${rg.color}22`,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {rg.stat}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
}
