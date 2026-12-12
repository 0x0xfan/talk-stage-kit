import React from 'react';
import {
  Easing,
  interpolate,
  useCurrentFrame,
  Audio,
  Sequence,
  useVideoConfig,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 150,
};

export const CONFIG = {
  bg: '#EEF2F7',
  ink: '#18181B',
  red: '#FF5338',
  amber: '#F59E0B',
  blue: '#2563EB',
  crimson: '#DC2626',
  green: '#15803D',
  headerTitle: '手绘圈选与下划线标注（pathLength=100 真运笔）',
  timings: {
    circleStart: 12,
    circleDur: 27,
    underlineStart: 42,
    underlineDur: 24,
    crossStart: 69,
    crossDur: 21,
    arrowStart: 93,
    arrowDur: 27,
  },

  muted: false as boolean,
  sfxVolume: 0.58 as number,
  sfxOverrides: {} as Record<string, string>,
} as const;

type MarkerType = 'circle' | 'underline' | 'arrow' | 'cross';

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const sub = (progress: number, from: number, to: number): number => {
  if (to <= from) return progress >= to ? 1 : 0;
  return clamp01((progress - from) / (to - from));
};

function markerPaths(
  type: MarkerType,
  w: number,
  h: number,
): Array<{ d: string; from: number; to: number; weight: number }> {
  switch (type) {
    case 'circle': {
      const px = Math.max(12, w * 0.08);
      const py = Math.max(8, h * 0.16);
      return [
        {
          d: `M 0,${(-py * 0.65).toFixed(1)}
              C ${(w * 0.32).toFixed(1)},${(-py * 1.25).toFixed(1)} ${(w * 0.72).toFixed(1)},${(-py * 1.15).toFixed(1)} ${w},${(-py * 0.6).toFixed(1)}
              C ${(w + px * 1.25).toFixed(1)},${(-py * 0.15).toFixed(1)} ${(w + px * 1.25).toFixed(1)},${(h + py * 0.15).toFixed(1)} ${w},${(h + py * 0.65).toFixed(1)}
              C ${(w * 0.68).toFixed(1)},${(h + py * 1.25).toFixed(1)} ${(w * 0.28).toFixed(1)},${(h + py * 1.2).toFixed(1)} 0,${(h + py * 0.6).toFixed(1)}
              C ${(-px * 1.25).toFixed(1)},${(h + py * 0.15).toFixed(1)} ${(-px * 1.25).toFixed(1)},${(-py * 0.15).toFixed(1)} ${(w * 0.08).toFixed(1)},${(-py * 0.85).toFixed(1)}`,
          from: 0,
          to: 1,
          weight: 0.75,
        },
      ];
    }
    case 'underline':
      return [
        {
          d: `M ${(w * 0.02).toFixed(1)},${(h * 0.56).toFixed(1)}
              C ${(w * 0.18).toFixed(1)},${(h * 0.34).toFixed(1)} ${(w * 0.34).toFixed(1)},${(h * 0.76).toFixed(1)} ${(w * 0.5).toFixed(1)},${(h * 0.54).toFixed(1)}
              C ${(w * 0.66).toFixed(1)},${(h * 0.34).toFixed(1)} ${(w * 0.82).toFixed(1)},${(h * 0.7).toFixed(1)} ${(w * 0.98).toFixed(1)},${(h * 0.48).toFixed(1)}`,
          from: 0,
          to: 0.8,
          weight: 1,
        },
        {
          d: `M ${(w * 0.1).toFixed(1)},${(h * 0.84).toFixed(1)}
              C ${(w * 0.34).toFixed(1)},${(h * 0.68).toFixed(1)} ${(w * 0.62).toFixed(1)},${(h * 0.94).toFixed(1)} ${(w * 0.92).toFixed(1)},${(h * 0.74).toFixed(1)}`,
          from: 0.7,
          to: 1,
          weight: 0.62,
        },
      ];
    case 'arrow':
      return [
        {
          d: `M ${(w * 0.06).toFixed(1)},${(h * 0.86).toFixed(1)}
              C ${(w * 0.24).toFixed(1)},${(h * 0.36).toFixed(1)} ${(w * 0.58).toFixed(1)},${(h * 0.2).toFixed(1)} ${(w * 0.91).toFixed(1)},${(h * 0.24).toFixed(1)}`,
          from: 0,
          to: 0.7,
          weight: 1,
        },
        {
          d: `M ${(w * 0.68).toFixed(1)},${(h * 0.08).toFixed(1)} L ${(w * 0.92).toFixed(1)},${(h * 0.24).toFixed(1)}`,
          from: 0.62,
          to: 0.9,
          weight: 0.9,
        },
        {
          d: `M ${(w * 0.76).toFixed(1)},${(h * 0.52).toFixed(1)} L ${(w * 0.92).toFixed(1)},${(h * 0.24).toFixed(1)}`,
          from: 0.75,
          to: 1,
          weight: 0.9,
        },
      ];
    case 'cross':
    default:
      return [
        {
          d: `M ${(w * 0.06).toFixed(1)},${(h * 0.14).toFixed(1)} C ${(w * 0.34).toFixed(1)},${(h * 0.36).toFixed(1)} ${(w * 0.66).toFixed(1)},${(h * 0.66).toFixed(1)} ${(w * 0.94).toFixed(1)},${(h * 0.88).toFixed(1)}`,
          from: 0,
          to: 0.6,
          weight: 1,
        },
        {
          d: `M ${(w * 0.92).toFixed(1)},${(h * 0.12).toFixed(1)} C ${(w * 0.66).toFixed(1)},${(h * 0.36).toFixed(1)} ${(w * 0.34).toFixed(1)},${(h * 0.64).toFixed(1)} ${(w * 0.08).toFixed(1)},${(h * 0.88).toFixed(1)}`,
          from: 0.45,
          to: 1,
          weight: 1,
        },
      ];
  }
}

