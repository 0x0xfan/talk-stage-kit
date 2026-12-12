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

export type FlywheelNode = {
  step: string;
  title: string;
  note: string;
  color: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_NODES: FlywheelNode[] = [
  {
    step: '01',
    title: '高频低门槛引流',
    note: '标准化刚需小单快速破冰获客',
    color: '#38BDF8',
  },
  {
    step: '02',
    title: '秒级自动履约',
    note: '零人工等待拿到超预期好体验',
    color: '#34D399',
  },
  {
    step: '03',
    title: '高好评沉淀权重',
    note: '自然搜索排位前移白嫖平台流量',
    color: '#FBBF24',
  },
  {
    step: '04',
    title: '后端复购拉高净利',
    note: '老客续费摊薄前期拉新成本到零',
    color: '#FB7185',
  },
];

export const CONFIG = {
  title: '为什么跑通之后会越做越省力？',
  centerLabel: '增长闭环',
  centerMetric: '2.8×',
  centerSub: '复利增速',
  nodes: DEFAULT_NODES,
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

function arcPath(cx: number, cy: number, r: number, a0Deg: number, a1Deg: number): string {
  const rad0 = (a0Deg * Math.PI) / 180;
  const rad1 = (a1Deg * Math.PI) / 180;
  const x0 = cx + r * Math.cos(rad0);
  const y0 = cy + r * Math.sin(rad0);
  const x1 = cx + r * Math.cos(rad1);
  const y1 = cy + r * Math.sin(rad1);
  return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}

export default function FlywheelClosedLoop(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const nodes = (cfg.nodes.length >= 4 ? cfg.nodes : DEFAULT_NODES).slice(0, 4);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const cx = 960;
  const cy = 585;
  const ringR = 250;

  const lockPhase = interpolate(frame, [74, 96], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const gearRot = interpolate(frame, [0, 135], [0, 140], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cardPositions = [
    { x: 1230, y: 255 }, // Top-right
    { x: 1230, y: 695 }, // Bottom-right
    { x: 250, y: 695 },  // Bottom-left
    { x: 250, y: 255 },  // Top-left
  ];

  // Clockwise quadrant arcs around center (top=-90)
  const arcAngles = [
    [-72, -18],
    [18, 72],
    [108, 162],
    [198, 252],
  ];

  const centerPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 14, stiffness: 170 },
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
            'radial-gradient(ellipse 85% 75% at 50% 50%, #16223A 0%, #0B1120 78%)',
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
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Flywheel arcs SVG */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <circle
            cx={cx}
            cy={cy}
            r={ringR}
            fill="none"
            stroke="rgba(148,163,184,0.14)"
            strokeWidth={18}
          />

          {/* Inner rotating dashed ring */}
          <g transform={`rotate(${gearRot} ${cx} ${cy})`}>
            <circle
              cx={cx}
              cy={cy}
              r={155}
              fill="none"
              stroke={`rgba(250, 204, 21, ${0.22 + lockPhase * 0.4})`}
              strokeWidth={3}
              strokeDasharray="16 14"
            />
          </g>

          {arcAngles.map(([a0, a1], idx) => {
            const draw = interpolate(frame, [16 + idx * 14, 34 + idx * 14], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const d = arcPath(cx, cy, ringR, a0, a1);
            const len = 250;
            const headAngle = ((a0 + (a1 - a0) * draw) * Math.PI) / 180;
            const hx = cx + ringR * Math.cos(headAngle);
            const hy = cy + ringR * Math.sin(headAngle);
            const col = nodes[idx].color;

            return (
              <g key={`arc-${idx}`}>
                <path
                  d={d}
                  fill="none"
                  stroke={col}
                  strokeWidth={14}
                  strokeLinecap="round"
                  strokeDasharray={len}
                  strokeDashoffset={len * (1 - draw)}
                  opacity={0.92}
                />
                {draw > 0.12 && (
                  <circle
                    cx={hx}
                    cy={hy}
                    r={10}
                    fill="#FFFFFF"
                    stroke={col}
                    strokeWidth={4}
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* Center core */}
        <div
          style={{
            position: 'absolute',
            left: cx - 125,
            top: cy - 125,
            width: 250,
            height: 250,
            borderRadius: '50%',
            background:
              'radial-gradient(circle at 35% 30%, #1E293B 0%, #0F172A 85%)',
            border: `3px solid rgba(250, 204, 21, ${0.35 + lockPhase * 0.65})`,
            boxShadow: `0 0 ${40 + lockPhase * 45}px rgba(250, 204, 21, ${0.18 + lockPhase * 0.25})`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `scale(${centerPop * (1 + lockPhase * 0.05)})`,
            opacity: centerPop,
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 800, color: '#94A3B8' }}>
            {cfg.centerLabel}
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 66,
              fontWeight: 900,
              color: '#FACC15',
              lineHeight: 1.05,
              marginTop: 4,
            }}
          >
            {cfg.centerMetric}
          </div>
          <div
            style={{
              fontSize: 20,
              fontWeight: 800,
              color: '#34D399',
              marginTop: 4,
              opacity: 0.4 + lockPhase * 0.6,
            }}
          >
            {cfg.centerSub}
          </div>
        </div>

        {/* 4 outer node cards */}
        {nodes.map((node, idx) => {
          const pos = cardPositions[idx];
          const pop = spring({
            frame: Math.max(0, frame - (14 + idx * 14)),
            fps,
            config: { damping: 14, stiffness: 170 },
          });

          return (
            <div
              key={`fn-${idx}`}
              style={{
                position: 'absolute',
                left: pos.x,
                top: pos.y,
                width: 440,
                height: 196,
                borderRadius: 22,
                background: 'rgba(15, 23, 42, 0.92)',
                border: `2px solid ${node.color}55`,
                boxShadow: `0 16px 40px rgba(0,0,0,0.42)`,
                padding: '26px 30px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: pop,
                transform: `translateY(${(1 - pop) * 20}px) scale(${0.92 + 0.08 * pop})`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 22,
                    fontWeight: 900,
                    color: '#0B1120',
                    background: node.color,
                    padding: '4px 12px',
                    borderRadius: 10,
                  }}
                >
                  {node.step}
                </span>
                <span style={{ fontSize: 31, fontWeight: 900, color: '#F8FAFC' }}>
                  {node.title}
                </span>
              </div>
              <div
                style={{
                  fontSize: 23,
                  fontWeight: 600,
                  color: '#CBD5E1',
                  lineHeight: 1.4,
                }}
              >
                {node.note}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
