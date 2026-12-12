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
  durationInFrames: 126,
};

export type DepthLayer = {
  depthLabel: string;
  title: string;
  metric: string;
  note: string;
  color: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_LAYERS: DepthLayer[] = [
  {
    depthLabel: '表层 · 表面门槛',
    title: '发几张截图就能挂链接',
    metric: '谁都会做',
    note: '90% 新手停在这一层打价格战，一天赚不到 20 块',
    color: '#94A3B8',
  },
  {
    depthLabel: '中层 · 履约效率',
    title: '接入 API 实现 1.8s 自动交付',
    metric: '省力 90%',
    note: '彻底甩掉人工盯盘与半夜发码，单人可同时管十店',
    color: '#38BDF8',
  },
  {
    depthLabel: '底层 · 真正护城河',
    title: '高频刚需 + 52% 老客自然复购',
    metric: '净利 4.8×',
    note: '不靠天天找新流量，靠老客每月回流滚出稳定现金流',
    color: '#F59E0B',
  },
];

export const CONFIG = {
  title: '推穿三层景深，看透一门生意的真护城河',
  layers: DEFAULT_LAYERS,
  background: '#070B14',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function DepthBlurRackShelf(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const layers = (cfg.layers.length >= 3 ? cfg.layers : DEFAULT_LAYERS).slice(0, 3);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  // Rack focus depth: 0 (f0..28) -> 1 (f32..56) -> 2 (f62..88)
  const p1 = interpolate(frame, [26, 48], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const p2 = interpolate(frame, [58, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const focusPos = p1 + p2; // 0..2
  const activeIdx = Math.min(2, Math.round(focusPos));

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
            'radial-gradient(ellipse 80% 70% at 50% 48%, #15213A 0%, #070B14 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 120,
            right: 120,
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

        {/* Depth focus gauge pills */}
        <div
          style={{
            position: 'absolute',
            top: 170,
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: 18,
            opacity: titlePop,
          }}
        >
          {layers.map((ly, li) => {
            const isAct = li === activeIdx;
            return (
              <span
                key={`dg-${li}`}
                style={{
                  padding: '6px 20px',
                  borderRadius: 999,
                  background: isAct ? ly.color : 'rgba(30,41,59,0.8)',
                  color: isAct ? '#0B1120' : '#94A3B8',
                  fontSize: 20,
                  fontWeight: 900,
                }}
              >
                {ly.depthLabel}
              </span>
            );
          })}
        </div>

        {/* 3 Z-depth rack shelf cards */}
        {layers.map((ly, idx) => {
          const rel = idx - focusPos; // 0 = sharp in front, >0 = behind, <0 = passed camera
          const isPassed = rel < -0.05;
          const passT = isPassed ? Math.min(1, -rel) : 0;

          const sc = isPassed ? 1 + passT * 0.22 : Math.max(0.76, 1 - rel * 0.11);
          const ty = isPassed ? passT * 240 : -rel * 62;
          const blurPx = isPassed
            ? passT * 10
            : Math.max(0, Math.abs(rel) * 6.5);
          const op = isPassed
            ? Math.max(0, 1 - passT * 1.45)
            : Math.max(0.32, 1 - rel * 0.3);
          const isSharp = Math.abs(rel) < 0.25;

          return (
            <div
              key={`dl-${idx}`}
              style={{
                position: 'absolute',
                left: 330,
                top: 330,
                width: 1260,
                height: 520,
                borderRadius: 30,
                background: isSharp
                  ? `linear-gradient(150deg, ${ly.color}24 0%, #0F172A 75%)`
                  : '#0F172A',
                border: isSharp
                  ? `3px solid ${ly.color}`
                  : '1.5px solid rgba(148,163,184,0.24)',
                boxShadow: isSharp
                  ? `0 34px 80px rgba(0,0,0,0.65), 0 0 36px ${ly.color}28`
                  : '0 18px 40px rgba(0,0,0,0.45)',
                padding: '52px 58px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                zIndex: isPassed ? 30 - idx : 20 - idx,
                opacity: op * titlePop,
                filter: `blur(${blurPx.toFixed(1)}px)`,
                transform: `translateY(${ty.toFixed(1)}px) scale(${sc.toFixed(4)})`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    padding: '6px 20px',
                    borderRadius: 999,
                    background: `${ly.color}22`,
                    border: `1px solid ${ly.color}66`,
                    color: ly.color,
                    fontSize: 22,
                    fontWeight: 900,
                  }}
                >
                  {ly.depthLabel}
                </span>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 54,
                    fontWeight: 900,
                    color: ly.color,
                  }}
                >
                  {ly.metric}
                </span>
              </div>

              <div>
                <div style={{ fontSize: 52, fontWeight: 900, color: '#F8FAFC' }}>
                  {ly.title}
                </div>
                <div
                  style={{
                    fontSize: 28,
                    fontWeight: 600,
                    color: '#CBD5E1',
                    marginTop: 18,
                    lineHeight: 1.48,
                  }}
                >
                  {ly.note}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
