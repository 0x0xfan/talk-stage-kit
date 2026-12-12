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
  durationInFrames: 126,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '层层剥掉中间商加价，真实成本到底有多低？',
  step1: { label: '官网前台零售价', price: '¥199' },
  step2: { label: '二级代理批发价', price: '¥68' },
  finalStep: {
    label: '跳过中间商 · 官方 API 真实直采底价',
    price: '¥14.20',
    badge: '成本直降 92.8%',
  },
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function StrikethroughPriceDrop(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const p1Pop = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 14, stiffness: 175 } });
  const s1Draw = interpolate(frame, [20, 34], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });

  const p2Pop = spring({ frame: Math.max(0, frame - 32), fps, config: { damping: 14, stiffness: 175 } });
  const s2Draw = interpolate(frame, [44, 58], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });

  const finalPop = spring({ frame: Math.max(0, frame - 60), fps, config: { damping: 12, stiffness: 195 } });
  const badgePop = spring({ frame: Math.max(0, frame - 72), fps, config: { damping: 13, stiffness: 190 } });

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
            top: 76,
            left: 110,
            right: 110,
            textAlign: 'center',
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

        {/* Top row: 2 crossed-out anchor prices */}
        <div
          style={{
            position: 'absolute',
            left: 220,
            right: 220,
            top: 210,
            display: 'flex',
            justifyContent: 'space-around',
            alignItems: 'center',
          }}
        >
          {[
            { data: cfg.step1, pop: p1Pop, strike: s1Draw },
            { data: cfg.step2, pop: p2Pop, strike: s2Draw },
          ].map((item, idx) => (
            <div
              key={`st-${idx}`}
              style={{
                width: 580,
                height: 220,
                borderRadius: 24,
                background: '#FFFFFF',
                border: '1.5px solid #DCE3EE',
                boxShadow: '0 10px 28px rgba(15,23,42,0.05)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: item.pop * (1 - item.strike * 0.35),
                transform: `scale(${(0.86 + 0.14 * item.pop) * (1 - item.strike * 0.05)})`,
              }}
            >
              <div style={{ fontSize: 25, fontWeight: 800, color: '#64748B' }}>
                {item.data.label}
              </div>
              <div
                style={{
                  position: 'relative',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 88,
                  fontWeight: 900,
                  color: item.strike > 0.3 ? '#94A3B8' : '#0F172A',
                  marginTop: 8,
                  lineHeight: 1,
                }}
              >
                {item.data.price}
                <div
                  style={{
                    position: 'absolute',
                    left: '-8%',
                    top: '48%',
                    height: 10,
                    width: `${item.strike * 116}%`,
                    background: '#EF4444',
                    borderRadius: 5,
                    transform: 'rotate(-8deg)',
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Bottom massive true bottom price reveal */}
        <div
          style={{
            position: 'absolute',
            left: 220,
            right: 220,
            top: 492,
            height: 450,
            borderRadius: 34,
            background: 'linear-gradient(155deg, #0F172A 0%, #1E293B 100%)',
            border: '4px solid #F59E0B',
            boxShadow: '0 30px 72px rgba(15, 23, 42, 0.25)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: finalPop,
            transform: `translateY(${(1 - finalPop) * 32}px) scale(${0.86 + 0.14 * finalPop})`,
          }}
        >
          <div style={{ fontSize: 30, fontWeight: 800, color: '#CBD5E1' }}>
            {cfg.finalStep.label}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 36, marginTop: 20 }}>
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 184,
                fontWeight: 900,
                color: '#FACC15',
                lineHeight: 1,
                letterSpacing: '-0.03em',
                textShadow: '0 10px 36px rgba(250, 204, 21, 0.3)',
              }}
            >
              {cfg.finalStep.price}
            </div>

            <div
              style={{
                padding: '14px 32px',
                borderRadius: 999,
                background: '#D9481E',
                color: '#FFFFFF',
                fontSize: 30,
                fontWeight: 900,
                boxShadow: '0 10px 28px rgba(217, 72, 30, 0.45)',
                opacity: badgePop,
                transform: `rotate(-4deg) scale(${badgePop})`,
              }}
            >
              {cfg.finalStep.badge}
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
