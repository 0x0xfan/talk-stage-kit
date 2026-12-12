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

export const CONFIG = {
  title: '明明产品很好却没人下单？因为中间隔着这道信任断崖',
  leftRole: '观望警惕的客户',
  leftSub: '怕被割 · 怕踩坑 · 不敢试错',
  rightRole: '靠谱的交付方',
  rightSub: '真有效 · 能长期 · 缺证明',
  gapAlert: '信任断层 · 95% 客户在这里流失',
  planks: [
    { num: '01', title: '实测可查样本' },
    { num: '02', title: '透明履约过程' },
    { num: '03', title: '结果兜底承诺' },
  ],
  successBanner: '三块基石合拢后：跨过顾虑鸿沟 · 转化直接翻 4 倍',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
};

export default function TrustBridgeHandshake(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const gapFade = interpolate(frame, [62, 82], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const bannerP = spring({
    frame: Math.max(0, frame - 86),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  return (
    <AbsoluteFill style={{ background: '#0A1019', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 42%, #17243A 0%, #080D15 100%)',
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
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left Cliff & Buyer */}
        <div
          style={{
            position: 'absolute',
            left: 90,
            top: 290,
            width: 390,
            height: 620,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <svg width="150" height="190" viewBox="0 0 150 190">
            <circle cx="75" cy="46" r="28" fill="#60A5FA" />
            <path d="M 26 184 C 26 108, 42 88, 75 88 C 108 88, 124 108, 124 184 Z" fill="#3B82F6" />
          </svg>
          <div
            style={{
              width: '100%',
              flex: 1,
              background: 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
              borderTop: '8px solid #38BDF8',
              borderRadius: '18px 18px 0 0',
              padding: '32px 26px',
              boxSizing: 'border-box',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC', marginBottom: 14 }}>
              {cfg.leftRole}
            </div>
            <div style={{ fontSize: 23, fontWeight: 700, color: '#94A3B8', lineHeight: 1.5 }}>
              {cfg.leftSub}
            </div>
          </div>
        </div>

        {/* Right Cliff & Seller */}
        <div
          style={{
            position: 'absolute',
            right: 90,
            top: 290,
            width: 390,
            height: 620,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <svg width="150" height="190" viewBox="0 0 150 190">
            <circle cx="75" cy="46" r="28" fill="#34D399" />
            <path d="M 26 184 C 26 108, 42 88, 75 88 C 108 88, 124 108, 124 184 Z" fill="#10B981" />
          </svg>
          <div
            style={{
              width: '100%',
              flex: 1,
              background: 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
              borderTop: '8px solid #10B981',
              borderRadius: '18px 18px 0 0',
              padding: '32px 26px',
              boxSizing: 'border-box',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC', marginBottom: 14 }}>
              {cfg.rightRole}
            </div>
            <div style={{ fontSize: 23, fontWeight: 700, color: '#A7F3D0', lineHeight: 1.5 }}>
              {cfg.rightSub}
            </div>
          </div>
        </div>

        {/* Center Chasm Alert before planks lock in */}
        <div
          style={{
            position: 'absolute',
            left: 510,
            right: 510,
            top: 560,
            textAlign: 'center',
            opacity: gapFade,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '16px 34px',
              borderRadius: 16,
              background: 'rgba(220, 38, 38, 0.2)',
              border: '2px dashed #EF4444',
              color: '#FCA5A5',
              fontSize: 30,
              fontWeight: 900,
            }}
          >
            ⚠ {cfg.gapAlert}
          </div>
        </div>

        {/* 3 Dropping Bridge Planks aligned at y = 472 */}
        <div
          style={{
            position: 'absolute',
            left: 492,
            right: 492,
            top: 472,
            height: 150,
            display: 'flex',
            gap: 16,
          }}
        >
          {cfg.planks.map((plank, idx) => {
            const p = spring({
              frame: Math.max(0, frame - (28 + idx * 18)),
              fps,
              config: { damping: 14, stiffness: 185 },
            });
            return (
              <div
                key={idx}
                style={{
                  flex: 1,
                  height: '100%',
                  borderRadius: 18,
                  background: 'linear-gradient(180deg, #059669 0%, #047857 100%)',
                  border: '3px solid #6EE7B7',
                  boxShadow: '0 20px 44px rgba(16, 185, 129, 0.36)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  opacity: p,
                  transform: `translateY(${(1 - p) * -170}px)`,
                }}
              >
                <span
                  style={{
                    fontSize: 22,
                    fontWeight: 900,
                    color: '#A7F3D0',
                    letterSpacing: '0.1em',
                  }}
                >
                  桥梁 {plank.num}
                </span>
                <span style={{ fontSize: 30, fontWeight: 900, color: '#FFFFFF' }}>
                  {plank.title}
                </span>
              </div>
            );
          })}
        </div>

        {/* Success Bridge Connected Callout */}
        <div
          style={{
            position: 'absolute',
            left: 240,
            right: 240,
            bottom: 66,
            padding: '22px 42px',
            borderRadius: 18,
            background: 'rgba(16, 185, 129, 0.16)',
            border: '2.5px solid #34D399',
            textAlign: 'center',
            fontSize: 32,
            fontWeight: 900,
            color: '#ECFDF5',
            opacity: bannerP,
            transform: `translateY(${(1 - bannerP) * 18}px)`,
          }}
        >
          {cfg.successBanner}
        </div>
      </div>
    </AbsoluteFill>
  );
}
