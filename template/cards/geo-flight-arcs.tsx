import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Audio,
  Sequence,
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

  muted: false,
  sfxVolume: 0.58,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  data_flow: 'data:audio/mpeg;base64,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',
  radar_ping: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  data_flow: 0.42,
  radar_ping: 0.46,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'data_flow', frame: 32, vol: 0.46 }, // 三条跨区直连航线凌空起飞
  { name: 'radar_ping', frame: 92, vol: 0.58 }, // 航线抵达消费枢纽荡开波纹总结
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.58, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (volume <= 0 || CARD_SFX_CUES.length === 0) return null;
  return (
    <>
      {CARD_SFX_CUES.map((c, idx) => {
        const src = overrides?.[c.name] ?? CARD_SFX_URIS[c.name];
        if (!src) return null;
        const durFrames = Math.min(
          Math.max(4, Math.ceil(((CARD_SFX_DURATIONS[c.name] ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        );
        return (
          <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={durFrames} layout="none">
            <Audio src={src} volume={Math.max(0, Math.min(1, c.vol * volume))} playbackRate={c.rate ?? 1} />
          </Sequence>
        );
      })}
    </>
  );
};
// === END SFX ENGINE ===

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
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
