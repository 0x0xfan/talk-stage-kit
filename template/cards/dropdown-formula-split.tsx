import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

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
};

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export default function DropdownFormulaSplit(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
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
    </div>
  );
}
