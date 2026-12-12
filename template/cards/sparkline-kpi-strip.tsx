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

export type KpiSparkItem = {
  label: string;
  targetNum: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  delta: string;
  good: boolean;
  color: string;
  points: number[]; // normalized 0..1
  sub: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_KPIS: KpiSparkItem[] = [
  {
    label: '单日自动成交单量',
    targetNum: 86,
    suffix: ' 单',
    delta: '↑ +184%',
    good: true,
    color: '#38BDF8',
    points: [0.18, 0.24, 0.31, 0.42, 0.39, 0.56, 0.72, 0.85, 0.96],
    sub: '近 30 天稳步爬坡趋势',
  },
  {
    label: '单笔实收综合净利率',
    targetNum: 49.4,
    suffix: '%',
    decimals: 1,
    delta: '↑ +16.2pp',
    good: true,
    color: '#34D399',
    points: [0.35, 0.38, 0.44, 0.52, 0.59, 0.68, 0.76, 0.86, 0.94],
    sub: '剔除投流与接口成本后',
  },
  {
    label: '单单人工介入耗时',
    targetNum: 0.4,
    suffix: ' 分',
    decimals: 1,
    delta: '↓ -91% 省时',
    good: true,
    color: '#FBBF24',
    points: [0.92, 0.84, 0.72, 0.58, 0.44, 0.3, 0.22, 0.14, 0.1],
    sub: '从 4.5 分钟降至几乎零介入',
  },
  {
    label: '30 天老客复购占比',
    targetNum: 52,
    suffix: '%',
    delta: '↑ +2.6×',
    good: true,
    color: '#A78BFA',
    points: [0.22, 0.28, 0.34, 0.45, 0.53, 0.62, 0.74, 0.83, 0.92],
    sub: '超过一半营收来自自然回头客',
  },
];

export const CONFIG = {
  title: '跑通自动化第 30 天，四项核心经营指标走势',
  kpis: DEFAULT_KPIS,
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.52,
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
  { name: 'check_ok', frame: 68, vol: 0.54 }, // 四条微趋势折线全部抵达最新峰值
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.52, overrides }) => {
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

export default function SparklineKpiStrip(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const kpis = (cfg.kpis.length >= 4 ? cfg.kpis : DEFAULT_KPIS).slice(0, 4);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const cardW = 824;
  const cardH = 356;
  const gapX = 52;
  const gapY = 44;
  const startX = 110;
  const startY = 210;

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
            'radial-gradient(ellipse 85% 75% at 50% 45%, #162238 0%, #0B1120 78%)',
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
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {kpis.map((kpi, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const x = startX + col * (cardW + gapX);
          const y = startY + row * (cardH + gapY);

          const pop = spring({
            frame: Math.max(0, frame - (8 + idx * 7)),
            fps,
            config: { damping: 15, stiffness: 165 },
          });

          const draw = interpolate(frame, [16 + idx * 8, 66 + idx * 8], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });

          const badgePop = spring({
            frame: Math.max(0, frame - (54 + idx * 7)),
            fps,
            config: { damping: 13, stiffness: 190 },
          });

          const val = kpi.targetNum * draw;
          const valStr =
            (kpi.prefix || '') +
            (kpi.decimals ? val.toFixed(kpi.decimals) : Math.round(val).toString()) +
            (kpi.suffix || '');

          const svgW = 740;
          const svgH = 112;
          const pts = kpi.points;
          const coords = pts.map((p, pi) => ({
            px: (pi / (pts.length - 1)) * (svgW - 24) + 12,
            py: svgH - 14 - p * (svgH - 28),
          }));
          const lineD =
            'M ' + coords.map((c) => `${c.px.toFixed(1)} ${c.py.toFixed(1)}`).join(' L ');
          const areaD = `${lineD} L ${coords[coords.length - 1].px.toFixed(1)} ${svgH} L ${coords[0].px.toFixed(1)} ${svgH} Z`;
          const lastPt = coords[coords.length - 1];

          return (
            <div
              key={`sk-${idx}`}
              style={{
                position: 'absolute',
                left: x,
                top: y,
                width: cardW,
                height: cardH,
                borderRadius: 26,
                background: 'rgba(15, 23, 42, 0.9)',
                border: `1.5px solid ${kpi.color}44`,
                boxShadow: '0 16px 40px rgba(0,0,0,0.38)',
                padding: '32px 40px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: pop,
                transform: `translateY(${(1 - pop) * 20}px) scale(${0.93 + 0.07 * pop})`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 27, fontWeight: 800, color: '#CBD5E1' }}>
                  {kpi.label}
                </span>
                <span
                  style={{
                    padding: '6px 18px',
                    borderRadius: 999,
                    background: 'rgba(16,185,129,0.16)',
                    border: '1px solid rgba(52,211,153,0.4)',
                    color: '#34D399',
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 22,
                    fontWeight: 900,
                    opacity: badgePop,
                    transform: `scale(${0.8 + 0.2 * badgePop})`,
                  }}
                >
                  {kpi.delta}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 78,
                    fontWeight: 900,
                    color: '#F8FAFC',
                    lineHeight: 1,
                  }}
                >
                  {valStr}
                </div>
                <div style={{ fontSize: 21, fontWeight: 600, color: '#64748B' }}>
                  {kpi.sub}
                </div>
              </div>

              <svg width={svgW} height={svgH} style={{ overflow: 'visible' }}>
                <defs>
                  <linearGradient id={`sg-${idx}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={kpi.color} stopOpacity="0.34" />
                    <stop offset="100%" stopColor={kpi.color} stopOpacity="0.0" />
                  </linearGradient>
                  <clipPath id={`sc-${idx}`}>
                    <rect x={0} y={-10} width={svgW * draw} height={svgH + 20} />
                  </clipPath>
                </defs>
                <g clipPath={`url(#sc-${idx})`}>
                  <path d={areaD} fill={`url(#sg-${idx})`} />
                  <path
                    d={lineD}
                    fill="none"
                    stroke={kpi.color}
                    strokeWidth={5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
                {draw > 0.92 && (
                  <circle
                    cx={lastPt.px}
                    cy={lastPt.py}
                    r={9}
                    fill="#FFFFFF"
                    stroke={kpi.color}
                    strokeWidth={4}
                  />
                )}
              </svg>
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
