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
  durationInFrames: 126,
};

export type BulletItem = {
  label: string;
  sub: string;
  actual: number;
  target: number;
  max: number;
  display: string;
  delta: string;
  beat: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_ITEMS: BulletItem[] = [
  {
    label: '单笔综合毛利率',
    sub: '目标 35%',
    actual: 48,
    target: 35,
    max: 60,
    display: '48.0%',
    delta: '+13.0pp 超标',
    beat: true,
  },
  {
    label: '日均自动成交单',
    sub: '目标 40 单',
    actual: 62,
    target: 40,
    max: 80,
    display: '62 单',
    delta: '+55% 超标',
    beat: true,
  },
  {
    label: '30 天老客复购',
    sub: '目标 30%',
    actual: 44,
    target: 30,
    max: 60,
    display: '44.0%',
    delta: '+14.0pp 超标',
    beat: true,
  },
  {
    label: '售后退款率',
    sub: '红线 < 3.0%',
    actual: 1.4,
    target: 3.0,
    max: 6.0,
    display: '1.4%',
    delta: '远低于警戒线',
    beat: true,
  },
];

export const CONFIG = {
  title: '实测第 30 天：四项经营指标对比行业基准线',
  items: DEFAULT_ITEMS,
  background: '#F4F6FA',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.56,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'check_ok', frame: 68, vol: 0.56 }, // 四项指标全部冲破红色目标线
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.56, overrides }) => {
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

export default function BulletTargetGauge(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const items = (cfg.items.length >= 3 ? cfg.items : DEFAULT_ITEMS).slice(0, 4);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const barLeft = 510;
  const barW = 940;
  const rowStart = 250;
  const rowH = 182;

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
          background: '#F4F6FA',
          backgroundImage:
            'linear-gradient(rgba(15,23,42,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.04) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 110,
            right: 110,
            fontSize: 54,
            fontWeight: 900,
            color: '#0F172A',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Legend */}
        <div
          style={{
            position: 'absolute',
            top: 170,
            left: barLeft,
            display: 'flex',
            alignItems: 'center',
            gap: 36,
            fontSize: 21,
            fontWeight: 700,
            color: '#475569',
            opacity: titlePop,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 28, height: 14, borderRadius: 4, background: '#CBD5E1' }} />
            灰阶 = 行业区间（差/良/优）
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 6, height: 22, borderRadius: 2, background: '#EF4444' }} />
            红线 = 及格目标线
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 28, height: 14, borderRadius: 4, background: '#0F172A' }} />
            深条 = 实测表现
          </span>
        </div>

        {items.map((item, idx) => {
          const y = rowStart + idx * rowH;
          const rowPop = spring({
            frame: Math.max(0, frame - (8 + idx * 7)),
            fps,
            config: { damping: 16, stiffness: 160 },
          });
          const grow = interpolate(frame, [18 + idx * 12, 48 + idx * 12], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });
          const badgePop = spring({
            frame: Math.max(0, frame - (48 + idx * 10)),
            fps,
            config: { damping: 14, stiffness: 190 },
          });

          const actualPct = Math.min(1, (item.actual / item.max) * grow);
          const targetPct = Math.min(1, item.target / item.max);

          return (
            <div
              key={`bl-${idx}`}
              style={{
                position: 'absolute',
                left: 110,
                top: y,
                width: 1700,
                height: 152,
                borderRadius: 22,
                background: '#FFFFFF',
                border: '1.5px solid #DCE3EE',
                boxShadow: '0 8px 24px rgba(15,23,42,0.04)',
                opacity: rowPop,
                transform: `translateY(${(1 - rowPop) * 16}px)`,
              }}
            >
              {/* Left label */}
              <div
                style={{
                  position: 'absolute',
                  left: 34,
                  top: 0,
                  bottom: 0,
                  width: 340,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                }}
              >
                <div style={{ fontSize: 30, fontWeight: 900, color: '#0F172A' }}>
                  {item.label}
                </div>
                <div
                  style={{
                    fontSize: 21,
                    fontWeight: 700,
                    color: '#64748B',
                    marginTop: 6,
                  }}
                >
                  {item.sub}
                </div>
              </div>

              {/* Bullet gauge track */}
              <div
                style={{
                  position: 'absolute',
                  left: barLeft - 110,
                  top: 44,
                  width: barW,
                  height: 64,
                  borderRadius: 12,
                  overflow: 'hidden',
                  background: '#E2E8F0',
                }}
              >
                {/* Qualitative bands: poor / ok / good */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: '45%',
                    background: '#CBD5E1',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: '45%',
                    top: 0,
                    bottom: 0,
                    width: '30%',
                    background: '#DDE4EE',
                  }}
                />

                {/* Actual measure bar */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 17,
                    height: 30,
                    width: `${(actualPct * 100).toFixed(2)}%`,
                    borderRadius: 6,
                    background:
                      grow > 0.7 && item.beat
                        ? 'linear-gradient(90deg, #0F172A 0%, #059669 100%)'
                        : '#0F172A',
                  }}
                />

                {/* Target vertical marker */}
                <div
                  style={{
                    position: 'absolute',
                    left: `${(targetPct * 100).toFixed(2)}%`,
                    top: 4,
                    bottom: 4,
                    width: 6,
                    marginLeft: -3,
                    borderRadius: 3,
                    background: '#EF4444',
                    boxShadow: '0 0 8px rgba(239,68,68,0.45)',
                  }}
                />
              </div>

              {/* Right readout & delta */}
              <div
                style={{
                  position: 'absolute',
                  right: 36,
                  top: 0,
                  bottom: 0,
                  width: 310,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 40,
                    fontWeight: 900,
                    color: '#0F172A',
                  }}
                >
                  {item.display}
                </div>
                <div
                  style={{
                    marginTop: 6,
                    padding: '4px 14px',
                    borderRadius: 999,
                    background: 'rgba(16,185,129,0.14)',
                    color: '#047857',
                    fontSize: 20,
                    fontWeight: 900,
                    opacity: badgePop,
                    transform: `scale(${0.82 + 0.18 * badgePop})`,
                  }}
                >
                  {item.delta}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
