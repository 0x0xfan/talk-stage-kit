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
  title: '为什么越来越多人放弃扩招，改用「一人 + 智能节点」架构？',
  leftHeader: '传统层级架构（10 人团队）',
  leftCost: '固定人力损耗 ¥8.5 万 / 月 · 传话内耗高',
  rightHeader: '轻资产杠杆架构（1 人 + 3 代理）',
  rightCost: '单人可控 · 7×24 全自动同步执行',
  agents: ['接单筛选代理', '标准化交付代理', '复购回访代理'],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function TeamOrgHandoff(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const leftP = spring({
    frame: Math.max(0, frame - 12),
    fps,
    config: { damping: 18, stiffness: 160 },
  });

  const dimLeft = interpolate(frame, [52, 74], [1, 0.48], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const rightP = spring({
    frame: Math.max(0, frame - 42),
    fps,
    config: { damping: 16, stiffness: 165 },
  });

  const badgeP = spring({
    frame: Math.max(0, frame - 84),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const pulse = (frame % 40) / 40;

  return (
    <AbsoluteFill style={{ background: '#0B1018', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 72% 45%, #16243D 0%, #090D15 100%)',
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
            fontSize: 44,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left Card: Heavy Traditional Org Tree */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 166,
            width: 820,
            height: 750,
            borderRadius: 28,
            background: 'rgba(15, 23, 42, 0.78)',
            border: '2px solid rgba(148, 163, 184, 0.24)',
            padding: '38px 42px',
            boxSizing: 'border-box',
            opacity: leftP * dimLeft,
            transform: `translateX(${(1 - leftP) * -28}px)`,
          }}
        >
          <div style={{ fontSize: 30, fontWeight: 900, color: '#CBD5E1', textAlign: 'center', marginBottom: 10 }}>
            {cfg.leftHeader}
          </div>
          <div style={{ fontSize: 23, fontWeight: 800, color: '#F87171', textAlign: 'center', marginBottom: 24 }}>
            {cfg.leftCost}
          </div>

          <svg width="736" height="530" viewBox="0 0 736 530">
            {/* Level 1 -> Level 2 lines */}
            <path d="M 368 85 L 368 140 L 140 140 L 140 190" fill="none" stroke="#475569" strokeWidth="3" />
            <path d="M 368 85 L 368 190" fill="none" stroke="#475569" strokeWidth="3" />
            <path d="M 368 140 L 596 140 L 596 190" fill="none" stroke="#475569" strokeWidth="3" />
            {/* Level 2 -> Level 3 lines */}
            {[74, 206].map((tx, i) => (
              <path key={i} d={`M 140 250 L 140 310 L ${tx} 310 L ${tx} 375`} fill="none" stroke="#475569" strokeWidth="3" />
            ))}
            {[312, 424].map((tx, i) => (
              <path key={i} d={`M 368 250 L 368 310 L ${tx} 310 L ${tx} 375`} fill="none" stroke="#475569" strokeWidth="3" />
            ))}
            {[540, 652].map((tx, i) => (
              <path key={i} d={`M 596 250 L 596 310 L ${tx} 310 L ${tx} 375`} fill="none" stroke="#475569" strokeWidth="3" />
            ))}

            {/* Boss */}
            <circle cx="368" cy="56" r="32" fill="#475569" stroke="#94A3B8" strokeWidth="3" />
            <text x="368" y="64" textAnchor="middle" fill="#F8FAFC" fontSize="20" fontWeight="900">老板</text>

            {/* 3 Managers */}
            {[
              { x: 140, lbl: '运营组' },
              { x: 368, lbl: '客服组' },
              { x: 596, lbl: '交付组' },
            ].map((m, i) => (
              <g key={i}>
                <rect x={m.x - 62} y="190" width="124" height="56" rx="14" fill="#334155" stroke="#64748B" strokeWidth="2" />
                <text x={m.x} y="226" textAnchor="middle" fill="#E2E8F0" fontSize="20" fontWeight="800">{m.lbl}</text>
              </g>
            ))}

            {/* 6 Staff circles */}
            {[74, 206, 312, 424, 540, 652].map((sx, i) => (
              <g key={i}>
                <circle cx={sx} cy="405" r="30" fill="#1E293B" stroke="#64748B" strokeWidth="2.5" />
                <text x={sx} y="413" textAnchor="middle" fill="#94A3B8" fontSize="18" fontWeight="800">人</text>
              </g>
            ))}
          </svg>
        </div>

        {/* Right Card: 1 Person + 3 Automated Agents */}
        <div
          style={{
            position: 'absolute',
            right: 110,
            top: 166,
            width: 820,
            height: 750,
            borderRadius: 28,
            background: 'linear-gradient(155deg, rgba(14, 165, 233, 0.14) 0%, rgba(15, 23, 42, 0.94) 100%)',
            border: '2.5px solid #38BDF8',
            boxShadow: '0 26px 64px rgba(14, 165, 233, 0.22)',
            padding: '38px 42px',
            boxSizing: 'border-box',
            opacity: rightP,
            transform: `translateX(${(1 - rightP) * 28}px)`,
          }}
        >
          <div style={{ fontSize: 30, fontWeight: 900, color: '#F8FAFC', textAlign: 'center', marginBottom: 10 }}>
            {cfg.rightHeader}
          </div>
          <div style={{ fontSize: 23, fontWeight: 900, color: '#34D399', textAlign: 'center', marginBottom: 24 }}>
            {cfg.rightCost}
          </div>

          <svg width="736" height="530" viewBox="0 0 736 530">
            {/* Direct laser rays from 1 core person to 3 AI agents */}
            {[125, 368, 611].map((ax, i) => {
              const px = interpolate(pulse, [0, 1], [368, ax]);
              const py = interpolate(pulse, [0, 1], [122, 340]);
              return (
                <g key={i}>
                  <line x1="368" y1="122" x2={ax} y2="340" stroke="#38BDF8" strokeWidth="4" strokeDasharray="10 8" />
                  <circle cx={px} cy={py} r="7" fill="#34D399" />
                </g>
              );
            })}

            {/* Core operator */}
            <circle cx="368" cy="108" r="56" fill="#0EA5E9" stroke="#E0F2FE" strokeWidth="4" />
            <text x="368" y="102" textAnchor="middle" fill="#FFFFFF" fontSize="24" fontWeight="900">1 人</text>
            <text x="368" y="132" textAnchor="middle" fill="#E0F2FE" fontSize="18" fontWeight="800">核心操盘</text>

            {/* 3 Automated Nodes */}
            {[125, 368, 611].map((ax, i) => (
              <g key={i}>
                <rect
                  x={ax - 104}
                  y="336"
                  width="208"
                  height="112"
                  rx="18"
                  fill="#0F172A"
                  stroke="#34D399"
                  strokeWidth="3"
                />
                <text x={ax} y="382" textAnchor="middle" fill="#34D399" fontSize="22" fontWeight="900">
                  {cfg.agents[i]}
                </text>
                <text x={ax} y="420" textAnchor="middle" fill="#CBD5E1" fontSize="18" fontWeight="700">
                  自动并行中
                </text>
              </g>
            ))}
          </svg>
        </div>

        {/* Bottom Efficiency Badge */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 48,
            transform: `translateX(-50%) scale(${0.86 + badgeP * 0.14})`,
            opacity: badgeP,
            padding: '16px 46px',
            borderRadius: 999,
            background: '#10B981',
            color: '#022C22',
            fontSize: 30,
            fontWeight: 900,
            boxShadow: '0 14px 36px rgba(16, 185, 129, 0.38)',
          }}
        >
          人员减少 90% · 沟通损耗归零 · 净利留存翻 3 倍
        </div>
      </div>
    </AbsoluteFill>
  );
}
