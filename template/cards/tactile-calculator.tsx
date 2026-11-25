import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 165,
};

export type CalcTone = 'ink' | 'red' | 'green' | 'blue';

export type CalcStep = {
  keyLabel: string;
  lcdText: string;
  noteLabel: string;
  tone?: CalcTone;
  atFrame: number;
};

export const CONFIG = {
  titleTag: '月度效率工具订阅回本账',
  topBadge: '省下 14.5 小时/月',
  steps: [
    {
      keyLabel: '8',
      lcdText: '¥180',
      noteLabel: '检索节省工时折算',
      tone: 'ink' as CalcTone,
      atFrame: 12,
    },
    {
      keyLabel: '−',
      lcdText: '− ¥68',
      noteLabel: '月度工具订阅费用',
      tone: 'blue' as CalcTone,
      atFrame: 42,
    },
    {
      keyLabel: '÷',
      lcdText: '÷ ¥8/h',
      noteLabel: '折合等效工时单价',
      tone: 'green' as CalcTone,
      atFrame: 72,
    },
  ] as CalcStep[],
  resultFrame: 102,
  resultBadge: '+14.5 h',
  resultSub: '每月净赚出近 2 个工作日',
  complianceNote: '* 演示口径：按个人周报检索频率测算',
  palette: {
    bgTop: '#F7F9FC',
    bgBottom: '#E3EAF3',
    ink: '#18181B',
    muted: '#64748B',
    red: '#D9481E',
    green: '#15803D',
    blue: '#2563EB',
    paper: '#FFFFFF',
    yellow: '#FACC15',
  },
  fontFamily:
    '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif',
};

export type TactileCalculatorProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const KEYPAD: string[][] = [
  ['AC', '÷', '×', '−'],
  ['7', '8', '9', '+'],
  ['4', '5', '6', '='],
  ['1', '2', '3', '0'],
];

