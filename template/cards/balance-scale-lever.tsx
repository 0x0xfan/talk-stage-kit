import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 150,
};

export type ScaleTone = 'ink' | 'red' | 'muted' | 'blue';

export type ScaleSide = {
  value: string;
  sub?: string;
  tone?: ScaleTone;
};

export const CONFIG = {
  headline: '单次买断小单 vs 年度订阅复购池',
  leftSide: {
    value: '28 元/次',
    sub: '单次买断小单 · 停手归零',
    tone: 'muted' as ScaleTone,
  },
  rightSide: {
    value: '320 元 × 12 期',
    sub: '年度订阅复购池 · 长期留存复利',
    tone: 'red' as ScaleTone,
  },
  tipDirection: 'right' as 'left' | 'right',
  maxAngleDeg: 11.5,
  verdictText: '总产出相差 137 倍',
  tipFrame: 30,
  verdictFrame: 81,
  palette: {
    bgTop: '#F7F9FC',
    bgBottom: '#E3EAF3',
    ink: '#18181B',
    muted: '#64748B',
    tail: '#475569',
    red: '#D9481E',
    blue: '#2563EB',
    paper: '#FFFFFF',
  },
  fontFamily:
    '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif',
};

export type BalanceScaleLeverProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export default function BalanceScaleLever(props?: BalanceScaleLeverProps) {
  const cfg = {
    ...CONFIG,
    ...props,
    leftSide: { ...CONFIG.leftSide, ...(props?.leftSide ?? {}) },
    rightSide: { ...CONFIG.rightSide, ...(props?.rightSide ?? {}) },
    palette: { ...CONFIG.palette, ...(props?.palette ?? {}) },
  };

  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enterSpring = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 170, mass: 0.85 },
  });

  const tipSpring = spring({
    frame: Math.max(0, frame - cfg.tipFrame),
    fps,
    config: { damping: 11, stiffness: 125, mass: 0.9 },
  });

  const verdictPop = spring({
    frame: Math.max(0, frame - cfg.verdictFrame),
    fps,
    config: { damping: 14, stiffness: 195, mass: 0.85 },
  });

  const idleSway = Math.sin(frame * 0.085) * 1.4;
  const targetAngle = cfg.tipDirection === 'left' ? -cfg.maxAngleDeg : cfg.maxAngleDeg;
  const angleDeg = idleSway + targetAngle * tipSpring;
  const rad = (angleDeg * Math.PI) / 180;

  const pivotX = 480;
  const pivotY = 200;
  const armLen = 215;
  const leftTipX = pivotX - Math.cos(rad) * armLen;
  const leftTipY = pivotY - Math.sin(rad) * armLen;
  const rightTipX = pivotX + Math.cos(rad) * armLen;
  const rightTipY = pivotY + Math.sin(rad) * armLen;

  const sideColor = (t?: ScaleTone): string => {
    if (t === 'red') return cfg.palette.red;
    if (t === 'blue') return cfg.palette.blue;
    if (t === 'muted') return cfg.palette.muted;
    return cfg.palette.ink;
  };

  return (
    <div
      style={{
        position: 'relative',
        width: 960,
        height: 540,
        overflow: 'hidden',
        background: `linear-gradient(165deg, ${cfg.palette.bgTop} 0%, ${cfg.palette.bgBottom} 100%)`,
        fontFamily: cfg.fontFamily,
      }}
    >
      {/* 浅十字点阵背景 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(rgba(37, 99, 235, 0.09) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          pointerEvents: 'none',
        }}
      />

      {cfg.headline ? (
        <div
          style={{
            position: 'absolute',
            left: 60,
            right: 60,
            top: 46,
            textAlign: 'center',
            fontSize: 25,
            fontWeight: 900,
            color: cfg.palette.ink,
            opacity: clamp01(enterSpring * 1.4),
            transform: `translate3d(0, ${((1 - enterSpring) * 10).toFixed(1)}px, 0)`,
          }}
        >
          {cfg.headline}
        </div>
      ) : null}

      {/* 物理天平支架与横梁 */}
      <svg
        width={960}
        height={540}
        viewBox="0 0 960 540"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          opacity: clamp01(enterSpring * 1.4),
        }}
      >
        <path d={`M ${pivotX} ${pivotY} L ${pivotX - 22} 348 H ${pivotX + 22} Z`} fill="#CBD5E1" />
        <rect x={pivotX - 70} y={348} width={140} height={8} rx={4} fill="#64748B" />
        <line
          x1={leftTipX}
          y1={leftTipY}
          x2={rightTipX}
          y2={rightTipY}
          stroke="#18181B"
          strokeWidth={6}
          strokeLinecap="round"
        />
        <circle cx={pivotX} cy={pivotY} r={11} fill={cfg.palette.red} />
        <circle cx={pivotX} cy={pivotY} r={4} fill="#FFFFFF" />
        <line x1={leftTipX} y1={leftTipY} x2={leftTipX} y2={leftTipY + 42} stroke="#64748B" strokeWidth={2.5} />
        <line x1={rightTipX} y1={rightTipY} x2={rightTipX} y2={rightTipY + 42} stroke="#64748B" strokeWidth={2.5} />
      </svg>

      {/* 左托盘（自稳水平） */}
      <div
        style={{
          position: 'absolute',
          left: leftTipX - 128,
          top: leftTipY + 42,
          width: 256,
          textAlign: 'center',
          backgroundColor: 'rgba(255, 255, 255, 0.92)',
          padding: '15px 16px',
          borderRadius: 12,
          borderTop: `4px solid ${sideColor(cfg.leftSide.tone)}`,
          boxShadow: '0 10px 24px rgba(15, 23, 42, 0.10)',
          opacity: clamp01(enterSpring * 1.4),
        }}
      >
        <div
          style={{
            fontSize: 30,
            fontWeight: 900,
            color: sideColor(cfg.leftSide.tone),
            lineHeight: 1.1,
            whiteSpace: 'nowrap',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {cfg.leftSide.value}
        </div>
        {cfg.leftSide.sub ? (
          <div
            style={{
              marginTop: 6,
              fontSize: 14.5,
              fontWeight: 700,
              color: cfg.palette.tail,
              whiteSpace: 'nowrap',
            }}
          >
            {cfg.leftSide.sub}
          </div>
        ) : null}
      </div>

      {/* 右托盘（自稳水平） */}
      <div
        style={{
          position: 'absolute',
          left: rightTipX - 128,
          top: rightTipY + 42,
          width: 256,
          textAlign: 'center',
          backgroundColor: 'rgba(255, 255, 255, 0.97)',
          padding: '15px 16px',
          borderRadius: 12,
          borderTop: `4px solid ${sideColor(cfg.rightSide.tone)}`,
          boxShadow: '0 14px 30px rgba(15, 23, 42, 0.14)',
          opacity: clamp01(enterSpring * 1.4),
        }}
      >
        <div
          style={{
            fontSize: 28,
            fontWeight: 900,
            color: sideColor(cfg.rightSide.tone),
            lineHeight: 1.1,
            whiteSpace: 'nowrap',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {cfg.rightSide.value}
        </div>
        {cfg.rightSide.sub ? (
          <div
            style={{
              marginTop: 6,
              fontSize: 14.5,
              fontWeight: 700,
              color: cfg.palette.ink,
              whiteSpace: 'nowrap',
            }}
          >
            {cfg.rightSide.sub}
          </div>
        ) : null}
      </div>

      {/* 底部高潮拍板结论 */}
      {frame >= cfg.verdictFrame - 2 ? (
        <div
          style={{
            position: 'absolute',
            left: 160,
            right: 160,
            top: 406,
            textAlign: 'center',
            opacity: clamp01(verdictPop * 1.25),
            transform: `scale(${(0.86 + 0.14 * verdictPop).toFixed(4)})`,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              fontSize: 34,
              fontWeight: 900,
              color: cfg.palette.red,
              letterSpacing: '1.2px',
              backgroundColor: 'rgba(255, 255, 255, 0.85)',
              padding: '6px 26px',
              borderRadius: 999,
              border: '1.5px solid rgba(217, 72, 30, 0.25)',
              boxShadow: '0 8px 20px rgba(217, 72, 30, 0.12)',
            }}
          >
            {cfg.verdictText}
          </div>
        </div>
      ) : null}
    </div>
  );
}
