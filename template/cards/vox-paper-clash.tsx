import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 165,
};

export type PaperHighlight = {
  atFrame: number;
  x: number;
  y: number;
  w: number;
  h: number;
  tiltDeg: number;
};

export const CONFIG = {
  bgTop: '#F7F9FC',
  bgMid: '#EEF2F7',
  bgBot: '#E3EAF3',
  paper: '#FFFFFF',
  ink: '#18181B',
  muted: '#64748B',
  red: '#D9481E',
  yellow: '#FACC15',
  paperTiltDeg: -1.5,
  strikeOriginal: '原年均成本 ¥4,800',
  heroPrice: '¥399',
  subNote: '总成本直降 91.7%',
  heroStartFrame: 65,
  highlights: [
    { atFrame: 14, x: 20, y: 174, w: 420, h: 28, tiltDeg: -0.7 },
    { atFrame: 44, x: 20, y: 242, w: 420, h: 28, tiltDeg: 0.5 },
  ] as PaperHighlight[],
};

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export default function VoxPaperClash(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const paperSpring = spring({ frame, fps, config: { damping: 16, stiffness: 150, mass: 0.9 } });
  const arrowProgress = interpolate(frame, [56, 78], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const heroSpring = spring({
    frame: Math.max(0, frame - cfg.heroStartFrame),
    fps,
    config: { damping: 15, stiffness: 165, mass: 0.85 },
  });
  const subLineGrow = interpolate(frame, [cfg.heroStartFrame + 10, cfg.heroStartFrame + 28], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const sheetW = 474;
  const sheetH = 342;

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
      {/* 微十字准星网格 */}
      <svg width={meta.width} height={meta.height} style={{ position: 'absolute', inset: 0, opacity: 0.36, pointerEvents: 'none' }}>
        <defs>
          <pattern id="tsk-grid-vpc" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(100,116,139,0.16)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#tsk-grid-vpc)" />
      </svg>

      {/* 左侧微倾白边相纸报告摘要 */}
      <div
        style={{
          position: 'absolute',
          left: 48,
          top: 86,
          width: sheetW + 20,
          backgroundColor: cfg.paper,
          padding: 10,
          border: '1px solid rgba(24, 24, 27, 0.16)',
          boxShadow: '0 18px 40px rgba(24, 24, 27, 0.17), 4px 5px 0 rgba(24, 24, 27, 0.06)',
          transform: `translate3d(0, ${((1 - paperSpring) * 18).toFixed(2)}px, 0) rotate(${cfg.paperTiltDeg}deg) scale(${(0.96 + 0.04 * paperSpring).toFixed(4)})`,
          opacity: clamp01(paperSpring * 1.3),
          zIndex: 10,
        }}
      >
        <div
          style={{
            position: 'relative',
            width: sheetW,
            height: sheetH,
            backgroundColor: '#FAF9F5',
            padding: '18px 22px',
            boxSizing: 'border-box',
            overflow: 'hidden',
            border: '1px solid rgba(24, 24, 27, 0.08)',
          }}
        >
          {/* 报告眉标 */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #18181B', paddingBottom: 8 }}>
            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: 1.5, color: '#64748B' }}>RESEARCH BRIEF · #REP-2025-09</span>
            <span style={{ fontSize: 10, fontWeight: 800, color: '#18181B', backgroundColor: '#E2E8F0', padding: '2px 6px', borderRadius: 3 }}>实测摘要</span>
          </div>

          <div style={{ fontSize: 17, fontWeight: 900, color: cfg.ink, marginTop: 10, lineHeight: 1.3 }}>
            2025 企业软件采购与隐性维护成本基准报告
          </div>
          <div style={{ fontSize: 11, color: '#475569', marginTop: 6, lineHeight: 1.55 }}>
            样本覆盖 340 家中小团队全年度运维工单统计，对比传统人工部署与云端自动化托管方案的真实支出差异：
          </div>

          {/* 小表格 */}
          <div style={{ marginTop: 14, borderTop: '1px solid #CBD5E1', borderBottom: '1px solid #CBD5E1', padding: '6px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, fontWeight: 800, color: '#64748B', padding: '0 4px 4px' }}>
              <span>核算口径</span>
              <span>人力与服务器耗时</span>
              <span>年度实付支出</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 900, color: cfg.ink, padding: '8px 4px', borderTop: '1px dashed #E2E8F0' }}>
              <span>1. 传统自建人工运维均值</span>
              <span style={{ color: '#475569', fontWeight: 700 }}>38.5 工时/年</span>
              <span>¥4,800 / 年</span>
            </div>
            <div style={{ height: 34 }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 900, color: cfg.ink, padding: '8px 4px', borderTop: '1px dashed #E2E8F0' }}>
              <span>2. 自动化云端托管实测</span>
              <span style={{ color: '#475569', fontWeight: 700 }}>0.5 工时/年</span>
              <span style={{ color: cfg.red }}>¥399 / 年</span>
            </div>
          </div>

          <div style={{ marginTop: 14, fontSize: 10.5, color: '#64748B', lineHeight: 1.5 }}>
            注：以上含补丁升级、故障排错与数据备份人工折算，未计入宕机损失。
          </div>

          {/* 荧光黄水彩正片叠底涂抹层 */}
          {cfg.highlights.map((hl, idx) => {
            const drawP = interpolate(frame, [hl.atFrame, hl.atFrame + 16], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            if (drawP <= 0.01) return null;
            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left: hl.x,
                  top: hl.y,
                  width: Math.max(2, hl.w * drawP),
                  height: hl.h,
                  backgroundColor: cfg.yellow,
                  mixBlendMode: 'multiply',
                  opacity: 0.86,
                  transform: `rotate(${hl.tiltDeg}deg)`,
                  pointerEvents: 'none',
                }}
              />
            );
          })}
        </div>
      </div>

      {/* 手绘碳素墨水弯箭头 */}
      <svg
        width={116}
        height={84}
        viewBox="0 0 116 84"
        fill="none"
        style={{ position: 'absolute', left: 548, top: 206, overflow: 'visible', zIndex: 15, pointerEvents: 'none' }}
      >
        <path
          d="M 4 52 C 36 16, 72 16, 108 40"
          pathLength={100}
          stroke={cfg.ink}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeDasharray="100"
          strokeDashoffset={100 * (1 - arrowProgress)}
        />
        <path
          d="M 94 26 L 110 41 L 91 49"
          pathLength={100}
          stroke={cfg.ink}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="100"
          strokeDashoffset={100 * (1 - clamp01((arrowProgress - 0.62) / 0.38))}
        />
      </svg>

      {/* 右侧纯裸字巨数对比 */}
      <div
        style={{
          position: 'absolute',
          left: 680,
          top: 162,
          zIndex: 12,
          opacity: clamp01(heroSpring * 1.3),
          transform: `translate3d(0, ${((1 - heroSpring) * 14).toFixed(2)}px, 0)`,
        }}
      >
        <div
          style={{
            fontSize: 17,
            fontWeight: 800,
            color: cfg.muted,
            textDecoration: 'line-through',
            textDecorationThickness: '2px',
          }}
        >
          {cfg.strikeOriginal}
        </div>
        <div
          style={{
            marginTop: 8,
            fontSize: 78,
            fontWeight: 900,
            color: cfg.red,
            lineHeight: 0.94,
            letterSpacing: '-3px',
            whiteSpace: 'nowrap',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {cfg.heroPrice}
        </div>
        <div style={{ position: 'relative', marginTop: 18, display: 'inline-block' }}>
          <span style={{ position: 'relative', zIndex: 2, fontSize: 18, fontWeight: 900, color: cfg.ink, whiteSpace: 'nowrap' }}>
            {cfg.subNote}
          </span>
          <div
            style={{
              position: 'absolute',
              left: -3,
              bottom: 0,
              height: 8,
              width: `calc(${(subLineGrow * 100).toFixed(1)}% + 6px)`,
              backgroundColor: 'rgba(250, 204, 21, 0.85)',
              mixBlendMode: 'multiply',
              transform: 'rotate(-0.5deg)',
              zIndex: 1,
            }}
          />
        </div>
      </div>
    </div>
  );
}
