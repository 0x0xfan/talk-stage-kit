import React from 'react';
import {
  AbsoluteFill,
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

const DEFAULT_DIGIT_SCRAMBLE = ['8', '3', '9', '5', '2', '7', '4', '6', '1', '0'];
const DEFAULT_CJK_SCRAMBLE = ['价', '差', '成', '本', '利', '润', '爆', '单', '溢', '实'];

export const CONFIG = {
  title: '看懂这套模式之后，核心利润来源一句话定性',
  text: '复购毛利44%',
  scrambleChars: [] as string[],
  startFrame: 6,
  flipsPerCell: 4,
  staggerFrames: 4,
  accentColor: '#FACC15',
  background: '#111827',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function SplitFlapBoard(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const chars = Array.from(cfg.text || '核心结论');
  const len = Math.max(1, chars.length);

  const tileW = len <= 5 ? 196 : len <= 8 ? 156 : Math.max(108, Math.floor(1440 / len));
  const tileH = Math.round(tileW * 1.28);
  const charFontSize = Math.round(tileW * 0.64);
  const framesPerFlip = 6;

  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const getScrambleChar = (target: string, stepIdx: number, cellIdx: number): string => {
    if (cfg.scrambleChars && cfg.scrambleChars.length > 0) {
      return cfg.scrambleChars[(stepIdx + cellIdx * 3) % cfg.scrambleChars.length];
    }
    if (/[\d¥$%.,+-]/.test(target)) {
      return DEFAULT_DIGIT_SCRAMBLE[(stepIdx + cellIdx * 3) % DEFAULT_DIGIT_SCRAMBLE.length];
    }
    return DEFAULT_CJK_SCRAMBLE[(stepIdx + cellIdx * 2) % DEFAULT_CJK_SCRAMBLE.length];
  };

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
          background: cfg.background,
          overflow: 'hidden',
          fontFamily: cfg.fontFamily,
        }}
      >
        {cfg.title ? (
          <div
            style={{
              position: 'absolute',
              top: 96,
              left: 120,
              right: 120,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 54,
              fontWeight: 900,
              color: '#F8FAFC',
              letterSpacing: '0.03em',
              opacity: enterProgress,
              transform: `translateY(${(1 - enterProgress) * 18}px)`,
            }}
          >
            {cfg.title}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: cfg.title ? 50 : 0,
            paddingBottom: 60,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: len > 8 ? 10 : 16,
              padding: '36px 44px',
              borderRadius: 24,
              background: '#090D16',
              border: '2px solid rgba(255, 255, 255, 0.10)',
              boxShadow: '0 36px 90px rgba(0, 0, 0, 0.62)',
              transform: `scale(${0.94 + enterProgress * 0.06})`,
              opacity: enterProgress,
            }}
          >
            {chars.map((targetChar, cellIdx) => {
              if (targetChar === ' ') {
                return (
                  <div key={`space-${cellIdx}`} style={{ width: Math.round(tileW * 0.4) }} />
                );
              }

              const cellStart = cfg.startFrame + cellIdx * cfg.staggerFrames;
              const localFrame = Math.max(0, frame - cellStart);
              const totalCellFrames = cfg.flipsPerCell * framesPerFlip;
              const isSettled = localFrame >= totalCellFrames;

              const step = isSettled
                ? cfg.flipsPerCell
                : Math.floor(localFrame / framesPerFlip);
              const stepFrac = isSettled
                ? 1
                : (localFrame % framesPerFlip) / framesPerFlip;

              const prevChar =
                step === 0
                  ? getScrambleChar(targetChar, 0, cellIdx)
                  : step >= cfg.flipsPerCell
                    ? targetChar
                    : getScrambleChar(targetChar, step - 1, cellIdx);

              const nextChar =
                step >= cfg.flipsPerCell - 1
                  ? targetChar
                  : getScrambleChar(targetChar, step, cellIdx);

              const isNumeric = /[\d¥$%.,+-]/.test(targetChar);
              const cellFont = isNumeric ? cfg.monoFontFamily : cfg.fontFamily;
              const settledColor = isNumeric ? cfg.accentColor : '#F8FAFC';
              const activeColor = isSettled ? settledColor : '#F8FAFC';

              const topFlapAngle =
                stepFrac < 0.5 ? interpolate(stepFrac, [0, 0.5], [0, -90]) : -90;
              const bottomFlapAngle =
                stepFrac >= 0.5 ? interpolate(stepFrac, [0.5, 1], [90, 0]) : 90;
              const halfH = tileH / 2;

              return (
                <div
                  key={`flap-${cellIdx}`}
                  style={{
                    width: tileW,
                    height: tileH,
                    position: 'relative',
                    borderRadius: 14,
                    perspective: '700px',
                    boxShadow: '0 10px 24px rgba(0, 0, 0, 0.45)',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 0,
                      height: halfH,
                      overflow: 'hidden',
                      background: '#232A38',
                      borderTopLeftRadius: 14,
                      borderTopRightRadius: 14,
                      borderTop: '1px solid rgba(255, 255, 255, 0.14)',
                    }}
                  >
                    <div
                      style={{
                        width: tileW,
                        height: tileH,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: cellFont,
                        fontSize: charFontSize,
                        fontWeight: 900,
                        color: activeColor,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {isSettled ? targetChar : nextChar}
                    </div>
                  </div>

                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      bottom: 0,
                      height: halfH,
                      overflow: 'hidden',
                      background: '#1E2430',
                      borderBottomLeftRadius: 14,
                      borderBottomRightRadius: 14,
                      borderBottom: '1px solid rgba(0, 0, 0, 0.6)',
                    }}
                  >
                    <div
                      style={{
                        width: tileW,
                        height: tileH,
                        marginTop: -halfH,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: cellFont,
                        fontSize: charFontSize,
                        fontWeight: 900,
                        color: activeColor,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {isSettled ? targetChar : prevChar}
                    </div>
                  </div>

                  {!isSettled && stepFrac < 0.5 ? (
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        top: 0,
                        height: halfH,
                        overflow: 'hidden',
                        background: '#262E3E',
                        borderTopLeftRadius: 14,
                        borderTopRightRadius: 14,
                        transformOrigin: 'bottom center',
                        transform: `rotateX(${topFlapAngle}deg)`,
                        backfaceVisibility: 'hidden',
                        zIndex: 5,
                      }}
                    >
                      <div
                        style={{
                          width: tileW,
                          height: tileH,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontFamily: cellFont,
                          fontSize: charFontSize,
                          fontWeight: 900,
                          color: '#F8FAFC',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {prevChar}
                      </div>
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background: '#000',
                          opacity: (stepFrac / 0.5) * 0.45,
                        }}
                      />
                    </div>
                  ) : null}

                  {!isSettled && stepFrac >= 0.5 ? (
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        bottom: 0,
                        height: halfH,
                        overflow: 'hidden',
                        background: '#1E2430',
                        borderBottomLeftRadius: 14,
                        borderBottomRightRadius: 14,
                        transformOrigin: 'top center',
                        transform: `rotateX(${bottomFlapAngle}deg)`,
                        backfaceVisibility: 'hidden',
                        zIndex: 5,
                      }}
                    >
                      <div
                        style={{
                          width: tileW,
                          height: tileH,
                          marginTop: -halfH,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontFamily: cellFont,
                          fontSize: charFontSize,
                          fontWeight: 900,
                          color: activeColor,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {nextChar}
                      </div>
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background: '#FFF',
                          opacity: (1 - (stepFrac - 0.5) / 0.5) * 0.16,
                        }}
                      />
                    </div>
                  ) : null}

                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: '50%',
                      height: 3,
                      marginTop: -1.5,
                      background: '#06090F',
                      boxShadow: '0 1px 0 rgba(255,255,255,0.08)',
                      zIndex: 10,
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      left: 6,
                      top: '50%',
                      width: 6,
                      height: 16,
                      marginTop: -8,
                      borderRadius: 3,
                      background: '#334155',
                      zIndex: 11,
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      right: 6,
                      top: '50%',
                      width: 6,
                      height: 16,
                      marginTop: -8,
                      borderRadius: 3,
                      background: '#334155',
                      zIndex: 11,
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
