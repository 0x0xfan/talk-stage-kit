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
  eyebrow: '互动投票站队 · POLL RESULT',
  question: '同样做轻资产副业，你会优先选哪一条路？',
  optionA: {
    badge: '选项 A',
    label: '打低价价格战，每天人工回复接单',
    pct: 18,
  },
  optionB: {
    badge: '选项 B',
    label: '锁定高频刚需品 + 全自动履约收复购',
    pct: 82,
  },
  totalVotes: 2840,
  footerHint: '评论区扣 1 或 2，看看大家选哪边',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.56,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  mouse_click: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAFAAADxQBZWVlZWVlZWVlZWVlZWVlZWVlZg4ODg4ODg4ODg4ODg4ODg4ODg4OsrKysrKysrKysrKysrKysrKysrNbW1tbW1tbW1tbW1tbW1tbW1tbW//////////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAXZAAAAAAAAA8V84rRNAAAAAAD/+zDEAAAHWEs0FYMAARCPqpc0sABiEgfd348jwWkTUQnm5xsInw3NMddc9DEOBZNNoj3ZBCPZ5O2PD8ThYHyiwfEZ+XHA+90u/858Mcp4YAAC20AXkAAMCsL7KjcqTxCDRWRJSmhNFv30caM3uAhCBgleDshCtdx788TiYyW0l/pIuXf87f/NHNAZ34YDhnZ62CwuhRAxN3Fw2Az/+zLEBAAIpHlhuYmAERAJJNu6YAEFAAAAAAe+UaS32MLVWc5XbKDJpbxfF+UADyP7eUoAsYgOBUwXN8iackCHFH02zcniqT//m5cL5ic/KgQBgDqwAGZOuAAVMJgxCA8MOx+M40ENK5wOW0iM7C3MQAGAIfgoWEo0JRc1mDzAsNRyRGZn7VVKL4itxQYFd/NAqkI7n/lVAARtNxNO//syxAMABfQfLVWRACFJB+PDPZAAC5nhnEHLQGmG8cJzXEHn7kEuqsU++umettr4otFTOW9s1aj2abf9XjB8Fu0j0YHgLkSMAcB5givDAMAPNGYxAx6EfzZ4RTcvIxggiDBKAmMcwMkwVgLZHYPENmDorp3/sknrE4FsSEwoAx2yNUz5coZf9iGo/8Tpar/8SAAgFUEpfmYSqAIIYf/7MsQGAgeYKR7dsYAAxwRiXMwkkKJGRiRgC4ebJGyNZqyqID40EqMdCmlrtYLHkFPiV232zv9ehVakWsamd++hFLd67aSMwFqcZ+IZUBdSBz4AjgZS1n1GEbDcAfZgr2kMRfE3yp234lO2sktQdKhsse4lpa7+mhLnA0yhgcBAwQMEzJgVYZioqKiop4sLNpFhYWNAIFhYSA+ZcLf/+zDEEoPFXBqcoARgIAAANIAAAAQWb/4sLC1MQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  mouse_click: 0.084,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'mouse_click', frame: 22, vol: 0.56 }, // 光标点击投票选项触发进度条竞速
  { name: 'check_ok', frame: 62, vol: 0.56 }, // 82% 胜出选项高亮锁定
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

