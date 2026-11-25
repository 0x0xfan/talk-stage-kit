import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 135,
};

export const CONFIG = {
  enterFrames: 8,
  exitFrames: 6,
  overlapFrames: 3,
  acts: [
    {
      id: 'act-1',
      direction: 'left' as const,
      from: 0,
      duration: 46,
      disableEnter: true,
      bg: '#EEF2F7',
      ink: '#18181B',
      accent: '#DC2626',
      tag: 'ACT 01 · 传统切镜痛点',
      headline: '硬切停顿半秒 · 完播立掉 18%',
      metric: '0.5s 死帧空白',
      sub: '旧画面静止归零再淡入，观众注意力瞬间断流',
    },
    {
      id: 'act-2',
      direction: 'left' as const,
      from: 43,
      duration: 47,
      disableEnter: false,
      bg: '#141720',
      ink: '#F8FAFC',
      accent: '#F59E0B',
      tag: 'ACT 02 · 横向甩镜加速推入',
      headline: '8 帧高速甩入 · 惯性顺势咬合',
      metric: '135px → 0px',
      sub: '前幕退场末尾 6 帧起势，后幕重叠 3 帧丝滑接棒',
    },
    {
      id: 'act-3',
      direction: 'zoom' as const,
      from: 87,
      duration: 48,
      disableEnter: false,
      bg: '#ECFDF5',
      ink: '#064E3B',
      accent: '#15803D',
      tag: 'ACT 03 · 尾帧微缩出接下一幕',
      headline: '纵深微推落定 · 节奏全程不断流',
      metric: '0 死帧停顿',
      sub: '适用于高密度拆解片与前 13 秒连续三连击',
    },
  ],
} as const;

type WhipDirection = 'left' | 'right' | 'up' | 'zoom';

const WhipTransitionWrap: React.FC<{
  localFrame: number;
  actDuration: number;
  direction: WhipDirection;
  disableEnter?: boolean;
  children: React.ReactNode;
}> = ({ localFrame, actDuration, direction, disableEnter = false, children }) => {
  const enterP = disableEnter
    ? 1
    : interpolate(localFrame, [0, CONFIG.enterFrames], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      });

  const exitStart = Math.max(12, actDuration - CONFIG.exitFrames);
  const exitP =
    actDuration > 24
      ? interpolate(localFrame, [exitStart, actDuration], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.in(Easing.cubic),
        })
      : 0;

  let tx = 0;
  let ty = 0;
  let scale = 1;
  if (enterP < 1) {
    const inv = 1 - enterP;
    if (direction === 'left') tx = inv * 110;
    else if (direction === 'right') tx = -inv * 110;
    else if (direction === 'up') ty = inv * 80;
    else scale = 1 - inv * 0.08;
  }
  if (exitP > 0) {
    if (direction === 'right') tx += exitP * 26;
    else tx -= exitP * 26;
    scale *= 1 + exitP * 0.018;
  }

  const opacity = disableEnter ? 1 : 0.35 + 0.65 * enterP;
  const streakOpacity = !disableEnter && enterP < 0.92 ? (1 - enterP) * 0.65 : 0;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity,
        transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`,
      }}
    >
      {children}
      {streakOpacity > 0.02 && direction !== 'zoom' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            opacity: streakOpacity,
            background:
              'repeating-linear-gradient(90deg, rgba(255,255,255,0) 0px, rgba(255,255,255,0) 48px, rgba(255,255,255,0.12) 64px, rgba(255,255,255,0) 80px)',
          }}
        />
      )}
    </div>
  );
};

export default function WhipPanTransition() {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        overflow: 'hidden',
        backgroundColor: '#0F172A',
        fontFamily: '"HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
      }}
    >
      {CONFIG.acts.map((act, idx) => {
        const local = frame - act.from;
        if (local < 0 || local > act.duration) return null;

        const isLast = idx === CONFIG.acts.length - 1;
        const effectiveDuration = isLast ? act.duration + 999 : act.duration;

        return (
          <WhipTransitionWrap
            key={act.id}
            localFrame={local}
            actDuration={effectiveDuration}
            direction={act.direction}
            disableEnter={act.disableEnter}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: act.bg,
                color: act.ink,
                padding: '64px 72px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 800,
                    letterSpacing: 1.6,
                    color: act.accent,
                    padding: '6px 14px',
                    borderRadius: 999,
                    border: `1.5px solid ${act.accent}`,
                  }}
                >
                  {act.tag}
                </span>
                <span
                  style={{
                    fontSize: 14,
                    fontWeight: 800,
                    opacity: 0.72,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  DIRECTION: {act.direction.toUpperCase()}
                </span>
              </div>

              <div>
                <div
                  style={{
                    fontSize: 64,
                    fontWeight: 900,
                    color: act.accent,
                    lineHeight: 1.05,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {act.metric}
                </div>
                <div style={{ fontSize: 36, fontWeight: 900, marginTop: 14, lineHeight: 1.25 }}>
                  {act.headline}
                </div>
                <div style={{ fontSize: 19, fontWeight: 600, opacity: 0.75, marginTop: 12 }}>
                  {act.sub}
                </div>
              </div>

              {/* 底部三幕连续咬合轨道示意 */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {CONFIG.acts.map((bar, bi) => {
                  const active = bi === idx;
                  return (
                    <div
                      key={bar.id}
                      style={{
                        flex: active ? 2 : 1,
                        height: 8,
                        borderRadius: 999,
                        backgroundColor: active ? act.accent : 'rgba(128, 128, 128, 0.28)',
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </WhipTransitionWrap>
        );
      })}
    </div>
  );
}
