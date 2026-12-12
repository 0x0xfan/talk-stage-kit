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

export type SankeyBranch = {
  label: string;
  pct: number;
  detail: string;
  color: string;
  highlight?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_BRANCHES: SankeyBranch[] = [
  { label: '高客单复购池', pct: 22, detail: '贡献 74% 净利', color: '#F59E0B', highlight: true },
  { label: '平价走量成交', pct: 36, detail: '微利跑量稳盘', color: '#38BDF8' },
  { label: '无效比价流失', pct: 42, detail: '纯耗客服需过滤', color: '#64748B' },
];

export const CONFIG = {
  title: '100% 流量进来，真正赚到钱的是哪一块？',
  sourceLabel: '总咨询盘子',
  sourceValue: '100%',
  branches: DEFAULT_BRANCHES,
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.54,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  data_flow: 'data:audio/mpeg;base64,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',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  data_flow: 0.42,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'data_flow', frame: 18, vol: 0.46 }, // 100% 总盘口分叉成三条流量丝带
  { name: 'check_ok', frame: 70, vol: 0.52 }, // 三条流量分流终点落定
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

export default function SankeyFlowSplit(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const branches = (cfg.branches.length >= 2 ? cfg.branches : DEFAULT_BRANCHES).slice(0, 4);
  const sumPct = branches.reduce((acc, b) => acc + Math.max(1, b.pct), 0);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const srcPop = spring({
    frame: Math.max(0, frame - (cfg.startFrame + 5)),
    fps,
    config: { damping: 16, stiffness: 165 },
  });

  const flowP = interpolate(frame, [18, 70], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const srcX = 240;
  const srcW = 64;
  const srcTop = 270;
  const srcH = 560;
  const dstX = 1230;
  const dstW = 48;
  const gap = 46;
  const totalBranchH = srcH;
  const startY = 230;

  let curSrcY = srcTop;
  let curDstY = startY;

  const ribbons = branches.map((b, idx) => {
    const ratio = Math.max(1, b.pct) / sumPct;
    const h = srcH * ratio;
    const sy0 = curSrcY;
    const sy1 = curSrcY + h;
    curSrcY = sy1;

    const dy0 = curDstY + idx * gap;
    const dy1 = dy0 + Math.max(46, totalBranchH * ratio);
    curDstY += totalBranchH * ratio;

    const x0 = srcX + srcW;
    const x1 = dstX;
    const cx1 = x0 + (x1 - x0) * 0.48;
    const cx2 = x0 + (x1 - x0) * 0.52;

    const d = [
      `M ${x0} ${sy0}`,
      `C ${cx1} ${sy0}, ${cx2} ${dy0}, ${x1} ${dy0}`,
      `L ${x1} ${dy1}`,
      `C ${cx2} ${dy1}, ${cx1} ${sy1}, ${x0} ${sy1}`,
      'Z',
    ].join(' ');

    return { branch: b, d, dy0, dy1, h: dy1 - dy0 };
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
          background: 'radial-gradient(ellipse 85% 75% at 50% 45%, #162238 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 110,
            right: 110,
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Source Block */}
        <div
          style={{
            position: 'absolute',
            left: srcX,
            top: srcTop,
            width: srcW,
            height: srcH,
            borderRadius: 14,
            background: 'linear-gradient(180deg, #3B82F6 0%, #1D4ED8 100%)',
            border: '2px solid rgba(147, 197, 253, 0.5)',
            boxShadow: '0 16px 40px rgba(37, 99, 235, 0.3)',
            transformOrigin: 'center center',
            transform: `scaleY(${srcPop})`,
            opacity: srcPop,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 70,
            top: srcTop + srcH / 2 - 58,
            width: 150,
            textAlign: 'right',
            opacity: srcPop,
          }}
        >
          <div style={{ fontSize: 28, fontWeight: 800, color: '#94A3B8' }}>{cfg.sourceLabel}</div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 54,
              fontWeight: 900,
              color: '#F8FAFC',
              marginTop: 6,
            }}
          >
            {cfg.sourceValue}
          </div>
        </div>

        {/* Ribbons SVG with progressive horizontal clip */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <defs>
            <clipPath id="sankey-wipe">
              <rect
                x={srcX + srcW}
                y={0}
                width={(dstX - (srcX + srcW)) * flowP}
                height={1080}
              />
            </clipPath>
          </defs>
          <g clipPath="url(#sankey-wipe)">
            {ribbons.map((r, idx) => (
              <path
                key={`sk-r-${idx}`}
                d={r.d}
                fill={r.branch.color}
                fillOpacity={r.branch.highlight ? 0.56 : 0.28}
                stroke={r.branch.color}
                strokeOpacity={r.branch.highlight ? 0.95 : 0.45}
                strokeWidth={2}
              />
            ))}
          </g>
        </svg>

        {/* Destination Bars & Labels */}
        {ribbons.map((r, idx) => {
          const dstPop = spring({
            frame: Math.max(0, frame - (54 + idx * 8)),
            fps,
            config: { damping: 14, stiffness: 175 },
          });
          const isH = Boolean(r.branch.highlight);

          return (
            <React.Fragment key={`sk-d-${idx}`}>
              <div
                style={{
                  position: 'absolute',
                  left: dstX,
                  top: r.dy0,
                  width: dstW,
                  height: r.h,
                  borderRadius: 12,
                  background: r.branch.color,
                  boxShadow: isH ? `0 0 32px ${r.branch.color}66` : 'none',
                  opacity: dstPop,
                  transform: `scaleX(${dstPop})`,
                  transformOrigin: 'left center',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: dstX + dstW + 32,
                  top: r.dy0 + r.h / 2 - 46,
                  width: 520,
                  opacity: dstPop,
                  transform: `translateX(${(1 - dstPop) * 20}px)`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 18 }}>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: isH ? 58 : 46,
                      fontWeight: 900,
                      color: isH ? '#FACC15' : '#F8FAFC',
                    }}
                  >
                    {Math.round(r.branch.pct * dstPop)}%
                  </span>
                  <span
                    style={{
                      fontSize: isH ? 38 : 32,
                      fontWeight: 900,
                      color: isH ? '#FEF3C7' : '#E2E8F0',
                    }}
                  >
                    {r.branch.label}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 26,
                    fontWeight: 600,
                    color: isH ? '#FDE68A' : '#94A3B8',
                    marginTop: 4,
                  }}
                >
                  {r.branch.detail}
                </div>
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
