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
  durationInFrames: 135,
};

export type TickerFact = {
  tag: string;
  text: string;
  metric: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_FACTS: TickerFact[] = [
  { tag: '实测 01', text: '单笔订单从付款到自动回执', metric: '1.8 秒' },
  { tag: '实测 02', text: '跳过二级代理后的真实进货价', metric: '降 73%' },
  { tag: '实测 03', text: '30 天自然复购老客贡献占比', metric: '52.0%' },
  { tag: '实测 04', text: '人工客服日均介入处理耗时', metric: '< 10 分' },
  { tag: '实测 05', text: '单月实收综合净利润率稳态', metric: '64.8%' },
];

export const CONFIG = {
  eyebrow: 'FACT CHECK TICKER',
  title: '五组实盘核验数据，一条比一条实在',
  subtitle: '不是拍脑袋画饼，每一条都是后台跑出来的真实数字。',
  facts: DEFAULT_FACTS,
  background: '#080C17',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.54,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  num_tick: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAEAAADKQBqampqampqampqampqampqampqampqamqcnJycnJycnJycnJycnJycnJycnJycnJyczs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv////////////////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAXcAAAAAAAAAylXgWbDAAAAAAD/+zDEAAAGkO9PlBEAAS6c7rMQgAB3VJoAAABg3JRuMfLMn0qQn8hPSpCN+RuepyNO9JwAQyvRpCf////nO5AMWBDgnLv4fwfW+0K22y1IJMYBAAABRHKn0uQypRCh7PMighiZVeSKcf/SGFzKwVMmy7vKyv8fTno8pM1///K9RNxRkdU3Yy4/enQYtyvChMoB9MIs9ap5qamZeGn/+zLEAwBIXMd7/MEAMPoLsLyQpk4kBKYXuqDpkUsUKwUlYSlxOOUrRk0w4ERzlNldm2iuyalrRfvyopP//cpSnOQUcr0mUEY9Ia0kgTYOZs8hE1VRERD3Wghkrg+eIBQQmEBYcaXUbd7JgiPCyJDsjmA2OHuFnRECp4KqQaOAzFj4mO//mtlYrWK1NQLJGpM1Z4iXiYdo9Y2wA/PN//syxAYACNDjdeSIcXEUnyRA8KAAtzdAkFQFEpYmtkKsrG0KwMT9DGMYy/5iCuZXmda5TJ/6rNf9l5k3DKykyzhS9I1DRywh4yKkTISq1qGEMZ6aTVa1r+Va1/a5b5QWdVZrVZFVAFD7lVGC1/K18ODV6uoKFh4qNHMtfPrTTDatyKm/IrNataqHIsUcohB9MXw3kmoAFgAIMBiCaP/7MsQEA8ZwKMpDBGhAAAA0gAAABC1VR9MoIFQzFRQWqFhUi7xUVFvwKKizYsLiN31C+Kios2LC4qRd4qKNgsJKTEFNRTMuMTAxIChiZXRhIDMpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  num_tick: 0.057,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 14, vol: 0.36, rate: 0.95 }, // 首条实证事实进框定停
  { name: 'num_tick', frame: 54, vol: 0.38 }, // 中段核心事实进框定停
  { name: 'check_ok', frame: 94, vol: 0.5 }, // 压轴实证事实定停亮出
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.54, overrides }) => {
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

export default function VerticalTickerFacts(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const facts = (cfg.facts.length >= 4 ? cfg.facts : DEFAULT_FACTS).slice(0, 5);

  const leftPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  // Scroll focus from index 0 -> 4 over frames 14..94
  const focusIdx = interpolate(frame, [14, 94], [0, facts.length - 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const itemH = 190;
  const itemGap = 24;
  const stepH = itemH + itemGap;
  const viewportCenterY = 440;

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
          background:
            'radial-gradient(ellipse 80% 75% at 65% 50%, #15213B 0%, #080C17 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Left editorial anchor */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 260,
            width: 560,
            opacity: leftPop,
            transform: `translateY(${(1 - leftPop) * 18}px)`,
          }}
        >
          <span
            style={{
              display: 'inline-block',
              padding: '7px 20px',
              borderRadius: 999,
              background: 'rgba(250, 204, 21, 0.16)',
              border: '1px solid rgba(250, 204, 21, 0.45)',
              color: '#FACC15',
              fontFamily: cfg.monoFontFamily,
              fontSize: 20,
              fontWeight: 900,
              letterSpacing: '0.06em',
            }}
          >
            {cfg.eyebrow}
          </span>
          <div
            style={{
              fontSize: 60,
              fontWeight: 900,
              color: '#F8FAFC',
              lineHeight: 1.2,
              marginTop: 24,
            }}
          >
            {cfg.title}
          </div>
          <div
            style={{
              fontSize: 27,
              fontWeight: 600,
              color: '#94A3B8',
              lineHeight: 1.55,
              marginTop: 26,
            }}
          >
            {cfg.subtitle}
          </div>
          <div
            style={{
              marginTop: 48,
              fontFamily: cfg.monoFontFamily,
              fontSize: 24,
              fontWeight: 800,
              color: '#34D399',
            }}
          >
            ✓ 已核验 {Math.min(facts.length, Math.round(focusIdx) + 1)} / {facts.length} 项
          </div>
        </div>

        {/* Right scrolling ticker viewport */}
        <div
          style={{
            position: 'absolute',
            left: 740,
            top: 100,
            width: 1070,
            height: 880,
            overflow: 'hidden',
            opacity: leftPop,
          }}
        >
          {/* Center highlight focus frame */}
          <div
            style={{
              position: 'absolute',
              left: 16,
              right: 16,
              top: viewportCenterY - itemH / 2 - 8,
              height: itemH + 16,
              borderRadius: 26,
              border: '3px solid #FACC15',
              background: 'rgba(250, 204, 21, 0.06)',
              boxShadow: '0 0 40px rgba(250, 204, 21, 0.14)',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          />

          {/* Scrolling items */}
          {facts.map((fact, idx) => {
            const delta = idx - focusIdx;
            const cy = viewportCenterY + delta * stepH;
            const dist = Math.abs(delta);
            const isFocus = dist < 0.45;
            const sc = Math.max(0.88, 1.02 - dist * 0.08);
            const op = Math.max(0.14, 1 - dist * 0.42);

            return (
              <div
                key={`vt-${idx}`}
                style={{
                  position: 'absolute',
                  left: 36,
                  right: 36,
                  top: cy - itemH / 2,
                  height: itemH,
                  borderRadius: 22,
                  background: isFocus ? '#0F172A' : 'rgba(15, 23, 42, 0.72)',
                  border: isFocus
                    ? '1.5px solid rgba(250, 204, 21, 0.4)'
                    : '1px solid rgba(148, 163, 184, 0.16)',
                  padding: '0 40px',
                  boxSizing: 'border-box',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  opacity: op,
                  transform: `scale(${sc.toFixed(4)})`,
                  zIndex: isFocus ? 5 : 2,
                }}
              >
                <div>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 19,
                      fontWeight: 900,
                      color: isFocus ? '#FACC15' : '#64748B',
                    }}
                  >
                    {fact.tag}
                  </span>
                  <div
                    style={{
                      fontSize: isFocus ? 34 : 29,
                      fontWeight: 900,
                      color: isFocus ? '#F8FAFC' : '#94A3B8',
                      marginTop: 8,
                    }}
                  >
                    {fact.text}
                  </div>
                </div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: isFocus ? 54 : 42,
                    fontWeight: 900,
                    color: isFocus ? '#34D399' : '#64748B',
                    flexShrink: 0,
                  }}
                >
                  {fact.metric}
                </div>
              </div>
            );
          })}

          {/* Top & Bottom edge fade masks */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              height: 150,
              background: 'linear-gradient(180deg, #080C17 0%, transparent 100%)',
              pointerEvents: 'none',
              zIndex: 10,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 150,
              background: 'linear-gradient(0deg, #080C17 0%, transparent 100%)',
              pointerEvents: 'none',
              zIndex: 10,
            }}
          />
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
