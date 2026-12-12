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
  durationInFrames: 135,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const PINS = [
  { x: 430, y: 415, name: '成渝圈', hero: false },
  { x: 640, y: 310, name: '京津冀', hero: true },
  { x: 860, y: 495, name: '长三角', hero: true },
  { x: 710, y: 690, name: '珠三角', hero: true },
  { x: 560, y: 530, name: '华中枢纽', hero: false },
  { x: 930, y: 310, name: '东北区', hero: false },
  { x: 320, y: 605, name: '西南区', hero: false },
  { x: 825, y: 615, name: '海峡带', hero: false },
  { x: 495, y: 315, name: '西北圈', hero: false },
  { x: 695, y: 435, name: '中原带', hero: false },
  { x: 960, y: 585, name: '沿海港', hero: false },
  { x: 585, y: 745, name: '南疆线', hero: false },
];

export const CONFIG = {
  title: '这套模型一旦在一个点跑通，就能迅速复制铺满全国版图',
  targetCities: 328,
  footerText: '单城标准模型已验证 → 无差别横向复制，边际落地成本递减 70%',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function MapPinClusterDrop(props?: Partial<typeof CONFIG>) {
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
    frame: Math.max(0, frame - 86),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const droppedCount = PINS.filter((_, i) => frame >= 16 + i * 5 + 4).length;
  const cityNum = Math.round((droppedCount / PINS.length) * cfg.targetCities);

  return (
    <AbsoluteFill style={{ background: '#ECE5D8', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 45%, #F6F1E7 0%, #E6DDD0 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 54,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#1C1917',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Cartographic Stylised Landmass + Pins SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Grid lines */}
          {[240, 400, 560, 720, 880].map((y, i) => (
            <line key={`g1-${i}`} x1="120" y1={y} x2="1220" y2={y} stroke="rgba(120, 113, 108, 0.16)" strokeWidth="2" />
          ))}
          {[220, 440, 660, 880, 1100].map((x, i) => (
            <line key={`g2-${i}`} x1={x} y1="180" x2={x} y2="900" stroke="rgba(120, 113, 108, 0.16)" strokeWidth="2" />
          ))}

          {/* Stylized Editorial Landmass Polygon */}
          <path
            d="M 250 510 L 340 270 L 570 250 L 760 220 L 1060 230 L 1110 380 L 980 460 L 1045 615 L 870 760 L 660 805 L 480 765 L 265 675 Z"
            fill="#DED3C0"
            stroke="#A89F91"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M 330 500 L 420 330 L 740 290 L 930 340 L 950 560 L 755 720 L 470 690 Z"
            fill="#D4C7B2"
            stroke="rgba(120, 113, 108, 0.3)"
            strokeWidth="2.5"
            strokeDasharray="10 8"
          />

          {/* Network links between major hubs */}
          <polyline
            points="640,310 560,530 860,495 710,690 560,530 430,415"
            fill="none"
            stroke="#DC2626"
            strokeWidth="3.5"
            strokeOpacity={droppedCount > 6 ? 0.55 : 0}
            strokeDasharray="10 8"
          />

          {/* Dropping Pins */}
          {PINS.map((pin, idx) => {
            const trig = 16 + idx * 5;
            const p = spring({
              frame: Math.max(0, frame - trig),
              fps,
              config: { damping: 12, stiffness: 210 },
            });
            if (frame < trig) return null;
            const dropY = interpolate(p, [0, 1], [-120, 0]);
            const col = pin.hero ? '#DC2626' : '#EA580C';
            const s = pin.hero ? 1.18 : 0.92;
            return (
              <g key={idx}>
                {/* Shadow ellipse on map */}
                <ellipse cx={pin.x} cy={pin.y + 4} rx={16 * p} ry={6 * p} fill="rgba(28, 25, 23, 0.28)" />
                {/* Teardrop Pin */}
                <g transform={`translate(${pin.x}, ${pin.y + dropY}) scale(${s})`}>
                  <path
                    d="M 0 0 C -18 -22, -26 -38, -26 -50 C -26 -64, -14 -76, 0 -76 C 14 -76, 26 -64, 26 -50 C 26 -38, 18 -22, 0 0 Z"
                    fill={col}
                    stroke="#FFFDF9"
                    strokeWidth="4"
                  />
                  <circle cx="0" cy="-50" r="9" fill="#FFFDF9" />
                  {pin.hero && (
                    <rect x="-56" y="-112" width="112" height="32" rx="8" fill="#1C1917" />
                  )}
                  {pin.hero && (
                    <text x="0" y="-89" textAnchor="middle" fill="#FEF3C7" fontSize="20" fontWeight="900">
                      {pin.name}
                    </text>
                  )}
                </g>
              </g>
            );
          })}
        </svg>

        {/* Right HUD Card */}
        <div
          style={{
            position: 'absolute',
            right: 110,
            top: 230,
            width: 560,
            padding: '44px 42px',
            borderRadius: 26,
            background: '#1C1917',
            border: '3px solid #D97706',
            boxShadow: '0 28px 64px rgba(28, 25, 23, 0.35)',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ fontSize: 25, fontWeight: 800, color: '#FCD34D', marginBottom: 12 }}>
            已完成标准化铺设网点
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 128,
              fontWeight: 900,
              color: '#FFFFFF',
              lineHeight: 1,
              marginBottom: 18,
            }}
          >
            {cityNum}
            <span style={{ fontSize: 38, color: '#F59E0B', marginLeft: 12 }}>座城市</span>
          </div>
          <div style={{ borderTop: '1px solid #44403C', paddingTop: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#E7E5E4' }}>
              • 核心城市群已连点成网
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#A7F3D0' }}>
              • 新落城直接复用总部成熟剧本
            </div>
          </div>
        </div>

        {/* Bottom Conclusion */}
        <div
          style={{
            position: 'absolute',
            left: 220,
            right: 220,
            bottom: 54,
            padding: '20px 42px',
            borderRadius: 16,
            background: '#DC2626',
            color: '#FFFFFF',
            textAlign: 'center',
            fontSize: 30,
            fontWeight: 900,
            boxShadow: '0 14px 32px rgba(220, 38, 38, 0.3)',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 18}px)`,
          }}
        >
          {cfg.footerText}
        </div>
      </div>
    </AbsoluteFill>
  );
}