export default function TactileCalculator(props?: TactileCalculatorProps) {
  const cfg = {
    ...CONFIG,
    ...props,
    steps: props?.steps ?? CONFIG.steps,
    palette: { ...CONFIG.palette, ...(props?.palette ?? {}) },
  };

  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  let activeIdx = -1;
  for (let i = 0; i < cfg.steps.length; i += 1) {
    if (frame >= cfg.steps[i].atFrame) activeIdx = i;
  }
  const activeStep = activeIdx >= 0 ? cfg.steps[activeIdx] : undefined;
  const isResultReached = frame >= cfg.resultFrame;
  const pressedKey = isResultReached ? '=' : activeStep?.keyLabel || '';

  const calcEnter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 175, mass: 0.85 },
  });
  const resPop = spring({
    frame: Math.max(0, frame - cfg.resultFrame),
    fps,
    config: { damping: 13, stiffness: 200, mass: 0.8 },
  });
  const badgePop = spring({
    frame: Math.max(0, frame - (cfg.resultFrame + 4)),
    fps,
    config: { damping: 11, stiffness: 220, mass: 0.72 },
  });

  const toneColor = (t?: CalcTone): string => {
    if (t === 'red') return cfg.palette.red;
    if (t === 'green') return cfg.palette.green;
    if (t === 'blue') return cfg.palette.blue;
    return cfg.palette.ink;
  };

  const historyLine =
    activeIdx >= 0
      ? cfg.steps
          .slice(0, activeIdx + 1)
          .map((s) => s.lcdText)
          .join(' ')
      : 'READY';

  return (
    <div
      style={{
        position: 'relative',
        width: 960,
        height: 540,
        overflow: 'hidden',
        background: `linear-gradient(160deg, ${cfg.palette.bgTop} 0%, ${cfg.palette.bgBottom} 100%)`,
        fontFamily: cfg.fontFamily,
      }}
    >
      {/* 浅网格底床 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(37, 99, 235, 0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(37, 99, 235, 0.045) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          pointerEvents: 'none',
        }}
      />

      {/* 顶部总结弹出徽章 */}
      {frame >= cfg.resultFrame + 4 ? (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 24,
            transform: `translate(-50%, ${((1 - badgePop) * -14).toFixed(1)}px) scale(${(0.84 + 0.16 * badgePop).toFixed(4)})`,
            opacity: clamp01(badgePop * 1.4),
            backgroundColor: cfg.palette.ink,
            color: '#FFFFFF',
            padding: '8px 22px',
            borderRadius: 999,
            border: `2px solid ${cfg.palette.yellow}`,
            boxShadow: '0 10px 26px rgba(15, 23, 42, 0.22)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            zIndex: 10,
            whiteSpace: 'nowrap',
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: cfg.palette.yellow,
              display: 'inline-block',
            }}
          />
          <span style={{ fontSize: 16, fontWeight: 900, letterSpacing: '0.5px' }}>
            {cfg.topBadge}
          </span>
        </div>
      ) : null}

      {/* 左侧拟真实体计算器 */}
      <div
        style={{
          position: 'absolute',
          left: 84,
          top: 86,
          width: 280,
          borderRadius: 18,
          backgroundColor: cfg.palette.paper,
          padding: 16,
          border: '1.5px solid rgba(15, 23, 42, 0.10)',
          boxShadow: '0 18px 42px rgba(15, 23, 42, 0.14)',
          transform: `translate3d(0, ${((1 - calcEnter) * 18).toFixed(1)}px, 0)`,
          opacity: clamp01(calcEnter * 1.3),
        }}
      >
        {/* LCD 显示窗 */}
        <div
          style={{
            height: 84,
            borderRadius: 12,
            backgroundColor: '#1E293B',
            padding: '10px 14px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            marginBottom: 14,
            boxShadow: 'inset 0 3px 8px rgba(0, 0, 0, 0.34)',
          }}
        >
          <div
            style={{
              fontSize: 13.5,
              fontWeight: 700,
              color: '#94A3B8',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {historyLine}
          </div>
          <div
            style={{
              fontSize: 30,
              fontWeight: 900,
              color: isResultReached ? cfg.palette.yellow : '#FFFFFF',
              textAlign: 'right',
              letterSpacing: '-0.5px',
              lineHeight: 1.05,
              fontVariantNumeric: 'tabular-nums',
              whiteSpace: 'nowrap',
            }}
          >
            {isResultReached ? cfg.resultBadge : activeStep?.lcdText || '0'}
          </div>
        </div>

        {/* 物理按键矩阵 */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {KEYPAD.map((row, rIdx) => (
            <div key={rIdx} style={{ display: 'flex', gap: 8 }}>
              {row.map((key) => {
                const isPressed = pressedKey === key;
                const isOp = ['÷', '×', '−', '+', '=', 'AC'].includes(key);
                return (
                  <div
                    key={key}
                    style={{
                      flex: 1,
                      height: 44,
                      borderRadius: 9,
                      backgroundColor: isPressed
                        ? key === '='
                          ? cfg.palette.red
                          : cfg.palette.blue
                        : isOp
                          ? '#E2E8F0'
                          : '#F8FAFC',
                      color: isPressed
                        ? '#FFFFFF'
                        : key === '='
                          ? cfg.palette.red
                          : cfg.palette.ink,
                      fontSize: 18,
                      fontWeight: 900,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '1px solid rgba(15, 23, 42, 0.1)',
                      boxShadow: isPressed
                        ? '0 1px 2px rgba(15, 23, 42, 0.18)'
                        : '0 3.5px 0 rgba(148, 163, 184, 0.55)',
                      transform: `translate3d(0, ${isPressed ? 2.5 : 0}px, 0) scale(${isPressed ? 0.96 : 1})`,
                    }}
                  >
                    {key}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* 右侧裸字递进算账与结账结论 */}
      <div
        style={{
          position: 'absolute',
          left: 416,
          top: 96,
          right: 60,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        {cfg.titleTag ? (
          <div
            style={{
              fontSize: 20,
              fontWeight: 800,
              color: cfg.palette.muted,
              opacity: clamp01(calcEnter * 1.4),
            }}
          >
            {cfg.titleTag}
          </div>
        ) : null}

        {cfg.steps.map((st, idx) => {
          const pop = spring({
            frame: Math.max(0, frame - st.atFrame),
            fps,
            config: { damping: 16, stiffness: 185, mass: 0.85 },
          });
          if (frame < st.atFrame - 3) return null;
          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 14,
                opacity: clamp01(pop * 1.25),
                transform: `translate3d(${((1 - pop) * 18).toFixed(1)}px, 0, 0)`,
              }}
            >
              <span
                style={{
                  fontSize: 30,
                  fontWeight: 900,
                  color: toneColor(st.tone),
                  letterSpacing: '-0.5px',
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                }}
              >
                {st.lcdText}
              </span>
              <span
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: cfg.palette.ink,
                  whiteSpace: 'nowrap',
                }}
              >
                {st.noteLabel}
              </span>
            </div>
          );
        })}

        {isResultReached ? (
          <div
            style={{
              marginTop: 6,
              paddingTop: 14,
              borderTop: '2px solid rgba(15, 23, 42, 0.14)',
              opacity: clamp01(resPop * 1.3),
              transform: `scale(${(0.88 + 0.12 * resPop).toFixed(4)})`,
              transformOrigin: 'left center',
            }}
          >
            <div
              style={{
                fontSize: 56,
                fontWeight: 900,
                lineHeight: 1.0,
                color: cfg.palette.red,
                letterSpacing: '-1px',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {cfg.resultBadge}
            </div>
            {cfg.resultSub ? (
              <div
                style={{
                  marginTop: 8,
                  fontSize: 18,
                  fontWeight: 800,
                  color: cfg.palette.ink,
                }}
              >
                {cfg.resultSub}
              </div>
            ) : null}
          </div>
        ) : null}

        {cfg.complianceNote ? (
          <div
            style={{
              marginTop: 4,
              fontSize: 13.5,
              fontWeight: 600,
              color: cfg.palette.muted,
              opacity: isResultReached ? clamp01(resPop) : 0.65,
            }}
          >
            {cfg.complianceNote}
          </div>
        ) : null}
      </div>
    </div>
  );
}
