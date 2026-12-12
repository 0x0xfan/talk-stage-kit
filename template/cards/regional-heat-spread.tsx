import React from 'react';
import {
  AbsoluteFill,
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

type HexCell = { q: number; r: number; ring: number; x: number; y: number };

const HEX_CELLS: HexCell[] = (() => {
  const list: HexCell[] = [];
  const size = 60;
  const cx = 560;
  const cy = 560;
  for (let q = -3; q <= 3; q++) {
    for (let r = -3; r <= 3; r++) {
      const s = -q - r;
      if (Math.max(Math.abs(q), Math.abs(r), Math.abs(s)) <= 3) {
        const ring = Math.max(Math.abs(q), Math.abs(r), Math.abs(s));
        const x = cx + size * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r);
        const y = cy + size * ((3 / 2) * r);
        list.push({ q, r, ring, x, y });
      }
    }
  }
  return list;
})();

function hexPoints(cx: number, cy: number, radius: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    pts.push(`${(cx + radius * Math.cos(a)).toFixed(1)},${(cy + radius * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

export const CONFIG = {
  title: '单点一旦打透就会传染蔓延：四步吃下整片区域市场',
  stages: [
    { ring: 0, label: '第 1 波 · 种子引爆点', desc: '1 个样板单元跑出超高好评', color: '#EF4444', trig: 14 },
    { ring: 1, label: '第 2 波 · 邻近 6 区渗透', desc: '口碑自然外溢，零成本获客', color: '#F97316', trig: 32 },
    { ring: 2, label: '第 3 波 · 12 片区成片点亮', desc: '复购率拉高形成区域心智', color: '#F59E0B', trig: 52 },
    { ring: 3, label: '第 4 波 · 全域 37 格满图覆红', desc: '彻底占领赛道形成规模壁垒', color: '#FBBF24', trig: 72 },
  ],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function RegionalHeatSpread(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const ringColorMap: Record<number, string> = {
    0: '#EF4444',
    1: '#F97316',
    2: '#F59E0B',
    3: '#FACC15',
  };

  const litCount = HEX_CELLS.filter((c) => frame >= cfg.stages[c.ring].trig + 6).length;
  const pct = Math.round((litCount / HEX_CELLS.length) * 100);

  return (
    <AbsoluteFill style={{ background: '#0C0A09', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 32% 52%, #291A14 0%, #0B0908 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 56,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#FAF7F5',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left 37-Hexagon Honeycomb Regional Map */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {HEX_CELLS.map((cell, idx) => {
            const st = cfg.stages[cell.ring];
            const lit = spring({
              frame: Math.max(0, frame - (st.trig + (idx % 4) * 2)),
              fps,
              config: { damping: 14, stiffness: 180 },
            });
            const fill = lit > 0.1 ? ringColorMap[cell.ring] : '#1C1917';
            const fillOp = lit > 0.1 ? interpolate(lit, [0, 1], [0.25, 0.92]) : 0.85;
            return (
              <polygon
                key={idx}
                points={hexPoints(cell.x, cell.y, 53)}
                fill={fill}
                fillOpacity={fillOp}
                stroke={lit > 0.2 ? '#FEF3C7' : '#44403C'}
                strokeWidth={lit > 0.2 ? 3 : 2}
              />
            );
          })}
        </svg>

        {/* Right HUD + 4 Wave Steps */}
        <div
          style={{
            position: 'absolute',
            left: 1030,
            right: 110,
            top: 196,
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
          }}
        >
          <div
            style={{
              padding: '28px 36px',
              borderRadius: 22,
              background: 'rgba(28, 25, 23, 0.92)',
              border: '2px solid #F97316',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#FDBA74', marginBottom: 4 }}>
                区域蜂窝市场热力覆盖度
              </div>
              <div style={{ fontSize: 27, fontWeight: 900, color: '#FAF7F5' }}>
                已激活 {litCount} / 37 个片区
              </div>
            </div>
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 68,
                fontWeight: 900,
                color: '#FBBF24',
              }}
            >
              {pct}%
            </div>
          </div>

          {cfg.stages.map((st, idx) => {
            const p = spring({
              frame: Math.max(0, frame - st.trig),
              fps,
              config: { damping: 16, stiffness: 165 },
            });
            return (
              <div
                key={idx}
                style={{
                  padding: '24px 32px',
                  borderRadius: 18,
                  background: 'rgba(28, 25, 23, 0.85)',
                  border: `2px solid ${st.color}`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 22,
                  opacity: p,
                  transform: `translateX(${(1 - p) * 28}px)`,
                }}
              >
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    background: st.color,
                    flexShrink: 0,
                  }}
                />
                <div>
                  <div style={{ fontSize: 28, fontWeight: 900, color: '#FAF7F5', marginBottom: 4 }}>
                    {st.label}
                  </div>
                  <div style={{ fontSize: 22, fontWeight: 600, color: '#D6D3D1' }}>
                    {st.desc}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
}
