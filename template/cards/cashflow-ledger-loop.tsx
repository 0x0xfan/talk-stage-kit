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

export type CashOutflow = {
  label: string;
  amount: string;
  pct: string;
  color: string;
  isNet?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_OUTFLOWS: CashOutflow[] = [
  { label: '上游直采结算', amount: '¥3,800', pct: '38%', color: '#60A5FA' },
  { label: '平台技术与风控', amount: '¥1,400', pct: '14%', color: '#F472B6' },
  { label: '净现金流落袋', amount: '¥4,800', pct: '48%', color: '#34D399', isNet: true },
];

export const CONFIG = {
  title: '一万块流水进来，钱是怎么转成纯现金流的？',
  inflowTitle: '买家实付流水池',
  inflowAmount: '¥10,000',
  inflowSub: 'T+0 即时到账担保',
  hubLabel: '自动分账中枢',
  hubSub: '毫秒级拆账路由',
  outflows: DEFAULT_OUTFLOWS,
  loopBadge: '回流复投增长飞轮 · 账期仅 1.2 天',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function CashflowLedgerLoop(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const outflows = (cfg.outflows.length >= 3 ? cfg.outflows : DEFAULT_OUTFLOWS).slice(0, 3);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const leftPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  const hubPop = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 14, stiffness: 170 },
  });

  const inDraw = interpolate(frame, [16, 36], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const loopDraw = interpolate(frame, [74, 102], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const loopBadgePop = spring({
    frame: Math.max(0, frame - 86),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  const inCard = { x: 110, y: 365, w: 380, h: 240 };
  const hubCard = { x: 700, y: 375, w: 340, h: 220 };
  const outX = 1290;
  const outW = 520;
  const outYs = [225, 430, 635];
  const outH = 165;

  const pulsePos = (frame % 36) / 36;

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
            'radial-gradient(ellipse 85% 75% at 50% 45%, #122136 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 110,
            right: 110,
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

        {/* SVG pipes */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {/* Inflow pipe */}
          <line
            x1={inCard.x + inCard.w}
            y1={inCard.y + inCard.h / 2}
            x2={inCard.x + inCard.w + (hubCard.x - inCard.x - inCard.w) * inDraw}
            y2={hubCard.y + hubCard.h / 2}
            stroke="#38BDF8"
            strokeWidth={12}
            strokeLinecap="round"
          />

          {/* 3 Bezier outflow pipes */}
          {outflows.map((of, idx) => {
            const sx = hubCard.x + hubCard.w;
            const sy = hubCard.y + hubCard.h / 2;
            const ex = outX;
            const ey = outYs[idx] + outH / 2;
            const cx1 = sx + 125;
            const cx2 = ex - 125;
            const pathD = `M ${sx} ${sy} C ${cx1} ${sy}, ${cx2} ${ey}, ${ex} ${ey}`;
            const draw = interpolate(frame, [32 + idx * 10, 56 + idx * 10], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const len = 420;
            return (
              <path
                key={`cf-p-${idx}`}
                d={pathD}
                fill="none"
                stroke={of.color}
                strokeWidth={of.isNet ? 14 : 7}
                strokeLinecap="round"
                strokeDasharray={len}
                strokeDashoffset={len * (1 - draw)}
                opacity={of.isNet ? 1 : 0.72}
              />
            );
          })}

          {/* Bottom feedback return loop: Net Cashflow -> Inflow */}
          <path
            d={`M ${outX + outW / 2} ${outYs[2] + outH} L ${outX + outW / 2} 910 L ${inCard.x + inCard.w / 2} 910 L ${inCard.x + inCard.w / 2} ${inCard.y + inCard.h + 12}`}
            fill="none"
            stroke="#34D399"
            strokeWidth={5}
            strokeDasharray="14 10"
            opacity={loopDraw * 0.9}
          />
          {loopDraw > 0.85 && (
            <polygon
              points={`${inCard.x + inCard.w / 2},612 ${inCard.x + inCard.w / 2 - 12},636 ${inCard.x + inCard.w / 2 + 12},636`}
              fill="#34D399"
              opacity={loopDraw}
            />
          )}

          {/* Moving flow pulse on inflow pipe */}
          {inDraw > 0.95 && (
            <circle
              cx={inCard.x + inCard.w + (hubCard.x - inCard.x - inCard.w) * pulsePos}
              cy={inCard.y + inCard.h / 2}
              r={8}
              fill="#E0F2FE"
            />
          )}
        </svg>

        {/* Left inflow pool card */}
        <div
          style={{
            position: 'absolute',
            left: inCard.x,
            top: inCard.y,
            width: inCard.w,
            height: inCard.h,
            borderRadius: 24,
            background: 'linear-gradient(155deg, rgba(56,189,248,0.18) 0%, rgba(15,23,42,0.95) 75%)',
            border: '2px solid rgba(56, 189, 248, 0.55)',
            boxShadow: '0 18px 44px rgba(0,0,0,0.42)',
            padding: '30px 32px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: leftPop,
            transform: `translateX(${(1 - leftPop) * -24}px)`,
          }}
        >
          <div style={{ fontSize: 24, fontWeight: 800, color: '#7DD3FC' }}>
            {cfg.inflowTitle}
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 66,
              fontWeight: 900,
              color: '#F8FAFC',
              lineHeight: 1,
            }}
          >
            {cfg.inflowAmount}
          </div>
          <div style={{ fontSize: 21, fontWeight: 600, color: '#94A3B8' }}>
            {cfg.inflowSub}
          </div>
        </div>

        {/* Center ledger hub */}
        <div
          style={{
            position: 'absolute',
            left: hubCard.x,
            top: hubCard.y,
            width: hubCard.w,
            height: hubCard.h,
            borderRadius: 28,
            background: '#0F172A',
            border: '2.5px solid rgba(148, 163, 184, 0.4)',
            boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            boxSizing: 'border-box',
            opacity: hubPop,
            transform: `scale(${0.86 + 0.14 * hubPop})`,
          }}
        >
          <div
            style={{
              fontSize: 18,
              fontWeight: 900,
              padding: '5px 14px',
              borderRadius: 999,
              background: 'rgba(56,189,248,0.16)',
              color: '#38BDF8',
              marginBottom: 12,
            }}
          >
            AUTO SPLIT
          </div>
          <div style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC' }}>
            {cfg.hubLabel}
          </div>
          <div style={{ fontSize: 21, fontWeight: 600, color: '#94A3B8', marginTop: 8 }}>
            {cfg.hubSub}
          </div>
        </div>

        {/* 3 outflow cards */}
        {outflows.map((of, idx) => {
          const pop = spring({
            frame: Math.max(0, frame - (40 + idx * 10)),
            fps,
            config: { damping: 14, stiffness: 170 },
          });
          return (
            <div
              key={`cf-o-${idx}`}
              style={{
                position: 'absolute',
                left: outX,
                top: outYs[idx],
                width: outW,
                height: outH,
                borderRadius: 22,
                background: of.isNet
                  ? 'linear-gradient(145deg, rgba(16,185,129,0.22) 0%, rgba(15,23,42,0.96) 75%)'
                  : 'rgba(15, 23, 42, 0.9)',
                border: of.isNet
                  ? '2.5px solid #34D399'
                  : `1.5px solid ${of.color}55`,
                boxShadow: of.isNet
                  ? '0 18px 48px rgba(16,185,129,0.25)'
                  : '0 12px 30px rgba(0,0,0,0.35)',
                padding: '24px 32px',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: pop,
                transform: `translateX(${(1 - pop) * 28}px)`,
              }}
            >
              <div>
                <div style={{ fontSize: 28, fontWeight: 900, color: '#F8FAFC' }}>
                  {of.label}
                </div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 22,
                    fontWeight: 800,
                    color: of.color,
                    marginTop: 8,
                  }}
                >
                  占比 {of.pct}
                </div>
              </div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: of.isNet ? 56 : 44,
                  fontWeight: 900,
                  color: of.isNet ? '#34D399' : '#E2E8F0',
                }}
              >
                {of.amount}
              </div>
            </div>
          );
        })}

        {/* Bottom feedback loop badge */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 882,
            transform: `translateX(-50%) scale(${loopBadgePop})`,
            opacity: loopBadgePop,
            padding: '10px 28px',
            borderRadius: 999,
            background: '#059669',
            color: '#FFFFFF',
            fontSize: 23,
            fontWeight: 900,
            boxShadow: '0 8px 24px rgba(5,150,105,0.4)',
            whiteSpace: 'nowrap',
          }}
        >
          {cfg.loopBadge}
        </div>
      </div>
    </AbsoluteFill>
  );
}
