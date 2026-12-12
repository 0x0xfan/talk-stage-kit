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
  title: '永远别只靠一条单线路赚钱：过载时必须有冗余保险接管',
  sourceLabel: '核心营收源头',
  mainLineTitle: '单一孤立通道（风控/封号过载熔断）',
  backupLineTitle: '多节点冗余通道（毫秒级自动吸合续流）',
  loadLabel: '系统持续稳定出单',
  footerText: '单线依赖一断全灭 · 提前布好冗余通道，风控冲击也能稳如泰山',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function CircuitBreakerFuse(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const overloadP = interpolate(frame, [20, 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const isBlown = frame >= 56;

  const switchP = interpolate(frame, [62, 84], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const footP = spring({
    frame: Math.max(0, frame - 90),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const flowDash = (frame * 7) % 44;

  return (
    <AbsoluteFill style={{ background: '#071411', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 45%, #0D2922 0%, #06100D 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Subtle PCB traces background */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.12,
            backgroundImage:
              'linear-gradient(#34D399 1px, transparent 1px), linear-gradient(90deg, #34D399 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 56,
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

        {/* Circuit SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Main Top Line (splits into broken gap at x=960) */}
          <path d="M 380 540 L 490 540 L 560 365 L 885 365" fill="none" stroke={isBlown ? '#EF4444' : '#FACC15'} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 1035 365 L 1360 365 L 1430 540 L 1540 540" fill="none" stroke={isBlown ? '#334155' : '#FACC15'} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />

          {/* Intact vs Blown Fuse wire */}
          {!isBlown ? (
            <path
              d="M 885 365 Q 960 335 1035 365"
              fill="none"
              stroke={overloadP > 0.5 ? '#EF4444' : '#FDE047'}
              strokeWidth={8 + overloadP * 4}
            />
          ) : (
            <g>
              <line x1="885" y1="365" x2="932" y2="335" stroke="#EF4444" strokeWidth="8" strokeLinecap="round" />
              <line x1="1035" y1="365" x2="988" y2="395" stroke="#EF4444" strokeWidth="8" strokeLinecap="round" />
              <circle cx="960" cy="365" r="36" fill="rgba(239, 68, 68, 0.25)" stroke="#EF4444" strokeWidth="4" strokeDasharray="8 6" />
            </g>
          )}

          {/* Backup Bottom Line */}
          <path d="M 380 540 L 490 540 L 560 725 L 885 725" fill="none" stroke={switchP > 0.4 ? '#10B981' : '#334155'} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 1035 725 L 1360 725 L 1430 540 L 1540 540" fill="none" stroke={switchP > 0.8 ? '#10B981' : '#334155'} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />

          {/* Moving Breaker Knife Switch [885..1035, y=725] */}
          <line
            x1="885"
            y1="725"
            x2={1035}
            y2={interpolate(switchP, [0, 1], [645, 725])}
            stroke={switchP > 0.8 ? '#34D399' : '#94A3B8'}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <circle cx="885" cy="725" r="12" fill="#E2E8F0" />
          <circle cx="1035" cy="725" r="12" fill={switchP > 0.8 ? '#34D399' : '#64748B'} />

          {/* Green current pulses once switched */}
          {switchP > 0.8 && (
            <path
              d="M 380 540 L 490 540 L 560 725 L 1360 725 L 1430 540 L 1540 540"
              fill="none"
              stroke="#6EE7B7"
              strokeWidth="6"
              strokeDasharray="20 24"
              strokeDashoffset={-flowDash}
            />
          )}
        </svg>

        {/* Source Block (Left) */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 430,
            width: 270,
            height: 220,
            borderRadius: 24,
            background: '#0F172A',
            border: '3px solid #38BDF8',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: 22,
            boxSizing: 'border-box',
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 800, color: '#7DD3FC', marginBottom: 10 }}>POWER SOURCE</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.3 }}>
            {cfg.sourceLabel}
          </div>
        </div>

        {/* Load Block (Right) */}
        <div
          style={{
            position: 'absolute',
            right: 110,
            top: 430,
            width: 270,
            height: 220,
            borderRadius: 24,
            background: switchP > 0.8 ? 'linear-gradient(155deg, #064E3B, #022C22)' : '#0F172A',
            border: `3px solid ${switchP > 0.8 ? '#34D399' : '#FACC15'}`,
            boxShadow: switchP > 0.8 ? '0 0 46px rgba(16, 185, 129, 0.36)' : 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: 22,
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 21,
              fontWeight: 900,
              color: switchP > 0.8 ? '#34D399' : '#FACC15',
              marginBottom: 10,
            }}
          >
            {switchP > 0.8 ? 'ONLINE · 续电成功' : isBlown ? '瞬时切路中...' : 'RUNNING'}
          </div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.3 }}>
            {cfg.loadLabel}
          </div>
        </div>

        {/* Top Main Fuse Label */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 230,
            transform: 'translateX(-50%)',
            padding: '14px 32px',
            borderRadius: 14,
            background: isBlown ? 'rgba(220, 38, 38, 0.24)' : 'rgba(30, 41, 59, 0.88)',
            border: `2px solid ${isBlown ? '#EF4444' : '#FACC15'}`,
            fontSize: 28,
            fontWeight: 900,
            color: isBlown ? '#FCA5A5' : '#FEF08A',
            whiteSpace: 'nowrap',
          }}
        >
          {isBlown ? '✕ 主路过载熔断：幸好未烧毁底层资产' : cfg.mainLineTitle}
        </div>

        {/* Bottom Backup Switch Label */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 785,
            transform: 'translateX(-50%)',
            padding: '14px 32px',
            borderRadius: 14,
            background: switchP > 0.8 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(30, 41, 59, 0.85)',
            border: `2px solid ${switchP > 0.8 ? '#34D399' : '#475569'}`,
            fontSize: 28,
            fontWeight: 900,
            color: switchP > 0.8 ? '#ECFDF5' : '#CBD5E1',
            whiteSpace: 'nowrap',
          }}
        >
          {switchP > 0.8 ? '✓ 冗余备份已合闸：0.2 秒无缝续流' : cfg.backupLineTitle}
        </div>

        {/* Bottom Verdict */}
        <div
          style={{
            position: 'absolute',
            left: 220,
            right: 220,
            bottom: 52,
            padding: '18px 40px',
            borderRadius: 16,
            background: 'rgba(15, 23, 42, 0.9)',
            border: '2px solid rgba(52, 211, 153, 0.5)',
            textAlign: 'center',
            fontSize: 28,
            fontWeight: 900,
            color: '#D1FAE5',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 16}px)`,
          }}
        >
          {cfg.footerText}
        </div>
      </div>
    </AbsoluteFill>
  );
}
