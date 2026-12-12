import React from 'react';
import {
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
  durationInFrames: 180,
};

export type FormulaTerm = {
  word: string;
  role: string;
  hot: boolean;
  atFrame: number;
};

export type DropdownHighlight = {
  rowIndex: number;
  atFrame: number;
  tiltDeg: number;
};

export const CONFIG = {
  bgTop: '#F7F9FC',
  bgMid: '#EEF2F7',
  bgBot: '#E3EAF3',
  white: '#FFFFFF',
  ink: '#18181B',
  muted: '#64748B',
  red: '#D9481E',
  yellow: '#FACC15',
  searchQuery: '年度复盘',
  maximPrefix: '好标题不是靠猜，而是',
  maximHighlight: '下拉词重组',
  maximSuffix: '的固定公式',
  exampleText: '示例组合：年度复盘 + 自动生成 + Excel 看板',
  dropdownRows: [
    { text: '年度复盘 汇报PPT', heat: '98k' },
    { text: '年度复盘 个人总结 模板', heat: '86k' },
    { text: '年度复盘 数据看板 Excel', heat: '74k' },
    { text: '年度复盘 会议纪要 Word', heat: '61k' },
    { text: '年度复盘 述职演讲 自动生成', heat: '58k' },
    { text: '年度复盘 思维导图 清单', heat: '49k' },
  ],
  highlights: [
    { rowIndex: 1, atFrame: 15, tiltDeg: -0.5 },
    { rowIndex: 2, atFrame: 35, tiltDeg: 0.4 },
    { rowIndex: 4, atFrame: 55, tiltDeg: -0.4 },
  ] as DropdownHighlight[],
  terms: [
    { word: '核心场景词', role: '锁定精准人群', hot: false, atFrame: 42 },
    { word: '高频修饰词', role: '戳中痛点效率', hot: true, atFrame: 72 },
    { word: '交付格式词', role: '降低决策成本', hot: false, atFrame: 102 },
  ] as FormulaTerm[],

  sfxVolume: 0.56,
  sfxOverrides: {} as Record<string, string>,
};

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);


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
  { name: 'pen_scribble', frame: 16, vol: 0.44, rate: 0.96 }, // 第 1 组核心词条荧光黄涂抹
  { name: 'pen_scribble', frame: 36, vol: 0.46, rate: 1.02 }, // 第 2 组修饰词条荧光黄涂抹
  { name: 'pen_scribble', frame: 56, vol: 0.48, rate: 1.08 }, // 第 3 组格式词条荧光黄涂抹
  { name: 'check_ok', frame: 126, vol: 0.54 }, // 右侧三段式爆款公式提炼定格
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

