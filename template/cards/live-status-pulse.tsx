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
  durationInFrames: 114,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const GOOD_BARS = new Array(24).fill('ok');
const BAD_BARS = [
  'ok', 'ok', 'warn', 'fail', 'fail', 'ok', 'ok', 'warn',
  'fail', 'ok', 'ok', 'ok', 'fail', 'fail', 'warn', 'ok',
  'fail', 'ok', 'warn', 'fail', 'fail', 'ok', 'warn', 'fail',
];

export const CONFIG = {
  title: '稳定性决定复购：两种供货通道 24 小时心跳对比',
  goodTitle: '正规源头直连通道',
  goodTag: '0 漏单 · 秒级自动响应',
  goodRate: '99.98%',
  badTitle: '低价转手脆弱通道',
  badTag: '频繁超时掉单 · 售后爆炸',
  badRate: '61.50%',
  verdict: '贪便宜省下 2 块钱，一次大规模掉单就能赔光整周利润',
  background: '#090D16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function LiveStatusPulse(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const enterPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const sweepP = interpolate(frame, [14, 68], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const verdictPop = spring({
    frame: Math.max(0, frame - 66),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  const litBars = sweepP * 24;

  const renderPanel = (
    top: number,
    name: string,
    tag: string,
    rate: string,
    bars: string[],
    isGood: boolean,
  ) => (
    <div
      style={{
        position: 'absolute',
        left: 150,
        right: 150,
        top,
        height: 256,
        borderRadius: 24,
        background: isGood ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
        border: isGood
          ? '2px solid rgba(52, 211, 153, 0.48)'
          : '2px solid rgba(239, 68, 68, 0.42)',
        padding: '32px 44px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        opacity: enterPop,
        transform: `translateY(${(1 - enterPop) * 18}px)`,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <span
            style={{
              width: 18,
              height: 18,
              borderRadius: '50%',
              background: isGood ? '#10B981' : '#EF4444',
              boxShadow: isGood ? '0 0 16px #10B981' : '0 0 16px #EF4444',
            }}
          />
          <span style={{ fontSize: 36, fontWeight: 900, color: '#F8FAFC' }}>{name}</span>
          <span
            style={{
              padding: '5px 16px',
              borderRadius: 999,
              background: isGood ? 'rgba(16,185,129,0.18)' : 'rgba(239,68,68,0.18)',
              color: isGood ? '#34D399' : '#FCA5A5',
              fontSize: 22,
              fontWeight: 800,
            }}
          >
            {tag}
          </span>
        </div>

        <span
          style={{
            fontFamily: cfg.monoFontFamily,
            fontSize: 52,
            fontWeight: 900,
            color: isGood ? '#34D399' : '#F87171',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {rate}
        </span>
      </div>

      {/* 24 Heartbeat Uptime Bars */}
      <div style={{ display: 'flex', gap: 12, height: 92, alignItems: 'center' }}>
        {bars.map((st, idx) => {
          const active = litBars >= idx + 0.5;
          const barColor = !active
            ? 'rgba(148, 163, 184, 0.16)'
            : st === 'ok'
              ? '#10B981'
              : st === 'warn'
                ? '#F59E0B'
                : '#EF4444';
          const h = !active ? 44 : st === 'fail' ? 92 : st === 'warn' ? 68 : 88;
          return (
            <div
              key={`hb-${idx}`}
              style={{
                flex: 1,
                height: h,
                borderRadius: 8,
                background: barColor,
                boxShadow:
                  active && st === 'fail' ? '0 0 18px rgba(239,68,68,0.45)' : 'none',
              }}
            />
          );
        })}
      </div>
    </div>
  );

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
          background: 'radial-gradient(ellipse 85% 75% at 50% 45%, #162238 0%, #070A12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 80,
            left: 150,
            right: 150,
            fontSize: 54,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: enterPop,
            transform: `translateY(${(1 - enterPop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {renderPanel(205, cfg.goodTitle, cfg.goodTag, cfg.goodRate, GOOD_BARS, true)}
        {renderPanel(495, cfg.badTitle, cfg.badTag, cfg.badRate, BAD_BARS, false)}

        <div
          style={{
            position: 'absolute',
            left: 150,
            right: 150,
            top: 805,
            height: 98,
            borderRadius: 20,
            background: '#18181B',
            border: '2px solid #F59E0B',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 34,
            fontWeight: 900,
            color: '#FACC15',
            opacity: verdictPop,
            transform: `translateY(${(1 - verdictPop) * 16}px)`,
          }}
        >
          {cfg.verdict}
        </div>
      </div>
    </AbsoluteFill>
  );
}
