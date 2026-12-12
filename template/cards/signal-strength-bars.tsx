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
  durationInFrames: 120,
};

export type SignalRow = {
  label: string;
  bars: 1 | 2 | 3 | 4 | 5;
  text: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_LEFT: SignalRow[] = [
  { label: '货源通道稳定性', bars: 1, text: '1 格 · 随时断货' },
  { label: '老客自然复购率', bars: 1, text: '1 格 · 买完即走' },
  { label: '售后纠纷发生率', bars: 2, text: '2 格 · 扯皮极多' },
  { label: '抗平台压价壁垒', bars: 1, text: '1 格 · 一卷就死' },
];

const DEFAULT_RIGHT: SignalRow[] = [
  { label: '货源通道稳定性', bars: 5, text: '5 格 · 官方直连' },
  { label: '老客自然复购率', bars: 5, text: '5 格 · 52% 复购' },
  { label: '履约自动化程度', bars: 5, text: '5 格 · 秒级回调' },
  { label: '长期复利抗卷力', bars: 4, text: '4 格 · 稳态领先' },
];

export const CONFIG = {
  title: '四维信号体检仪：哪一种才经得起长期跑？',
  leftHeader: '短命跟风杂货品',
  leftVerdict: '⚠ 信号极弱 · 随时断流',
  leftItems: DEFAULT_LEFT,
  rightHeader: '高频标准自动权益',
  rightVerdict: '✓ 满格绿灯 · 稳态跑通',
  rightItems: DEFAULT_RIGHT,
  background: '#080C17',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function SignalStrengthBars(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const panelPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const verdictPop = spring({
    frame: Math.max(0, frame - 64),
    fps,
    config: { damping: 13, stiffness: 185 },
  });

  const renderPanel = (isRight: boolean) => {
    const items = isRight ? cfg.rightItems : cfg.leftItems;
    const accent = isRight ? '#10B981' : '#EF4444';

    return (
      <div
        style={{
          width: 810,
          height: 730,
          borderRadius: 28,
          background: isRight
            ? 'linear-gradient(155deg, rgba(16,185,129,0.16) 0%, #0F172A 78%)'
            : '#0F172A',
          border: isRight
            ? '2.5px solid #10B981'
            : '1.5px solid rgba(239, 68, 68, 0.45)',
          boxShadow: isRight
            ? '0 24px 64px rgba(16,185,129,0.2)'
            : '0 22px 54px rgba(0,0,0,0.45)',
          padding: '40px 44px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          opacity: panelPop * (isRight ? 1 : 1 - verdictPop * 0.16),
          transform: `translateY(${(1 - panelPop) * 20}px)`,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC' }}>
            {isRight ? cfg.rightHeader : cfg.leftHeader}
          </span>
          <span
            style={{
              padding: '6px 18px',
              borderRadius: 999,
              background: `${accent}22`,
              color: isRight ? '#34D399' : '#FCA5A5',
              fontFamily: cfg.monoFontFamily,
              fontSize: 20,
              fontWeight: 900,
            }}
          >
            {isRight ? '19 / 20' : '5 / 20'}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
          {items.map((row, ri) => (
            <div
              key={`sr-${isRight}-${ri}`}
              style={{
                borderRadius: 18,
                background: 'rgba(30, 41, 59, 0.65)',
                border: '1px solid rgba(148,163,184,0.14)',
                padding: '20px 26px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ fontSize: 26, fontWeight: 900, color: '#F1F5F9' }}>
                  {row.label}
                </div>
                <div
                  style={{
                    fontSize: 20,
                    fontWeight: 700,
                    color: isRight ? '#6EE7B7' : '#FCA5A5',
                    marginTop: 4,
                  }}
                >
                  {row.text}
                </div>
              </div>

              {/* 5 ascending signal bars */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: 8,
                  height: 54,
                }}
              >
                {[1, 2, 3, 4, 5].map((barNum) => {
                  const barDelay = 16 + ri * 8 + barNum * 4 + (isRight ? 6 : 0);
                  const lit = frame >= barDelay && barNum <= row.bars;
                  const barH = 14 + barNum * 8;
                  return (
                    <div
                      key={`b-${barNum}`}
                      style={{
                        width: 14,
                        height: barH,
                        borderRadius: 4,
                        background: lit
                          ? isRight
                            ? '#10B981'
                            : '#EF4444'
                          : 'rgba(148, 163, 184, 0.16)',
                        boxShadow: lit ? `0 0 10px ${accent}66` : 'none',
                      }}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            padding: '16px 24px',
            borderRadius: 16,
            background: isRight ? '#059669' : 'rgba(239, 68, 68, 0.16)',
            color: isRight ? '#FFFFFF' : '#FCA5A5',
            fontSize: 25,
            fontWeight: 900,
            textAlign: 'center',
            opacity: verdictPop,
            transform: `scale(${0.88 + 0.12 * verdictPop})`,
          }}
        >
          {isRight ? cfg.rightVerdict : cfg.leftVerdict}
        </div>
      </div>
    );
  };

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
            'radial-gradient(ellipse 85% 75% at 50% 45%, #15213A 0%, #080C17 78%)',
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
            textAlign: 'center',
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

        <div
          style={{
            position: 'absolute',
            left: 120,
            right: 120,
            top: 204,
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          {renderPanel(false)}
          {renderPanel(true)}
        </div>
      </div>
    </AbsoluteFill>
  );
}