const HandDrawnMarker: React.FC<{
  type: MarkerType;
  width: number;
  height: number;
  progress: number;
  color: string;
  strokeWidth?: number;
  label?: string;
  style?: React.CSSProperties;
}> = ({ type, width, height, progress, color, strokeWidth = 5.5, label, style }) => {
  const p = clamp01(progress);
  const paths = markerPaths(type, width, height);
  const labelT = sub(p, 0.35, 0.64);
  const labelPop = Easing.out(Easing.back(2))(labelT);

  return (
    <div
      style={{
        position: 'absolute',
        width,
        height,
        pointerEvents: 'none',
        ...style,
      }}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        style={{ overflow: 'visible', display: 'block' }}
      >
        {paths.map((path, idx) => {
          const local = sub(p, path.from, path.to);
          return (
            <path
              key={idx}
              d={path.d}
              pathLength={100}
              fill="none"
              stroke={color}
              strokeWidth={strokeWidth * path.weight}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="100"
              strokeDashoffset={100 * (1 - local)}
              style={{
                filter: `drop-shadow(0 3px 8px ${color}55)`,
                opacity: local > 0 ? 1 : 0,
              }}
            />
          );
        })}
      </svg>

      {label && p > 0.35 && (
        <div
          style={{
            position: 'absolute',
            top: -38,
            left: '50%',
            transform: `translateX(-50%) scale(${labelPop.toFixed(3)}) rotate(-2.5deg)`,
            backgroundColor: color,
            color: '#FFFFFF',
            fontSize: 15,
            fontWeight: 900,
            padding: '5px 14px',
            borderRadius: 999,
            whiteSpace: 'nowrap',
            boxShadow: `0 8px 18px ${color}66`,
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  pen_scribble: 'data:audio/mpeg;base64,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',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  pen_scribble: 0.26,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'pen_scribble', frame: 12, vol: 0.48, rate: 0.96 }, // 手绘荧光红圈运笔圈选
  { name: 'pen_scribble', frame: 42, vol: 0.48, rate: 1.04 }, // 双层波浪下划线手绘扫出
  { name: 'pen_scribble', frame: 70, vol: 0.46, rate: 0.92 }, // 斜劈否定叉号快速落笔
  { name: 'pen_scribble', frame: 94, vol: 0.48, rate: 1.08 }, // 手绘弯箭头连向结果
  { name: 'check_ok', frame: 110, vol: 0.52 }, // 手绘标注总结结论弹出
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

export default function HandDrawnMarkers(props?: Partial<typeof CONFIG>) {
  const frame = useCurrentFrame();

  const cardP = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const drawProg = (start: number, dur: number): number =>
    interpolate(frame, [start, start + dur], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });

  const circleP = drawProg(CONFIG.timings.circleStart, CONFIG.timings.circleDur);
  const underlineP = drawProg(CONFIG.timings.underlineStart, CONFIG.timings.underlineDur);
  const crossP = drawProg(CONFIG.timings.crossStart, CONFIG.timings.crossDur);
  const arrowP = drawProg(CONFIG.timings.arrowStart, CONFIG.timings.arrowDur);
  const resultPop = interpolate(frame, [110, 126], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.back(1.5)),
  });

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        background: 'linear-gradient(155deg, #F8FAFC 0%, #EEF2F7 54%, #E3EAF3 100%)',
        overflow: 'hidden',
        fontFamily: '"HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
      }}
    >
      {/* 顶部轻量说明 */}
      <div
        style={{
          position: 'absolute',
          top: 22,
          left: 56,
          right: 56,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: cardP,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: 1.5,
              color: CONFIG.red,
              padding: '4px 10px',
              borderRadius: 6,
              backgroundColor: 'rgba(255, 83, 56, 0.1)',
            }}
          >
            VECTOR DRAW · 4 MARKERS
          </span>
          <span style={{ fontSize: 18, fontWeight: 900, color: CONFIG.ink }}>
            {CONFIG.headerTitle}
          </span>
        </div>
        <span style={{ fontSize: 13, fontWeight: 700, color: '#64748B' }}>
          零淡入 · 纯笔画生长
        </span>
      </div>

      {/* 居中干净白底报告摘要卡 */}
      <div
        style={{
          position: 'absolute',
          left: 84,
          top: 76,
          width: 792,
          height: 416,
          backgroundColor: '#FFFFFF',
          borderRadius: 18,
          border: '1px solid #CBD5E1',
          boxShadow: '0 24px 54px rgba(15, 23, 42, 0.1), 0 4px 14px rgba(15, 23, 42, 0.05)',
          padding: '28px 36px',
          boxSizing: 'border-box',
          opacity: cardP,
          transform: `translate3d(0, ${((1 - cardP) * 18).toFixed(2)}px, 0)`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* 摘要卡抬头 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #E2E8F0',
            paddingBottom: 14,
          }}
        >
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#64748B', letterSpacing: 1.2 }}>
              Q4 EFFICIENCY AUDIT REPORT
            </div>
            <div style={{ fontSize: 22, fontWeight: 900, color: CONFIG.ink, marginTop: 2 }}>
              渠道投放效率复盘摘要
            </div>
          </div>
          <span
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: '#475569',
              backgroundColor: '#F1F5F9',
              padding: '6px 12px',
              borderRadius: 8,
            }}
          >
            样本周期：90 天
          </span>
        </div>

        {/* Row 1: 荧光红圈目标 */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 16px',
            backgroundColor: '#F8FAFC',
            borderRadius: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#64748B' }}>
              01 · 搜索长尾词自然留资率
            </div>
            <div style={{ fontSize: 17, fontWeight: 800, color: '#334155', marginTop: 4 }}>
              精准词进店后直接达成有效沟通占比
            </div>
          </div>
          <div style={{ position: 'relative', padding: '4px 14px' }}>
            <span
              style={{
                fontSize: 38,
                fontWeight: 900,
                color: CONFIG.ink,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              24.8%
            </span>
            <HandDrawnMarker
              type="circle"
              width={136}
              height={50}
              progress={circleP}
              color={CONFIG.red}
              strokeWidth={5.5}
              label="核心拐点"
              style={{ left: 2, top: 2 }}
            />
          </div>
        </div>

        {/* Row 2: 波浪双层下划线目标 */}
        <div style={{ padding: '4px 16px' }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#64748B', marginBottom: 6 }}>
            02 · 核心归因结论
          </div>
          <div style={{ position: 'relative', display: 'inline-block', paddingBottom: 14 }}>
            <span style={{ fontSize: 25, fontWeight: 900, color: CONFIG.ink }}>
              长尾精准词贡献了全盘{' '}
              <span style={{ color: CONFIG.amber }}>72% 净增量</span>
            </span>
            <HandDrawnMarker
              type="underline"
              width={446}
              height={22}
              progress={underlineP}
              color={CONFIG.amber}
              strokeWidth={5}
              style={{ left: 0, bottom: -2 }}
            />
          </div>
        </div>

        {/* Row 3: 左侧斜劈叉号 + 弯箭头 + 右侧优化结论 */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: 8,
            borderTop: '1px dashed #E2E8F0',
          }}
        >
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 16, fontWeight: 700, color: '#64748B' }}>
              旧泛投单次成本：
            </span>
            <div style={{ position: 'relative', padding: '4px 10px' }}>
              <span
                style={{
                  fontSize: 26,
                  fontWeight: 900,
                  color: '#475569',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                ¥ 148 / 次
              </span>
              <HandDrawnMarker
                type="cross"
                width={136}
                height={42}
                progress={crossP}
                color={CONFIG.crimson}
                strokeWidth={5.5}
                style={{ left: 0, top: 0 }}
              />
            </div>
          </div>

          {/* 弯曲牵引箭头 */}
          <HandDrawnMarker
            type="arrow"
            width={118}
            height={54}
            progress={arrowP}
            color={CONFIG.blue}
            strokeWidth={5}
            style={{ left: 298, top: 2 }}
          />

          <div
            style={{
              backgroundColor: '#ECFDF5',
              border: '1.5px solid #86EFAC',
              borderRadius: 12,
              padding: '10px 18px',
              transform: `scale(${(0.86 + 0.14 * resultPop).toFixed(3)})`,
              opacity: clamp01(0.35 + 0.65 * resultPop),
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 800, color: CONFIG.green }}>
              结构精简后成本
            </div>
            <div
              style={{
                fontSize: 28,
                fontWeight: 900,
                color: CONFIG.green,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              ¥ 42 / 次
            </div>
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