export default function PollBarVote(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const cardPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  // Vote bars race from f22..64
  const fillProg = interpolate(frame, [22, 64], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const lockPhase = interpolate(frame, [62, 80], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const curA = Math.round(cfg.optionA.pct * fillProg);
  const curB = Math.round(cfg.optionB.pct * fillProg);
  const curVotes = Math.round(cfg.totalVotes * fillProg);

  const cursorX = interpolate(frame, [10, 22], [1360, 1180], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const cursorY = interpolate(frame, [10, 22], [780, 620], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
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
          background:
            'radial-gradient(ellipse 80% 75% at 50% 48%, #17233E 0%, #0B1120 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Center Interactive Poll Card */}
        <div
          style={{
            position: 'absolute',
            left: 260,
            top: 144,
            width: 1400,
            height: 792,
            borderRadius: 32,
            background: '#FFFFFF',
            border: '2px solid #E2E8F0',
            boxShadow: '0 32px 80px rgba(0, 0, 0, 0.45)',
            padding: '58px 66px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: cardPop,
            transform: `scale(${0.88 + 0.12 * cardPop})`,
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span
                style={{
                  padding: '8px 22px',
                  borderRadius: 999,
                  background: '#EFF6FF',
                  color: '#2563EB',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 21,
                  fontWeight: 900,
                }}
              >
                {cfg.eyebrow}
              </span>
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 24,
                  fontWeight: 800,
                  color: '#64748B',
                }}
              >
                已有 {curVotes.toLocaleString()} 人参与投票
              </span>
            </div>

            <div
              style={{
                fontSize: 52,
                fontWeight: 900,
                color: '#0F172A',
                marginTop: 26,
                letterSpacing: '-0.02em',
              }}
            >
              {cfg.question}
            </div>
          </div>

          {/* Two poll bars */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
            {[
              { opt: cfg.optionA, pct: curA, isWin: false },
              { opt: cfg.optionB, pct: curB, isWin: true },
            ].map((row, ri) => {
              const dim = row.isWin ? 1 : 1 - lockPhase * 0.35;
              const barColor = row.isWin ? '#10B981' : '#94A3B8';
              const bgFill = row.isWin
                ? 'rgba(16, 185, 129, 0.14)'
                : 'rgba(148, 163, 184, 0.16)';

              return (
                <div
                  key={`pb-${ri}`}
                  style={{
                    position: 'relative',
                    height: 152,
                    borderRadius: 22,
                    background: '#F8FAFC',
                    border: row.isWin
                      ? `3px solid rgba(16, 185, 129, ${0.35 + lockPhase * 0.65})`
                      : '2px solid #E2E8F0',
                    overflow: 'hidden',
                    opacity: dim,
                  }}
                >
                  {/* Progress bar fill */}
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: `${(row.opt.pct * fillProg).toFixed(1)}%`,
                      background: bgFill,
                      borderRight:
                        fillProg > 0.05 ? `4px solid ${barColor}` : 'none',
                    }}
                  />

                  <div
                    style={{
                      position: 'relative',
                      zIndex: 2,
                      height: '100%',
                      padding: '0 40px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
                      <span
                        style={{
                          padding: '8px 18px',
                          borderRadius: 12,
                          background: row.isWin ? '#059669' : '#E2E8F0',
                          color: row.isWin ? '#FFFFFF' : '#475569',
                          fontSize: 22,
                          fontWeight: 900,
                        }}
                      >
                        {row.opt.badge}
                      </span>
                      <span
                        style={{
                          fontSize: 32,
                          fontWeight: 900,
                          color: '#0F172A',
                        }}
                      >
                        {row.opt.label}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                      {row.isWin && lockPhase > 0.3 && (
                        <span
                          style={{
                            padding: '6px 18px',
                            borderRadius: 999,
                            background: '#059669',
                            color: '#FFFFFF',
                            fontSize: 21,
                            fontWeight: 900,
                            opacity: lockPhase,
                          }}
                        >
                          ✓ 压倒性共识
                        </span>
                      )}
                      <span
                        style={{
                          fontFamily: cfg.monoFontFamily,
                          fontSize: 56,
                          fontWeight: 900,
                          color: row.isWin ? '#059669' : '#64748B',
                        }}
                      >
                        {row.pct}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 24,
              fontWeight: 700,
              color: '#64748B',
            }}
          >
            <span>💬 {cfg.footerHint}</span>
            <span style={{ color: '#059669', fontWeight: 900 }}>
              82% 实战派选了全自动复购
            </span>
          </div>
        </div>

        {/* Click cursor animation */}
        {frame >= 10 && frame <= 34 && (
          <svg
            width={44}
            height={44}
            viewBox="0 0 24 24"
            style={{
              position: 'absolute',
              left: cursorX,
              top: cursorY,
              zIndex: 30,
              filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.4))',
              opacity: interpolate(frame, [24, 34], [1, 0], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            <path
              d="M4 2 L20 11 L13 13 L10 20 Z"
              fill="#FFFFFF"
              stroke="#0F172A"
              strokeWidth={1.8}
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
