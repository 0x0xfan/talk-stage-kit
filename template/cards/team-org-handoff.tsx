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
  durationInFrames: 138,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '为什么越来越多人放弃扩招，改用「一人 + 智能节点」架构？',
  leftHeader: '传统层级架构（10 人团队）',
  leftCost: '固定人力损耗 ¥8.5 万 / 月 · 传话内耗高',
  rightHeader: '轻资产杠杆架构（1 人 + 3 代理）',
  rightCost: '单人可控 · 7×24 全自动同步执行',
  agents: ['接单筛选代理', '标准化交付代理', '复购回访代理'],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.56,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  toast_notify: 'data:audio/mpeg;base64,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',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  toast_notify: 0.24,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'toast_notify', frame: 42, vol: 0.48 }, // 右侧「1 人 + 3 智能代理」节点亮起
  { name: 'check_ok', frame: 84, vol: 0.56 }, // 高效协同人效对比结论定格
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

export default function TeamOrgHandoff(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const leftP = spring({
    frame: Math.max(0, frame - 12),
    fps,
    config: { damping: 18, stiffness: 160 },
  });

  const dimLeft = interpolate(frame, [52, 74], [1, 0.48], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const rightP = spring({
    frame: Math.max(0, frame - 42),
    fps,
    config: { damping: 16, stiffness: 165 },
  });

  const badgeP = spring({
    frame: Math.max(0, frame - 84),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const pulse = (frame % 40) / 40;

  return (
    <AbsoluteFill style={{ background: '#0B1018', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 72% 45%, #16243D 0%, #090D15 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 56,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 44,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left Card: Heavy Traditional Org Tree */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 166,
            width: 820,
            height: 750,
            borderRadius: 28,
            background: 'rgba(15, 23, 42, 0.78)',
            border: '2px solid rgba(148, 163, 184, 0.24)',
            padding: '38px 42px',
            boxSizing: 'border-box',
            opacity: leftP * dimLeft,
            transform: `translateX(${(1 - leftP) * -28}px)`,
          }}
        >
          <div style={{ fontSize: 30, fontWeight: 900, color: '#CBD5E1', textAlign: 'center', marginBottom: 10 }}>
            {cfg.leftHeader}
          </div>
          <div style={{ fontSize: 23, fontWeight: 800, color: '#F87171', textAlign: 'center', marginBottom: 24 }}>
            {cfg.leftCost}
          </div>

          <svg width="736" height="530" viewBox="0 0 736 530">
            {/* Level 1 -> Level 2 lines */}
            <path d="M 368 85 L 368 140 L 140 140 L 140 190" fill="none" stroke="#475569" strokeWidth="3" />
            <path d="M 368 85 L 368 190" fill="none" stroke="#475569" strokeWidth="3" />
            <path d="M 368 140 L 596 140 L 596 190" fill="none" stroke="#475569" strokeWidth="3" />
            {/* Level 2 -> Level 3 lines */}
            {[74, 206].map((tx, i) => (
              <path key={i} d={`M 140 250 L 140 310 L ${tx} 310 L ${tx} 375`} fill="none" stroke="#475569" strokeWidth="3" />
            ))}
            {[312, 424].map((tx, i) => (
              <path key={i} d={`M 368 250 L 368 310 L ${tx} 310 L ${tx} 375`} fill="none" stroke="#475569" strokeWidth="3" />
            ))}
            {[540, 652].map((tx, i) => (
              <path key={i} d={`M 596 250 L 596 310 L ${tx} 310 L ${tx} 375`} fill="none" stroke="#475569" strokeWidth="3" />
            ))}

            {/* Boss */}
            <circle cx="368" cy="56" r="32" fill="#475569" stroke="#94A3B8" strokeWidth="3" />
            <text x="368" y="64" textAnchor="middle" fill="#F8FAFC" fontSize="20" fontWeight="900">老板</text>

            {/* 3 Managers */}
            {[
              { x: 140, lbl: '运营组' },
              { x: 368, lbl: '客服组' },
              { x: 596, lbl: '交付组' },
            ].map((m, i) => (
              <g key={i}>
                <rect x={m.x - 62} y="190" width="124" height="56" rx="14" fill="#334155" stroke="#64748B" strokeWidth="2" />
                <text x={m.x} y="226" textAnchor="middle" fill="#E2E8F0" fontSize="20" fontWeight="800">{m.lbl}</text>
              </g>
            ))}

            {/* 6 Staff circles */}
            {[74, 206, 312, 424, 540, 652].map((sx, i) => (
              <g key={i}>
                <circle cx={sx} cy="405" r="30" fill="#1E293B" stroke="#64748B" strokeWidth="2.5" />
                <text x={sx} y="413" textAnchor="middle" fill="#94A3B8" fontSize="18" fontWeight="800">人</text>
              </g>
            ))}
          </svg>
        </div>

        {/* Right Card: 1 Person + 3 Automated Agents */}
        <div
          style={{
            position: 'absolute',
            right: 110,
            top: 166,
            width: 820,
            height: 750,
            borderRadius: 28,
            background: 'linear-gradient(155deg, rgba(14, 165, 233, 0.14) 0%, rgba(15, 23, 42, 0.94) 100%)',
            border: '2.5px solid #38BDF8',
            boxShadow: '0 26px 64px rgba(14, 165, 233, 0.22)',
            padding: '38px 42px',
            boxSizing: 'border-box',
            opacity: rightP,
            transform: `translateX(${(1 - rightP) * 28}px)`,
          }}
        >
          <div style={{ fontSize: 30, fontWeight: 900, color: '#F8FAFC', textAlign: 'center', marginBottom: 10 }}>
            {cfg.rightHeader}
          </div>
          <div style={{ fontSize: 23, fontWeight: 900, color: '#34D399', textAlign: 'center', marginBottom: 24 }}>
            {cfg.rightCost}
          </div>

          <svg width="736" height="530" viewBox="0 0 736 530">
            {/* Direct laser rays from 1 core person to 3 AI agents */}
            {[125, 368, 611].map((ax, i) => {
              const px = interpolate(pulse, [0, 1], [368, ax]);
              const py = interpolate(pulse, [0, 1], [122, 340]);
              return (
                <g key={i}>
                  <line x1="368" y1="122" x2={ax} y2="340" stroke="#38BDF8" strokeWidth="4" strokeDasharray="10 8" />
                  <circle cx={px} cy={py} r="7" fill="#34D399" />
                </g>
              );
            })}

            {/* Core operator */}
            <circle cx="368" cy="108" r="56" fill="#0EA5E9" stroke="#E0F2FE" strokeWidth="4" />
            <text x="368" y="102" textAnchor="middle" fill="#FFFFFF" fontSize="24" fontWeight="900">1 人</text>
            <text x="368" y="132" textAnchor="middle" fill="#E0F2FE" fontSize="18" fontWeight="800">核心操盘</text>

            {/* 3 Automated Nodes */}
            {[125, 368, 611].map((ax, i) => (
              <g key={i}>
                <rect
                  x={ax - 104}
                  y="336"
                  width="208"
                  height="112"
                  rx="18"
                  fill="#0F172A"
                  stroke="#34D399"
                  strokeWidth="3"
                />
                <text x={ax} y="382" textAnchor="middle" fill="#34D399" fontSize="22" fontWeight="900">
                  {cfg.agents[i]}
                </text>
                <text x={ax} y="420" textAnchor="middle" fill="#CBD5E1" fontSize="18" fontWeight="700">
                  自动并行中
                </text>
              </g>
            ))}
          </svg>
        </div>

        {/* Bottom Efficiency Badge */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 48,
            transform: `translateX(-50%) scale(${0.86 + badgeP * 0.14})`,
            opacity: badgeP,
            padding: '16px 46px',
            borderRadius: 999,
            background: '#10B981',
            color: '#022C22',
            fontSize: 30,
            fontWeight: 900,
            boxShadow: '0 14px 36px rgba(16, 185, 129, 0.38)',
          }}
        >
          人员减少 90% · 沟通损耗归零 · 净利留存翻 3 倍
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
