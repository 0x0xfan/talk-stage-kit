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
  title: '为什么 75% 的潜在观众，根本活不到你亮出底牌那一刻？',
  alertText: '前 3 秒黄金钩子失败 · 当场流失近半观众',
  conclusion: '无人在意你的铺垫：前 3 秒必须用反常识结论或利益落差强行留人',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function AudienceAttentionDrop(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const scanP = interpolate(frame, [20, 96], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const alertP = spring({
    frame: Math.max(0, frame - 42),
    fps,
    config: { damping: 16, stiffness: 175 },
  });

  const bottomP = spring({
    frame: Math.max(0, frame - 92),
    fps,
    config: { damping: 16, stiffness: 165 },
  });

  // 20 seats; last 15 drop out progressively during scan
  // Seats 0..4 stay active (25%), seats 5..10 drop at 0.55..0.85, seats 11..19 drop at 0.15..0.42
  const activeCount = Array.from({ length: 20 }).filter((_, i) => {
    if (i < 5) return true;
    const dropThreshold = i < 11 ? 0.52 + (10 - i) * 0.05 : 0.16 + (19 - i) * 0.03;
    return scanP < dropThreshold;
  }).length;

  const pctNow = Math.round((activeCount / 20) * 100);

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
          background: 'radial-gradient(ellipse at 50% 35%, #1A2438 0%, #090D14 100%)',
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

        {/* Top Row: 20 Viewer Silhouettes */}
        <div
          style={{
            position: 'absolute',
            left: 130,
            right: 130,
            top: 164,
            height: 210,
            borderRadius: 24,
            background: 'rgba(15, 23, 42, 0.8)',
            border: '2px solid rgba(148, 163, 184, 0.2)',
            padding: '26px 46px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 26, fontWeight: 900, color: '#CBD5E1' }}>
              实时在场观众席位监控（20 席样本）
            </span>
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 34,
                fontWeight: 900,
                color: pctNow <= 35 ? '#F87171' : '#34D399',
              }}
            >
              当前留存：{pctNow}%（{activeCount}/20 人）
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {Array.from({ length: 20 }).map((_, i) => {
              const stays = i < 5;
              const dropThreshold = stays
                ? 2
                : i < 11
                  ? 0.52 + (10 - i) * 0.05
                  : 0.16 + (19 - i) * 0.03;
              const dropAmt = stays
                ? 0
                : interpolate(scanP, [dropThreshold, dropThreshold + 0.12], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  });
              const col = dropAmt > 0.1 ? '#EF4444' : '#38BDF8';
              return (
                <div
                  key={i}
                  style={{
                    transform: `translateY(${dropAmt * 26}px) scale(${1 - dropAmt * 0.18})`,
                    opacity: 1 - dropAmt * 0.72,
                  }}
                >
                  <svg width="46" height="68" viewBox="0 0 38 54">
                    <circle cx="19" cy="11" r="7.5" fill={col} />
                    <path d="M 6 48 C 6 30, 10 23, 19 23 C 28 23, 32 30, 32 48 Z" fill={col} />
                  </svg>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Retention Cliff Chart */}
        <div
          style={{
            position: 'absolute',
            left: 130,
            right: 130,
            top: 412,
            height: 460,
            borderRadius: 24,
            background: 'rgba(15, 23, 42, 0.76)',
            border: '2px solid rgba(148, 163, 184, 0.2)',
          }}
        >
          <svg width="1660" height="460" viewBox="0 0 1660 460">
            {[100, 185, 270, 355].map((gy, gi) => (
              <line
                key={gi}
                x1="120"
                y1={gy}
                x2="1560"
                y2={gy}
                stroke="rgba(148, 163, 184, 0.15)"
                strokeWidth="2"
                strokeDasharray="8 8"
              />
            ))}

            {/* 3s danger zone vertical band */}
            <rect x="280" y="60" width="160" height="315" fill="rgba(239, 68, 68, 0.12)" rx="8" />

            {/* Retention Curve */}
            <path
              d="M 140 90 L 290 95 L 440 250 L 920 315 L 1540 340"
              fill="none"
              stroke="#F87171"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={1650}
              strokeDashoffset={(1 - scanP) * 1650}
            />

            {/* Key 3-second cliff dot */}
            <circle cx="440" cy="250" r="14" fill="#EF4444" stroke="#FEF2F2" strokeWidth="4" opacity={alertP} />

            {/* Time Labels */}
            {[
              { x: 140, lbl: '0s · 100%' },
              { x: 440, lbl: '3s · 跌至 55%' },
              { x: 920, lbl: '15s · 仅剩 35%' },
              { x: 1500, lbl: '60s · 留存 25%' },
            ].map((tk, ti) => (
              <text
                key={ti}
                x={tk.x}
                y="418"
                textAnchor={ti === 0 ? 'start' : ti === 3 ? 'end' : 'middle'}
                fill={ti === 1 ? '#FCA5A5' : '#94A3B8'}
                fontSize="24"
                fontWeight="900"
              >
                {tk.lbl}
              </text>
            ))}
          </svg>

          {/* Red Alert Callout beside 3s Cliff */}
          <div
            style={{
              position: 'absolute',
              left: 486,
              top: 102,
              padding: '18px 32px',
              borderRadius: 16,
              background: 'rgba(220, 38, 38, 0.22)',
              border: '2px solid #EF4444',
              color: '#FEE2E2',
              fontSize: 30,
              fontWeight: 900,
              opacity: alertP,
              transform: `translateY(${(1 - alertP) * 12}px)`,
            }}
          >
            ⚠ {cfg.alertText}
          </div>
        </div>

        {/* Bottom Conclusion */}
        <div
          style={{
            position: 'absolute',
            left: 190,
            right: 190,
            bottom: 54,
            padding: '20px 42px',
            borderRadius: 18,
            background: 'rgba(56, 189, 248, 0.14)',
            border: '2px solid #38BDF8',
            textAlign: 'center',
            fontSize: 30,
            fontWeight: 900,
            color: '#E0F2FE',
            opacity: bottomP,
            transform: `translateY(${(1 - bottomP) * 18}px)`,
          }}
        >
          {cfg.conclusion}
        </div>
      </div>
    </AbsoluteFill>
  );
}
