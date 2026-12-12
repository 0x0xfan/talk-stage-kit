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
  title: '同一条行业生态链，四层玩家挣着完全不同的钱',
  tiers: [
    { name: '第 4 层 · 规则制定', pct: '2%', desc: '掌握复购池与自动化系统', w: 390, color: '#F59E0B', top: true },
    { name: '第 3 层 · 流程复制者', pct: '8%', desc: '标准化交付，脱离单人耗时', w: 530, color: '#38BDF8' },
    { name: '第 2 层 · 勤奋接单者', pct: '20%', desc: '靠熬夜堆数量换微薄流水', w: 680, color: '#64748B' },
    { name: '第 1 层 · 跟风价格战', pct: '70%', desc: '低价内卷耗尽精力后出局', w: 860, color: '#334155' },
  ],
  calloutTitle: '跃迁唯一动作：脱离纯体力计件',
  calloutBody: '只要把“自己动手做”改成“系统自动跑 + 老客自动回头”，就能跨过底盘红海，直接进入前 10% 利润区。',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function SocialPyramidClimb(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const climbP = interpolate(frame, [34, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const calloutP = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 16, stiffness: 165 },
  });

  const cx = 560;

  return (
    <AbsoluteFill style={{ background: '#0B1018', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 32% 45%, #1A2334 0%, #090D14 100%)',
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
            fontSize: 46,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Pyramid Layers bottom-up */}
        {cfg.tiers.map((tier, idx) => {
          const reverseIdx = 3 - idx;
          const p = spring({
            frame: Math.max(0, frame - (10 + reverseIdx * 6)),
            fps,
            config: { damping: 16, stiffness: 165 },
          });
          const y = 214 + idx * 188;
          const isTop = Boolean(tier.top);
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: cx - tier.w / 2,
                top: y,
                width: tier.w,
                height: 158,
                borderRadius: 20,
                background: isTop
                  ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.32) 0%, rgba(217, 119, 6, 0.2) 100%)'
                  : 'rgba(30, 41, 59, 0.85)',
                border: isTop ? '3px solid #FBBF24' : `2px solid ${tier.color}`,
                boxShadow: isTop
                  ? '0 18px 46px rgba(245, 158, 11, 0.35)'
                  : '0 12px 28px rgba(0,0,0,0.35)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 24px',
                boxSizing: 'border-box',
                opacity: p,
                transform: `translateY(${(1 - p) * 28}px)`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 28,
                    fontWeight: 900,
                    color: tier.color,
                  }}
                >
                  {tier.pct}
                </span>
                <span style={{ fontSize: 28, fontWeight: 900, color: '#F8FAFC' }}>
                  {tier.name}
                </span>
              </div>
              <div style={{ fontSize: 21, fontWeight: 700, color: '#CBD5E1', textAlign: 'center' }}>
                {tier.desc}
              </div>
            </div>
          );
        })}

        {/* Climbing leap arc & golden dots */}
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <path
            d="M 1010 855 C 1150 670, 1080 410, 745 292"
            fill="none"
            stroke="#FBBF24"
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray={920}
            strokeDashoffset={(1 - climbP) * 920}
          />
          <polygon
            points="742,276 765,302 732,312"
            fill="#FBBF24"
            opacity={climbP > 0.85 ? 1 : 0}
          />
          {[0, 0.14, 0.28].map((lag, di) => {
            const t = Math.max(0, Math.min(1, climbP - lag));
            const px =
              (1 - t) * (1 - t) * (1 - t) * 1010 +
              3 * (1 - t) * (1 - t) * t * 1150 +
              3 * (1 - t) * t * t * 1080 +
              t * t * t * 745;
            const py =
              (1 - t) * (1 - t) * (1 - t) * 855 +
              3 * (1 - t) * (1 - t) * t * 670 +
              3 * (1 - t) * t * t * 410 +
              t * t * t * 292;
            return (
              <circle
                key={di}
                cx={px}
                cy={py}
                r={14 - di * 2}
                fill="#FDE047"
                opacity={climbP > 0.05 ? 1 - di * 0.2 : 0}
              />
            );
          })}
        </svg>

        {/* Right Callout Card */}
        <div
          style={{
            position: 'absolute',
            left: 1120,
            top: 290,
            right: 110,
            padding: '44px 42px',
            borderRadius: 26,
            background: 'linear-gradient(155deg, rgba(245, 158, 11, 0.14) 0%, rgba(15, 23, 42, 0.92) 100%)',
            border: '2.5px solid rgba(251, 191, 36, 0.55)',
            boxShadow: '0 26px 60px rgba(0,0,0,0.48)',
            opacity: calloutP,
            transform: `translateX(${(1 - calloutP) * 34}px)`,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '8px 20px',
              borderRadius: 999,
              background: '#F59E0B',
              color: '#111827',
              fontSize: 22,
              fontWeight: 900,
              marginBottom: 24,
            }}
          >
            破局跃迁点 · BREAKOUT
          </div>
          <div style={{ fontSize: 42, fontWeight: 900, color: '#FEFCE8', lineHeight: 1.3, marginBottom: 22 }}>
            {cfg.calloutTitle}
          </div>
          <div style={{ fontSize: 28, fontWeight: 600, color: '#CBD5E1', lineHeight: 1.65 }}>
            {cfg.calloutBody}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
