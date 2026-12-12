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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '高手做生意，都是先把臃肿低效的环节狠狠压扁',
  rawTags: ['冗长沟通', '重复手填', '低价值杂活', '无效等待'],
  pureTitle: '高纯度核心交付：一步直达结果',
  pureSub: '冗余耗时压掉 88% · 单客净利反向拉满',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function HydraulicPressCompress(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  // Downstroke [22..64], slight lift [70..92]
  const pressDown = interpolate(frame, [22, 64], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const liftUp = interpolate(frame, [70, 92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const blockH = interpolate(pressDown, [0, 1], [370, 130]);
  const headBottomY = interpolate(pressDown, [0, 1], [390, 680]) - liftUp * 110;
  const gaugeDeg = interpolate(pressDown, [0, 1], [-115, 70]) - liftUp * 80;
  const tons = Math.round(interpolate(pressDown, [0, 1], [0, 1200]) * (1 - liftUp * 0.65));

  const isPure = frame >= 64;

  const badgeP = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  return (
    <AbsoluteFill style={{ background: '#0E131B', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 45%, #1F2937 0%, #090D14 100%)',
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

        {/* Left Hydraulic Gauge */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            top: 340,
            width: 280,
            padding: '32px 26px',
            borderRadius: 24,
            background: '#0F172A',
            border: '2.5px solid #334155',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 800, color: '#94A3B8' }}>液压提纯压强</div>
          <svg width="180" height="110" viewBox="0 0 180 110">
            <path d="M 20 95 A 70 70 0 0 1 160 95" fill="none" stroke="#334155" strokeWidth="14" strokeLinecap="round" />
            <path d="M 115 30 A 70 70 0 0 1 160 95" fill="none" stroke="#EF4444" strokeWidth="14" strokeLinecap="round" />
            <g transform={`translate(90, 95) rotate(${gaugeDeg})`}>
              <line x1="0" y1="0" x2="0" y2="-56" stroke="#FACC15" strokeWidth="6" strokeLinecap="round" />
            </g>
            <circle cx="90" cy="95" r="10" fill="#F8FAFC" />
          </svg>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 42,
              fontWeight: 900,
              color: pressDown > 0.7 ? '#F87171' : '#FACC15',
            }}
          >
            {tons} T
          </div>
        </div>

        {/* Center Steel Press Frame */}
        <div
          style={{
            position: 'absolute',
            left: 500,
            top: 170,
            width: 920,
            height: 750,
          }}
        >
          {/* Steel pillars */}
          <div style={{ position: 'absolute', left: 30, top: 0, width: 42, height: 690, background: '#475569', borderRadius: 8 }} />
          <div style={{ position: 'absolute', right: 30, top: 0, width: 42, height: 690, background: '#475569', borderRadius: 8 }} />
          {/* Top Beam */}
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 52, background: '#334155', borderRadius: 12, border: '2px solid #64748B' }} />
          {/* Bottom Heavy Anvil Bed */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 110,
              background: '#1E293B',
              borderRadius: 14,
              borderTop: '8px solid #64748B',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 24,
              fontWeight: 900,
              color: '#94A3B8',
              letterSpacing: '0.16em',
            }}
          >
            HYDRAULIC ANVIL · 降维锻造台
          </div>

          {/* Moving Hydraulic Piston + Hazard Plate */}
          <div
            style={{
              position: 'absolute',
              left: 400,
              top: 50,
              width: 120,
              height: Math.max(40, headBottomY - 170 - 50 - 54),
              background: 'linear-gradient(90deg, #94A3B8, #E2E8F0, #64748B)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 110,
              right: 110,
              top: headBottomY - 170 - 56,
              height: 56,
              borderRadius: 10,
              background:
                'repeating-linear-gradient(-45deg, #FACC15 0px, #FACC15 24px, #1E293B 24px, #1E293B 48px)',
              border: '3px solid #FDE047',
              boxShadow: '0 14px 32px rgba(0,0,0,0.45)',
              zIndex: 5,
            }}
          />

          {/* Workpiece sitting on Anvil (top of anvil = 750 - 110 = 640) */}
          <div
            style={{
              position: 'absolute',
              left: 128,
              right: 128,
              bottom: 110,
              height: blockH,
              borderRadius: isPure ? 20 : 14,
              background: isPure
                ? 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)'
                : 'linear-gradient(180deg, #475569 0%, #334155 100%)',
              border: isPure ? '4px solid #FEF08A' : '3px solid #64748B',
              boxShadow: isPure ? '0 0 56px rgba(245, 158, 11, 0.55)' : 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 36px',
              boxSizing: 'border-box',
              overflow: 'hidden',
            }}
          >
            {!isPure ? (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 18,
                  justifyContent: 'center',
                  opacity: 1 - pressDown * 0.7,
                }}
              >
                {cfg.rawTags.map((tg, ti) => (
                  <span
                    key={ti}
                    style={{
                      padding: '12px 24px',
                      borderRadius: 10,
                      background: 'rgba(15, 23, 42, 0.65)',
                      color: '#CBD5E1',
                      fontSize: 28,
                      fontWeight: 800,
                    }}
                  >
                    {tg}
                  </span>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 38, fontWeight: 900, color: '#111827' }}>
                  ★ {cfg.pureTitle}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Summary Badge after compression */}
        <div
          style={{
            position: 'absolute',
            right: 90,
            top: 390,
            width: 360,
            padding: '34px 30px',
            borderRadius: 24,
            background: 'rgba(245, 158, 11, 0.14)',
            border: '2.5px solid #FBBF24',
            opacity: badgeP,
            transform: `translateX(${(1 - badgeP) * 24}px)`,
          }}
        >
          <div style={{ fontSize: 24, fontWeight: 900, color: '#FDE047', marginBottom: 14 }}>
            压榨提纯结果
          </div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#FEFCE8', lineHeight: 1.45 }}>
            {cfg.pureSub}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
