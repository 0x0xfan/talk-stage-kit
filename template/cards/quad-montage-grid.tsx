import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 105,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  tlTitle: '词根自动捕获',
  tlChips: ['高转化长尾', '低竞争蓝海', '刚需搜索词'],
  trLabel: '今日自动交付订单',
  trTarget: 3214,
  blWords: ['零囤货', '秒交付', '高复购'],
  brTitle: '全自动履约节点',
  brBtnBefore: '等待指令',
  brBtnAfter: '✓ 全部闭环',
  brSub: '平均响应 0.3 秒',
  background: '#090B10',
  startFrame: 0,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function QuadMontageGrid(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const gridPop = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 170 },
  });

  // TR counter (starts f12 -> f64)
  const countP = interpolate(frame, [12, 64], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const countVal = Math.round(cfg.trTarget * countP);

  // BR click state at f46
  const brDone = frame >= 46;
  const brBtnPop = spring({
    frame: Math.max(0, frame - 46),
    fps,
    config: { damping: 12, stiffness: 210 },
  });

  const pad = 44;
  const gap = 20;
  const cellW = (1920 - pad * 2 - gap) / 2;
  const cellH = (1080 - pad * 2 - gap - 64) / 2;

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
          background: '#0D1017',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
          padding: `${pad}px ${pad}px ${pad + 64}px`,
          boxSizing: 'border-box',
          display: 'grid',
          gridTemplateColumns: `${cellW}px ${cellW}px`,
          gridTemplateRows: `${cellH}px ${cellH}px`,
          gap,
          opacity: gridPop,
        }}
      >
        {/* TL: Warm Paper + Staggered Chips */}
        <div
          style={{
            borderRadius: 26,
            background: '#FAF6EE',
            padding: '44px 52px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            overflow: 'hidden',
          }}
        >
          <div style={{ fontSize: 42, fontWeight: 900, color: '#18181B' }}>{cfg.tlTitle}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
            {cfg.tlChips.map((chip, idx) => {
              const cp = spring({
                frame: Math.max(0, frame - (8 + idx * 8)),
                fps,
                config: { damping: 14, stiffness: 185 },
              });
              return (
                <div
                  key={`tlc-${idx}`}
                  style={{
                    padding: '16px 30px',
                    borderRadius: 999,
                    background: idx === 2 ? '#D9481E' : '#18181B',
                    color: idx === 2 ? '#FFFFFF' : '#FACC15',
                    fontSize: 30,
                    fontWeight: 900,
                    opacity: cp,
                    transform: `scale(${0.75 + 0.25 * cp})`,
                  }}
                >
                  {chip}
                </div>
              );
            })}
          </div>
        </div>

        {/* TR: Deep Dark + Big Live Counter */}
        <div
          style={{
            borderRadius: 26,
            background: '#131A29',
            border: '1.5px solid rgba(56, 189, 248, 0.28)',
            padding: '44px 52px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ fontSize: 32, fontWeight: 800, color: '#38BDF8' }}>{cfg.trLabel}</div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 136,
              fontWeight: 900,
              lineHeight: 0.95,
              color: '#FACC15',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {countVal.toLocaleString('zh-CN')}
          </div>
        </div>

        {/* BL: Vivid Vermilion + 3 Slam Words */}
        <div
          style={{
            borderRadius: 26,
            background: 'linear-gradient(135deg, #D9481E 0%, #B91C1C 100%)',
            padding: '38px 52px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 14,
          }}
        >
          {cfg.blWords.map((w, idx) => {
            const wp = spring({
              frame: Math.max(0, frame - (18 + idx * 14)),
              fps,
              config: { damping: 13, stiffness: 200 },
            });
            return (
              <div
                key={`blw-${idx}`}
                style={{
                  fontSize: 78,
                  fontWeight: 900,
                  lineHeight: 1.05,
                  color: idx === 2 ? '#FEF08A' : '#FFFFFF',
                  opacity: wp,
                  transform: `translateY(${(1 - wp) * -28}px)`,
                }}
              >
                {w}
              </div>
            );
          })}
        </div>

        {/* BR: Cool Mist + Interactive Action Confirmation */}
        <div
          style={{
            borderRadius: 26,
            background: '#E8EEF5',
            padding: '44px 52px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 38, fontWeight: 900, color: '#18181B' }}>{cfg.brTitle}</span>
            <span style={{ fontSize: 26, fontWeight: 800, color: '#475569' }}>{cfg.brSub}</span>
          </div>

          <div
            style={{
              height: 112,
              borderRadius: 20,
              background: brDone ? '#15803D' : '#18181B',
              color: '#FFFFFF',
              fontSize: 44,
              fontWeight: 900,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: brDone
                ? '0 18px 44px rgba(21, 128, 61, 0.35)'
                : '0 12px 28px rgba(24, 24, 27, 0.24)',
              transform: `scale(${brDone ? 0.96 + 0.04 * brBtnPop : 1})`,
            }}
          >
            {brDone ? cfg.brBtnAfter : cfg.brBtnBefore}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
