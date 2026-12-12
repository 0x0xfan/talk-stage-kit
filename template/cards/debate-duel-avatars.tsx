import React from 'react';
import {
  AbsoluteFill,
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

export const CONFIG = {
  title: '两种截然不同的思维，直接决定了你能不能赚到钱',
  leftName: '跟风玩家 · 表层直觉',
  leftQuote: '“同行卖 39，那我就标 19 块 9，\n薄利多销肯定能抢光订单！”',
  leftTag: '越卖越亏',
  rightName: '操盘高手 · 算总账思维',
  rightQuote: '“把 19 块当筛选器，\n真正靠后端自动化复购连赚半年！”',
  rightTag: '稳拿复利',
  verdict: '决定胜负的从来不是首单低价，而是后端有没有留存结构',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
};

export default function DebateDuelAvatars(props?: Partial<typeof CONFIG>) {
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
    frame: Math.max(0, frame - 16),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  const rightP = spring({
    frame: Math.max(0, frame - 52),
    fps,
    config: { damping: 15, stiffness: 170 },
  });

  const refuteP = interpolate(frame, [66, 84], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const verdictP = spring({
    frame: Math.max(0, frame - 88),
    fps,
    config: { damping: 17, stiffness: 165 },
  });

  return (
    <AbsoluteFill style={{ background: '#0E121B', overflow: 'hidden' }}>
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
            'radial-gradient(circle at 22% 50%, rgba(239,68,68,0.12) 0%, transparent 45%), radial-gradient(circle at 78% 50%, rgba(16,185,129,0.14) 0%, transparent 45%), #0D111A',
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
            fontSize: 46,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Center VS divider */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 230,
            bottom: 240,
            width: 2,
            background: 'rgba(148, 163, 184, 0.2)',
            transform: 'translateX(-50%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 470,
            transform: 'translate(-50%, -50%)',
            width: 82,
            height: 82,
            borderRadius: '50%',
            background: '#1E293B',
            border: '3px solid #475569',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 28,
            fontWeight: 900,
            color: '#F8FAFC',
            zIndex: 4,
          }}
        >
          VS
        </div>

        {/* Left Actor & Speech Bubble */}
        <div
          style={{
            position: 'absolute',
            left: 115,
            top: 200,
            width: 760,
            opacity: leftP * (1 - refuteP * 0.32),
            transform: `translateX(${(1 - leftP) * -40}px)`,
          }}
        >
          {/* Speech Bubble */}
            <div
            style={{
              position: 'relative',
              padding: '38px 44px 82px',
              borderRadius: 28,
              background: 'rgba(30, 41, 59, 0.88)',
              border: '3px solid rgba(248, 113, 113, 0.55)',
              boxShadow: '0 22px 50px rgba(0,0,0,0.4)',
              marginBottom: 42,
            }}
          >
            <div
              style={{
                fontSize: 38,
                fontWeight: 800,
                color: '#F1F5F9',
                lineHeight: 1.48,
                whiteSpace: 'pre-line',
              }}
            >
              {cfg.leftQuote}
            </div>
            {/* Bubble tail */}
            <div
              style={{
                position: 'absolute',
                left: 84,
                bottom: -22,
                width: 34,
                height: 34,
                background: 'rgba(30, 41, 59, 0.96)',
                borderRight: '3px solid rgba(248, 113, 113, 0.55)',
                borderBottom: '3px solid rgba(248, 113, 113, 0.55)',
                transform: 'rotate(45deg)',
              }}
            />
            {/* Refute stamp */}
            <div
              style={{
                position: 'absolute',
                right: 32,
                bottom: 24,
                padding: '6px 18px',
                borderRadius: 10,
                background: '#DC2626',
                color: '#FFFFFF',
                fontSize: 24,
                fontWeight: 900,
                opacity: refuteP,
                transform: `scale(${0.8 + refuteP * 0.2})`,
              }}
            >
              ✕ {cfg.leftTag}
            </div>
          </div>

          {/* Left Avatar Row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 24, paddingLeft: 28 }}>
            <div
              style={{
                width: 112,
                height: 112,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #EF4444 0%, #991B1B 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '4px solid #FCA5A5',
                overflow: 'hidden',
              }}
            >
              <svg width="88" height="88" viewBox="0 0 100 100">
                <circle cx="50" cy="36" r="19" fill="#FEF2F2" />
                <path d="M 16 98 C 16 68, 28 58, 50 58 C 72 58, 84 68, 84 98 Z" fill="#FECACA" />
              </svg>
            </div>
            <div>
              <div style={{ fontSize: 32, fontWeight: 900, color: '#FCA5A5' }}>
                {cfg.leftName}
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#94A3B8', marginTop: 4 }}>
                只盯眼前一单毛利
              </div>
            </div>
          </div>
        </div>

        {/* Right Actor & Counter-Speech Bubble */}
        <div
          style={{
            position: 'absolute',
            right: 115,
            top: 200,
            width: 760,
            opacity: rightP,
            transform: `translateX(${(1 - rightP) * 40}px)`,
          }}
        >
          <div
            style={{
              position: 'relative',
              padding: '38px 44px 82px',
              borderRadius: 28,
              background: 'linear-gradient(145deg, rgba(6, 78, 59, 0.92) 0%, rgba(15, 23, 42, 0.96) 100%)',
              border: '3px solid #34D399',
              boxShadow: '0 24px 60px rgba(16, 185, 129, 0.25)',
              marginBottom: 42,
            }}
          >
            <div
              style={{
                fontSize: 38,
                fontWeight: 900,
                color: '#ECFDF5',
                lineHeight: 1.48,
                whiteSpace: 'pre-line',
              }}
            >
              {cfg.rightQuote}
            </div>
            <div
              style={{
                position: 'absolute',
                right: 84,
                bottom: -22,
                width: 34,
                height: 34,
                background: '#0F172A',
                borderRight: '3px solid #34D399',
                borderBottom: '3px solid #34D399',
                transform: 'rotate(45deg)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                right: 32,
                bottom: 24,
                padding: '6px 18px',
                borderRadius: 10,
                background: '#10B981',
                color: '#022C22',
                fontSize: 24,
                fontWeight: 900,
              }}
            >
              ✓ {cfg.rightTag}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 24,
              paddingRight: 28,
            }}
          >
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 32, fontWeight: 900, color: '#6EE7B7' }}>
                {cfg.rightName}
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#94A3B8', marginTop: 4 }}>
                布局高频复购全周期
              </div>
            </div>
            <div
              style={{
                width: 112,
                height: 112,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #10B981 0%, #047857 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '4px solid #A7F3D0',
                overflow: 'hidden',
              }}
            >
              <svg width="88" height="88" viewBox="0 0 100 100">
                <circle cx="50" cy="36" r="19" fill="#ECFDF5" />
                <path d="M 16 98 C 16 68, 28 58, 50 58 C 72 58, 84 68, 84 98 Z" fill="#A7F3D0" />
              </svg>
            </div>
          </div>
        </div>

        {/* Bottom Verdict Strip */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            right: 160,
            bottom: 72,
            padding: '24px 44px',
            borderRadius: 18,
            background: 'rgba(250, 204, 21, 0.14)',
            border: '2.5px solid #FACC15',
            textAlign: 'center',
            fontSize: 34,
            fontWeight: 900,
            color: '#FEFCE8',
            opacity: verdictP,
            transform: `translateY(${(1 - verdictP) * 20}px)`,
          }}
        >
          {cfg.verdict}
        </div>
      </div>
    </AbsoluteFill>
  );
}
