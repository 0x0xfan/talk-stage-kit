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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '不用手动算半天，右键点一下直接自动跑完',
  tableRows: [
    { name: '旗舰数字年卡 · 自动发码版', cost: '¥38.00', tag: '高频刚需' },
    { name: '专业协作工具 · 月度直充', cost: '¥14.20', tag: '推荐测算', target: true },
    { name: '企业团队 5 席位 · 年付包', cost: '¥188.00', tag: '高客单' },
  ],
  menuItems: [
    '复制商品链接',
    '查看历史波动曲线',
    '⚡ 一键测算毛利并自动上架',
    '导出 CSV 明细表',
  ],
  resultTitle: '自动测算与上架已执行',
  resultMetric: '净利率 58.4%',
  resultRows: [
    ['建议前端售价', '¥34.10（卡在黄金心理区间）'],
    ['自动利润锁死', '每单保底净赚 ¥19.90'],
    ['同步上架状态', '✓ 已推送至 3 个自动渠道'],
  ],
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
  { name: 'mouse_click', frame: 18, vol: 0.46, rate: 0.9 }, // 鼠标右键唤醒毛玻璃快捷菜单
  { name: 'mouse_click', frame: 52, vol: 0.58, rate: 1.06 }, // 左键点击「一键批量测算」
  { name: 'check_ok', frame: 60, vol: 0.56 }, // 弹出绿色自动生成结果面板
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

