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

export type SwimStep = {
  lane: 0 | 1 | 2;
  col: number;
  label: string;
  sub: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_LANES = [
  { name: '买家前端', role: '触发需求', color: '#2563EB', bg: 'rgba(37,99,235,0.06)' },
  { name: '自动中枢', role: '你的利润盘', color: '#059669', bg: 'rgba(5,150,105,0.08)' },
  { name: '源头上游', role: 'API 货源', color: '#D97706', bg: 'rgba(217,119,6,0.06)' },
];

const DEFAULT_STEPS: SwimStep[] = [
  { lane: 0, col: 0, label: '01 拍下付款', sub: '提交标准信息' },
  { lane: 1, col: 1, label: '02 秒级校验', sub: '验单并扣留毛利' },
  { lane: 2, col: 2, label: '03 直充发码', sub: '官方通道出凭证' },
  { lane: 1, col: 3, label: '04 记账归档', sub: '自动核对分润' },
  { lane: 0, col: 4, label: '05 收到凭证', sub: '确认收货完成' },
];

export const CONFIG = {
  title: '三方泳道怎么做到全程零人工介入？',
  lanes: DEFAULT_LANES,
  steps: DEFAULT_STEPS,
  summaryBadge: '全程自动接力 · 耗时 2.4 秒',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function SwimlaneRoleHandoff(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const laneX = 110;
  const headerW = 240;
  const laneW = 1700;
  const laneTop0 = 216;
  const laneH = 232;
  const laneGap = 24;

  const colStart = laneX + headerW + 36;
  const colStep = 286;
  const nodeW = 250;
  const nodeH = 128;

  const centerOf = (s: SwimStep) => ({
    x: colStart + s.col * colStep + nodeW / 2,
    y: laneTop0 + s.lane * (laneH + laneGap) + laneH / 2,
  });

  const lockPhase = interpolate(frame, [84, 102], [0, 1], {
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
          background: '#EEF2F7',
          backgroundImage:
            'linear-gradient(rgba(15,23,42,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.045) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 110,
            right: 540,
            fontSize: 54,
            fontWeight: 900,
            color: '#0F172A',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Summary pill top right */}
        <div
          style={{
            position: 'absolute',
            top: 82,
            right: 110,
            padding: '12px 26px',
            borderRadius: 999,
            background: '#059669',
            color: '#FFFFFF',
            fontSize: 23,
            fontWeight: 900,
            boxShadow: '0 8px 22px rgba(5,150,105,0.28)',
            opacity: lockPhase,
            transform: `scale(${0.86 + 0.14 * lockPhase})`,
          }}
        >
          {cfg.summaryBadge}
        </div>

        {/* 3 horizontal swimlanes */}
        {cfg.lanes.slice(0, 3).map((lane, li) => {
          const ly = laneTop0 + li * (laneH + laneGap);
          const lp = spring({
            frame: Math.max(0, frame - (6 + li * 5)),
            fps,
            config: { damping: 17, stiffness: 160 },
          });
          const isHub = li === 1;
          return (
            <div
              key={`lane-${li}`}
              style={{
                position: 'absolute',
                left: laneX,
                top: ly,
                width: laneW,
                height: laneH,
                borderRadius: 22,
                background: '#FFFFFF',
                border:
                  isHub && lockPhase > 0.1
                    ? `2.5px solid rgba(5, 150, 105, ${0.35 + lockPhase * 0.65})`
                    : '1.5px solid #DCE3EE',
                boxShadow: '0 8px 24px rgba(15,23,42,0.04)',
                display: 'flex',
                overflow: 'hidden',
                opacity: lp,
                transform: `translateX(${(1 - lp) * -20}px)`,
              }}
            >
              <div
                style={{
                  width: headerW,
                  height: '100%',
                  background: lane.bg,
                  borderRight: '1.5px solid #E2E8F0',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  paddingLeft: 32,
                  boxSizing: 'border-box',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      background: lane.color,
                    }}
                  />
                  <span style={{ fontSize: 30, fontWeight: 900, color: '#0F172A' }}>
                    {lane.name}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 21,
                    fontWeight: 700,
                    color: lane.color,
                    marginTop: 8,
                    paddingLeft: 22,
                  }}
                >
                  {lane.role}
                </div>
              </div>
            </div>
          );
        })}

        {/* Orthogonal handoff connectors SVG */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {cfg.steps.slice(0, -1).map((st, idx) => {
            const p0 = centerOf(st);
            const p1 = centerOf(cfg.steps[idx + 1]);
            const midX = (p0.x + p1.x) / 2;
            const pathD = `M ${p0.x} ${p0.y} L ${midX} ${p0.y} L ${midX} ${p1.y} L ${p1.x} ${p1.y}`;
            const draw = interpolate(frame, [20 + idx * 14, 34 + idx * 14], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const len = 520;
            return (
              <path
                key={`sw-edge-${idx}`}
                d={pathD}
                fill="none"
                stroke="#0F172A"
                strokeWidth={4}
                strokeLinejoin="round"
                strokeDasharray={len}
                strokeDashoffset={len * (1 - draw)}
                opacity={0.78}
              />
            );
          })}
        </svg>

        {/* 5 step nodes across lanes */}
        {cfg.steps.map((st, idx) => {
          const c = centerOf(st);
          const laneCol = cfg.lanes[st.lane].color;
          const pop = spring({
            frame: Math.max(0, frame - (14 + idx * 14)),
            fps,
            config: { damping: 14, stiffness: 180 },
          });
          return (
            <div
              key={`sw-n-${idx}`}
              style={{
                position: 'absolute',
                left: c.x - nodeW / 2,
                top: c.y - nodeH / 2,
                width: nodeW,
                height: nodeH,
                borderRadius: 18,
                background: '#FFFFFF',
                border: `2.5px solid ${laneCol}`,
                boxShadow: '0 10px 26px rgba(15,23,42,0.09)',
                padding: '18px 20px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                opacity: pop,
                transform: `scale(${0.82 + 0.18 * pop})`,
              }}
            >
              <div style={{ fontSize: 25, fontWeight: 900, color: '#0F172A' }}>
                {st.label}
              </div>
              <div
                style={{
                  fontSize: 20,
                  fontWeight: 600,
                  color: '#64748B',
                  marginTop: 6,
                }}
              >
                {st.sub}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
