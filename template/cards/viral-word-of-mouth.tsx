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

type GraphNode = { x: number; y: number; ring: 0 | 1 | 2 | 3; parent: number };

const NODES: GraphNode[] = (() => {
  const cx = 960;
  const cy = 535;
  const list: GraphNode[] = [{ x: cx, y: cy, ring: 0, parent: -1 }];
  const r1 = 185;
  const r2 = 345;
  const r3 = 465;

  for (let i = 0; i < 3; i++) {
    const a1 = -Math.PI / 2 + i * ((2 * Math.PI) / 3);
    const p1Idx = list.length;
    list.push({ x: cx + Math.cos(a1) * r1, y: cy + Math.sin(a1) * r1 * 0.78, ring: 1, parent: 0 });
    for (let j = -1; j <= 1; j++) {
      const a2 = a1 + j * 0.42;
      const p2Idx = list.length;
      list.push({ x: cx + Math.cos(a2) * r2, y: cy + Math.sin(a2) * r2 * 0.72, ring: 2, parent: p1Idx });
      for (let k = -1; k <= 1; k += 2) {
        const a3 = a2 + k * 0.16;
        list.push({ x: cx + Math.cos(a3) * r3 * 1.15, y: cy + Math.sin(a3) * r3 * 0.68, ring: 3, parent: p2Idx });
      }
    }
  }
  return list;
})();

export const CONFIG = {
  title: '一次极致的售后体验，到底能裂变出多大的自然口碑网？',
  formulaTag: '自然裂变级数：1 → 3 → 9 → 27',
  bottomBar: '新增 30 位精准客户 · 广告投放费用 ¥0 · 转介绍成交率 68%',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function ViralWordOfMouth(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const bottomP = spring({
    frame: Math.max(0, frame - 90),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const ringTime: Record<number, number> = { 0: 10, 1: 24, 2: 48, 3: 70 };

  const activeCount = NODES.filter((n) => frame >= ringTime[n.ring] + 4).length;

  return (
    <AbsoluteFill style={{ background: '#090D16', overflow: 'hidden' }}>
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
          background: 'radial-gradient(circle at 50% 50%, #1C2541 0%, #070B14 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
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

        {/* Left & Right HUD Counters */}
        <div
          style={{
            position: 'absolute',
            left: 100,
            top: 158,
            padding: '16px 28px',
            borderRadius: 16,
            background: 'rgba(15, 23, 42, 0.88)',
            border: '2px solid rgba(251, 191, 36, 0.5)',
            opacity: hdrP,
          }}
        >
          <div style={{ fontSize: 20, fontWeight: 800, color: '#94A3B8', marginBottom: 4 }}>
            口碑触达累计人数
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 48,
              fontWeight: 900,
              color: '#FBBF24',
            }}
          >
            {activeCount} <span style={{ fontSize: 24, color: '#E2E8F0' }}>位精准客户</span>
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            right: 100,
            top: 158,
            padding: '16px 28px',
            borderRadius: 16,
            background: 'rgba(16, 185, 129, 0.14)',
            border: '2px solid rgba(52, 211, 153, 0.5)',
            fontFamily: cfg.monoFontFamily,
            fontSize: 24,
            fontWeight: 900,
            color: '#6EE7B7',
            opacity: hdrP,
          }}
        >
          {cfg.formulaTag}
        </div>

        {/* Network Graph SVG */}
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0 }}
        >
          {/* Ambient guide rings */}
          {[175, 315, 440].map((r, ri) => (
            <ellipse
              key={ri}
              cx={960}
              cy={535}
              rx={r * 1.18}
              ry={r * 0.72}
              fill="none"
              stroke="rgba(148, 163, 184, 0.12)"
              strokeWidth={2}
              strokeDasharray="8 8"
            />
          ))}

          {/* Edges */}
          {NODES.map((node, idx) => {
            if (node.parent === -1) return null;
            const par = NODES[node.parent];
            const start = ringTime[node.ring] - 6;
            const ep = interpolate(frame, [start, start + 14], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const strokeColor =
              node.ring === 1 ? '#FBBF24' : node.ring === 2 ? '#38BDF8' : '#34D399';
            const len = Math.hypot(node.x - par.x, node.y - par.y);
            return (
              <line
                key={`e-${idx}`}
                x1={par.x}
                y1={par.y}
                x2={node.x}
                y2={node.y}
                stroke={strokeColor}
                strokeWidth={node.ring === 1 ? 5 : node.ring === 2 ? 3.5 : 2.5}
                strokeOpacity={0.78}
                strokeDasharray={len}
                strokeDashoffset={(1 - ep) * len}
              />
            );
          })}

          {/* Nodes */}
          {NODES.map((node, idx) => {
            const p = spring({
              frame: Math.max(0, frame - ringTime[node.ring]),
              fps,
              config: { damping: 14, stiffness: 190 },
            });
            const r = node.ring === 0 ? 44 : node.ring === 1 ? 30 : node.ring === 2 ? 22 : 16;
            const fill =
              node.ring === 0
                ? '#F59E0B'
                : node.ring === 1
                  ? '#FBBF24'
                  : node.ring === 2
                    ? '#38BDF8'
                    : '#10B981';

            return (
              <g
                key={`n-${idx}`}
                transform={`translate(${node.x}, ${node.y}) scale(${p})`}
                opacity={p}
              >
                {node.ring <= 1 && (
                  <circle r={r + 12} fill={`${fill}28`} />
                )}
                <circle r={r} fill={fill} stroke="#F8FAFC" strokeWidth={node.ring === 0 ? 4 : 2} />
                {/* Inner human silhouette */}
                <circle cx={0} cy={-r * 0.22} r={r * 0.28} fill="#0F172A" />
                <path
                  d={`M ${-r * 0.48} ${r * 0.54} C ${-r * 0.48} ${r * 0.1}, ${r * 0.48} ${r * 0.1}, ${r * 0.48} ${r * 0.54} Z`}
                  fill="#0F172A"
                />
                {node.ring === 0 && (
                  <text
                    y={72}
                    textAnchor="middle"
                    fill="#FDE047"
                    fontSize="24"
                    fontWeight="900"
                  >
                    1 名种子老客
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Bottom Viral Summary */}
        <div
          style={{
            position: 'absolute',
            left: 240,
            right: 240,
            bottom: 52,
            padding: '20px 42px',
            borderRadius: 18,
            background: 'rgba(16, 185, 129, 0.18)',
            border: '2px solid #34D399',
            textAlign: 'center',
            fontSize: 30,
            fontWeight: 900,
            color: '#ECFDF5',
            opacity: bottomP,
            transform: `translateY(${(1 - bottomP) * 18}px)`,
          }}
        >
          {cfg.bottomBar}
        </div>
      </div>
    </AbsoluteFill>
  );
}
