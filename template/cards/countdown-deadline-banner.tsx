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
  durationInFrames: 120,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  eyebrow: 'WINDOW ALERT · 红利窗口期监测',
  title: '每一波信息差窗口，都在按天快速收窄',
  barLabel: '当前赛道红利剩余空间',
  startPct: 86,
  endPct: 24,
  earlyTitle: '窗口早期入局',
  earlyMetric: '64%',
  earlyNote: '同行少 · 客单稳 · 自然流量好拿',
  lateTitle: '红海晚期跟风',
  lateMetric: '12%',
  lateNote: '全员打价格战 · 辛苦一天赚吆喝',
  bottomCallout: '趁多数人还没搭起自动化，先把标准品链路跑通',
  background: '#090D16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function CountdownDeadlineBanner(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const cardPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  // Window shrinks from startPct -> endPct across f20..70
  const shrinkP = interpolate(frame, [20, 70], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const curPct = Math.round(cfg.startPct - (cfg.startPct - cfg.endPct) * shrinkP);
  const isCritical = curPct <= 40;

  const cmpPop = spring({
    frame: Math.max(0, frame - 36),
    fps,
    config: { damping: 15, stiffness: 170 },
  });

  const footPop = spring({
    frame: Math.max(0, frame - 70),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const barColor = isCritical ? '#F97316' : '#10B981';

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
            'radial-gradient(ellipse 80% 70% at 50% 45%, #261B16 0%, #090D16 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Main Window Alert Container */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            top: 106,
            width: 1600,
            height: 868,
            borderRadius: 30,
            background: '#0F172A',
            border: '2px solid rgba(245, 158, 11, 0.5)',
            boxShadow: '0 30px 76px rgba(0, 0, 0, 0.6)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: cardPop,
            transform: `scale(${0.9 + 0.1 * cardPop})`,
          }}
        >
          {/* Top hazard stripe accent */}
          <div
            style={{
              height: 16,
              backgroundImage:
                'repeating-linear-gradient(-45deg, #F59E0B 0px, #F59E0B 24px, #111827 24px, #111827 48px)',
            }}
          />

          <div
            style={{
              padding: '40px 64px 48px',
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <span
                style={{
                  padding: '6px 20px',
                  borderRadius: 999,
                  background: 'rgba(245, 158, 11, 0.18)',
                  border: '1px solid rgba(245, 158, 11, 0.5)',
                  color: '#FBBF24',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 21,
                  fontWeight: 900,
                  letterSpacing: '0.06em',
                }}
              >
                {cfg.eyebrow}
              </span>
              <div
                style={{
                  fontSize: 56,
                  fontWeight: 900,
                  color: '#F8FAFC',
                  marginTop: 18,
                  letterSpacing: '-0.02em',
                }}
              >
                {cfg.title}
              </div>
            </div>

            {/* Shrinking Window Bar */}
            <div
              style={{
                padding: '30px 36px',
                borderRadius: 22,
                background: 'rgba(30, 41, 59, 0.68)',
                border: '1.5px solid rgba(148, 163, 184, 0.2)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  marginBottom: 18,
                }}
              >
                <span style={{ fontSize: 27, fontWeight: 800, color: '#E2E8F0' }}>
                  {cfg.barLabel}
                </span>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 52,
                    fontWeight: 900,
                    color: barColor,
                  }}
                >
                  剩余 {curPct}%
                </span>
              </div>

              <div
                style={{
                  height: 36,
                  borderRadius: 18,
                  background: 'rgba(15, 23, 42, 0.9)',
                  overflow: 'hidden',
                  border: '1px solid rgba(148,163,184,0.2)',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${curPct}%`,
                    borderRadius: 18,
                    background: isCritical
                      ? 'linear-gradient(90deg, #DC2626 0%, #F97316 100%)'
                      : 'linear-gradient(90deg, #059669 0%, #34D399 100%)',
                    boxShadow: `0 0 22px ${barColor}66`,
                  }}
                />
              </div>
            </div>

            {/* Early vs Late comparison */}
            <div
              style={{
                display: 'flex',
                gap: 32,
                opacity: cmpPop,
                transform: `translateY(${(1 - cmpPop) * 18}px)`,
              }}
            >
              <div
                style={{
                  flex: 1,
                  padding: '28px 34px',
                  borderRadius: 22,
                  background: 'rgba(16, 185, 129, 0.14)',
                  border: '2px solid rgba(52, 211, 153, 0.55)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: 30, fontWeight: 900, color: '#6EE7B7' }}>
                    {cfg.earlyTitle}
                  </div>
                  <div style={{ fontSize: 21, fontWeight: 700, color: '#CBD5E1', marginTop: 8 }}>
                    {cfg.earlyNote}
                  </div>
                </div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 72,
                    fontWeight: 900,
                    color: '#34D399',
                  }}
                >
                  {cfg.earlyMetric}
                </div>
              </div>

              <div
                style={{
                  flex: 1,
                  padding: '28px 34px',
                  borderRadius: 22,
                  background: 'rgba(239, 68, 68, 0.12)',
                  border: '1.5px solid rgba(248, 113, 113, 0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: 30, fontWeight: 900, color: '#FCA5A5' }}>
                    {cfg.lateTitle}
                  </div>
                  <div style={{ fontSize: 21, fontWeight: 700, color: '#94A3B8', marginTop: 8 }}>
                    {cfg.lateNote}
                  </div>
                </div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 72,
                    fontWeight: 900,
                    color: '#F87171',
                  }}
                >
                  {cfg.lateMetric}
                </div>
              </div>
            </div>

            {/* Bottom action callout */}
            <div
              style={{
                height: 78,
                borderRadius: 18,
                background: '#F59E0B',
                color: '#090D16',
                fontSize: 30,
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 12px 32px rgba(245, 158, 11, 0.35)',
                opacity: footPop,
                transform: `scale(${0.9 + 0.1 * footPop})`,
              }}
            >
              ⚡ {cfg.bottomCallout}
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
