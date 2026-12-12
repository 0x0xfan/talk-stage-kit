import React from 'react';
import {
  AbsoluteFill,
  spring,
  useCurrentFrame,
  useVideoConfig,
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
  title: '同一天 24 小时：为什么一边越干越累，另一边越睡越富？',
  leftHeader: '纯人工手动模式',
  rightHeader: '自动化系统杠杆',
  moments: [
    { time: '09:00', left: '手动翻几十条消息逐个回复', right: '系统自动筛选高意向直接成单', trig: 18 },
    { time: '15:00', left: '边处理售后扯皮边核对表格', right: '零干预自动履约并累计 68 笔订单', trig: 46 },
    { time: '23:00', left: '熬夜整理明天清单 · 利润 ¥280', right: '到期老客自动复购 · 净利 ¥2,450', trig: 74, final: true },
  ],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function SplitScreenParallelDay(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  return (
    <AbsoluteFill style={{ background: '#090D14', overflow: 'hidden' }}>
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
          fontFamily: cfg.fontFamily,
          display: 'flex',
        }}
      >
        {/* Left Cold Grey/Red Backdrop */}
        <div
          style={{
            flex: 1,
            height: '100%',
            background: 'linear-gradient(180deg, #171B24 0%, #1C1216 100%)',
          }}
        />
        {/* Right Warm Emerald Backdrop */}
        <div
          style={{
            flex: 1,
            height: '100%',
            background: 'linear-gradient(180deg, #0E1F1D 0%, #091513 100%)',
          }}
        />

        {/* Center vertical film splice line */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 155,
            bottom: 70,
            width: 4,
            background: 'rgba(148, 163, 184, 0.25)',
            transform: 'translateX(-50%)',
          }}
        />

        {/* Top Shared Headline */}
        <div
          style={{
            position: 'absolute',
            top: 52,
            left: 100,
            right: 100,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 14}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Column Headers */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            top: 164,
            width: 720,
            textAlign: 'center',
            padding: '16px 0',
            borderRadius: 14,
            background: 'rgba(239, 68, 68, 0.16)',
            border: '2px solid rgba(248, 113, 113, 0.45)',
            fontSize: 30,
            fontWeight: 900,
            color: '#FCA5A5',
          }}
        >
          {cfg.leftHeader}
        </div>
        <div
          style={{
            position: 'absolute',
            right: 120,
            top: 164,
            width: 720,
            textAlign: 'center',
            padding: '16px 0',
            borderRadius: 14,
            background: 'rgba(16, 185, 129, 0.18)',
            border: '2px solid rgba(52, 211, 153, 0.6)',
            fontSize: 30,
            fontWeight: 900,
            color: '#6EE7B7',
          }}
        >
          {cfg.rightHeader}
        </div>

        {/* 3 Synchronized Parallel Time Rows */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            right: 120,
            top: 292,
            display: 'flex',
            flexDirection: 'column',
            gap: 44,
          }}
        >
          {cfg.moments.map((m, mi) => {
            const p = spring({
              frame: Math.max(0, frame - m.trig),
              fps,
              config: { damping: 16, stiffness: 165 },
            });
            const isFinal = Boolean(m.final);
            return (
              <div
                key={mi}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 220px 1fr',
                  alignItems: 'center',
                  opacity: p,
                  transform: `translateY(${(1 - p) * 20}px)`,
                }}
              >
                {/* Left action card */}
                <div
                  style={{
                    padding: '34px 36px',
                    borderRadius: 20,
                    background: isFinal ? 'rgba(127, 29, 29, 0.5)' : 'rgba(30, 41, 59, 0.72)',
                    border: isFinal ? '2.5px solid #EF4444' : '1.5px solid rgba(148, 163, 184, 0.25)',
                    fontSize: 30,
                    fontWeight: isFinal ? 900 : 700,
                    color: isFinal ? '#FECACA' : '#CBD5E1',
                    textAlign: 'right',
                    lineHeight: 1.4,
                  }}
                >
                  {m.left}
                </div>

                {/* Center Clock Pill */}
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <div
                    style={{
                      padding: '14px 30px',
                      borderRadius: 999,
                      background: isFinal ? '#FACC15' : '#0F172A',
                      border: `3px solid ${isFinal ? '#FEF08A' : '#475569'}`,
                      color: isFinal ? '#111827' : '#F8FAFC',
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 30,
                      fontWeight: 900,
                      boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
                    }}
                  >
                    {m.time}
                  </div>
                </div>

                {/* Right action card */}
                <div
                  style={{
                    padding: '34px 36px',
                    borderRadius: 20,
                    background: isFinal
                      ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.32), rgba(6, 78, 59, 0.9))'
                      : 'rgba(6, 78, 59, 0.45)',
                    border: isFinal ? '3px solid #34D399' : '1.5px solid rgba(52, 211, 153, 0.4)',
                    fontSize: 30,
                    fontWeight: 900,
                    color: isFinal ? '#ECFDF5' : '#D1FAE5',
                    lineHeight: 1.4,
                    boxShadow: isFinal ? '0 18px 46px rgba(16, 185, 129, 0.28)' : 'none',
                  }}
                >
                  {m.right}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
}
