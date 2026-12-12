import React, { useId } from 'react';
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
  durationInFrames: 114,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  maskWord: '差价',
  eyebrow: '穿破表面噪音 · 直达核心',
  headline: '所有暴利生意的本质，都是结构性信息差',
  metric: '毛利差 5.8×',
  background: '#090B10',
  startFrame: 0,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.64,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  curtain_whoosh: 'data:audio/mpeg;base64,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',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  curtain_whoosh: 0.24,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 38, vol: 0.62 }, // 镜头穿字放大穿过镂空字符通道
  { name: 'check_ok', frame: 64, vol: 0.54 }, // 明亮正文舞台完全打开定格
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

export default function TextAsWindowMask(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);
  const uid = useId().replace(/:/g, '');

  const enterPop = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const zoomThrough = interpolate(frame, [38, 68], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });

  const maskScale = 1 + Math.pow(zoomThrough, 2.2) * 22;
  const maskOpacity = interpolate(frame, [62, 72], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const flowShift = interpolate(frame, [0, 72], [0, 180], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const revealPop = spring({
    frame: Math.max(0, frame - 64),
    fps,
    config: { damping: 16, stiffness: 165 },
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
          background: '#090B10',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Inner Rich Layer seen through the masked text & after zoom-through */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(${135 + flowShift * 0.15}deg, #1E3A8A 0%, #D9481E 52%, #F59E0B 100%)`,
          }}
        >
          {/* Flowing diagonal stripes inside the window */}
          <div
            style={{
              position: 'absolute',
              inset: -200,
              backgroundImage:
                'repeating-linear-gradient(45deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 24px, transparent 24px, transparent 56px)',
              transform: `translateX(${flowShift}px)`,
            }}
          />

          {/* Revealed Stage Card after Zoom Through */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'radial-gradient(ellipse 85% 75% at 50% 45%, #FAF9F4 0%, #EAE4D7 90%)',
              opacity: zoomThrough,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 200px 54px',
              boxSizing: 'border-box',
              textAlign: 'center',
              gap: 32,
            }}
          >
            <div
              style={{
                padding: '10px 28px',
                borderRadius: 999,
                background: '#18181B',
                color: '#FACC15',
                fontSize: 28,
                fontWeight: 900,
                opacity: revealPop,
              }}
            >
              {cfg.eyebrow}
            </div>
            <div
              style={{
                fontSize: 78,
                fontWeight: 900,
                color: '#18181B',
                lineHeight: 1.2,
                opacity: revealPop,
                transform: `scale(${0.92 + 0.08 * revealPop})`,
              }}
            >
              {cfg.headline}
            </div>
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 108,
                fontWeight: 900,
                color: '#D9481E',
                lineHeight: 1,
                opacity: revealPop,
              }}
            >
              {cfg.metric}
            </div>
          </div>
        </div>

        {/* SVG Cutout Mask Curtain */}
        {maskOpacity > 0.01 && (
          <svg
            width={1920}
            height={1080}
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              opacity: maskOpacity,
            }}
          >
            <defs>
              <mask id={`txt-hole-${uid}`}>
                <rect width={1920} height={1080} fill="#FFFFFF" />
                <g
                  transform={`translate(960, 540) scale(${(maskScale * enterPop).toFixed(3)})`}
                >
                  <text
                    x={0}
                    y={135}
                    textAnchor="middle"
                    fill="#000000"
                    fontFamily={cfg.fontFamily}
                    fontSize={410}
                    fontWeight={900}
                    letterSpacing="0.06em"
                  >
                    {cfg.maskWord}
                  </text>
                </g>
              </mask>
            </defs>
            <rect
              width={1920}
              height={1080}
              fill="#090B10"
              mask={`url(#txt-hole-${uid})`}
            />
          </svg>
        )}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
