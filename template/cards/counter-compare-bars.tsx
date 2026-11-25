import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 135,
};

export type CounterSide = {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  color: string;
};

export const CONFIG = {
  left: {
    label: '人工逐条整理',
    value: 180,
    prefix: '',
    suffix: ' 分钟',
    color: '#D9481E',
  } as CounterSide,
  right: {
    label: '自动化管线',
    value: 12,
    prefix: '',
    suffix: ' 分钟',
    color: '#2563EB',
  } as CounterSide,
  decimals: 0,
  verdict: '处理效率直接提升 15 倍',
  rollStartFrame: 10,
  rollDuration: 40,
  verdictFrame: 52,
  palette: {
    bgTop: '#F7F9FC',
    bgBottom: '#E6ECF5',
    ink: '#18181B',
    muted: '#64748B',
    accent: '#D9481E',
  },
  fontFamily:
    '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif',
};

export type CounterCompareBarsProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function formatNumber(val: number, dec: number): string {
  const s = val.toFixed(Math.max(0, dec));
  const [i, f] = s.split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (f ? '.' + f : '');
}

export default function CounterCompareBars(props?: CounterCompareBarsProps) {
  const cfg = {
    ...CONFIG,
    ...props,
    left: { ...CONFIG.left, ...(props?.left ?? {}) },
    right: { ...CONFIG.right, ...(props?.right ?? {}) },
    palette: { ...CONFIG.palette, ...(props?.palette ?? {}) },
  };

  const frame = useCurrentFrame();
  const maxVal = Math.max(1e-9, Math.abs(cfg.left.value), Math.abs(cfg.right.value));

  const rollP = interpolate(
    frame,
    [cfg.rollStartFrame, cfg.rollStartFrame + cfg.rollDuration],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    },
  );

  // 底部结论敲章动效（stamp-slam）
  const stampT = clamp01((frame - cfg.verdictFrame) / 18);
  let verdictOpacity = 0;
  let verdictTransform = 'scale(2.2)';
  if (frame >= cfg.verdictFrame) {
    if (stampT < 0.42) {
      const q = Easing.in(Easing.cubic)(stampT / 0.42);
      verdictOpacity = clamp01(q * 3);
      verdictTransform = `scale(${(2.2 - 1.2 * q).toFixed(3)}) rotate(${(-8 + 5 * q).toFixed(2)}deg)`;
    } else if (stampT < 1) {
      const after = (stampT - 0.42) / 0.58;
      const amp = 4.5 * Math.pow(1 - after, 2);
      const sx = Math.sin(after * 22) * amp;
      const sy = Math.cos(after * 19) * amp;
      const sc = 1 - 0.05 * Math.sin(after * Math.PI) * (1 - after);
      verdictOpacity = 1;
      verdictTransform = `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0) scale(${sc.toFixed(3)}) rotate(${(-3 * (1 - after)).toFixed(2)}deg)`;
    } else {
      verdictOpacity = 1;
      verdictTransform = 'scale(1) rotate(0deg)';
    }
  }

  const sides = [cfg.left, cfg.right];
  const barMaxHeight = 196;

  return (
    <div
      style={{
        position: 'relative',
        width: 960,
        height: 540,
        overflow: 'hidden',
        background: `linear-gradient(180deg, ${cfg.palette.bgTop} 0%, ${cfg.palette.bgBottom} 100%)`,
        fontFamily: cfg.fontFamily,
      }}
    >
      {/* 极简浅网格底 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(rgba(15, 23, 42, 0.05) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          pointerEvents: 'none',
        }}
      />

      {sides.map((side, idx) => {
        const colW = 360;
        const leftX = idx === 0 ? 76 : 524;
        const slideStart = idx * 4;
        const slideP = interpolate(frame, [slideStart, slideStart + 18], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.back(1.5)),
        });
        const dir = idx === 0 ? -1 : 1;
        const tx = dir * 90 * (1 - slideP);

        const curText = `${side.prefix ?? ''}${formatNumber(side.value * rollP, cfg.decimals)}${side.suffix ?? ''}`;
        const ratio = Math.abs(side.value) / maxVal;
        const barH = rollP > 0 ? Math.max(12, barMaxHeight * ratio * rollP) : 0;

        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: leftX,
              top: 44,
              width: colW,
              height: 382,
            }}
          >
            {/* 栏标题（过冲滑入） */}
            <div
              style={{
                height: 44,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 25,
                fontWeight: 800,
                color: cfg.palette.ink,
                opacity: clamp01(slideP * 2.4),
                transform: `translate3d(${tx.toFixed(2)}px, 0, 0)`,
                whiteSpace: 'nowrap',
              }}
            >
              {side.label}
            </div>

            {/* 滚动大数字 */}
            <div
              style={{
                height: 82,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 58,
                fontWeight: 900,
                color: side.color,
                fontVariantNumeric: 'tabular-nums',
                letterSpacing: '-1.5px',
                whiteSpace: 'nowrap',
              }}
            >
              {curText}
            </div>

            {/* 柱状槽与实心柱 */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 8,
                height: barMaxHeight,
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  width: 168,
                  height: barH,
                  backgroundColor: side.color,
                  borderRadius: '10px 10px 0 0',
                  boxShadow: '0 -6px 18px rgba(15, 23, 42, 0.08)',
                }}
              />
            </div>

            {/* 基准墨线 */}
            <div
              style={{
                position: 'absolute',
                left: 20,
                right: 20,
                bottom: 4,
                height: 3.5,
                backgroundColor: cfg.palette.ink,
                transform: `scaleX(${clamp01(slideP * 1.2).toFixed(4)})`,
                transformOrigin: idx === 0 ? 'left center' : 'right center',
              }}
            />
          </div>
        );
      })}

      {/* 底部敲章定音 */}
      {cfg.verdict ? (
        <div
          style={{
            position: 'absolute',
            left: 80,
            right: 80,
            top: 446,
            height: 62,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              fontSize: 32,
              fontWeight: 900,
              color: cfg.palette.accent,
              letterSpacing: '1px',
              opacity: verdictOpacity,
              transform: verdictTransform,
              whiteSpace: 'nowrap',
            }}
          >
            {cfg.verdict}
          </div>
        </div>
      ) : null}
    </div>
  );
}
