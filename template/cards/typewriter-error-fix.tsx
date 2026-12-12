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

export const CONFIG = {
  eyebrow: '先纠偏一个最常见的误区',
  prefix: '决定长期能不能赚到钱的，从来不是',
  wrongWord: '一味压低售价',
  rightWord: '自动化复购闭环',
  subNote: '靠低价只能换来一锤子买卖，靠复利结构才越做越轻松',
  wrongColor: '#DC2626',
  rightColor: '#15803D',
  background: '#FAF9F4',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,

  muted: false,
  sfxVolume: 0.6,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  key_mech: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAFAAADxQBZWVlZWVlZWVlZWVlZWVlZWVlZg4ODg4ODg4ODg4ODg4ODg4ODg4OsrKysrKysrKysrKysrKysrKysrNbW1tbW1tbW1tbW1tbW1tbW1tbW//////////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAPiAAAAAAAAA8UJ3W9VAAAAAAD/+zDEAAAG5Lk/FBKAASKVbPMSMAAg1CwAApmN3m5AUhGzn85/kb85CVO//+hG853U5zuh3IRhMBw+gDh8+sHwO+J3g/ky74nHA+/L2CUlz/W0ptAAApASPDaAVttr6Uj6ySE0UC5jinjDMD1MM7717QS2PPTmZ3jl5oT+WbbRYxssAhIsFxLLB+811tZvQs2FG/+Nva5pdnpdbpL/+zLEA4AIbKmXuMKAEQ0XLTeeMABG0IhQKAADBrY2IXG1tfi/QpPs8CCjlVCC8yFfdRgo0SpZRN2nRDWcvsfSrspP2FHqLoP1cuaBAEGf8GFW3zTXapogrg4yRnuZBc0NQw85Fa4rtU21LIzLHQCFL7r+vgi/6qqa1Yf/+q1abQ/PXP+M2pS51aGFQLJp57+sGg7/agmpJZD2AwDV//syxAQACDSvT4ewYcEcFGh1hgw4DiHVWBUxKxROhJD10tH13T1t5dfhSpq35lavxuZl9azaL/P+kgo9V3LWSch4IUwMiYl6FZH2rds8eCXY9bY40iwACwRBCFEO5SEojiSZmRaqiTD2WeVRQPhaoGwshWwZn3bNRP+7PtDtyWn+mGHKdX81+DrGlUl6KgVv/qS0avyVAbkcbV9bAP/7MsQDgAhYVTmMJGWBAQvkAYYMUabJDNDuUzixHgqdUGyUUqC7BEhx1ptsskjKVmFLMqMZ0o06CR6tEOpWTGQ0PMKaw4E4wAtcRLK/mUlXrOATR1XDfhDGUrpkIHATlNmwwEGwzkzKarHJuqjsdDHCy37xRPoUNGmus2Kytz/k7x+9+NhNNiuXv9r5f/3/jaI0eD3YWOy0bWAwCAL/+zDEBgEH+FUIDJhjCL8EVBj0pFBEiYSpjX8KTNV4zqvVqqTCv5jlC8Lcx8+TbJIFBTTTsTYWUJ435/xNhQn4u/9f/+b02E+bFBIQElHMVZPA2EB4lRIioeXUXUXCAkNP4LBIXFWapoVFBYW/6xUWEgef7f/xYXFVTEFNRTMuMTAxIChiZXRhIDMpVVVVVVVVVVVVVVVVVVVVVVU=',
  pen_scribble: 'data:audio/mpeg;base64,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',
  type_backspace: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAGAAAEYgBNTU1NTU1NTU1NTU1NTU1NcHBwcHBwcHBwcHBwcHBwcHCUlJSUlJSUlJSUlJSUlJSUuLi4uLi4uLi4uLi4uLi4uLjc3Nzc3Nzc3Nzc3Nzc3Nzc3P////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAQUAAAAAAAABGJ40iAwAAAAAAD/+zDEAAAHbJVCFDQAARGRbZcSkAD0REQqghNwMDFwXFz7QUFFDsAACwcLi7CgpSIlcvcO/8vaC59om9oLn2ibvAu45wfEZ/h/iM/w/y71AheAABpAoyj56KMRyBBlsE5CtRgyFCUDIEOsCwXIns5DvMZOGhYmjsvygICSSBhlmrU9fkiSe1fkiPdNxQX/CJRt3+goUQwERB4yfPL/+zLEA4AIdI1MPYYAAQmKqfWEjDg/DUBU9M7ywrhrNZy6sw/zvDihgWKzad3EwgnBs80tMSqev29ay9BbWD6CDP/7VZpaWl0zu/XYsHJI0+5YijBQAABc2AIUIjhgMEAhBFCCSEjJwqYIzzRfEBUSuJVB3MMBjCluZbjOAlg24GpYKHniiCrMZWdtKp6m3f7pWdQVBfYSRCAV2oBK//syxASACExTS6wwwUEblSg2slAAgeUN0FOPB0B9szN1wdrTgmCUD8CSMpWzkvF3+5/eSoCCbhpZARDRxqZoAxeNSZJIGC/6k+9zXAmpwlaBJQAJmDAQDhKWbwS9035mZmJPGsZ5r89A2UyUJiQeAd0F7B5TGehVKOUaMlzOhro+ZJhJ3fqzPp6UYSFmg088to7/+epVEYoyEJbI4//7MsQDgAfwaz4Zh4ABGA8m1zTAAFaBVDHDbF1pdJL1wv/Hmnn6nyAnXlPYQtgDfOYpoKGqlkiRMEtUbQ3ql9a9bxN0a2yGahZFEiExcxIfgAAFYHEC5fhwTGTSFaXhp3/bvi1lnLCKWwHw8rQTM+SBwRGn9llo0uquTaGTxwtQ9MsPru12W5KVfrEL5BUXDS+jvtUBainvu9EAAAD/+zDEBIAIRHM9OPSAARqa6AMSsAAmihRMh8Pobt8/X0IYJYLhfI2LkOussiGmo6wJCiMklpRWOxhJ3jkdqbcoyRJPKPu7TCiH7v/uMIcBKsrJ+CcUMvGCOWickTNE6qBvBBE7XJJglDScLS8mU50OY99LnFrio+a/riZZ/X8dVCcsTPnB3//z/P5uOwlolCZq4Au/oR6AkB4nH1r/+zLEA4IHvG0eHMYAAMQJEtQQmDBnTolE6M5EEGokmJKEoyMlz3snK5cdCUCQEgJAeEYxd637VatXWsuXLlz1g1lj3BpyYKgt8FQ0ePAiCRkYBtEfYSJISKAwIWIFlnGnFlHmHhYWFhb/6hYWFRUVFTHiwsLCwuKior/ULExBTUUzLjEwMSAoYmV0YSAzKaqqqqqqqqqqqqqqqqqq',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  key_mech: 0.095,
  pen_scribble: 0.26,
  type_backspace: 0.12,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'key_mech', frame: 8, vol: 0.3, rate: 0.95 }, // 误区词逐字键入 #1
  { name: 'key_mech', frame: 14, vol: 0.3, rate: 1.01 }, // 误区词逐字键入 #2
  { name: 'key_mech', frame: 20, vol: 0.3, rate: 0.98 }, // 误区词逐字键入 #3
  { name: 'key_mech', frame: 26, vol: 0.3, rate: 1.04 }, // 误区词逐字键入 #4
  { name: 'pen_scribble', frame: 34, vol: 0.48 }, // 红色斜线划掉误区词
  { name: 'type_backspace', frame: 46, vol: 0.38, rate: 1.02 }, // 退格键删改清空 #1
  { name: 'type_backspace', frame: 52, vol: 0.38, rate: 0.95 }, // 退格键删改清空 #2
  { name: 'key_mech', frame: 60, vol: 0.34, rate: 0.98 }, // 正解结论高速重新键入 #1
  { name: 'key_mech', frame: 66, vol: 0.34, rate: 1.04 }, // 正解结论高速重新键入 #2
  { name: 'key_mech', frame: 72, vol: 0.34, rate: 1.01 }, // 正解结论高速重新键入 #3
  { name: 'key_mech', frame: 78, vol: 0.34, rate: 1.07 }, // 正解结论高速重新键入 #4
  { name: 'check_ok', frame: 83, vol: 0.56 }, // 正解金句打字落定亮起
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.6, overrides }) => {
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

export default function TypewriterErrorFix(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const enterPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const wrongChars = Array.from(cfg.wrongWord);
  const rightChars = Array.from(cfg.rightWord);

  // Timeline:
  // 8..30: type wrongWord
  // 34..42: red strike across wrongWord
  // 46..58: backspace delete wrongWord
  // 60..84: type rightWord
  let displayWord = '';
  let isWrongPhase = true;
  let strikeP = 0;

  if (frame < 46) {
    const cnt = Math.floor(
      interpolate(frame, [8, 30], [0, wrongChars.length], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }),
    );
    displayWord = wrongChars.slice(0, cnt).join('');
    strikeP = interpolate(frame, [34, 42], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else if (frame < 58) {
    const rem = Math.ceil(
      interpolate(frame, [46, 57], [wrongChars.length, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }),
    );
    displayWord = wrongChars.slice(0, rem).join('');
  } else {
    isWrongPhase = false;
    const cnt = Math.floor(
      interpolate(frame, [60, 82], [0, rightChars.length], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }),
    );
    displayWord = rightChars.slice(0, cnt).join('');
  }

  const caretOn = frame >= 8 && frame < 94 && frame % 12 < 7;
  const donePop = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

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
          background: 'radial-gradient(ellipse 86% 76% at 50% 42%, #FAF9F4 0%, #EAE4D7 88%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 180px 60px',
          boxSizing: 'border-box',
          gap: 36,
        }}
      >
        <div
          style={{
            padding: '8px 24px',
            borderRadius: 999,
            background: '#18181B',
            color: '#FACC15',
            fontSize: 28,
            fontWeight: 900,
            opacity: enterPop,
          }}
        >
          {cfg.eyebrow}
        </div>

        <div
          style={{
            fontSize: 56,
            fontWeight: 900,
            color: '#3F3F46',
            textAlign: 'center',
            opacity: enterPop,
          }}
        >
          {cfg.prefix}
        </div>

        {/* Inline Typing & Correction Stage */}
        <div
          style={{
            minWidth: 820,
            height: 176,
            padding: '0 56px',
            borderRadius: 28,
            background: isWrongPhase ? '#FFFFFF' : '#18181B',
            border: isWrongPhase
              ? `3.5px solid ${cfg.wrongColor}`
              : `4px solid ${cfg.rightColor}`,
            boxShadow: isWrongPhase
              ? '0 16px 40px rgba(220, 38, 38, 0.14)'
              : '0 26px 64px rgba(21, 128, 61, 0.28)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            opacity: enterPop,
            transform: `scale(${!isWrongPhase ? 1 + 0.03 * donePop : 1})`,
          }}
        >
          <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
            <span
              style={{
                fontSize: 84,
                fontWeight: 900,
                color: isWrongPhase ? cfg.wrongColor : '#FACC15',
                letterSpacing: '0.02em',
                whiteSpace: 'nowrap',
              }}
            >
              {displayWord}
            </span>
            {caretOn && (
              <span
                style={{
                  display: 'inline-block',
                  width: 8,
                  height: 78,
                  background: isWrongPhase ? cfg.wrongColor : '#34D399',
                  marginLeft: 8,
                }}
              />
            )}

            {/* Strikethrough Bar */}
            {strikeP > 0 && (
              <div
                style={{
                  position: 'absolute',
                  left: -12,
                  right: -12,
                  top: '50%',
                  height: 10,
                  marginTop: -5,
                  borderRadius: 6,
                  background: cfg.wrongColor,
                  transformOrigin: 'left center',
                  transform: `scaleX(${strikeP}) rotate(-2deg)`,
                }}
              />
            )}
          </div>
        </div>

        <div
          style={{
            fontSize: 34,
            fontWeight: 800,
            color: '#18181B',
            textAlign: 'center',
            opacity: donePop,
            transform: `translateY(${(1 - donePop) * 14}px)`,
          }}
        >
          {cfg.subNote}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
