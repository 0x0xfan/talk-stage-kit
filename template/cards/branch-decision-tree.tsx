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

export const CONFIG = {
  title: '同一起点，两步拉开十倍差距',
  rootTitle: '获得精准需求流量',
  rootSub: '同等获客成本',
  winMid: '标准化自动交付',
  winEnd: '高频复购现金流',
  winBadge: '净利 3.8×',
  loseMid: '纯人工低价内卷',
  loseEnd: '利润归零停摆',
  accentWin: '#10B981',
  accentLose: '#EF4444',
  background: '#0C1220',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
};

export default function BranchDecisionTree(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const rootPop = spring({
    frame: Math.max(0, frame - (cfg.startFrame + 4)),
    fps,
    config: { damping: 16, stiffness: 165 },
  });

  const line1P = interpolate(frame, [16, 36], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const midPop = spring({
    frame: Math.max(0, frame - 32),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const line2P = interpolate(frame, [46, 68], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const endPop = spring({
    frame: Math.max(0, frame - 64),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const loseFade = interpolate(frame, [74, 92], [1, 0.32], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 12, stiffness: 200 },
  });

  const pathLen = 360;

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
          background: 'radial-gradient(ellipse 80% 70% at 30% 45%, #16213A 0%, #0C1220 75%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 110,
            right: 110,
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {/* Root -> WinMid */}
          <path
            d="M 480 540 C 590 540, 610 380, 730 380"
            fill="none"
            stroke={cfg.accentWin}
            strokeWidth={5}
            strokeDasharray={pathLen}
            strokeDashoffset={pathLen * (1 - line1P)}
            strokeLinecap="round"
          />
          {/* Root -> LoseMid */}
          <path
            d="M 480 540 C 590 540, 610 730, 730 730"
            fill="none"
            stroke={cfg.accentLose}
            strokeWidth={4}
            strokeDasharray={pathLen}
            strokeDashoffset={pathLen * (1 - line1P)}
            opacity={loseFade}
            strokeLinecap="round"
          />
          {/* WinMid -> WinEnd */}
          <path
            d="M 1110 380 C 1200 380, 1220 380, 1320 380"
            fill="none"
            stroke={cfg.accentWin}
            strokeWidth={6}
            strokeDasharray={pathLen}
            strokeDashoffset={pathLen * (1 - line2P)}
            strokeLinecap="round"
          />
          {/* LoseMid -> LoseEnd */}
          <path
            d="M 1110 730 C 1200 730, 1220 730, 1320 730"
            fill="none"
            stroke={cfg.accentLose}
            strokeWidth={4}
            strokeDasharray="12 10"
            opacity={line2P * loseFade}
            strokeLinecap="round"
          />
        </svg>

        {/* Root Node */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 455,
            width: 370,
            height: 170,
            borderRadius: 22,
            background: '#1E293B',
            border: '2px solid rgba(56, 189, 248, 0.55)',
            boxShadow: '0 18px 46px rgba(0, 0, 0, 0.45)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: '0 34px',
            boxSizing: 'border-box',
            opacity: rootPop,
            transform: `scale(${0.9 + 0.1 * rootPop})`,
          }}
        >
          <div style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC' }}>{cfg.rootTitle}</div>
          <div style={{ fontSize: 24, fontWeight: 600, color: '#38BDF8', marginTop: 10 }}>
            {cfg.rootSub}
          </div>
        </div>

        {/* Win Mid */}
        <div
          style={{
            position: 'absolute',
            left: 730,
            top: 310,
            width: 380,
            height: 140,
            borderRadius: 20,
            background: 'rgba(16, 185, 129, 0.14)',
            border: `2px solid ${cfg.accentWin}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 34,
            fontWeight: 800,
            color: '#ECFDF5',
            opacity: midPop,
            transform: `translateX(${(1 - midPop) * -20}px)`,
          }}
        >
          {cfg.winMid}
        </div>

        {/* Lose Mid */}
        <div
          style={{
            position: 'absolute',
            left: 730,
            top: 660,
            width: 380,
            height: 140,
            borderRadius: 20,
            background: 'rgba(239, 68, 68, 0.1)',
            border: `1.5px solid rgba(239, 68, 68, 0.5)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 32,
            fontWeight: 700,
            color: '#FCA5A5',
            opacity: midPop * loseFade,
            transform: `translateX(${(1 - midPop) * -20}px)`,
          }}
        >
          {cfg.loseMid}
        </div>

        {/* Win End */}
        <div
          style={{
            position: 'absolute',
            left: 1320,
            top: 292,
            width: 480,
            height: 176,
            borderRadius: 24,
            background: 'linear-gradient(135deg, #065F46 0%, #047857 100%)',
            border: '3px solid #34D399',
            boxShadow: '0 24px 60px rgba(16, 185, 129, 0.32)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: '0 38px',
            boxSizing: 'border-box',
            opacity: endPop,
            transform: `scale(${0.88 + 0.12 * endPop})`,
          }}
        >
          <div style={{ fontSize: 38, fontWeight: 900, color: '#FFFFFF' }}>{cfg.winEnd}</div>
          <div
            style={{
              marginTop: 12,
              display: 'inline-block',
              alignSelf: 'flex-start',
              background: '#FACC15',
              color: '#18181B',
              fontSize: 26,
              fontWeight: 900,
              padding: '4px 18px',
              borderRadius: 999,
              opacity: badgePop,
              transform: `scale(${0.75 + 0.25 * badgePop})`,
            }}
          >
            {cfg.winBadge}
          </div>
        </div>

        {/* Lose End */}
        <div
          style={{
            position: 'absolute',
            left: 1320,
            top: 660,
            width: 480,
            height: 140,
            borderRadius: 20,
            background: 'rgba(30, 41, 59, 0.65)',
            border: '1.5px solid rgba(239, 68, 68, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 36px',
            boxSizing: 'border-box',
            opacity: endPop * loseFade,
          }}
        >
          <span
            style={{
              fontSize: 32,
              fontWeight: 700,
              color: '#94A3B8',
              textDecoration: 'line-through',
            }}
          >
            {cfg.loseEnd}
          </span>
          <span style={{ fontSize: 36, fontWeight: 900, color: cfg.accentLose }}>✕</span>
        </div>
      </div>
    </AbsoluteFill>
  );
}
