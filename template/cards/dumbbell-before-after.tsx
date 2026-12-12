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

export type DumbbellRow = {
  label: string;
  beforePos: number; // 0..100 visual track position
  afterPos: number;
  beforeText: string;
  afterText: string;
  deltaTag: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_ROWS: DumbbellRow[] = [
  {
    label: '首单转化率',
    beforePos: 18,
    afterPos: 74,
    beforeText: '1.4%',
    afterText: '5.6%',
    deltaTag: '4.0×',
  },
  {
    label: '单均耗时',
    beforePos: 22,
    afterPos: 88,
    beforeText: '42 分',
    afterText: '3 分',
    deltaTag: '-93%',
  },
  {
    label: '30 日复购率',
    beforePos: 24,
    afterPos: 68,
    beforeText: '16%',
    afterText: '44%',
    deltaTag: '+28pp',
  },
  {
    label: '单人日承载量',
    beforePos: 14,
    afterPos: 92,
    beforeText: '20 单',
    afterText: '160 单',
    deltaTag: '8.0×',
  },
];

export const CONFIG = {
  title: '流程标准化前后，四项核心指标的跨度',
  beforeLegend: '优化前（纯人工）',
  afterLegend: '优化后（自动化）',
  rows: DEFAULT_ROWS,
  accentColor: '#10B981',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.56,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  meter_rise: 'data:audio/mpeg;base64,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',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  meter_rise: 0.48,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'meter_rise', frame: 28, vol: 0.44 }, // 哑铃连杆向右拉长扩张
  { name: 'check_ok', frame: 64, vol: 0.54 }, // 全组差值量化徽章落定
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

export default function DumbbellBeforeAfter(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const rows = (cfg.rows.length >= 3 ? cfg.rows : DEFAULT_ROWS).slice(0, 4);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const trackLeft = 460;
  const trackW = 920;
  const rowTop = 270;
  const rowPitch = 162;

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
          background: 'linear-gradient(155deg, #F7F9FC 0%, #EEF2F7 55%, #E3EAF3 100%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 130,
            right: 130,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          <span style={{ fontSize: 56, fontWeight: 900, color: '#18181B' }}>{cfg.title}</span>
          <div style={{ display: 'flex', gap: 28 }}>
            <span style={{ fontSize: 26, fontWeight: 700, color: '#64748B' }}>
              ● {cfg.beforeLegend}
            </span>
            <span style={{ fontSize: 26, fontWeight: 800, color: '#059669' }}>
              ● {cfg.afterLegend}
            </span>
          </div>
        </div>

        {rows.map((r, idx) => {
          const y = rowTop + idx * rowPitch;
          const bPop = spring({
            frame: Math.max(0, frame - (10 + idx * 5)),
            fps,
            config: { damping: 16, stiffness: 170 },
          });
          const pull = interpolate(frame, [20 + idx * 8, 46 + idx * 8], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });
          const badgePop = spring({
            frame: Math.max(0, frame - (48 + idx * 8)),
            fps,
            config: { damping: 13, stiffness: 190 },
          });

          const x1 = trackLeft + (r.beforePos / 100) * trackW;
          const x2 = trackLeft + (r.afterPos / 100) * trackW;
          const curX2 = x1 + (x2 - x1) * pull;

          return (
            <React.Fragment key={`db-${idx}`}>
              {/* Row label */}
              <div
                style={{
                  position: 'absolute',
                  left: 130,
                  top: y - 22,
                  width: 290,
                  textAlign: 'right',
                  fontSize: 34,
                  fontWeight: 900,
                  color: '#1E293B',
                  opacity: bPop,
                }}
              >
                {r.label}
              </div>

              {/* Background Track */}
              <div
                style={{
                  position: 'absolute',
                  left: trackLeft,
                  top: y - 3,
                  width: trackW,
                  height: 6,
                  borderRadius: 999,
                  background: 'rgba(100, 116, 139, 0.16)',
                  opacity: bPop,
                }}
              />

              {/* Active Barbell Segment */}
              <div
                style={{
                  position: 'absolute',
                  left: x1,
                  top: y - 7,
                  width: Math.max(0, curX2 - x1),
                  height: 14,
                  borderRadius: 999,
                  background: `linear-gradient(90deg, #94A3B8 0%, ${cfg.accentColor} 100%)`,
                }}
              />

              {/* Before Dot + Label */}
              <div
                style={{
                  position: 'absolute',
                  left: x1 - 18,
                  top: y - 18,
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: '#FFFFFF',
                  border: '6px solid #64748B',
                  transform: `scale(${bPop})`,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: x1 - 70,
                  top: y - 64,
                  width: 140,
                  textAlign: 'center',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 28,
                  fontWeight: 800,
                  color: '#64748B',
                  opacity: bPop,
                }}
              >
                {r.beforeText}
              </div>

              {/* After Dot + Label */}
              <div
                style={{
                  position: 'absolute',
                  left: curX2 - 22,
                  top: y - 22,
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  background: cfg.accentColor,
                  border: '6px solid #FFFFFF',
                  boxShadow: '0 10px 26px rgba(16, 185, 129, 0.36)',
                  opacity: pull > 0.05 ? 1 : 0,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: curX2 - 80,
                  top: y - 72,
                  width: 160,
                  textAlign: 'center',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 34,
                  fontWeight: 900,
                  color: '#065F46',
                  opacity: pull,
                }}
              >
                {r.afterText}
              </div>

              {/* Delta Badge */}
              <div
                style={{
                  position: 'absolute',
                  left: trackLeft + trackW + 48,
                  top: y - 30,
                  width: 220,
                  height: 60,
                  borderRadius: 16,
                  background: '#18181B',
                  color: '#FACC15',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 34,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 12px 28px rgba(24, 24, 27, 0.2)',
                  opacity: badgePop,
                  transform: `scale(${0.75 + 0.25 * badgePop})`,
                }}
              >
                {r.deltaTag}
              </div>
            </React.Fragment>
          );
        })}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
