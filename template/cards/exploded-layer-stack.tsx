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
  durationInFrames: 144,
};

export type ExplodedLayer = {
  name: string;
  role: string;
  color: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_LAYERS: ExplodedLayer[] = [
  { name: '底层：低价稳定供应链', role: '决定毛利空间与抗风险上限', color: '#475569' },
  { name: '中层：自动化履约引擎', role: '3 秒交付，把人工边际压到近零', color: '#2563EB' },
  { name: '表层：高转化信任界面', role: '清晰账本与真实凭证打消顾虑', color: '#0EA5E9' },
  { name: '顶层：高频刚需流量入口', role: '精准词根承接每天自然搜索', color: '#F59E0B' },
];

export const CONFIG = {
  title: '拆开看，高复利系统的四层立体结构',
  layers: DEFAULT_LAYERS,
  background: '#0A0E17',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function ExplodedLayerStack(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const layers = (cfg.layers.length >= 3 ? cfg.layers : DEFAULT_LAYERS).slice(0, 4);

  const enterPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  // Explode out 16..58, hold 58..108, collapse back 108..130
  const explodeOut = interpolate(frame, [16, 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const collapseBack = interpolate(frame, [108, 128], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const spread = Math.max(0, explodeOut - collapseBack * 0.85);

  const orbitYaw = interpolate(frame, [16, 130], [-28, -18], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const sheenX = interpolate(frame, [126, 142], [-220, 740], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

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
          background: 'radial-gradient(ellipse 80% 70% at 35% 52%, #18233A 0%, #090D16 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 120,
            right: 120,
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: enterPop,
            transform: `translateY(${(1 - enterPop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left 3D Isometric Stack */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            top: 180,
            width: 720,
            height: 700,
            perspective: 1800,
            opacity: enterPop,
          }}
        >
          {layers.map((layer, idx) => {
            // idx 0 is bottom, idx 3 is top
            const baseOffset = (3 - idx) * 16;
            const explodedOffset = (3 - idx) * 112;
            const yPos = 90 + baseOffset + (explodedOffset - baseOffset) * spread;
            const isTop = idx === layers.length - 1;

            return (
              <div
                key={`el-${idx}`}
                style={{
                  position: 'absolute',
                  left: 90,
                  top: yPos,
                  width: 520,
                  height: 300,
                  borderRadius: 24,
                  background: isTop
                    ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.92) 0%, rgba(217, 72, 30, 0.94) 100%)'
                    : `linear-gradient(135deg, ${layer.color}dd 0%, #0F172Aee 100%)`,
                  border: isTop
                    ? '3px solid #FEF08A'
                    : '2px solid rgba(255, 255, 255, 0.28)',
                  boxShadow: `0 ${26 - idx * 4}px 54px rgba(0, 0, 0, 0.55)`,
                  transform: `rotateX(52deg) rotateZ(${orbitYaw}deg)`,
                  padding: '28px 36px',
                  boxSizing: 'border-box',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  overflow: 'hidden',
                  zIndex: idx + 1,
                }}
              >
                {isTop && frame >= 124 && (
                  <div
                    style={{
                      position: 'absolute',
                      top: -40,
                      left: sheenX,
                      width: 110,
                      height: 400,
                      background:
                        'linear-gradient(90deg, transparent, rgba(255,255,255,0.38), transparent)',
                      transform: 'rotate(20deg)',
                    }}
                  />
                )}
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 22,
                    fontWeight: 900,
                    color: isTop ? '#FEF08A' : 'rgba(255,255,255,0.72)',
                  }}
                >
                  LAYER 0{idx + 1}
                </div>
                <div style={{ fontSize: 34, fontWeight: 900, color: '#FFFFFF' }}>
                  {layer.name}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Side Flat Callouts (top to bottom matching top layer -> bottom layer) */}
        <div
          style={{
            position: 'absolute',
            left: 960,
            right: 120,
            top: 230,
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
          }}
        >
          {[...layers].reverse().map((layer, rIdx) => {
            const delay = 22 + rIdx * 8;
            const cPop = spring({
              frame: Math.max(0, frame - delay),
              fps,
              config: { damping: 16, stiffness: 165 },
            });
            const isHero = rIdx === 0;
            return (
              <div
                key={`el-c-${rIdx}`}
                style={{
                  borderRadius: 20,
                  background: isHero ? 'rgba(245, 158, 11, 0.14)' : 'rgba(30, 41, 59, 0.72)',
                  border: isHero
                    ? '2px solid #F59E0B'
                    : '1.5px solid rgba(148, 163, 184, 0.18)',
                  padding: '24px 32px',
                  opacity: cPop,
                  transform: `translateX(${(1 - cPop) * 28}px)`,
                }}
              >
                <div
                  style={{
                    fontSize: 32,
                    fontWeight: 900,
                    color: isHero ? '#FACC15' : '#F8FAFC',
                  }}
                >
                  {layer.name}
                </div>
                <div style={{ fontSize: 24, fontWeight: 600, color: '#94A3B8', marginTop: 6 }}>
                  {layer.role}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
}
