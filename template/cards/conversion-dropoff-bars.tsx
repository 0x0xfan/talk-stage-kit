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

export type DropoffStage = {
  label: string;
  countText: string;
  visualPct: number; // 0.1..1 compressed visual scale
  stepConv?: string; // conversion from prev
  alert?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_STAGES: DropoffStage[] = [
  { label: '首页曝光', countText: '10,000', visualPct: 1.0 },
  { label: '点击进店', countText: '1,800', visualPct: 0.66, stepConv: '18.0%' },
  { label: '私聊咨询', countText: '180', visualPct: 0.3, stepConv: '暴跌 -90%', alert: true },
  { label: '拍下付款', countText: '54', visualPct: 0.2, stepConv: '30.0%' },
  { label: '二次复购', countText: '28', visualPct: 0.14, stepConv: '51.8%' },
];

export const CONFIG = {
  title: '一万次曝光只成 54 单，流量卡死在哪一步？',
  stages: DEFAULT_STAGES,
  alertHeadline: '核心断崖：进店后 90% 直接划走',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function ConversionDropoffBars(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const stages = (cfg.stages.length >= 4 ? cfg.stages : DEFAULT_STAGES).slice(0, 5);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const alertPop = spring({
    frame: Math.max(0, frame - 74),
    fps,
    config: { damping: 13, stiffness: 190 },
  });

  const chartL = 160;
  const chartR = 1760;
  const chartB = 870;
  const maxH = 540;
  const colW = (chartR - chartL) / stages.length;
  const barW = 190;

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
            'radial-gradient(ellipse 85% 75% at 50% 45%, #162238 0%, #0B1120 78%)',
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

        {/* Baseline */}
        <div
          style={{
            position: 'absolute',
            left: chartL - 20,
            right: 1920 - chartR - 20,
            top: chartB,
            height: 3,
            background: 'rgba(148, 163, 184, 0.35)',
          }}
        />

        {/* Dropoff SVG connectors */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {stages.slice(0, -1).map((st, idx) => {
            const next = stages[idx + 1];
            const x1 = chartL + idx * colW + colW / 2 + barW / 2;
            const y1 = chartB - st.visualPct * maxH;
            const x2 = chartL + (idx + 1) * colW + colW / 2 - barW / 2;
            const y2 = chartB - next.visualPct * maxH;
            const draw = interpolate(frame, [26 + idx * 12, 46 + idx * 12], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const isAlert = Boolean(next.alert);
            return (
              <path
                key={`cd-l-${idx}`}
                d={`M ${x1} ${y1 + 20} C ${(x1 + x2) / 2} ${y1 + 20}, ${(x1 + x2) / 2} ${y2 + 20}, ${x2} ${y2 + 20}`}
                fill="none"
                stroke={isAlert ? '#EF4444' : 'rgba(148,163,184,0.45)'}
                strokeWidth={isAlert ? 5 : 3}
                strokeDasharray="10 6"
                opacity={draw}
              />
            );
          })}
        </svg>

        {stages.map((st, idx) => {
          const cx = chartL + idx * colW + colW / 2;
          const grow = interpolate(frame, [12 + idx * 11, 40 + idx * 11], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });
          const h = st.visualPct * maxH * grow;
          const isAlert = Boolean(st.alert);

          const convPop = spring({
            frame: Math.max(0, frame - (30 + idx * 11)),
            fps,
            config: { damping: 14, stiffness: 185 },
          });

          return (
            <React.Fragment key={`cd-b-${idx}`}>
              {/* Step conversion pill between previous bar and current */}
              {idx > 0 && st.stepConv && (
                <div
                  style={{
                    position: 'absolute',
                    left: cx - colW / 2 - 84,
                    top: isAlert ? 470 : 340 + idx * 50,
                    width: 168,
                    textAlign: 'center',
                    padding: '6px 10px',
                    borderRadius: 999,
                    background: isAlert ? '#DC2626' : 'rgba(30, 41, 59, 0.95)',
                    border: isAlert
                      ? '2px solid #FCA5A5'
                      : '1px solid rgba(148,163,184,0.35)',
                    color: isAlert ? '#FFFFFF' : '#94A3B8',
                    fontFamily: cfg.monoFontFamily,
                    fontSize: isAlert ? 22 : 20,
                    fontWeight: 900,
                    boxShadow: isAlert ? '0 8px 24px rgba(220,38,38,0.45)' : 'none',
                    opacity: convPop,
                    transform: `scale(${0.8 + 0.2 * convPop})`,
                  }}
                >
                  {st.stepConv}
                </div>
              )}

              {/* Column bar */}
              <div
                style={{
                  position: 'absolute',
                  left: cx - barW / 2,
                  top: chartB - h,
                  width: barW,
                  height: h,
                  borderTopLeftRadius: 16,
                  borderTopRightRadius: 16,
                  background: isAlert
                    ? 'linear-gradient(180deg, #FB7185 0%, #DC2626 100%)'
                    : 'linear-gradient(180deg, #38BDF8 0%, #1D4ED8 100%)',
                  border: isAlert
                    ? '2.5px solid #FCA5A5'
                    : '1.5px solid rgba(255,255,255,0.18)',
                  boxShadow: isAlert
                    ? '0 0 34px rgba(239,68,68,0.35)'
                    : '0 8px 22px rgba(0,0,0,0.3)',
                }}
              />

              {/* Top numeric value */}
              <div
                style={{
                  position: 'absolute',
                  left: cx - 120,
                  top: chartB - h - 56,
                  width: 240,
                  textAlign: 'center',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 38,
                  fontWeight: 900,
                  color: isAlert ? '#FDA4AF' : '#F8FAFC',
                  opacity: grow,
                }}
              >
                {st.countText}
              </div>

              {/* Footer stage label */}
              <div
                style={{
                  position: 'absolute',
                  left: cx - 120,
                  top: chartB + 26,
                  width: 240,
                  textAlign: 'center',
                  fontSize: 28,
                  fontWeight: isAlert ? 900 : 700,
                  color: isAlert ? '#FCA5A5' : '#CBD5E1',
                }}
              >
                {st.label}
              </div>
            </React.Fragment>
          );
        })}

        {/* Red dropoff alert callout banner */}
        <div
          style={{
            position: 'absolute',
            right: 130,
            top: 235,
            padding: '18px 30px',
            borderRadius: 18,
            background: 'rgba(220, 38, 38, 0.18)',
            border: '2px solid #EF4444',
            color: '#FECACA',
            fontSize: 27,
            fontWeight: 900,
            boxShadow: '0 14px 36px rgba(220,38,38,0.28)',
            opacity: alertPop,
            transform: `translateY(${(1 - alertPop) * 16}px) scale(${0.92 + 0.08 * alertPop})`,
          }}
        >
          ⚠ {cfg.alertHeadline}
        </div>
      </div>
    </AbsoluteFill>
  );
}
