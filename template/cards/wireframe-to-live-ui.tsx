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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '同样的产品，改完首屏结构转化翻三倍',
  beforeLabel: '改造前：堆砌文字无焦点',
  afterLabel: '改造后：首屏大数字 + 行动钩子',
  heroHeadline: '极速自动交付引擎',
  heroMetric: '¥0.08 / 次',
  heroAction: '立即开通自动对接',
  liftBadge: '首屏点击转化率：1.2% → 4.6%',
  accentColor: '#38BDF8',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function WireframeToLiveUi(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const enterPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const scanP = interpolate(frame, [20, 74], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const boxW = 1480;
  const boxH = 600;
  const scanX = scanP * boxW;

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
          background: 'radial-gradient(ellipse 85% 75% at 50% 45%, #162238 0%, #090E1A 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 80,
            left: 220,
            right: 220,
            fontSize: 56,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: enterPop,
            transform: `translateY(${(1 - enterPop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Stage Container */}
        <div
          style={{
            position: 'absolute',
            left: 220,
            top: 205,
            width: boxW,
            height: boxH,
            borderRadius: 26,
            overflow: 'hidden',
            boxShadow: '0 30px 80px rgba(0, 0, 0, 0.52)',
            opacity: enterPop,
            transform: `scale(${0.95 + 0.05 * enterPop})`,
          }}
        >
          {/* Layer 1: Blueprint Wireframe */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: '#0F1A2E',
              border: '2px dashed rgba(56, 189, 248, 0.45)',
              borderRadius: 26,
              padding: '48px 56px',
              boxSizing: 'border-box',
              display: 'flex',
              justifyContent: 'space-between',
              gap: 48,
            }}
          >
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 24,
                  fontWeight: 800,
                  color: '#38BDF8',
                }}
              >
                {cfg.beforeLabel}
              </div>
              <div
                style={{
                  width: '85%',
                  height: 76,
                  border: '2px dashed rgba(56, 189, 248, 0.45)',
                  borderRadius: 12,
                  display: 'flex',
                  alignItems: 'center',
                  paddingLeft: 24,
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 24,
                  color: 'rgba(56,189,248,0.7)',
                }}
              >
                [ 标题线框占位 · 640×76 ]
              </div>
              <div
                style={{
                  width: '62%',
                  height: 110,
                  border: '2px dashed rgba(56, 189, 248, 0.45)',
                  borderRadius: 12,
                  display: 'flex',
                  alignItems: 'center',
                  paddingLeft: 24,
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 24,
                  color: 'rgba(56,189,248,0.7)',
                }}
              >
                [ 价格数字占位 ]
              </div>
              <div
                style={{
                  width: 340,
                  height: 76,
                  border: '2px dashed rgba(56, 189, 248, 0.5)',
                  borderRadius: 16,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 22,
                  color: 'rgba(56,189,248,0.75)',
                }}
              >
                [ CTA 按钮 ]
              </div>
            </div>

            <div
              style={{
                width: 520,
                height: '100%',
                border: '2px dashed rgba(56, 189, 248, 0.45)',
                borderRadius: 20,
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg width={520} height={500} style={{ position: 'absolute', inset: 0 }}>
                <line x1={0} y1={0} x2={520} y2={500} stroke="rgba(56,189,248,0.2)" strokeWidth={2} />
                <line x1={520} y1={0} x2={0} y2={500} stroke="rgba(56,189,248,0.2)" strokeWidth={2} />
              </svg>
              <span style={{ fontFamily: cfg.monoFontFamily, fontSize: 26, color: '#38BDF8' }}>
                520 × 500 视图框
              </span>
            </div>
          </div>

          {/* Layer 2: Live Finished UI clipped to scanX */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              clipPath: `inset(0 ${(boxW - scanX).toFixed(1)}px 0 0)`,
              background: 'linear-gradient(135deg, #FAF9F4 0%, #EDE9DF 100%)',
              padding: '48px 56px',
              boxSizing: 'border-box',
              display: 'flex',
              justifyContent: 'space-between',
              gap: 48,
            }}
          >
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div
                style={{
                  display: 'inline-block',
                  alignSelf: 'flex-start',
                  padding: '8px 20px',
                  borderRadius: 999,
                  background: '#15803D',
                  color: '#FFFFFF',
                  fontSize: 24,
                  fontWeight: 900,
                }}
              >
                {cfg.afterLabel}
              </div>
              <div style={{ fontSize: 64, fontWeight: 900, color: '#18181B', lineHeight: 1.1 }}>
                {cfg.heroHeadline}
              </div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 108,
                  fontWeight: 900,
                  lineHeight: 1,
                  color: '#D9481E',
                }}
              >
                {cfg.heroMetric}
              </div>
              <div
                style={{
                  width: 380,
                  height: 76,
                  borderRadius: 16,
                  background: '#18181B',
                  color: '#FACC15',
                  fontSize: 30,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 14px 32px rgba(24,24,27,0.24)',
                }}
              >
                {cfg.heroAction}
              </div>
            </div>

            <div
              style={{
                width: 520,
                height: '100%',
                borderRadius: 20,
                background: '#18181B',
                padding: 36,
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: '0 22px 50px rgba(24, 24, 27, 0.28)',
              }}
            >
              <div style={{ fontSize: 26, fontWeight: 800, color: '#94A3B8' }}>
                近 30 天自动成交趋势
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 18, height: 220 }}>
                {[38, 52, 65, 84, 100, 128, 165].map((h, i) => (
                  <div
                    key={`bar-${i}`}
                    style={{
                      flex: 1,
                      height: h * 1.25,
                      borderRadius: 8,
                      background:
                        i >= 5
                          ? 'linear-gradient(180deg, #FACC15 0%, #D9481E 100%)'
                          : '#334155',
                    }}
                  />
                ))}
              </div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 32,
                  fontWeight: 900,
                  color: '#34D399',
                }}
              >
                稳定交付率 99.8%
              </div>
            </div>
          </div>

          {/* Scan Beam */}
          {scanP > 0.01 && scanP < 0.99 && (
            <div
              style={{
                position: 'absolute',
                left: scanX - 3,
                top: 0,
                bottom: 0,
                width: 6,
                background: '#FACC15',
                boxShadow: '0 0 28px 8px rgba(250, 204, 21, 0.55)',
                zIndex: 20,
              }}
            />
          )}
        </div>

        {/* Bottom Metric Lift Callout */}
        <div
          style={{
            position: 'absolute',
            left: 220,
            right: 220,
            top: 842,
            height: 92,
            borderRadius: 18,
            background: 'rgba(16, 185, 129, 0.16)',
            border: '2px solid #34D399',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 38,
            fontWeight: 900,
            color: '#FACC15',
            opacity: badgePop,
            transform: `translateY(${(1 - badgePop) * 14}px)`,
          }}
        >
          {cfg.liftBadge}
        </div>
      </div>
    </AbsoluteFill>
  );
}
