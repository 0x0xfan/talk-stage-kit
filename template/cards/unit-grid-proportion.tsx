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
  title: '100 家同类店铺里，真正赚钱的只有 18 家',
  highlightCount: 18,
  highlightLabel: '跑通自动复购（高毛利）',
  restLabel: '死磕首单低价内卷',
  verdict: '超过 80% 的账号，都卡在了只会引流不会做后端复利',
  accentColor: '#D9481E',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function UnitGridProportion(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const count = Math.max(0, Math.min(100, Math.round(cfg.highlightCount)));

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const gridPop = spring({
    frame: Math.max(0, frame - (cfg.startFrame + 4)),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const fillP = interpolate(frame, [18, 66], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const activeCells = fillP * count;
  const shownPct = Math.round(activeCells);

  const verdictPop = spring({
    frame: Math.max(0, frame - 62),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  const cellSize = 48;
  const cellGap = 14;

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
          background: 'radial-gradient(ellipse 85% 75% at 38% 50%, #162238 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 140,
            right: 140,
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* 10x10 Grid */}
        <div
          style={{
            position: 'absolute',
            left: 140,
            top: 230,
            width: cellSize * 10 + cellGap * 9,
            height: cellSize * 10 + cellGap * 9,
            display: 'grid',
            gridTemplateColumns: `repeat(10, ${cellSize}px)`,
            gap: cellGap,
            opacity: gridPop,
            transform: `scale(${0.92 + 0.08 * gridPop})`,
          }}
        >
          {Array.from({ length: 100 }).map((_, idx) => {
            const lit = Math.max(0, Math.min(1, activeCells - idx));
            const isLit = lit > 0.15;
            return (
              <div
                key={`ug-${idx}`}
                style={{
                  width: cellSize,
                  height: cellSize,
                  borderRadius: 10,
                  background: isLit
                    ? `linear-gradient(135deg, #FACC15 0%, ${cfg.accentColor} 100%)`
                    : 'rgba(148, 163, 184, 0.16)',
                  border: isLit
                    ? '2px solid #FEF08A'
                    : '1px solid rgba(148, 163, 184, 0.2)',
                  boxShadow: isLit ? '0 8px 20px rgba(217, 72, 30, 0.35)' : 'none',
                  transform: `scale(${1 + lit * 0.08})`,
                }}
              />
            );
          })}
        </div>

        {/* Right Readout */}
        <div
          style={{
            position: 'absolute',
            left: 910,
            right: 140,
            top: 248,
            display: 'flex',
            flexDirection: 'column',
            gap: 28,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 172,
                fontWeight: 900,
                lineHeight: 0.95,
                color: '#FACC15',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {shownPct}%
            </span>
            <span style={{ fontSize: 38, fontWeight: 800, color: '#94A3B8' }}>
              （{shownPct} / 100）
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, opacity: gridPop }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <span
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  background: `linear-gradient(135deg, #FACC15 0%, ${cfg.accentColor} 100%)`,
                  flexShrink: 0,
                }}
              />
              <span style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC' }}>
                {cfg.highlightLabel}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <span
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  background: 'rgba(148, 163, 184, 0.24)',
                  flexShrink: 0,
                }}
              />
              <span style={{ fontSize: 30, fontWeight: 700, color: '#94A3B8' }}>
                {cfg.restLabel}
              </span>
            </div>
          </div>

          <div
            style={{
              marginTop: 10,
              padding: '28px 34px',
              borderRadius: 20,
              background: 'rgba(30, 41, 59, 0.85)',
              borderLeft: `6px solid ${cfg.accentColor}`,
              fontSize: 32,
              fontWeight: 800,
              color: '#E2E8F0',
              lineHeight: 1.4,
              opacity: verdictPop,
              transform: `translateY(${(1 - verdictPop) * 16}px)`,
            }}
          >
            {cfg.verdict}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
