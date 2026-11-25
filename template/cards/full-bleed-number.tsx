import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 114,
};

export const CONFIG = {
  kicker: '大盘高频刚需信号',
  targetValue: 84.6,
  decimals: 1,
  prefix: '',
  suffix: '%',
  caption: '连续 90 天保持高复购检索热度',
  palette: {
    bg: '#F7F8FA',
    ink: '#18181B',
    muted: '#475569',
    accent: '#D9481E',
    band: 'rgba(217, 72, 30, 0.13)',
  },
  fontFamily:
    '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif',
};

export type FullBleedNumberProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function formatNum(val: number, decimals: number): string {
  return val.toFixed(Math.max(0, decimals));
}

export default function FullBleedNumber(props?: FullBleedNumberProps) {
  const cfg = {
    ...CONFIG,
    ...props,
    palette: { ...CONFIG.palette, ...(props?.palette ?? {}) },
  };

  const frame = useCurrentFrame();

  // 背景 -7° 斜带从左向右展开
  const bandP = interpolate(frame, [0, 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  // 引子遮罩上浮（mask-reveal-up）
  const kickerP = interpolate(frame, [2, 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // 巨字滚轮冲击（counter-roll）
  const rollP = interpolate(frame, [6, 36], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const numOpacity = clamp01((frame - 4) / 6);
  const currentNumText = `${cfg.prefix}${formatNum(cfg.targetValue * rollP, cfg.decimals)}${cfg.suffix}`;

  // 确定性冲击震屏（f8 ~ f20）
  let shakeX = 0;
  let shakeY = 0;
  if (frame >= 8 && frame <= 20) {
    const decay = 1 - (frame - 8) / 12;
    shakeX = Math.sin(frame * 2.7) * 4.5 * decay;
    shakeY = Math.cos(frame * 3.1) * 3.2 * decay;
  }

  // 底部粗横线展开
  const barP = interpolate(frame, [26, 42], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // 解释短句柔焦锐化落定（blur-focus-in）
  const capP = interpolate(frame, [34, 52], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <div
      style={{
        position: 'relative',
        width: 960,
        height: 540,
        overflow: 'hidden',
        backgroundColor: cfg.palette.bg,
        fontFamily: cfg.fontFamily,
      }}
    >
      {/* 冲击震屏容器 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translate3d(${shakeX.toFixed(2)}px, ${shakeY.toFixed(2)}px, 0)`,
        }}
      >
        {/* 全幅斜角背景带 */}
        <div
          style={{
            position: 'absolute',
            left: '-14%',
            right: '-14%',
            top: 176,
            height: 184,
            backgroundColor: cfg.palette.band,
            transform: `rotate(-7deg) scaleX(${bandP.toFixed(4)})`,
            transformOrigin: '0% 50%',
          }}
        />

        {/* 上方引子 */}
        {cfg.kicker ? (
          <div
            style={{
              position: 'absolute',
              left: 60,
              right: 60,
              top: 86,
              textAlign: 'center',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                fontSize: 30,
                fontWeight: 800,
                color: cfg.palette.ink,
                letterSpacing: '1px',
                clipPath: `inset(${((1 - kickerP) * 100).toFixed(1)}% 0 0 0)`,
                transform: `translate3d(0, ${((1 - kickerP) * 24).toFixed(2)}px, 0)`,
              }}
            >
              {cfg.kicker}
            </div>
          </div>
        ) : null}

        {/* 中央全屏巨字 */}
        <div
          style={{
            position: 'absolute',
            left: 40,
            right: 40,
            top: 148,
            height: 224,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              fontSize: 178,
              fontWeight: 900,
              color: cfg.palette.accent,
              lineHeight: 1,
              letterSpacing: '-4px',
              whiteSpace: 'nowrap',
              fontVariantNumeric: 'tabular-nums',
              opacity: numOpacity,
            }}
          >
            {currentNumText}
          </div>

          {/* 底部粗横线 */}
          <div
            style={{
              marginTop: 14,
              width: 480,
              height: 7,
              backgroundColor: cfg.palette.ink,
              transform: `scaleX(${barP.toFixed(4)})`,
              transformOrigin: '0% 50%',
            }}
          />
        </div>

        {/* 底部说明短句 */}
        {cfg.caption ? (
          <div
            style={{
              position: 'absolute',
              left: 60,
              right: 60,
              top: 404,
              textAlign: 'center',
              fontSize: 25,
              fontWeight: 700,
              color: cfg.palette.muted,
              opacity: clamp01(capP * 1.4),
              filter: `blur(${((1 - capP) * 10).toFixed(2)}px)`,
              transform: `scale(${(1.06 - 0.06 * capP).toFixed(4)})`,
            }}
          >
            {cfg.caption}
          </div>
        ) : null}
      </div>
    </div>
  );
}