export default function DropdownFormulaSplit(props?: Omit<Partial<typeof CONFIG>, 'muted'> & { muted?: boolean; sfxVolume?: number; sfxOverrides?: Record<string, string> }) {
  const { muted: _sfxMuted, ..._restProps } = props ?? {};
  const cfg = { ...CONFIG, ..._restProps };
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const paperPop = spring({ frame, fps, config: { damping: 16, stiffness: 160, mass: 0.85 } });
  const examplePop = spring({ frame: Math.max(0, frame - 126), fps, config: { damping: 16, stiffness: 170, mass: 0.85 } });

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        overflow: 'hidden',
        background: `radial-gradient(circle at 30% 40%, ${cfg.bgTop} 0%, ${cfg.bgMid} 58%, ${cfg.bgBot} 100%)`,
        fontFamily: '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", sans-serif',
      }}
    >
      <svg width={meta.width} height={meta.height} style={{ position: 'absolute', inset: 0, opacity: 0.36, pointerEvents: 'none' }}>
        <defs>
          <pattern id="tsk-grid-dfs" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(100,116,139,0.16)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#tsk-grid-dfs)" />
      </svg>

      {/* 左侧紧裁浮起搜索下拉词相纸 */}
      <div
        style={{
          position: 'absolute',
          left: 62,
          top: 76,
          width: 266,
          backgroundColor: cfg.white,
          padding: '12px 14px',
          border: '1px solid rgba(24, 24, 27, 0.16)',
          boxShadow: '0 16px 36px rgba(24, 24, 27, 0.16), 4px 5px 0 rgba(24, 24, 27, 0.05)',
          transform: `translate3d(0, ${((1 - paperPop) * 16).toFixed(2)}px, 0) rotate(-1.2deg)`,
          opacity: clamp01(paperPop * 1.25),
          zIndex: 10,
          boxSizing: 'border-box',
        }}
      >
        {/* 模拟搜索框 */}
        <div
          style={{
            height: 32,
            borderRadius: 6,
            border: '1.5px solid #18181B',
            padding: '0 10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#F8FAFC',
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 900, color: cfg.ink }}>{cfg.searchQuery}</span>
          <svg width={13} height={13} viewBox="0 0 16 16" fill="none">
            <circle cx={7} cy={7} r={5} stroke="#64748B" strokeWidth={1.8} />
            <path d="M11 11L14.5 14.5" stroke="#64748B" strokeWidth={1.8} strokeLinecap="round" />
          </svg>
        </div>

        {/* 下拉联想词列表 */}
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {cfg.dropdownRows.map((row, idx) => {
            const hl = cfg.highlights.find((h) => h.rowIndex === idx);
            const drawP = hl
              ? interpolate(frame, [hl.atFrame, hl.atFrame + 14], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                  easing: Easing.out(Easing.cubic),
                })
              : 0;

            return (
              <div
                key={row.text}
                style={{
                  position: 'relative',
                  height: 44,
                  padding: '0 8px',
                  borderBottom: idx < cfg.dropdownRows.length - 1 ? '1px solid #F1F5F9' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, position: 'relative', zIndex: 2 }}>
                  <svg width={11} height={11} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0, opacity: 0.45 }}>
                    <circle cx={7} cy={7} r={5} stroke="#475569" strokeWidth={1.8} />
                    <path d="M11 11L14 14" stroke="#475569" strokeWidth={1.8} strokeLinecap="round" />
                  </svg>
                  <span style={{ fontSize: 12.5, fontWeight: hl ? 900 : 700, color: cfg.ink, whiteSpace: 'nowrap' }}>{row.text}</span>
                </div>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#94A3B8', position: 'relative', zIndex: 2 }}>{row.heat}</span>

                {drawP > 0.01 && hl ? (
                  <div
                    style={{
                      position: 'absolute',
                      left: 2,
                      top: 9,
                      width: Math.max(2, 232 * drawP),
                      height: 26,
                      backgroundColor: cfg.yellow,
                      mixBlendMode: 'multiply',
                      opacity: 0.86,
                      transform: `rotate(${hl.tiltDeg}deg)`,
                      pointerEvents: 'none',
                      zIndex: 1,
                    }}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {/* 右侧裸字大字口诀 + 三段加号公式 */}
      <div style={{ position: 'absolute', left: 372, top: 136, width: 536, zIndex: 10 }}>
        <div style={{ fontSize: 28, fontWeight: 900, color: cfg.ink, letterSpacing: '-0.4px', lineHeight: 1.3 }}>
          {cfg.maximPrefix}
          <span style={{ color: cfg.red }}>{cfg.maximHighlight}</span>
          {cfg.maximSuffix}
        </div>

        {/* 三段加号公式 */}
        <div style={{ marginTop: 42, display: 'flex', alignItems: 'flex-start', gap: 14 }}>
          {cfg.terms.map((term, idx) => {
            const pop = spring({
              frame: Math.max(0, frame - term.atFrame),
              fps,
              config: { damping: 15, stiffness: 175, mass: 0.8 },
            });
            const bracketW = Math.max(94, term.word.length * 24);
            const bracketColor = term.hot ? cfg.red : cfg.muted;

            return (
              <React.Fragment key={term.word}>
                {idx > 0 ? (
                  <div
                    style={{
                      fontSize: 24,
                      fontWeight: 800,
                      color: cfg.muted,
                      lineHeight: 1.2,
                      opacity: clamp01(pop * 1.3),
                    }}
                  >
                    +
                  </div>
                ) : null}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    opacity: clamp01(pop * 1.25),
                    transform: `translate3d(0, ${((1 - pop) * 12).toFixed(2)}px, 0)`,
                  }}
                >
                  <div style={{ fontSize: 24, fontWeight: 900, color: term.hot ? cfg.red : cfg.ink, lineHeight: 1.2, whiteSpace: 'nowrap' }}>
                    {term.word}
                  </div>
                  <svg width={bracketW} height={10} viewBox={`0 0 ${bracketW} 10`} fill="none" style={{ marginTop: 6 }}>
                    <path
                      d={`M 3 1 L 3 6 L ${bracketW - 3} 6 L ${bracketW - 3} 1`}
                      pathLength={100}
                      stroke={bracketColor}
                      strokeWidth={term.hot ? 2 : 1.5}
                      strokeLinecap="round"
                      strokeDasharray="100"
                      strokeDashoffset={100 * (1 - clamp01(pop * 1.15))}
                    />
                  </svg>
                  <div style={{ marginTop: 4, fontSize: 12.5, fontWeight: 800, color: bracketColor, whiteSpace: 'nowrap' }}>{term.role}</div>
                </div>
              </React.Fragment>
            );
          })}
        </div>

        {/* 组合示例胶囊 */}
        <div
          style={{
            marginTop: 46,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 16px',
            borderRadius: 999,
            backgroundColor: 'rgba(255, 255, 255, 0.88)',
            border: '1px solid rgba(24, 24, 27, 0.12)',
            boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
            opacity: clamp01(examplePop * 1.25),
            transform: `translate3d(0, ${((1 - examplePop) * 10).toFixed(2)}px, 0)`,
          }}
        >
          <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: cfg.red }} />
          <span style={{ fontSize: 13.5, fontWeight: 800, color: cfg.ink }}>{cfg.exampleText}</span>
        </div>
      </div>
      {!(props?.muted ?? false) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
