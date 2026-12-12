import React from 'react';
import {
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Audio,
  Sequence,
} from 'remotion';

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

  muted: false,
  sfxVolume: 0.44,
  sfxOverrides: {} as Record<string, string>,
};

export type MinimalEquationProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function toneColor(tone: EquationTone | undefined, pal: typeof CONFIG.palette): string {
  if (tone === 'red') return pal.red;
  if (tone === 'muted') return pal.muted;
  return pal.ink;
}


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  pen_scribble: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  pen_scribble: 0.26,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'pen_scribble', frame: 64, vol: 0.44 }, // 荧光笔刷涂抹锁死净利差值
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.44, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (volume <= 0 || CARD_SFX_CUES.length === 0) return null;
  return (
    <>
      {CARD_SFX_CUES.map((c, idx) => {
        const src = overrides?.[c.name] ?? CARD_SFX_URIS[c.name];
        if (!src) return null;
        const durFrames = Math.min(
          Math.max(4, Math.ceil(((CARD_SFX_DURATIONS[c.name] ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        );
        return (
          <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={durFrames} layout="none">
            <Audio src={src} volume={Math.max(0, Math.min(1, c.vol * volume))} playbackRate={c.rate ?? 1} />
          </Sequence>
        );
      })}
    </>
  );
};
// === END SFX ENGINE ===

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
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
