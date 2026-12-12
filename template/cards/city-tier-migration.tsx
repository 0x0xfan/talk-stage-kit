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

export const CONFIG = {
  title: '一二线红海卷到负毛利，真正的高增量正在向三四线县域迁徙',
  tiers: [
    { name: '一线城市', tag: '过饱和红海', growth: '+4%', barH: 90, color: '#EF4444' },
    { name: '新一线城市', tag: '激烈拉锯', growth: '+11%', barH: 155, color: '#F97316' },
    { name: '二三线城市', tag: '承接外溢', growth: '+26%', barH: 255, color: '#38BDF8' },
    { name: '四五线 / 县域', tag: '高利大蓝海', growth: '+48%', barH: 370, color: '#10B981', hero: true },
  ],
  footerBar: '获客成本降低 64% · 竞争密度降 80% · 县域复购粘性反高 2 倍',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function CityTierMigration(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const migP = interpolate(frame, [24, 92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const footP = spring({
    frame: Math.max(0, frame - 90),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const colXs = [210, 590, 970, 1350];

  return (
    <AbsoluteFill style={{ background: '#09101A', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 75% 48%, #0F2B28 0%, #080D15 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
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

        {/* High Migration Arc + Moving Flow Dots SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Sweeping migration ribbon arc */}
          <path
            d="M 390 365 Q 960 115 1530 280"
            fill="none"
            stroke="#34D399"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={1500}
            strokeDashoffset={(1 - migP) * 1500}
          />
          <polygon
            points="1535,286 1505,264 1518,298"
            fill="#34D399"
            opacity={migP > 0.85 ? 1 : 0}
          />

          {/* 8 Flowing Migration Particles along Arc */}
          {[0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84].map((offset, pi) => {
            const u = Math.max(0, Math.min(1, migP - offset * 0.45));
            const px = (1 - u) * (1 - u) * 390 + 2 * (1 - u) * u * 960 + u * u * 1530;
            const py = (1 - u) * (1 - u) * 365 + 2 * (1 - u) * u * 115 + u * u * 280;
            return (
              <circle
                key={pi}
                cx={px}
                cy={py}
                r={10}
                fill="#FDE047"
                opacity={migP > 0.05 ? 0.92 : 0}
              />
            );
          })}
        </svg>

        {/* Migration Header Badge over Arc */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 170,
            transform: 'translateX(-50%)',
            padding: '10px 30px',
            borderRadius: 999,
            background: '#0B221D',
            border: '2px solid #34D399',
            color: '#6EE7B7',
            fontSize: 25,
            fontWeight: 900,
            opacity: migP,
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.55)',
          }}
        >
          购买力与增量红利大迁徙 ➔
        </div>

        {/* 4 City Tier Gradient Columns */}
        {cfg.tiers.map((tier, idx) => {
          const p = spring({
            frame: Math.max(0, frame - (12 + idx * 14)),
            fps,
            config: { damping: 16, stiffness: 165 },
          });
          const curH = tier.barH * p;
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: colXs[idx],
                bottom: 168,
                width: 340,
                height: 550,
                borderRadius: 24,
                background: tier.hero
                  ? 'linear-gradient(180deg, rgba(16, 185, 129, 0.22) 0%, rgba(15, 23, 42, 0.94) 100%)'
                  : 'rgba(15, 23, 42, 0.85)',
                border: `${tier.hero ? 3 : 2}px solid ${tier.color}`,
                boxShadow: tier.hero ? '0 24px 60px rgba(16, 185, 129, 0.3)' : 'none',
                padding: '30px 28px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: p,
              }}
            >
              <div>
                <div
                  style={{
                    display: 'inline-block',
                    padding: '6px 16px',
                    borderRadius: 999,
                    background: `${tier.color}26`,
                    color: tier.color,
                    fontSize: 20,
                    fontWeight: 900,
                    marginBottom: 12,
                  }}
                >
                  {tier.tag}
                </div>
                <div style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC' }}>
                  {tier.name}
                </div>
              </div>

              {/* Growing bottom bar inside tier card */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 52,
                    fontWeight: 900,
                    color: tier.color,
                  }}
                >
                  {tier.growth}
                </div>
                <div
                  style={{
                    width: '100%',
                    height: 300,
                    display: 'flex',
                    alignItems: 'flex-end',
                    background: 'rgba(255,255,255,0.04)',
                    borderRadius: 16,
                    padding: 12,
                    boxSizing: 'border-box',
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: curH * 0.72,
                      borderRadius: 12,
                      background: `linear-gradient(180deg, ${tier.color}, ${tier.color}88)`,
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}

        {/* Bottom Verdict */}
        <div
          style={{
            position: 'absolute',
            left: 200,
            right: 200,
            bottom: 52,
            padding: '20px 44px',
            borderRadius: 18,
            background: '#10B981',
            color: '#022C22',
            textAlign: 'center',
            fontSize: 30,
            fontWeight: 900,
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
