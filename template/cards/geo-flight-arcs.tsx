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
  durationInFrames: 138,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

// Deterministic stylized continental dot grid (38 x 16)
const DOT_COORDS: Array<{ x: number; y: number }> = (() => {
  const pts: Array<{ x: number; y: number }> = [];
  for (let row = 0; row < 16; row++) {
    for (let col = 0; col < 38; col++) {
      const n = Math.sin(row * 0.48 + col * 0.27) + Math.cos(col * 0.35 - row * 0.22);
      const inWest = col >= 3 && col <= 15 && row >= 2 && row <= 13 && n > -0.35;
      const inEast = col >= 19 && col <= 35 && row >= 1 && row <= 12 && n > -0.45;
      if (inWest || inEast) {
        pts.push({ x: 170 + col * 42, y: 205 + row * 42 });
      }
    }
  }
  return pts;
})();

export const CONFIG = {
  title: '打通源头直连履约航线：绕开中间层，直接对接高需求枢纽',
  origin: { x: 475, y: 515, label: '核心源头供应基地', sub: '源头集采低成本' },
  routes: [
    { tx: 1095, ty: 345, cx: 790, cy: 195, label: '一线高净值圈', stat: '溢价 +180%', color: '#38BDF8', delay: 32 },
    { tx: 1475, ty: 440, cx: 985, cy: 235, label: '海外直发枢纽', stat: '直达 48h 签收', color: '#FBBF24', delay: 46 },
    { tx: 1315, ty: 685, cx: 905, cy: 650, label: '新兴高增长市场', stat: '复购飙升 3.1×', color: '#34D399', delay: 60 },
  ],
  footerBar: '3 条直线航线跳过 4 层中间经销 · 平均履约时效压缩 65%',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function GeoFlightArcs(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const footP = spring({
    frame: Math.max(0, frame - 92),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const ping = (frame % 36) / 36;

  return (
    <AbsoluteFill style={{ background: '#070D17', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 48%, #0F213B 0%, #060B14 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Latitude / Longitude Cartography Grid */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {[260, 420, 580, 740].map((y, i) => (
            <line key={`lat-${i}`} x1="120" y1={y} x2="1800" y2={y} stroke="rgba(56, 189, 248, 0.1)" strokeWidth="1.5" strokeDasharray="8 8" />
          ))}
          {[320, 640, 960, 1280, 1600].map((x, i) => (
            <line key={`lon-${i}`} x1={x} y1="170" x2={x} y2="870" stroke="rgba(56, 189, 248, 0.1)" strokeWidth="1.5" strokeDasharray="8 8" />
          ))}

          {/* Dot-matrix continents */}
          {DOT_COORDS.map((pt, idx) => (
            <circle key={idx} cx={pt.x} cy={pt.y} r="5.5" fill="rgba(148, 163, 184, 0.26)" />
          ))}

          {/* Flight Arcs */}
          {cfg.routes.map((r, idx) => {
            const p = interpolate(frame, [r.delay, r.delay + 34], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.inOut(Easing.cubic),
            });
            const d = `M ${cfg.origin.x} ${cfg.origin.y} Q ${r.cx} ${r.cy} ${r.tx} ${r.ty}`;
            const curX = (1 - p) * (1 - p) * cfg.origin.x + 2 * (1 - p) * p * r.cx + p * p * r.tx;
            const curY = (1 - p) * (1 - p) * cfg.origin.y + 2 * (1 - p) * p * r.cy + p * p * r.ty;

            return (
              <g key={idx}>
                <path
                  d={d}
                  fill="none"
                  stroke={r.color}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={1400}
                  strokeDashoffset={(1 - p) * 1400}
                />
                {p > 0.02 && p < 0.99 && (
                  <circle cx={curX} cy={curY} r="10" fill="#FFFFFF" />
                )}
                {/* Destination Ripple */}
                {p > 0.88 && (
                  <>
                    <circle cx={r.tx} cy={r.ty} r={14 + ping * 36} fill="none" stroke={r.color} strokeWidth="3" opacity={1 - ping} />
                    <circle cx={r.tx} cy={r.ty} r="13" fill={r.color} stroke="#FFFFFF" strokeWidth="3" />
                  </>
                )}
              </g>
            );
          })}

          {/* Origin Hub Pulse */}
          <circle cx={cfg.origin.x} cy={cfg.origin.y} r={22 + ping * 44} fill="none" stroke="#F59E0B" strokeWidth="4" opacity={1 - ping} />
          <circle cx={cfg.origin.x} cy={cfg.origin.y} r="18" fill="#F59E0B" stroke="#FEF08A" strokeWidth="4" />
        </svg>

        <div
          style={{
            position: 'absolute',
            top: 52,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Origin Label Card */}
        <div
          style={{
            position: 'absolute',
            left: cfg.origin.x - 165,
            top: cfg.origin.y + 38,
            width: 330,
            padding: '18px 24px',
            borderRadius: 16,
            background: 'rgba(15, 23, 42, 0.92)',
            border: '2.5px solid #F59E0B',
            boxShadow: '0 16px 36px rgba(0, 0, 0, 0.45)',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 27, fontWeight: 900, color: '#FDE047', marginBottom: 4 }}>
            ★ {cfg.origin.label}
          </div>
          <div style={{ fontSize: 21, fontWeight: 700, color: '#CBD5E1' }}>
            {cfg.origin.sub}
          </div>
        </div>

        {/* Destination Labels */}
        {cfg.routes.map((r, idx) => {
          const p = spring({
            frame: Math.max(0, frame - (r.delay + 24)),
            fps,
            config: { damping: 16, stiffness: 170 },
          });
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: r.tx + 28,
                top: r.ty - 46,
                padding: '14px 24px',
                borderRadius: 14,
                background: 'rgba(15, 23, 42, 0.94)',
                border: `2px solid ${r.color}`,
                boxShadow: '0 14px 32px rgba(0, 0, 0, 0.45)',
                opacity: p,
                transform: `translateY(${(1 - p) * 12}px)`,
              }}
            >
              <div style={{ fontSize: 25, fontWeight: 900, color: '#F8FAFC', marginBottom: 4 }}>
                {r.label}
              </div>
              <div style={{ fontFamily: cfg.monoFontFamily, fontSize: 21, fontWeight: 900, color: r.color }}>
                {r.stat}
              </div>
            </div>
          );
        })}

        {/* Bottom Verdict */}
        <div
          style={{
            position: 'absolute',
            left: 240,
            right: 240,
            bottom: 54,
            padding: '20px 44px',
            borderRadius: 18,
            background: 'rgba(56, 189, 248, 0.14)',
            border: '2px solid #38BDF8',
            textAlign: 'center',
            fontSize: 30,
            fontWeight: 900,
            color: '#E0F2FE',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 18}px)`,
          }}
        >
          {cfg.footerBar}
        </div>
      </div>
    </AbsoluteFill>
  );
}
