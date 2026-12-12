import React from 'react';
import {
  AbsoluteFill,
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
  durationInFrames: 132,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  prefix: 'ERA TRANSITION // 时代分水岭',
  years: [2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026],
  oldHeadline: '旧时代：砸广告铺渠道就能野蛮生长',
  newHeadline: '新时代：唯有「高频复购 + 自动化降本」才能活下来',
  subPoints: ['流量获客成本翻了 4 倍', '粗放一次性卖货已彻底失灵'],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.64,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  num_tick: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAEAAADKQBqampqampqampqampqampqampqampqamqcnJycnJycnJycnJycnJycnJycnJycnJyczs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv////////////////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAXcAAAAAAAAAylXgWbDAAAAAAD/+zDEAAAGkO9PlBEAAS6c7rMQgAB3VJoAAABg3JRuMfLMn0qQn8hPSpCN+RuepyNO9JwAQyvRpCf////nO5AMWBDgnLv4fwfW+0K22y1IJMYBAAABRHKn0uQypRCh7PMighiZVeSKcf/SGFzKwVMmy7vKyv8fTno8pM1///K9RNxRkdU3Yy4/enQYtyvChMoB9MIs9ap5qamZeGn/+zLEAwBIXMd7/MEAMPoLsLyQpk4kBKYXuqDpkUsUKwUlYSlxOOUrRk0w4ERzlNldm2iuyalrRfvyopP//cpSnOQUcr0mUEY9Ia0kgTYOZs8hE1VRERD3Wghkrg+eIBQQmEBYcaXUbd7JgiPCyJDsjmA2OHuFnRECp4KqQaOAzFj4mO//mtlYrWK1NQLJGpM1Z4iXiYdo9Y2wA/PN//syxAYACNDjdeSIcXEUnyRA8KAAtzdAkFQFEpYmtkKsrG0KwMT9DGMYy/5iCuZXmda5TJ/6rNf9l5k3DKykyzhS9I1DRywh4yKkTISq1qGEMZ6aTVa1r+Va1/a5b5QWdVZrVZFVAFD7lVGC1/K18ODV6uoKFh4qNHMtfPrTTDatyKm/IrNataqHIsUcohB9MXw3kmoAFgAIMBiCaP/7MsQEA8ZwKMpDBGhAAAA0gAAABC1VR9MoIFQzFRQWqFhUi7xUVFvwKKizYsLiN31C+Kios2LC4qRd4qKNgsJKTEFNRTMuMTAxIChiZXRhIDMpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=',
  reel_stop: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAGAAAEYgBNTU1NTU1NTU1NTU1NTU1NcHBwcHBwcHBwcHBwcHBwcHCUlJSUlJSUlJSUlJSUlJSUuLi4uLi4uLi4uLi4uLi4uLjc3Nzc3Nzc3Nzc3Nzc3Nzc3P////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAO+AAAAAAAABGIcIJXYAAAAAAD/+zDEAAAHBEE4VYSAASAQ7fcyoAIAYANI1vAhByweKGwSvHTa/FMX3Yeu9nb935QAcAYGwTFaPVEArFaNvRACAPnxACDogDGo50YIdDaAP2oGHwHA4GAAAAABgBGmI6IMulZK8EAVxYmqinUNtwxyBJ+MC206F6BN4RCsAt2MURYihFDP/BucYiKK/+PTiElkP6AmCKoBxTjAABf/+zLEAwIIMDM2/cMAKPkF446yIAC5I1LkKhQxyZjWMoPd8I5yujOpQMPBNCGCGvX4zDtmVAEJw4klsU6KTCjkw3FQNFUBXCmILsU4a3ftf8AAAJgLYvwkM+4hSAUZ6YkkAk+QgooKifmGpdGpdlMGAhQdEoNB0qCobeCoKxKCsRAziJlKaujMfosss+3/ov+MQaIwoxQF/3HpSIiM//syxAcACLyXTBm5AAEejKu3MvACxVv+efg8y2MoEcQYXwPNBvblwnEw/MTaLM9A0XFbk2RAg//lstFcvF3+/pF4xETfygjDBr/mStsiKAIllsttggAAAAAAByGkgSLbYZF8EiJ5KkyfP2IMYaPeoaOq8J8XMJKBowanMQw4EbBg4/ZT1iL6dfPn28byuaLuK8JeLrq1/K4YBmDEX//7MsQEAAgYu0oZuYABHY+ogzjQAP2XmRBBpEh/1OHZSRowBmjADgC1f3C94guL7/FKDKEaOP/ybKROGBj/+T51I0Uj//m4mCAD/5M4ZMOBsaBrO3ZaFswuKDGqkKoIcC4iCePgZhMNGh14JI8wIAWWAFEAPwDmE6MWBPRwiUki5jxjE4liayLJedLpkpKr/Owkn9qlVQBRww7jhKb/+zDEA4EGuD8WXZGAASCiH9jwjQEs+ru2dVqarS2dZv7O3cIxhgJxNE+4mg9USOkTsFeeOuMPDSlcZ3+v7rda3FavoBAAGBORyMyVYpZZWGiXWFhekdhwM2zqqxp+3GhsepSa0tSX61JjwoCrVVgrnV9m6vsx+TRyZmMmh7cZm+NyoKaplPcMN8FJKgDYS0BdQCLE1EhsMiECeFT/+zLECAAJJFDwDD0gSMsL1uTzDGF1EqoKsTJUtwifisGrSautW3FliqGUklpKopkqliUWlL5uMnXTHY+w8Z8LhXxuWuHWFRf6aK+KyblIQiRdYAK6USLUA8YtEkDFwtVLLY5GUoIFUMjstjkassBOJRA1cNVFVTKqSrttWqmyrFdMQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVV',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  num_tick: 0.057,
  reel_stop: 0.122,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 24, vol: 0.38, rate: 0.94 }, // 年份机械滚筒加速翻越 #1
  { name: 'num_tick', frame: 40, vol: 0.38 }, // 年份机械滚筒加速翻越 #2
  { name: 'num_tick', frame: 56, vol: 0.38, rate: 1.08 }, // 年份机械滚筒加速翻越 #3
  { name: 'reel_stop', frame: 72, vol: 0.72 }, // 滚筒急停锁定 2026 染成炙金高光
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

