import React from 'react';
import {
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

  muted: false,
  sfxVolume: 0.64,
  sfxOverrides: {} as Record<string, string>,
};

export type TactileCalculatorProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const KEYPAD: string[][] = [
  ['AC', '÷', '×', '−'],
  ['7', '8', '9', '+'],
  ['4', '5', '6', '='],
  ['1', '2', '3', '0'],
];


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  calc_press: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAGAAAEYgBNTU1NTU1NTU1NTU1NTU1NcHBwcHBwcHBwcHBwcHBwcHCUlJSUlJSUlJSUlJSUlJSUuLi4uLi4uLi4uLi4uLi4uLjc3Nzc3Nzc3Nzc3Nzc3Nzc3P////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJATwAAAAAAAABGLQi2gEAAAAAAD/+zDEAAAHXNs61DGACP6KrrcSYAAAOgAB/xABKEEFu7mgGBnELfc/T///nU65oESgAgqfCqInXd93PRE3AABP///347/u7wOeIzPH4CPwEbaFElF0GEEkAoBA1AAdTmuzgX62U3BY/VL83JcBB8lxstsSmn+dsvB8JHz1MgfNrFmnVhfMqezlz71Z714n+WX+UtlCUACDv8fSihz/+zLEBgAJGNtjGJMAAQCTq4MSYAGefotNiZFBI5dUhUQhfWtO7Op1yTvs+NLvbfpt3mtlpR///9fvdTlTh3v///c//mSjURUsS/gdEUiJrP5fpeXgRrQfY+TkWsQ7V5VCNFWW2HkyiKVZmz3b55BqlKpy6bmFSe6LFVbN0B3gmmHPmjaV4GfxgoT/3+ad/8hnyhZK61aZDYqzGayG//syxAWACPyRi7iWgBEDD+xTmGAABAAP7I+eX7a843pQMWfeBPjCH0F1Ij0LikaS7GiCC21I1NYwZE/3RW7Ly4ktA2NKLWS4wEGsZ+aC93/pJ6zUgACWjoJgbLhmdmVXNOmjZlKIo6TQCaiW1ttFwgXWV6uN8P3x/jo5uIt9M1IDAGelzAkF3uCVpJY1VU1f3T1dCmZoVCIw0E7wE//7MsQFAAikW1/gMGHBDobpMAYYKR2J4SrgOrCmYj0YjlkJwq1TS1IykCiAZRr+xw1YdwdJCq+FUV5E6SKj0kpZ49klW6AB9CAKZekNLpoOCNN4EkBFgoC4JFQ2JRuWjpUWGCUVYKkQJkUsIwa0XVKBS6LtG6rbxVASRGezqapmXfV+J0Hqtr3/LZv8v32TfGd/XlEW7qAAGDVQ+Ij/+zDEBIAH4EU9ICRhyScUpJQEjDlMNlAqVEooCxGEQ0TUKkSQsnGFUpwfKcuYlsFuOOhd/Elfvy6OSijXfr8fOxcy57Zx3/Rl2uUAkARLH2aeFWxSFQMqkpECQJMkIZSFVQoUCoUBKgKgNIwESq7KFASMmoC22TUS0DCqpeykzUmwxfKwFfC+aSWEcb8Kb/i5FE3fxaSlaTRTToH/+zLEA4PEwAMTQARgEAAANIAAAARRUyUMmQlF9EsSoY9ZEJQE2zr+FTLlEXC1rv/jLv/oTEFNRTMuMTAxIChiZXRhIDMpVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
  key_enter: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAGAAAEYgBNTU1NTU1NTU1NTU1NTU1NcHBwcHBwcHBwcHBwcHBwcHCUlJSUlJSUlJSUlJSUlJSUuLi4uLi4uLi4uLi4uLi4uLjc3Nzc3Nzc3Nzc3Nzc3Nzc3P////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAUvAAAAAAAABGKq9a4XAAAAAAD/+zDEAAAHVMszNBEACRMN8rcYYAIAUAoAAD4AYAf/+d/56NOc6AYt0JOdDnkZTnnO/oQDOeQIIJIQjav9TizkAwMsACP/wBkA74Bg74DIBtLWNdtttZJAgmJAKABWw5hplKOB2JLOTJaLDPXxJLn5lmiwinR3c6ZIsg/7a+72LOJJ2t0Egt7uJgK/v6xV7TP/lgRDiimbZgROciz/+zLEA4AIdEVRHYGAAQsLqPGGCHC4rssReT6F8b81YlUin7j9VQzKQoFd1UiJgZy8sKHhp0FQmeFQlDctBo65r2CUqdYIgKdsoJOcWf9L9HDQwKEjTqloBA0FVYA19kJRj8AERJqlJQfGyVxg5guEOWBzBc0piQpQ3BvJNDrEPHnFjyIVEThhm0AqLIXbJPauxmu5dQpCZmQl14CG//syxAQACHyHQYwkYcEPFGlw9I2eY8oJCwJBtdkVi4BlA6iPvOiGDKSohqPeHtkakdll8qVXyPuYm0j4wcNRR50JrLSuzNsvhVqkMrnSSffeHI3I2wakAsBHo275anP9Jnk3IhkMtKAeSFqQhtxPRO1UyDw/jkamjzyNLDR52bE+RH8nUmvZhWix4KB8YbcqFEXYTMIAKkAPwAwuwP/7MsQEAAh4cy81pIAI74vlmzBQAORP7a13HkIhrF4YlDUjnYZrrwBNAjiVMMfNRS9TxZOiqUaz/wrKyUfisWiqXwysY81EVUuvEU4s6///6AAlRkAAQAGDueJWft/sLkUoZRutTWK9NW6Jiw1bAKpToatBZG16MowLHnXBhkki51MkScrLmg/S1Hu/TSikGg2JBYNhEEQAAAABPQf/+zDECAAJlK09uLaAAK2A5GuYMAKGgzydUb5vw/zU3MuXDjF5fl8xSL+tHxCh+EgC6HsxPDiLx345CiNwLYJYHLVmSn/JAfh9KRLFhvEQv6TIAErElJNUABA1sDSQkRInkWrMuLEaMeIzIMsI7yvRsCrCJk9/T70pv72f6ABEhtOcAao+C1QkCuJAoOEscgVr9uypHNW/d/+K+L7/+zLED4PEXBb+54hiAAAANIAAAASW+z/STEFNRTMuMTAxIChiZXRhIDMpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq',
  coin_cash: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  calc_press: 0.115,
  key_enter: 0.114,
  coin_cash: 0.48,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'calc_press', frame: 12, vol: 0.56, rate: 0.96 }, // 物理按键 1 按下更新账目
  { name: 'calc_press', frame: 42, vol: 0.58 }, // 物理按键 2 按下更新账目
  { name: 'calc_press', frame: 72, vol: 0.6, rate: 1.06 }, // 物理按键 3 按下更新账目
  { name: 'key_enter', frame: 102, vol: 0.66 }, // 按下等号键汇总结算
  { name: 'coin_cash', frame: 107, vol: 0.64 }, // 弹出最终利润总结徽章
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.64, overrides }) => {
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
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
