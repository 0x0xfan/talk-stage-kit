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

export type FilterRowItem = {
  name: string;
  margin: string;
  comp: string;
  volume: string;
  pass1: boolean;
  pass2: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_ROWS: FilterRowItem[] = [
  { name: '通用办公年卡套餐', margin: '18%', comp: '420 家', volume: '980', pass1: false, pass2: false },
  { name: '细分行业效率脚本包', margin: '76%', comp: '14 家', volume: '620', pass1: true, pass2: true },
  { name: '大众影音月度会员', margin: '12%', comp: '880 家', volume: '2,100', pass1: false, pass2: false },
  { name: '高频专业排版模板库', margin: '64%', comp: '160 家', volume: '540', pass1: true, pass2: false },
  { name: '垂直场景自动查价工具', margin: '82%', comp: '9 家', volume: '490', pass1: true, pass2: true },
  { name: '常规百货代下链接', margin: '24%', comp: '310 家', volume: '760', pass1: false, pass2: false },
];

export const CONFIG = {
  title: '两条过滤条件，直接筛出高毛利蓝海品',
  filter1: '毛利率 >= 50%',
  filter2: '竞品店铺 < 30 家',
  rows: DEFAULT_ROWS,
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
  mouse_click: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAFAAADxQBZWVlZWVlZWVlZWVlZWVlZWVlZg4ODg4ODg4ODg4ODg4ODg4ODg4OsrKysrKysrKysrKysrKysrKysrNbW1tbW1tbW1tbW1tbW1tbW1tbW//////////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAXZAAAAAAAAA8V84rRNAAAAAAD/+zDEAAAHWEs0FYMAARCPqpc0sABiEgfd348jwWkTUQnm5xsInw3NMddc9DEOBZNNoj3ZBCPZ5O2PD8ThYHyiwfEZ+XHA+90u/858Mcp4YAAC20AXkAAMCsL7KjcqTxCDRWRJSmhNFv30caM3uAhCBgleDshCtdx788TiYyW0l/pIuXf87f/NHNAZ34YDhnZ62CwuhRAxN3Fw2Az/+zLEBAAIpHlhuYmAERAJJNu6YAEFAAAAAAe+UaS32MLVWc5XbKDJpbxfF+UADyP7eUoAsYgOBUwXN8iackCHFH02zcniqT//m5cL5ic/KgQBgDqwAGZOuAAVMJgxCA8MOx+M40ENK5wOW0iM7C3MQAGAIfgoWEo0JRc1mDzAsNRyRGZn7VVKL4itxQYFd/NAqkI7n/lVAARtNxNO//syxAMABfQfLVWRACFJB+PDPZAAC5nhnEHLQGmG8cJzXEHn7kEuqsU++umettr4otFTOW9s1aj2abf9XjB8Fu0j0YHgLkSMAcB5givDAMAPNGYxAx6EfzZ4RTcvIxggiDBKAmMcwMkwVgLZHYPENmDorp3/sknrE4FsSEwoAx2yNUz5coZf9iGo/8Tpar/8SAAgFUEpfmYSqAIIYf/7MsQGAgeYKR7dsYAAxwRiXMwkkKJGRiRgC4ebJGyNZqyqID40EqMdCmlrtYLHkFPiV232zv9ehVakWsamd++hFLd67aSMwFqcZ+IZUBdSBz4AjgZS1n1GEbDcAfZgr2kMRfE3yp234lO2sktQdKhsse4lpa7+mhLnA0yhgcBAwQMEzJgVYZioqKiop4sLNpFhYWNAIFhYSA+ZcLf/+zDEEoPFXBqcoARgIAAANIAAAAQWb/4sLC1MQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  mouse_click: 0.084,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'mouse_click', frame: 28, vol: 0.48, rate: 0.96 }, // 第 1 个筛选胶囊点亮淘汰杂音行
  { name: 'mouse_click', frame: 60, vol: 0.52, rate: 1.04 }, // 第 2 个筛选胶囊收敛至高毛利行
  { name: 'check_ok', frame: 76, vol: 0.56 }, // 唯一蓝海目标行顶格高亮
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

export default function TableFilterNarrow(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const rows = (cfg.rows.length >= 4 ? cfg.rows : DEFAULT_ROWS).slice(0, 6);

  const enterPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const f1On = frame >= 24;
  const f2On = frame >= 56;

  const collapse1 = interpolate(frame, [28, 44], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const collapse2 = interpolate(frame, [60, 76], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const matchCount = f2On
    ? rows.filter((r) => r.pass1 && r.pass2).length
    : f1On
      ? rows.filter((r) => r.pass1).length
      : rows.length;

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
            left: 150,
            right: 150,
            fontSize: 56,
            fontWeight: 900,
            color: '#18181B',
            opacity: enterPop,
            transform: `translateY(${(1 - enterPop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Filter Bar */}
        <div
          style={{
            position: 'absolute',
            left: 150,
            right: 150,
            top: 190,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            opacity: enterPop,
          }}
        >
          <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
            <span style={{ fontSize: 28, fontWeight: 800, color: '#64748B' }}>筛选条件：</span>
            <div
              style={{
                padding: '12px 26px',
                borderRadius: 999,
                background: f1On ? '#2563EB' : '#FFFFFF',
                border: f1On ? '2px solid #2563EB' : '1.5px solid #CBD5E1',
                color: f1On ? '#FFFFFF' : '#475569',
                fontSize: 28,
                fontWeight: 800,
                boxShadow: f1On ? '0 10px 24px rgba(37, 99, 235, 0.25)' : 'none',
              }}
            >
              {f1On ? '✓ ' : '○ '}
              {cfg.filter1}
            </div>
            <div
              style={{
                padding: '12px 26px',
                borderRadius: 999,
                background: f2On ? '#15803D' : '#FFFFFF',
                border: f2On ? '2px solid #15803D' : '1.5px solid #CBD5E1',
                color: f2On ? '#FFFFFF' : '#475569',
                fontSize: 28,
                fontWeight: 800,
                boxShadow: f2On ? '0 10px 24px rgba(21, 128, 61, 0.25)' : 'none',
              }}
            >
              {f2On ? '✓ ' : '○ '}
              {cfg.filter2}
            </div>
          </div>

          <div
            style={{
              padding: '10px 24px',
              borderRadius: 14,
              background: '#18181B',
              color: f2On ? '#FACC15' : '#F8FAFC',
              fontFamily: cfg.monoFontFamily,
              fontSize: 28,
              fontWeight: 900,
            }}
          >
            命中 {matchCount} / {rows.length} 条
          </div>
        </div>

        {/* Table Shell */}
        <div
          style={{
            position: 'absolute',
            left: 150,
            right: 150,
            top: 282,
            borderRadius: 24,
            background: '#FFFFFF',
            border: '1.5px solid rgba(24, 24, 27, 0.1)',
            boxShadow: '0 22px 54px rgba(15, 23, 42, 0.08)',
            padding: '18px 32px',
            boxSizing: 'border-box',
            opacity: enterPop,
          }}
        >
          {/* Header */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '2.2fr 1fr 1fr 1fr',
              padding: '14px 20px',
              borderBottom: '2px solid #E2E8F0',
              fontSize: 24,
              fontWeight: 800,
              color: '#64748B',
            }}
          >
            <span>品类名称</span>
            <span>实测毛利率</span>
            <span>同类竞争店</span>
            <span>月参考成交</span>
          </div>

          {/* Rows */}
          {rows.map((r, idx) => {
            const elim1 = !r.pass1 ? collapse1 : 0;
            const elim2 = r.pass1 && !r.pass2 ? collapse2 : 0;
            const elim = Math.max(elim1, elim2);
            const keep = 1 - elim;
            const isHero = f2On && r.pass1 && r.pass2;
            const rowH = 92 * keep;

            if (rowH < 1) return null;

            return (
              <div
                key={`tfr-${idx}`}
                style={{
                  height: rowH,
                  opacity: keep,
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: 76,
                    borderRadius: 14,
                    padding: '0 20px',
                    boxSizing: 'border-box',
                    display: 'grid',
                    gridTemplateColumns: '2.2fr 1fr 1fr 1fr',
                    alignItems: 'center',
                    background: isHero ? 'rgba(21, 128, 61, 0.1)' : 'transparent',
                    border: isHero ? '2px solid #15803D' : '1px solid transparent',
                  }}
                >
                  <span
                    style={{
                      fontSize: isHero ? 32 : 28,
                      fontWeight: isHero ? 900 : 700,
                      color: '#18181B',
                    }}
                  >
                    {r.name}
                  </span>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 30,
                      fontWeight: 900,
                      color: r.pass1 ? '#15803D' : '#DC2626',
                    }}
                  >
                    {r.margin}
                  </span>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 28,
                      fontWeight: 800,
                      color: r.pass2 ? '#2563EB' : '#64748B',
                    }}
                  >
                    {r.comp}
                  </span>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 28,
                      fontWeight: 800,
                      color: '#334155',
                    }}
                  >
                    {r.volume}
                  </span>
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
