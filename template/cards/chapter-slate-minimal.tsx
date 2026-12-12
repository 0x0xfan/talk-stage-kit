import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 105,
};

export const CONFIG = {
  bgTop: '#F7F9FC',
  bgMid: '#EEF2F7',
  bgBot: '#E3EAF3',
  ink: '#18181B',
  muted: '#475569',
  red: '#D9481E',
  yellow: '#FACC15',
  chapterNo: '02',
  eyebrow: 'PART TWO · CORE ANALYSIS',
  title: '成本结构拆解',
  subtitle: '看清显性报价背后的三项隐性损耗',
  progressLabel: '02 / 04',

  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

// 音效设计：克制留白（零主动音效，保留口播与情绪呼吸感）

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export default function ChapterSlateMinimal(props?: Omit<Partial<typeof CONFIG>, 'muted'> & { muted?: boolean; sfxVolume?: number; sfxOverrides?: Record<string, string> }) {
  const { muted: _sfxMuted, ..._restProps } = props ?? {};
  const cfg = { ...CONFIG, ..._restProps };
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const numEnter = spring({ frame, fps, config: { damping: 16, stiffness: 165, mass: 0.85 } });
  const titleReveal = interpolate(frame, [8, 26], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const yellowGrow = interpolate(frame, [15, 35], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const subAlpha = interpolate(frame, [20, 36], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const dividerGrow = interpolate(frame, [22, 46], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        overflow: 'hidden',
        background: `radial-gradient(circle at 24% 30%, ${cfg.bgTop} 0%, ${cfg.bgMid} 58%, ${cfg.bgBot} 100%)`,
        fontFamily: '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", sans-serif',
      }}
    >
      {/* 极淡背景底纹 */}
      <svg width={meta.width} height={meta.height} style={{ position: 'absolute', inset: 0, opacity: 0.28, pointerEvents: 'none' }}>
        <defs>
          <pattern id="tsk-grid-csm" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(100,116,139,0.14)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#tsk-grid-csm)" />
      </svg>

      {/* 左上角超大章节号 + 极简眉标 */}
      <div
        style={{
          position: 'absolute',
          left: 72,
          top: 64,
          display: 'flex',
          alignItems: 'center',
          gap: 18,
          opacity: clamp01(numEnter * 1.25),
          transform: `translate3d(0, ${((1 - numEnter) * 14).toFixed(2)}px, 0)`,
        }}
      >
        <div
          style={{
            fontSize: 96,
            fontWeight: 900,
            color: cfg.red,
            lineHeight: 0.88,
            letterSpacing: '-4px',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {cfg.chapterNo}
        </div>
        <div style={{ width: 2, height: 48, backgroundColor: 'rgba(24, 24, 27, 0.16)' }} />
        <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '3px', color: cfg.muted }}>{cfg.eyebrow}</div>
      </div>

      {/* 精炼主标题遮罩破土滑入 + 荧光黄水彩底条 */}
      <div style={{ position: 'absolute', left: 72, top: 214 }}>
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <div style={{ overflow: 'hidden', padding: '4px 0' }}>
            <div
              style={{
                position: 'relative',
                zIndex: 2,
                fontSize: 56,
                fontWeight: 900,
                color: cfg.ink,
                lineHeight: 1.12,
                letterSpacing: '-1px',
                whiteSpace: 'nowrap',
                transform: `translate3d(0, ${((1 - titleReveal) * 72).toFixed(2)}px, 0)`,
                opacity: clamp01(titleReveal * 1.4),
              }}
            >
              {cfg.title}
            </div>
          </div>

          {/* 荧光黄水彩涂抹 */}
          <div
            style={{
              position: 'absolute',
              left: -4,
              bottom: 6,
              height: 14,
              width: `calc(${(yellowGrow * 100).toFixed(1)}% + 8px)`,
              backgroundColor: 'rgba(250, 204, 21, 0.86)',
              mixBlendMode: 'multiply',
              transform: 'rotate(-0.5deg)',
              zIndex: 1,
            }}
          />
        </div>

        {/* 次级短句 */}
        <div
          style={{
            marginTop: 18,
            fontSize: 20,
            fontWeight: 700,
            color: cfg.muted,
            letterSpacing: '0.4px',
            opacity: subAlpha,
            transform: `translate3d(0, ${((1 - subAlpha) * 8).toFixed(2)}px, 0)`,
          }}
        >
          {cfg.subtitle}
        </div>
      </div>

      {/* 底部细分割线伸展 + 章节总览角标 */}
      <div
        style={{
          position: 'absolute',
          left: 72,
          right: 72,
          top: 416,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ position: 'relative', width: '100%', height: 2, backgroundColor: 'rgba(24, 24, 27, 0.08)', overflow: 'hidden' }}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: `${(dividerGrow * 100).toFixed(1)}%`,
              background: `linear-gradient(90deg, ${cfg.red} 0%, ${cfg.red} 14%, rgba(24, 24, 27, 0.35) 14%, rgba(24, 24, 27, 0.22) 100%)`,
            }}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: subAlpha }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8', letterSpacing: 1.5 }}>MINIMAL CHAPTER TRANSITION</span>
          <span style={{ fontSize: 12, fontWeight: 900, color: cfg.muted, fontVariantNumeric: 'tabular-nums' }}>{cfg.progressLabel}</span>
        </div>
      </div>
    </div>
  );
}
