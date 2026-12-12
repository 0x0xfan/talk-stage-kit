import React from 'react';
import {
  AbsoluteFill,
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

  muted: false,
  sfxVolume: 0.66,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  receipt_feed: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAIAAAFnAA8PDw8PDw8PDw8PDxYWFhYWFhYWFhYWFh0dHR0dHR0dHR0dHR0kJCQkJCQkJCQkJCQrKysrKysrKysrKysrMjIyMjIyMjIyMjIyOTk5OTk5OTk5OTk5OT///////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAK+AAAAAAAABZwT+EmKAAAAAAD/+zDEAAAGzJU/FDMAASEKrzsMgAAAAIAQ/+JuAJXd+f/ZohyYACEHJkyd3n/u//He73+4iI/u7jHvWiHIEDgf/lP1ghyjonh/iMPyEtEO7OqmasiswYISAdv/Dl9OI0nA6zBSjKd9DOzqyDxrGHXeELXAM+gQBIafLhFzWzKadyQIykjM3k1OcyECCBc2M6Qs3jR6eYp2dUUk0ST/+zLEBAAIhG19/MQAEQyJsDzEjOIYMfFRNjSCUsVKVwkCO2wcFg8OIrHBNE8cPIuiDC5e47xlb1ksIBbK35ttS+oZYZmxq//AY8oOAZ6VUnXE1UOzMpppJEwMLlR+yAweQB1AWEhCSmyVIT0F1l2lUPk+VADYngERImjGbJ5QBhcWYxppykUntgSKlv+RYE07n3+IKomqhVRFJNIk//syxAQACGRPf+YEchEVEi5+mDAAmAgBMEYBQ6DeAFqFZorGwjHy7HWvnFS2z1KYN4akM9i2tFngiEAkBSIFKjBjv4zWn1RYek7foImVdkrP/3U7qplkIAcfK44NDs+Kx2NKdMcR625ZGrSMSRa5chQIZ9MpormYRL/+WWbApCBh0gb2gwYYQME/Wq+ZqDDESg0WLo21AFottttskv/7MsQDgAh9F4+4IoAZBJFu+5JwAsbbjbTDAA/kvsgxiDi9BJsgdYoaYgcQuKGOyys5UFWGCAgXSpam+IM7LX6WJ0IjE5qferefZGvlZf/4uijREOiqyC6KGVYoEYgIweLgcKm3YSnzWgiaKiQhVGfzjTXIuhfdTGelkdphn/qg+OC0o31WoPEH/Q/xYWqFhYSXaGiZZ1VEIogkCDL/+zDEBQAIjJN15hRykPwN7rzAilIiOeCWJAfjrYeSmsQoTlEblA5ruR0biu7jR3uCh6r/IysOX/v2I/rGJx3dLDIDDFhQWZ6Q3ljul2Z9TREuyqaiUSQBRfjcsL7EgDZwMG0BEoPVxUO2eyY1PM+dAaCIlI2u5A4QGGMhQClHipYNPFhb/FWfFfWkzM/yypvLqYdmNxokBCZPnEP/+zLEBoAI9G+H9PGAMQkS8LcKgALwc5rnIhqmbk4c6lTi5huKeAUGDUIyf9BI7OoE5ZSnYopHQOGFQITOKwIU+so0AE3W//DayMEw4OtdUBhttdY5ZJYmkEgiGgB8+oVGMNIA6B98WqH9Ks8aEYla+cUqCpi7RUmhR2SfieZ//03KGif5PJGjP9GASC3fd6zjnQu8hnZzNMkEDD+v//syxAWACPiTZfyTAAENimy+kjAA7ihgRyRnzApgJcFp6/mTZW0ZJd3Lbf/8vnbHv/cZmZm7s2Xfty2i/EBtQjE4PrC4Qyb6KQhFwvGi82YurC8y6qpcxUSQcP4xz1sQdCqImExUlCpYYWoCtzrNA3VUszcKGiyIVDUSxKCuIgaBkNeIjx6JXfWd8qCoK8NSr4lDRY8q/i8Rw5U03//7MsQDgAhhG04YFAAI8qDeQ4JQAdiNLf4/fLZn/xAJJNRg5NJj/zIKM6Fcgedx/9PoNEeFnSMQv/+7c8fVKPJoSULCEpUf//Fy5bf/0aD0kv/4VEJkMY2UupdDGmMbKVqlLmMaYyiJUAYAhUSDws6l+VqGFmQz2mM3838xm/+UpUAYAmEg8LOC/+ILkE1MQU1FMy4xMDEgKGJldGE=',
  reel_stop: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAGAAAEYgBNTU1NTU1NTU1NTU1NTU1NcHBwcHBwcHBwcHBwcHBwcHCUlJSUlJSUlJSUlJSUlJSUuLi4uLi4uLi4uLi4uLi4uLjc3Nzc3Nzc3Nzc3Nzc3Nzc3P////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAO+AAAAAAAABGIcIJXYAAAAAAD/+zDEAAAHBEE4VYSAASAQ7fcyoAIAYANI1vAhByweKGwSvHTa/FMX3Yeu9nb935QAcAYGwTFaPVEArFaNvRACAPnxACDogDGo50YIdDaAP2oGHwHA4GAAAAABgBGmI6IMulZK8EAVxYmqinUNtwxyBJ+MC206F6BN4RCsAt2MURYihFDP/BucYiKK/+PTiElkP6AmCKoBxTjAABf/+zLEAwIIMDM2/cMAKPkF446yIAC5I1LkKhQxyZjWMoPd8I5yujOpQMPBNCGCGvX4zDtmVAEJw4klsU6KTCjkw3FQNFUBXCmILsU4a3ftf8AAAJgLYvwkM+4hSAUZ6YkkAk+QgooKifmGpdGpdlMGAhQdEoNB0qCobeCoKxKCsRAziJlKaujMfosss+3/ov+MQaIwoxQF/3HpSIiM//syxAcACLyXTBm5AAEejKu3MvACxVv+efg8y2MoEcQYXwPNBvblwnEw/MTaLM9A0XFbk2RAg//lstFcvF3+/pF4xETfygjDBr/mStsiKAIllsttggAAAAAAByGkgSLbYZF8EiJ5KkyfP2IMYaPeoaOq8J8XMJKBowanMQw4EbBg4/ZT1iL6dfPn28byuaLuK8JeLrq1/K4YBmDEX//7MsQEAAgYu0oZuYABHY+ogzjQAP2XmRBBpEh/1OHZSRowBmjADgC1f3C94guL7/FKDKEaOP/ybKROGBj/+T51I0Uj//m4mCAD/5M4ZMOBsaBrO3ZaFswuKDGqkKoIcC4iCePgZhMNGh14JI8wIAWWAFEAPwDmE6MWBPRwiUki5jxjE4liayLJedLpkpKr/Owkn9qlVQBRww7jhKb/+zDEA4EGuD8WXZGAASCiH9jwjQEs+ru2dVqarS2dZv7O3cIxhgJxNE+4mg9USOkTsFeeOuMPDSlcZ3+v7rda3FavoBAAGBORyMyVYpZZWGiXWFhekdhwM2zqqxp+3GhsepSa0tSX61JjwoCrVVgrnV9m6vsx+TRyZmMmh7cZm+NyoKaplPcMN8FJKgDYS0BdQCLE1EhsMiECeFT/+zLECAAJJFDwDD0gSMsL1uTzDGF1EqoKsTJUtwifisGrSautW3FliqGUklpKopkqliUWlL5uMnXTHY+w8Z8LhXxuWuHWFRf6aK+KyblIQiRdYAK6USLUA8YtEkDFwtVLLY5GUoIFUMjstjkassBOJRA1cNVFVTKqSrttWqmyrFdMQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVV',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  receipt_feed: 0.18,
  reel_stop: 0.122,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'receipt_feed', frame: 8, vol: 0.4, rate: 0.92 }, // 机械翻牌牌面错峰翻折 #1
  { name: 'receipt_feed', frame: 16, vol: 0.4, rate: 0.97 }, // 机械翻牌牌面错峰翻折 #2
  { name: 'receipt_feed', frame: 24, vol: 0.4, rate: 1.02 }, // 机械翻牌牌面错峰翻折 #3
  { name: 'receipt_feed', frame: 32, vol: 0.4, rate: 1.06 }, // 机械翻牌牌面错峰翻折 #4
  { name: 'receipt_feed', frame: 38, vol: 0.4, rate: 1.04 }, // 机械翻牌牌面错峰翻折 #5
  { name: 'reel_stop', frame: 44, vol: 0.7 }, // 所有字格齐刷刷拍停亮出结论
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.66, overrides }) => {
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
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
