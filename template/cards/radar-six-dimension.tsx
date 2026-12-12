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
  durationInFrames: 126,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '新旧两种打法的六维能力碾压',
  axes: ['毛利率', '交付速度', '抗风控', '复购率', '上手门槛', '收入上限'],
  baseLabel: '纯人工老路子',
  baseValues: [44, 32, 48, 30, 56, 38],
  heroLabel: '自动化标准方案',
  heroValues: [90, 94, 86, 88, 82, 95],
  highlights: [
    { label: '交付效率', delta: '+62 分', note: '脚本自动闭环，摆脱人盯人' },
    { label: '复购留存', delta: '+58 分', note: '标准化体验稳定承接续费' },
    { label: '收入天花板', delta: '+57 分', note: '边际成本归零支持并发放大' },
  ],
  heroColor: '#F59E0B',
  baseColor: '#64748B',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function RadarSixDimension(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const gridPop = spring({
    frame: Math.max(0, frame - (cfg.startFrame + 4)),
    fps,
    config: { damping: 18, stiffness: 145 },
  });

  const basePop = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 16, stiffness: 155 },
  });

  const heroPop = spring({
    frame: Math.max(0, frame - 36),
    fps,
    config: { damping: 13, stiffness: 165 },
  });

  const cx = 620;
  const cy = 585;
  const maxR = 275;
  const axes = cfg.axes.slice(0, 6);

  const ptAt = (idx: number, val01: number) => {
    const angle = -Math.PI / 2 + (idx * Math.PI * 2) / 6;
    return {
      x: cx + Math.cos(angle) * maxR * val01,
      y: cy + Math.sin(angle) * maxR * val01,
    };
  };

  const ringPoints = (r01: number) =>
    axes
      .map((_, i) => {
        const p = ptAt(i, r01);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ');

  const polyPoints = (vals: number[], prog: number) =>
    axes
      .map((_, i) => {
        const v = ((vals[i] ?? 50) / 100) * prog;
        const p = ptAt(i, v);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ');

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
          background: 'radial-gradient(ellipse 85% 75% at 38% 50%, #162238 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 110,
            right: 110,
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <g opacity={gridPop}>
            {[0.33, 0.66, 1].map((r, idx) => (
              <polygon
                key={`ring-${idx}`}
                points={ringPoints(r)}
                fill="none"
                stroke="rgba(148, 163, 184, 0.24)"
                strokeWidth={idx === 2 ? 2.5 : 1.5}
              />
            ))}
            {axes.map((_, i) => {
              const p = ptAt(i, 1);
              return (
                <line
                  key={`ax-${i}`}
                  x1={cx}
                  y1={cy}
                  x2={p.x}
                  y2={p.y}
                  stroke="rgba(148, 163, 184, 0.22)"
                  strokeWidth={1.5}
                />
              );
            })}
          </g>

          {/* Base polygon */}
          <polygon
            points={polyPoints(cfg.baseValues, basePop)}
            fill="rgba(100, 116, 139, 0.2)"
            stroke={cfg.baseColor}
            strokeWidth={3}
            strokeDasharray="10 7"
            opacity={basePop}
          />

          {/* Hero polygon */}
          <polygon
            points={polyPoints(cfg.heroValues, heroPop)}
            fill="rgba(245, 158, 11, 0.28)"
            stroke={cfg.heroColor}
            strokeWidth={4.5}
            opacity={heroPop}
          />

          {axes.map((_, i) => {
            const v = ((cfg.heroValues[i] ?? 80) / 100) * heroPop;
            const p = ptAt(i, v);
            return (
              <circle
                key={`dot-${i}`}
                cx={p.x}
                cy={p.y}
                r={8}
                fill="#FACC15"
                stroke="#0B1120"
                strokeWidth={3}
                opacity={heroPop}
              />
            );
          })}
        </svg>

        {/* Axis labels */}
        {axes.map((lbl, i) => {
          const p = ptAt(i, 1.2);
          return (
            <div
              key={`lbl-${i}`}
              style={{
                position: 'absolute',
                left: p.x - 100,
                top: p.y - 24,
                width: 200,
                textAlign: 'center',
                fontSize: 30,
                fontWeight: 800,
                color: '#E2E8F0',
                opacity: gridPop,
              }}
            >
              {lbl}
            </div>
          );
        })}

        {/* Right Side Legend & Highlights */}
        <div
          style={{
            position: 'absolute',
            left: 1120,
            top: 230,
            right: 120,
            display: 'flex',
            flexDirection: 'column',
            gap: 28,
          }}
        >
          <div style={{ display: 'flex', gap: 36, opacity: basePop }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  background: cfg.heroColor,
                  display: 'inline-block',
                }}
              />
              <span style={{ fontSize: 30, fontWeight: 900, color: '#FEF3C7' }}>
                {cfg.heroLabel}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  border: `3px dashed ${cfg.baseColor}`,
                  display: 'inline-block',
                }}
              />
              <span style={{ fontSize: 28, fontWeight: 700, color: '#94A3B8' }}>
                {cfg.baseLabel}
              </span>
            </div>
          </div>

          {cfg.highlights.map((h, idx) => {
            const hPop = spring({
              frame: Math.max(0, frame - (54 + idx * 9)),
              fps,
              config: { damping: 16, stiffness: 165 },
            });
            return (
              <div
                key={`hi-${idx}`}
                style={{
                  borderRadius: 20,
                  background: 'rgba(30, 41, 59, 0.85)',
                  border: '1.5px solid rgba(245, 158, 11, 0.35)',
                  padding: '26px 32px',
                  opacity: hPop,
                  transform: `translateX(${(1 - hPop) * 28}px)`,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC' }}>
                    {h.label}
                  </span>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 40,
                      fontWeight: 900,
                      color: '#FACC15',
                    }}
                  >
                    {h.delta}
                  </span>
                </div>
                <div style={{ fontSize: 25, fontWeight: 600, color: '#94A3B8', marginTop: 8 }}>
                  {h.note}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
}