export default function ContextMenuAction(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const basePop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  // Context menu pops at f18
  const menuPop = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 14, stiffness: 200 },
  });

  // Hover moves from item 0 to item 2 (f26..48)
  const hoverStep = interpolate(frame, [26, 48], [0, 2], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const hoverIdx = Math.round(hoverStep);

  // Click ripple at f52
  const clickP = interpolate(frame, [50, 66], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Result drawer pops at f58
  const resPop = spring({
    frame: Math.max(0, frame - 58),
    fps,
    config: { damping: 14, stiffness: 175 },
  });

  const menuFadeOut = interpolate(frame, [62, 74], [1, 0.25], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const menuX = 480;
  const menuY = 470;
  const itemH = 68;
  const cursorX = menuX + 260;
  const cursorY = menuY + 24 + hoverStep * itemH + 34;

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
            'radial-gradient(ellipse 85% 75% at 45% 45%, #162238 0%, #0B1120 78%)',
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

        {/* Left data table card */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 210,
            width: 960,
            height: 730,
            borderRadius: 24,
            background: '#0F172A',
            border: '1.5px solid rgba(148,163,184,0.22)',
            boxShadow: '0 22px 54px rgba(0,0,0,0.45)',
            padding: '32px 34px',
            boxSizing: 'border-box',
            opacity: basePop,
            transform: `translateY(${(1 - basePop) * 18}px)`,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 24,
            }}
          >
            <span style={{ fontSize: 27, fontWeight: 900, color: '#E2E8F0' }}>
              货源选品池列表
            </span>
            <span
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: '#94A3B8',
              }}
            >
              右键选中项即可触发动作
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {cfg.tableRows.map((row, ri) => {
              const isTgt = Boolean(row.target);
              return (
                <div
                  key={`tr-${ri}`}
                  style={{
                    height: 152,
                    borderRadius: 18,
                    background: isTgt
                      ? 'rgba(37, 99, 235, 0.16)'
                      : 'rgba(30, 41, 59, 0.68)',
                    border: isTgt
                      ? '2px solid #3B82F6'
                      : '1px solid rgba(148,163,184,0.14)',
                    padding: '0 28px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <span
                      style={{
                        padding: '4px 12px',
                        borderRadius: 999,
                        background: isTgt ? '#2563EB' : 'rgba(148,163,184,0.18)',
                        color: '#FFFFFF',
                        fontSize: 18,
                        fontWeight: 800,
                      }}
                    >
                      {row.tag}
                    </span>
                    <div
                      style={{
                        fontSize: 28,
                        fontWeight: 900,
                        color: '#F8FAFC',
                        marginTop: 10,
                      }}
                    >
                      {row.name}
                    </div>
                  </div>
                  <div
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 38,
                      fontWeight: 900,
                      color: isTgt ? '#60A5FA' : '#CBD5E1',
                    }}
                  >
                    {row.cost}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Frosted glass right-click context menu */}
        <div
          style={{
            position: 'absolute',
            left: menuX,
            top: menuY,
            width: 470,
            borderRadius: 20,
            background: 'rgba(30, 41, 59, 0.96)',
            border: '1.5px solid rgba(148, 163, 184, 0.35)',
            boxShadow: '0 28px 64px rgba(0, 0, 0, 0.65)',
            padding: '18px 14px',
            boxSizing: 'border-box',
            zIndex: 15,
            opacity: menuPop * menuFadeOut,
            transform: `scale(${0.86 + 0.14 * menuPop})`,
            transformOrigin: 'top left',
          }}
        >
          {cfg.menuItems.map((item, mi) => {
            const isHover = mi === hoverIdx;
            const isAction = mi === 2;
            return (
              <div
                key={`cm-${mi}`}
                style={{
                  height: itemH,
                  borderRadius: 12,
                  padding: '0 20px',
                  display: 'flex',
                  alignItems: 'center',
                  background: isHover
                    ? isAction
                      ? '#2563EB'
                      : 'rgba(148, 163, 184, 0.16)'
                    : 'transparent',
                  color: isHover ? '#FFFFFF' : isAction ? '#93C5FD' : '#CBD5E1',
                  fontSize: 24,
                  fontWeight: isAction ? 900 : 700,
                }}
              >
                {item}
              </div>
            );
          })}
        </div>

        {/* Click ripple & pointer cursor */}
        {frame >= 18 && frame <= 68 && (
          <>
            {clickP > 0 && clickP < 1 && (
              <div
                style={{
                  position: 'absolute',
                  left: cursorX - 36,
                  top: cursorY - 36,
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  border: '4px solid #60A5FA',
                  transform: `scale(${0.4 + clickP * 1.3})`,
                  opacity: 1 - clickP,
                  zIndex: 25,
                }}
              />
            )}
            <svg
              width={44}
              height={44}
              viewBox="0 0 24 24"
              style={{
                position: 'absolute',
                left: cursorX,
                top: cursorY,
                zIndex: 30,
                filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.6))',
              }}
            >
              <path
                d="M4 2 L20 11 L13 13 L10 20 Z"
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth={1.8}
              />
            </svg>
          </>
        )}

        {/* Right execution result panel */}
        <div
          style={{
            position: 'absolute',
            left: 1110,
            top: 210,
            width: 700,
            height: 730,
            borderRadius: 24,
            background:
              'linear-gradient(155deg, rgba(16,185,129,0.2) 0%, rgba(15,23,42,0.96) 72%)',
            border: '2.5px solid #10B981',
            boxShadow: '0 26px 64px rgba(16,185,129,0.2)',
            padding: '42px 42px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: resPop,
            transform: `translateX(${(1 - resPop) * 36}px) scale(${0.94 + 0.06 * resPop})`,
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-block',
                padding: '6px 18px',
                borderRadius: 999,
                background: 'rgba(16,185,129,0.2)',
                border: '1px solid #34D399',
                color: '#34D399',
                fontSize: 21,
                fontWeight: 900,
              }}
            >
              ✓ 动作触发成功
            </div>
            <div
              style={{
                fontSize: 38,
                fontWeight: 900,
                color: '#F8FAFC',
                marginTop: 18,
              }}
            >
              {cfg.resultTitle}
            </div>
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 72,
                fontWeight: 900,
                color: '#34D399',
                marginTop: 18,
                lineHeight: 1.05,
              }}
            >
              {cfg.resultMetric}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {cfg.resultRows.map(([k, v], ri) => (
              <div
                key={`rr-${ri}`}
                style={{
                  borderRadius: 16,
                  background: 'rgba(15, 23, 42, 0.85)',
                  border: '1px solid rgba(148,163,184,0.2)',
                  padding: '22px 26px',
                }}
              >
                <div style={{ fontSize: 20, fontWeight: 700, color: '#94A3B8' }}>
                  {k}
                </div>
                <div
                  style={{
                    fontSize: 26,
                    fontWeight: 900,
                    color: '#F1F5F9',
                    marginTop: 6,
                  }}
                >
                  {v}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
