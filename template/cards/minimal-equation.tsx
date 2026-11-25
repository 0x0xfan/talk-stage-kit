import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 144,
};

export type EquationTone = 'ink' | 'red' | 'muted';

export type EquationPart = {
  value: string;
  label?: string;
  tone?: EquationTone;
  strikethrough?: boolean;
  underline?: boolean;
};

export const CONFIG = {
  kicker: '单杯现磨咖啡真实利润拆解',
  left: {
    value: '¥18.0',
    label: '门店售价',
    tone: 'ink' as EquationTone,
    strikethrough: false,
    underline: false,
  },
  operator: '−',
  right: {
    value: '¥4.6',
    label: '豆奶与杯套耗材',
    tone: 'muted' as EquationTone,
    strikethrough: false,
    underline: false,
  },
  result: {
    value: '¥13.4',
    label: '单杯毛利',
    tone: 'red' as EquationTone,
    strikethrough: false,
    underline: true,
  },
  complianceNote: '* 演示示例口径：不含房租人工分摊',
  stepFrames: [0, 27, 60] as [number, number, number],
  palette: {
    bgTop: '#FAF7F0',
    bgBottom: '#F1ECE1',
    ink: '#18181B',
    muted: '#64748B',
    red: '#D9481E',
    yellow: 'rgba(250, 204, 21, 0.88)',
  },
  fontFamily:
    '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif',
};

export type MinimalEquationProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function toneColor(tone: EquationTone | undefined, pal: typeof CONFIG.palette): string {
  if (tone === 'red') return pal.red;
  if (tone === 'muted') return pal.muted;
  return pal.ink;
}

export default function MinimalEquation(props?: MinimalEquationProps) {
  const cfg = {
    ...CONFIG,
    ...props,
    left: { ...CONFIG.left, ...(props?.left ?? {}) },
    right: { ...CONFIG.right, ...(props?.right ?? {}) },
    result: { ...CONFIG.result, ...(props?.result ?? {}) },
    palette: { ...CONFIG.palette, ...(props?.palette ?? {}) },
  };

  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const resolveMotion = (startF: number) => {
    const rawPop = spring({
      frame: Math.max(0, frame - startF),
      fps,
      config: { damping: 15, stiffness: 170, mass: 0.85 },
    });
    const activePop = frame < startF ? 0 : rawPop;
    const brushGrow = interpolate(frame, [startF + 4, startF + 18], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    return { activePop, brushGrow };
  };

  const [fLeft, fRight, fResult] = cfg.stepFrames;
  const leftM = resolveMotion(fLeft);
  const rightM = resolveMotion(fRight);
  const resultM = resolveMotion(fResult);

  // 未全部出现前动态右移补偿，保证当前视觉重心始终居中
  const rowShiftX = (1 - rightM.activePop) * 95 + (1 - resultM.activePop) * 95;

  const kickerOpacity = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const noteOpacity = interpolate(frame, [fResult + 18, fResult + 32], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const parts: Array<
    | { kind: 'part'; part: EquationPart; motion: { activePop: number; brushGrow: number }; idx: number }
    | { kind: 'op'; op: string; pop: number; idx: number }
  > = [
    { kind: 'part', part: cfg.left, motion: leftM, idx: 0 },
    { kind: 'op', op: cfg.operator, pop: rightM.activePop, idx: 1 },
    { kind: 'part', part: cfg.right, motion: rightM, idx: 2 },
    { kind: 'op', op: '=', pop: resultM.activePop, idx: 3 },
    { kind: 'part', part: cfg.result, motion: resultM, idx: 4 },
  ];

  return (
    <div
      style={{
        position: 'relative',
        width: 960,
        height: 540,
        overflow: 'hidden',
        background: `linear-gradient(180deg, ${cfg.palette.bgTop} 0%, ${cfg.palette.bgBottom} 100%)`,
        fontFamily: cfg.fontFamily,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        paddingBottom: 24,
      }}
    >
      {/* 暖纸微网格点阵 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(rgba(24, 24, 27, 0.065) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
          pointerEvents: 'none',
        }}
      />

      {cfg.kicker ? (
        <div
          style={{
            position: 'relative',
            fontSize: 17,
            fontWeight: 800,
            color: cfg.palette.muted,
            letterSpacing: '1.2px',
            marginBottom: 26,
            opacity: kickerOpacity,
          }}
        >
          {cfg.kicker}
        </div>
      ) : null}

      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 24,
          transform: `translate3d(${rowShiftX.toFixed(1)}px, 0, 0)`,
        }}
      >
        {parts.map((item) => {
          if (item.kind === 'op') {
            return (
              <div
                key={item.idx}
                style={{
                  fontSize: 32,
                  fontWeight: 900,
                  color: cfg.palette.muted,
                  lineHeight: 1,
                  marginBottom: 20,
                  opacity: clamp01(item.pop * 1.25),
                  transform: `translate3d(0, ${((1 - item.pop) * 10).toFixed(2)}px, 0)`,
                }}
              >
                {item.op}
              </div>
            );
          }

          const { part, motion } = item;
          return (
            <div
              key={item.idx}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                opacity: clamp01(motion.activePop * 1.25),
                transform: `translate3d(0, ${((1 - motion.activePop) * 12).toFixed(2)}px, 0)`,
              }}
            >
              <div style={{ position: 'relative', display: 'inline-block' }}>
                <div
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    fontSize: 56,
                    fontWeight: 900,
                    color: toneColor(part.tone, cfg.palette),
                    lineHeight: 1,
                    letterSpacing: '-1.8px',
                    textDecoration: part.strikethrough ? 'line-through' : 'none',
                    textDecorationThickness: part.strikethrough ? '3px' : undefined,
                    whiteSpace: 'nowrap',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {part.value}
                </div>
                {part.underline ? (
                  <div
                    style={{
                      position: 'absolute',
                      left: -4,
                      bottom: -3,
                      height: 8,
                      width: `calc(${(motion.brushGrow * 100).toFixed(1)}% + 8px)`,
                      backgroundColor: cfg.palette.yellow,
                      mixBlendMode: 'multiply',
                      borderRadius: 2,
                      zIndex: 1,
                    }}
                  />
                ) : null}
              </div>

              {part.label ? (
                <div
                  style={{
                    marginTop: 14,
                    fontSize: 15,
                    fontWeight: 800,
                    color: cfg.palette.ink,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {part.label}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {cfg.complianceNote ? (
        <div
          style={{
            position: 'relative',
            marginTop: 34,
            fontSize: 12.5,
            fontWeight: 700,
            color: cfg.palette.muted,
            letterSpacing: '0.4px',
            opacity: noteOpacity,
          }}
        >
          {cfg.complianceNote}
        </div>
      ) : null}
    </div>
  );
}
