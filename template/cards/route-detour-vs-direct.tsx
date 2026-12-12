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
  title: '别人绕过四道弯路熬了半个月，直连方案两点一线直接穿透',
  startPoint: { x: 260, y: 760, label: '起点 · 需求发起' },
  endPoint: { x: 1640, y: 280, label: '终点 · 稳定复购收益' },
  detours: [
    { x: 460, y: 840, name: '人工逐条问价' },
    { x: 890, y: 830, name: '表格来回对账' },
    { x: 1220, y: 775, name: '手动发货等回复' },
    { x: 1510, y: 615, name: '反复核对售后' },
  ],
  directTag: '直连通道 · 省时 92% · 零人工绕路',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function RouteDetourVsDirect(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const detourP = interpolate(frame, [16, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const directP = interpolate(frame, [66, 98], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const badgeP = spring({
    frame: Math.max(0, frame - 84),
    fps,
    config: { damping: 16, stiffness: 175 },
  });

  const detourOpacity = interpolate(frame, [70, 92], [1, 0.45], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ background: '#0B121E', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 48%, #132238 0%, #070C15 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Urban Street Map Grid */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Orthogonal city grid */}
          {[220, 340, 460, 580, 700, 820].map((y, i) => (
            <line key={`hy-${i}`} x1="120" y1={y} x2="1800" y2={y} stroke="rgba(148, 163, 184, 0.1)" strokeWidth="2" />
          ))}
          {[260, 460, 660, 860, 1060, 1260, 1460, 1660].map((x, i) => (
            <line key={`vx-${i}`} x1={x} y1="160" x2={x} y2="920" stroke="rgba(148, 163, 184, 0.1)" strokeWidth="2" />
          ))}

          {/* Red Winding Detour Path */}
          <path
            d="M 260 760 L 460 840 L 890 830 L 1220 775 L 1510 615 L 1640 280"
            fill="none"
            stroke="#EF4444"
            strokeWidth="7"
            strokeDasharray="16 12"
            strokeOpacity={detourOpacity}
            strokeDashoffset={(1 - detourP) * 1800}
          />
          {cfg.detours.map((d, di) => {
            const p = interpolate(detourP, [0.15 + di * 0.18, 0.25 + di * 0.18], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            return (
              <circle
                key={di}
                cx={d.x}
                cy={d.y}
                r="14"
                fill="#1E293B"
                stroke="#EF4444"
                strokeWidth="5"
                opacity={p * detourOpacity}
              />
            );
          })}

          {/* Direct Laser Beam Route (A -> B) */}
          <line
            x1={cfg.startPoint.x}
            y1={cfg.startPoint.y}
            x2={interpolate(directP, [0, 1], [cfg.startPoint.x, cfg.endPoint.x])}
            y2={interpolate(directP, [0, 1], [cfg.startPoint.y, cfg.endPoint.y])}
            stroke="#10B981"
            strokeWidth="26"
            strokeOpacity="0.24"
            strokeLinecap="round"
          />
          <line
            x1={cfg.startPoint.x}
            y1={cfg.startPoint.y}
            x2={interpolate(directP, [0, 1], [cfg.startPoint.x, cfg.endPoint.x])}
            y2={interpolate(directP, [0, 1], [cfg.startPoint.y, cfg.endPoint.y])}
            stroke="#34D399"
            strokeWidth="10"
            strokeLinecap="round"
          />

          {/* Origin & Destination Pins */}
          <circle cx={cfg.startPoint.x} cy={cfg.startPoint.y} r="22" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="5" />
          <circle cx={cfg.endPoint.x} cy={cfg.endPoint.y} r="26" fill="#10B981" stroke="#FFFFFF" strokeWidth="5" />
        </svg>

        <div
          style={{
            position: 'absolute',
            top: 52,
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

        {/* Start & End Labels */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            top: 635,
            padding: '14px 26px',
            borderRadius: 14,
            background: '#0F172A',
            border: '2px solid #38BDF8',
            fontSize: 27,
            fontWeight: 900,
            color: '#E0F2FE',
          }}
        >
          ● {cfg.startPoint.label}
        </div>

        <div
          style={{
            position: 'absolute',
            right: 110,
            top: 170,
            padding: '14px 28px',
            borderRadius: 14,
            background: '#064E3B',
            border: '2.5px solid #34D399',
            fontSize: 28,
            fontWeight: 900,
            color: '#ECFDF5',
          }}
        >
          ★ {cfg.endPoint.label}
        </div>

        {/* Detour Stop Tags */}
        {cfg.detours.map((d, di) => {
          const p = interpolate(detourP, [0.15 + di * 0.18, 0.25 + di * 0.18], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return (
            <div
              key={di}
              style={{
                position: 'absolute',
                left: d.x - 110,
                top: d.y + 26,
                width: 220,
                padding: '10px 14px',
                borderRadius: 10,
                background: 'rgba(127, 29, 29, 0.85)',
                border: '1.5px solid #EF4444',
                textAlign: 'center',
                fontSize: 22,
                fontWeight: 800,
                color: '#FECACA',
                opacity: p * detourOpacity,
              }}
            >
              {d.name}
            </div>
          );
        })}

        {/* Direct Center Badge on the Straight Line */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 472,
            transform: `translate(-50%, -50%) rotate(-19deg) scale(${0.85 + badgeP * 0.15})`,
            padding: '18px 42px',
            borderRadius: 18,
            background: '#10B981',
            color: '#022C22',
            fontSize: 34,
            fontWeight: 900,
            boxShadow: '0 20px 50px rgba(16, 185, 129, 0.45)',
            opacity: badgeP,
            whiteSpace: 'nowrap',
          }}
        >
          ⚡ {cfg.directTag}
        </div>
      </div>
    </AbsoluteFill>
  );
}
