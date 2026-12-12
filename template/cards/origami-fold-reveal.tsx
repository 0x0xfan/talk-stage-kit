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

export type OrigamiPanel = {
  tag: string;
  title: string;
  metric: string;
  note: string;
  accent: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_PANELS: OrigamiPanel[] = [
  {
    tag: '第 1 折 · 流量端',
    title: '高频低门槛破冰',
    metric: '¥19.9',
    note: '用刚需小单吃进搜索自然流，获客零广告费',
    accent: '#38BDF8',
  },
  {
    tag: '第 2 折 · 交付端',
    title: 'API 秒级自动履约',
    metric: '1.8 秒',
    note: '不囤货、不雇客服，系统 24h 自动发码回执',
    accent: '#A78BFA',
  },
  {
    tag: '第 3 折 · 利润端',
    title: '高客单复购落袋',
    metric: '+¥138',
    note: '老客自然转化年卡与企业包，净利率稳在 62%',
    accent: '#10B981',
  },
];

export const CONFIG = {
  title: '摊开这张商业三折页，整条利润链路就通了',
  panels: DEFAULT_PANELS,
  background: '#090E19',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function OrigamiFoldReveal(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const panels = (cfg.panels.length >= 3 ? cfg.panels : DEFAULT_PANELS).slice(0, 3);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const centerPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 155 },
  });

  // Left wing unfolds f20..52, Right wing unfolds f34..66
  const leftUnfold = interpolate(frame, [20, 52], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const rightUnfold = interpolate(frame, [34, 66], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const lockPhase = interpolate(frame, [68, 86], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const leftAngle = interpolate(leftUnfold, [0, 1], [88, 0]);
  const rightAngle = interpolate(rightUnfold, [0, 1], [-88, 0]);

  const panelW = 540;
  const panelH = 660;
  const centerX = (1920 - panelW) / 2;
  const panelY = 230;

  const renderPanelContent = (p: OrigamiPanel, isRightHero: boolean) => (
    <div
      style={{
        height: '100%',
        padding: '44px 40px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div>
        <span
          style={{
            display: 'inline-block',
            padding: '6px 18px',
            borderRadius: 999,
            background: `${p.accent}22`,
            border: `1px solid ${p.accent}66`,
            color: p.accent,
            fontSize: 21,
            fontWeight: 900,
          }}
        >
          {p.tag}
        </span>
        <div
          style={{
            fontSize: 42,
            fontWeight: 900,
            color: '#F8FAFC',
            marginTop: 22,
            lineHeight: 1.2,
          }}
        >
          {p.title}
        </div>
      </div>

      <div
        style={{
          fontFamily: cfg.monoFontFamily,
          fontSize: 82,
          fontWeight: 900,
          color: p.accent,
          lineHeight: 1,
        }}
      >
        {p.metric}
      </div>

      <div
        style={{
          borderTop: '1px solid rgba(148,163,184,0.18)',
          paddingTop: 22,
          fontSize: 24,
          fontWeight: 600,
          color: isRightHero ? '#E2E8F0' : '#CBD5E1',
          lineHeight: 1.5,
        }}
      >
        {p.note}
      </div>
    </div>
  );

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
            'radial-gradient(ellipse 85% 75% at 50% 45%, #16223A 0%, #090E19 78%)',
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
            textAlign: 'center',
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

        {/* 3D Origami Perspective Wrapper */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            perspective: 2200,
          }}
        >
          {/* Left folded wing */}
          <div
            style={{
              position: 'absolute',
              left: centerX - panelW,
              top: panelY,
              width: panelW,
              height: panelH,
              borderTopLeftRadius: 26,
              borderBottomLeftRadius: 26,
              background: 'linear-gradient(155deg, #162238 0%, #0F172A 100%)',
              border: '1.5px solid rgba(148,163,184,0.28)',
              borderRight: '2px solid rgba(255,255,255,0.12)',
              boxShadow: '0 26px 60px rgba(0,0,0,0.5)',
              transformOrigin: 'right center',
              transform: `rotateY(${leftAngle.toFixed(2)}deg)`,
              backfaceVisibility: 'hidden',
              opacity: centerPop * (leftUnfold > 0.02 ? 1 : 0),
              overflow: 'hidden',
            }}
          >
            {renderPanelContent(panels[0], false)}
            {/* Fold crease shadow */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: `rgba(0,0,0,${(1 - leftUnfold) * 0.65})`,
                pointerEvents: 'none',
              }}
            />
          </div>

          {/* Center anchor panel */}
          <div
            style={{
              position: 'absolute',
              left: centerX,
              top: panelY,
              width: panelW,
              height: panelH,
              background: 'linear-gradient(180deg, #1B2842 0%, #0F172A 100%)',
              borderTop: '1.5px solid rgba(148,163,184,0.32)',
              borderBottom: '1.5px solid rgba(148,163,184,0.32)',
              boxShadow: '0 30px 70px rgba(0,0,0,0.55)',
              opacity: centerPop,
              transform: `scale(${0.88 + 0.12 * centerPop})`,
              zIndex: 5,
            }}
          >
            {renderPanelContent(panels[1], false)}
          </div>

          {/* Right folded wing */}
          <div
            style={{
              position: 'absolute',
              left: centerX + panelW,
              top: panelY,
              width: panelW,
              height: panelH,
              borderTopRightRadius: 26,
              borderBottomRightRadius: 26,
              background: `linear-gradient(155deg, rgba(16,185,129,${0.12 + lockPhase * 0.16}) 0%, #0F172A 78%)`,
              border: `2px solid rgba(52, 211, 153, ${0.28 + lockPhase * 0.72})`,
              boxShadow: `0 26px 64px rgba(16,185,129,${0.08 + lockPhase * 0.2})`,
              transformOrigin: 'left center',
              transform: `rotateY(${rightAngle.toFixed(2)}deg)`,
              backfaceVisibility: 'hidden',
              opacity: centerPop * (rightUnfold > 0.02 ? 1 : 0),
              overflow: 'hidden',
            }}
          >
            {renderPanelContent(panels[2], true)}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: `rgba(0,0,0,${(1 - rightUnfold) * 0.65})`,
                pointerEvents: 'none',
              }}
            />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
