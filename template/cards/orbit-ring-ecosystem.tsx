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
  durationInFrames: 126,
};

export type OrbitSatellite = {
  label: string;
  sub: string;
  color: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const DEFAULT_SATELLITES: OrbitSatellite[] = [
  { label: '自然搜索词', sub: '精准承接主动需求', color: '#38BDF8' },
  { label: '内容短切片', sub: '持续放大信任背书', color: '#34D399' },
  { label: '老客转介绍', sub: '零成本口碑裂变', color: '#FACC15' },
  { label: '后端复购包', sub: '拉升单客终生价值', color: '#FB7185' },
];

export const CONFIG = {
  title: '以核心交付引擎为轴心的增长飞轮',
  centerTitle: '核心交付引擎',
  centerSub: '标准化 · 低边际',
  satellites: DEFAULT_SATELLITES,
  background: '#090D16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
};

export default function OrbitRingEcosystem(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const sats = (cfg.satellites.length >= 3 ? cfg.satellites : DEFAULT_SATELLITES).slice(0, 5);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const ringPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 145 },
  });

  const orbitDeg = interpolate(frame, [0, 126], [0, 38], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cx = 960;
  const cy = 575;
  const rx = 500;
  const ry = 255;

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
          background: 'radial-gradient(ellipse 75% 65% at 50% 52%, #18233A 0%, #070A12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 80,
            left: 140,
            right: 140,
            textAlign: 'center',
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <g opacity={ringPop}>
            <ellipse
              cx={cx}
              cy={cy}
              rx={rx * ringPop}
              ry={ry * ringPop}
              fill="none"
              stroke="rgba(56, 189, 248, 0.34)"
              strokeWidth={3}
              strokeDasharray="12 10"
            />
            <ellipse
              cx={cx}
              cy={cy}
              rx={rx * 0.62 * ringPop}
              ry={ry * 0.62 * ringPop}
              fill="none"
              stroke="rgba(250, 204, 21, 0.22)"
              strokeWidth={2}
            />
          </g>

          {/* Spoke lines from center to satellites */}
          {sats.map((s, idx) => {
            const ang = ((-45 + idx * (360 / sats.length) + orbitDeg) * Math.PI) / 180;
            const sx = cx + Math.cos(ang) * rx;
            const sy = cy + Math.sin(ang) * ry;
            const sp = spring({
              frame: Math.max(0, frame - (16 + idx * 7)),
              fps,
              config: { damping: 16, stiffness: 165 },
            });
            return (
              <line
                key={`sp-${idx}`}
                x1={cx}
                y1={cy}
                x2={sx}
                y2={sy}
                stroke={s.color}
                strokeWidth={2}
                strokeOpacity={0.35 * sp}
                strokeDasharray="6 6"
              />
            );
          })}
        </svg>

        {/* Center Core Hub */}
        <div
          style={{
            position: 'absolute',
            left: cx - 175,
            top: cy - 115,
            width: 350,
            height: 230,
            borderRadius: 36,
            background: 'linear-gradient(145deg, #F59E0B 0%, #D9481E 100%)',
            border: '3px solid #FEF08A',
            boxShadow: '0 24px 70px rgba(245, 158, 11, 0.38)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            transform: `scale(${ringPop})`,
            opacity: ringPop,
            zIndex: 10,
          }}
        >
          <div style={{ fontSize: 40, fontWeight: 900, color: '#FFFFFF' }}>{cfg.centerTitle}</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#FEF08A' }}>{cfg.centerSub}</div>
        </div>

        {/* Satellites */}
        {sats.map((s, idx) => {
          const ang = ((-45 + idx * (360 / sats.length) + orbitDeg) * Math.PI) / 180;
          const sx = cx + Math.cos(ang) * rx;
          const sy = cy + Math.sin(ang) * ry;
          const sp = spring({
            frame: Math.max(0, frame - (16 + idx * 7)),
            fps,
            config: { damping: 14, stiffness: 175 },
          });
          const cardW = 300;
          const cardH = 122;

          return (
            <div
              key={`sat-${idx}`}
              style={{
                position: 'absolute',
                left: sx - cardW / 2,
                top: sy - cardH / 2,
                width: cardW,
                height: cardH,
                borderRadius: 20,
                background: 'rgba(15, 23, 42, 0.94)',
                border: `2px solid ${s.color}`,
                boxShadow: `0 14px 36px rgba(0,0,0,0.45)`,
                padding: '18px 24px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 6,
                opacity: sp,
                transform: `scale(${0.75 + 0.25 * sp})`,
                zIndex: sy > cy ? 15 : 5,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    background: s.color,
                    flexShrink: 0,
                  }}
                />
                <span style={{ fontSize: 30, fontWeight: 900, color: '#F8FAFC' }}>{s.label}</span>
              </div>
              <div style={{ fontSize: 22, fontWeight: 600, color: '#94A3B8' }}>{s.sub}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