export default function YearOdometerJump(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const rollP = interpolate(frame, [20, 74], [0, cfg.years.length - 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const isNew = rollP >= cfg.years.length - 1.05;
  const glowP = interpolate(frame, [68, 90], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const cardP = spring({
    frame: Math.max(0, frame - 74),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const itemH = 260;

  return (
    <AbsoluteFill style={{ background: '#09090B', overflow: 'hidden' }}>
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
          background: isNew
            ? 'radial-gradient(ellipse at 50% 42%, rgba(245, 158, 11, 0.24) 0%, #09090B 68%)'
            : 'radial-gradient(ellipse at 50% 42%, #1E242E 0%, #09090B 72%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Top Cinematic Prefix */}
        <div
          style={{
            fontFamily: cfg.monoFontFamily,
            fontSize: 22,
            fontWeight: 900,
            color: isNew ? '#FBBF24' : '#71717A',
            letterSpacing: '0.24em',
            marginBottom: 26,
          }}
        >
          {cfg.prefix}
        </div>

        {/* Old vs New Top Headline */}
        <div
          style={{
            fontSize: 44,
            fontWeight: 900,
            color: isNew ? '#FEFCE8' : '#A1A1AA',
            marginBottom: 42,
            textAlign: 'center',
          }}
        >
          {isNew ? cfg.newHeadline : cfg.oldHeadline}
        </div>

        {/* Giant Mechanical Year Odometer Drum */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            padding: '28px 56px',
            borderRadius: 30,
            background: '#111318',
            border: `4px solid ${isNew ? '#F59E0B' : '#3F3F46'}`,
            boxShadow: isNew
              ? '0 32px 84px rgba(245, 158, 11, 0.35)'
              : '0 24px 60px rgba(0, 0, 0, 0.6)',
            position: 'relative',
          }}
        >
          {/* Fixed "20" */}
          <div
            style={{
              height: itemH,
              display: 'flex',
              alignItems: 'center',
              fontFamily: cfg.monoFontFamily,
              fontSize: 230,
              fontWeight: 900,
              color: isNew ? '#FEF08A' : '#E4E4E7',
              lineHeight: 1,
            }}
          >
            20
          </div>

          {/* Rolling last 2 digits window */}
          <div
            style={{
              width: 310,
              height: itemH,
              overflow: 'hidden',
              position: 'relative',
              background: '#09090B',
              borderRadius: 20,
              border: '2px solid #27272A',
            }}
          >
            <div
              style={{
                transform: `translateY(${-rollP * itemH}px)`,
              }}
            >
              {cfg.years.map((yr, idx) => (
                <div
                  key={yr}
                  style={{
                    height: itemH,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 230,
                    fontWeight: 900,
                    color: idx === cfg.years.length - 1 ? '#F59E0B' : '#A1A1AA',
                    lineHeight: 1,
                  }}
                >
                  {String(yr).slice(2)}
                </div>
              ))}
            </div>
            {/* Center mechanical split shadow line */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: '50%',
                height: 3,
                background: 'rgba(0, 0, 0, 0.55)',
                pointerEvents: 'none',
              }}
            />
          </div>
        </div>

        {/* Bottom 2 Proof Pills after arrival in 2026 */}
        <div
          style={{
            marginTop: 50,
            display: 'flex',
            gap: 28,
            opacity: cardP * glowP,
            transform: `translateY(${(1 - cardP) * 20}px)`,
          }}
        >
          {cfg.subPoints.map((pt, pi) => (
            <div
              key={pi}
              style={{
                padding: '18px 34px',
                borderRadius: 16,
                background: 'rgba(245, 158, 11, 0.14)',
                border: '2px solid rgba(251, 191, 36, 0.5)',
                fontSize: 28,
                fontWeight: 800,
                color: '#FEF3C7',
              }}
            >
              ▸ {pt}
            </div>
          ))}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
