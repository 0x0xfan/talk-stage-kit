import React from 'react';
import {
  AbsoluteFill,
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
  durationInFrames: 138,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '同一天 24 小时：为什么一边越干越累，另一边越睡越富？',
  leftHeader: '纯人工手动模式',
  rightHeader: '自动化系统杠杆',
  moments: [
    { time: '09:00', left: '手动翻几十条消息逐个回复', right: '系统自动筛选高意向直接成单', trig: 18 },
    { time: '15:00', left: '边处理售后扯皮边核对表格', right: '零干预自动履约并累计 68 笔订单', trig: 46 },
    { time: '23:00', left: '熬夜整理明天清单 · 利润 ¥280', right: '到期老客自动复购 · 净利 ¥2,450', trig: 74, final: true },
  ],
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
  { name: 'num_tick', frame: 18, vol: 0.4, rate: 0.95 }, // 清晨时刻双屏对比展开
  { name: 'check_ok', frame: 74, vol: 0.54 }, // 晚间复利收网平行结局定格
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

export default function SplitScreenParallelDay(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  return (
    <AbsoluteFill style={{ background: '#090D14', overflow: 'hidden' }}>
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
          fontFamily: cfg.fontFamily,
          display: 'flex',
        }}
      >
        {/* Left Cold Grey/Red Backdrop */}
        <div
          style={{
            flex: 1,
            height: '100%',
            background: 'linear-gradient(180deg, #171B24 0%, #1C1216 100%)',
          }}
        />
        {/* Right Warm Emerald Backdrop */}
        <div
          style={{
            flex: 1,
            height: '100%',
            background: 'linear-gradient(180deg, #0E1F1D 0%, #091513 100%)',
          }}
        />

        {/* Center vertical film splice line */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 155,
            bottom: 70,
            width: 4,
            background: 'rgba(148, 163, 184, 0.25)',
            transform: 'translateX(-50%)',
          }}
        />

        {/* Top Shared Headline */}
        <div
          style={{
            position: 'absolute',
            top: 52,
            left: 100,
            right: 100,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 14}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Column Headers */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            top: 164,
            width: 720,
            textAlign: 'center',
            padding: '16px 0',
            borderRadius: 14,
            background: 'rgba(239, 68, 68, 0.16)',
            border: '2px solid rgba(248, 113, 113, 0.45)',
            fontSize: 30,
            fontWeight: 900,
            color: '#FCA5A5',
          }}
        >
          {cfg.leftHeader}
        </div>
        <div
          style={{
            position: 'absolute',
            right: 120,
            top: 164,
            width: 720,
            textAlign: 'center',
            padding: '16px 0',
            borderRadius: 14,
            background: 'rgba(16, 185, 129, 0.18)',
            border: '2px solid rgba(52, 211, 153, 0.6)',
            fontSize: 30,
            fontWeight: 900,
            color: '#6EE7B7',
          }}
        >
          {cfg.rightHeader}
        </div>

        {/* 3 Synchronized Parallel Time Rows */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            right: 120,
            top: 292,
            display: 'flex',
            flexDirection: 'column',
            gap: 44,
          }}
        >
          {cfg.moments.map((m, mi) => {
            const p = spring({
              frame: Math.max(0, frame - m.trig),
              fps,
              config: { damping: 16, stiffness: 165 },
            });
            const isFinal = Boolean(m.final);
            return (
              <div
                key={mi}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 220px 1fr',
                  alignItems: 'center',
                  opacity: p,
                  transform: `translateY(${(1 - p) * 20}px)`,
                }}
              >
                {/* Left action card */}
                <div
                  style={{
                    padding: '34px 36px',
                    borderRadius: 20,
                    background: isFinal ? 'rgba(127, 29, 29, 0.5)' : 'rgba(30, 41, 59, 0.72)',
                    border: isFinal ? '2.5px solid #EF4444' : '1.5px solid rgba(148, 163, 184, 0.25)',
                    fontSize: 30,
                    fontWeight: isFinal ? 900 : 700,
                    color: isFinal ? '#FECACA' : '#CBD5E1',
                    textAlign: 'right',
                    lineHeight: 1.4,
                  }}
                >
                  {m.left}
                </div>

                {/* Center Clock Pill */}
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <div
                    style={{
                      padding: '14px 30px',
                      borderRadius: 999,
                      background: isFinal ? '#FACC15' : '#0F172A',
                      border: `3px solid ${isFinal ? '#FEF08A' : '#475569'}`,
                      color: isFinal ? '#111827' : '#F8FAFC',
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 30,
                      fontWeight: 900,
                      boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
                    }}
                  >
                    {m.time}
                  </div>
                </div>

                {/* Right action card */}
                <div
                  style={{
                    padding: '34px 36px',
                    borderRadius: 20,
                    background: isFinal
                      ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.32), rgba(6, 78, 59, 0.9))'
                      : 'rgba(6, 78, 59, 0.45)',
                    border: isFinal ? '3px solid #34D399' : '1.5px solid rgba(52, 211, 153, 0.4)',
                    fontSize: 30,
                    fontWeight: 900,
                    color: isFinal ? '#ECFDF5' : '#D1FAE5',
                    lineHeight: 1.4,
                    boxShadow: isFinal ? '0 18px 46px rgba(16, 185, 129, 0.28)' : 'none',
                  }}
                >
                  {m.right}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
