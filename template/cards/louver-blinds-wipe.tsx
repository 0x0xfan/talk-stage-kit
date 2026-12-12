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
  durationInFrames: 120,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  beforeTag: 'BEFORE · 表面苦力玩法',
  beforeTitle: '盲目铺货打价格战，累死一天赚几十',
  beforeMetric: '毛利 11%',
  afterTag: 'AFTER · 自动化标准品',
  afterTitle: '卡住刚需高频词 + API 秒发，躺着稳收复购',
  afterMetric: '毛利 64%',
  afterNote: '单单自动回执 · 零囤货零客服扯皮',
  background: '#090D16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.58,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  receipt_feed: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAIAAAFnAA8PDw8PDw8PDw8PDxYWFhYWFhYWFhYWFh0dHR0dHR0dHR0dHR0kJCQkJCQkJCQkJCQrKysrKysrKysrKysrMjIyMjIyMjIyMjIyOTk5OTk5OTk5OTk5OT///////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAK+AAAAAAAABZwT+EmKAAAAAAD/+zDEAAAGzJU/FDMAASEKrzsMgAAAAIAQ/+JuAJXd+f/ZohyYACEHJkyd3n/u//He73+4iI/u7jHvWiHIEDgf/lP1ghyjonh/iMPyEtEO7OqmasiswYISAdv/Dl9OI0nA6zBSjKd9DOzqyDxrGHXeELXAM+gQBIafLhFzWzKadyQIykjM3k1OcyECCBc2M6Qs3jR6eYp2dUUk0ST/+zLEBAAIhG19/MQAEQyJsDzEjOIYMfFRNjSCUsVKVwkCO2wcFg8OIrHBNE8cPIuiDC5e47xlb1ksIBbK35ttS+oZYZmxq//AY8oOAZ6VUnXE1UOzMpppJEwMLlR+yAweQB1AWEhCSmyVIT0F1l2lUPk+VADYngERImjGbJ5QBhcWYxppykUntgSKlv+RYE07n3+IKomqhVRFJNIk//syxAQACGRPf+YEchEVEi5+mDAAmAgBMEYBQ6DeAFqFZorGwjHy7HWvnFS2z1KYN4akM9i2tFngiEAkBSIFKjBjv4zWn1RYek7foImVdkrP/3U7qplkIAcfK44NDs+Kx2NKdMcR625ZGrSMSRa5chQIZ9MpormYRL/+WWbApCBh0gb2gwYYQME/Wq+ZqDDESg0WLo21AFottttskv/7MsQDgAh9F4+4IoAZBJFu+5JwAsbbjbTDAA/kvsgxiDi9BJsgdYoaYgcQuKGOyys5UFWGCAgXSpam+IM7LX6WJ0IjE5qferefZGvlZf/4uijREOiqyC6KGVYoEYgIweLgcKm3YSnzWgiaKiQhVGfzjTXIuhfdTGelkdphn/qg+OC0o31WoPEH/Q/xYWqFhYSXaGiZZ1VEIogkCDL/+zDEBQAIjJN15hRykPwN7rzAilIiOeCWJAfjrYeSmsQoTlEblA5ruR0biu7jR3uCh6r/IysOX/v2I/rGJx3dLDIDDFhQWZ6Q3ljul2Z9TREuyqaiUSQBRfjcsL7EgDZwMG0BEoPVxUO2eyY1PM+dAaCIlI2u5A4QGGMhQClHipYNPFhb/FWfFfWkzM/yypvLqYdmNxokBCZPnEP/+zLEBoAI9G+H9PGAMQkS8LcKgALwc5rnIhqmbk4c6lTi5huKeAUGDUIyf9BI7OoE5ZSnYopHQOGFQITOKwIU+so0AE3W//DayMEw4OtdUBhttdY5ZJYmkEgiGgB8+oVGMNIA6B98WqH9Ks8aEYla+cUqCpi7RUmhR2SfieZ//03KGif5PJGjP9GASC3fd6zjnQu8hnZzNMkEDD+v//syxAWACPiTZfyTAAENimy+kjAA7ihgRyRnzApgJcFp6/mTZW0ZJd3Lbf/8vnbHv/cZmZm7s2Xfty2i/EBtQjE4PrC4Qyb6KQhFwvGi82YurC8y6qpcxUSQcP4xz1sQdCqImExUlCpYYWoCtzrNA3VUszcKGiyIVDUSxKCuIgaBkNeIjx6JXfWd8qCoK8NSr4lDRY8q/i8Rw5U03//7MsQDgAhhG04YFAAI8qDeQ4JQAdiNLf4/fLZn/xAJJNRg5NJj/zIKM6Fcgedx/9PoNEeFnSMQv/+7c8fVKPJoSULCEpUf//Fy5bf/0aD0kv/4VEJkMY2UupdDGmMbKVqlLmMaYyiJUAYAhUSDws6l+VqGFmQz2mM3838xm/+UpUAYAmEg8LOC/+ILkE1MQU1FMy4xMDEgKGJldGE=',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  receipt_feed: 0.18,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'receipt_feed', frame: 24, vol: 0.46 }, // 八条百叶窗条带波浪翻转切景
  { name: 'check_ok', frame: 72, vol: 0.56 }, // 新解法大舞台完全翻转到位
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.58, overrides }) => {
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

export default function LouverBlindsWipe(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const strips = 8;
  const stripW = 1920 / strips;

  const badgePop = spring({
    frame: Math.max(0, frame - 72),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  const renderBeforeScene = () => (
    <div
      style={{
        width: 1920,
        height: 1080,
        background: 'radial-gradient(ellipse 80% 70% at 50% 45%, #272226 0%, #111319 80%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 220px',
        boxSizing: 'border-box',
        fontFamily: cfg.fontFamily,
      }}
    >
      <span
        style={{
          padding: '8px 24px',
          borderRadius: 999,
          background: 'rgba(239,68,68,0.18)',
          border: '1.5px solid rgba(248,113,113,0.5)',
          color: '#FCA5A5',
          fontFamily: cfg.monoFontFamily,
          fontSize: 22,
          fontWeight: 900,
        }}
      >
        {cfg.beforeTag}
      </span>
      <div
        style={{
          fontSize: 64,
          fontWeight: 900,
          color: '#E2E8F0',
          textAlign: 'center',
          marginTop: 32,
          lineHeight: 1.24,
        }}
      >
        {cfg.beforeTitle}
      </div>
      <div
        style={{
          fontFamily: cfg.monoFontFamily,
          fontSize: 132,
          fontWeight: 900,
          color: '#F87171',
          marginTop: 40,
          lineHeight: 1,
        }}
      >
        {cfg.beforeMetric}
      </div>
    </div>
  );

  const renderAfterScene = () => (
    <div
      style={{
        width: 1920,
        height: 1080,
        background: 'radial-gradient(ellipse 80% 70% at 50% 45%, #0F2B28 0%, #07131A 80%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 200px',
        boxSizing: 'border-box',
        fontFamily: cfg.fontFamily,
      }}
    >
      <span
        style={{
          padding: '10px 28px',
          borderRadius: 999,
          background: 'rgba(16,185,129,0.2)',
          border: '2px solid #34D399',
          color: '#34D399',
          fontFamily: cfg.monoFontFamily,
          fontSize: 24,
          fontWeight: 900,
        }}
      >
        {cfg.afterTag}
      </span>
      <div
        style={{
          fontSize: 66,
          fontWeight: 900,
          color: '#F8FAFC',
          textAlign: 'center',
          marginTop: 34,
          lineHeight: 1.24,
        }}
      >
        {cfg.afterTitle}
      </div>
      <div
        style={{
          fontFamily: cfg.monoFontFamily,
          fontSize: 146,
          fontWeight: 900,
          color: '#34D399',
          marginTop: 36,
          lineHeight: 1,
          textShadow: '0 12px 44px rgba(16,185,129,0.35)',
        }}
      >
        {cfg.afterMetric}
      </div>
      <div
        style={{
          marginTop: 36,
          padding: '12px 32px',
          borderRadius: 999,
          background: '#10B981',
          color: '#062018',
          fontSize: 26,
          fontWeight: 900,
          opacity: frame >= 72 ? badgePop : 1,
          transform: `scale(${frame >= 72 ? 0.88 + 0.12 * badgePop : 1})`,
        }}
      >
        ✓ {cfg.afterNote}
      </div>
    </div>
  );

  // Once all strips complete flipping (>= 76), render seamless whole scene
  const allFlipped = frame >= 76;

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
          background: '#090D16',
          overflow: 'hidden',
        }}
      >
        {allFlipped ? (
          renderAfterScene()
        ) : (
          <div style={{ position: 'absolute', inset: 0, perspective: 2000 }}>
            {Array.from({ length: strips }).map((_, i) => {
              const st = 24 + i * 4;
              const flip = interpolate(frame, [st, st + 22], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: Easing.inOut(Easing.cubic),
              });
              const deg = flip * 180;
              const isBack = deg >= 90;
              // Keep text upright when flipped past 90deg
              const displayRot = isBack ? deg - 180 : deg;

              return (
                <div
                  key={`lb-${i}`}
                  style={{
                    position: 'absolute',
                    left: i * stripW,
                    top: 0,
                    width: stripW + 1,
                    height: 1080,
                    overflow: 'hidden',
                    transform: `rotateY(${displayRot.toFixed(2)}deg)`,
                    boxShadow:
                      flip > 0.05 && flip < 0.95
                        ? '0 0 24px rgba(0,0,0,0.65)'
                        : 'none',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      left: -i * stripW,
                      top: 0,
                      width: 1920,
                      height: 1080,
                    }}
                  >
                    {isBack ? renderAfterScene() : renderBeforeScene()}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
