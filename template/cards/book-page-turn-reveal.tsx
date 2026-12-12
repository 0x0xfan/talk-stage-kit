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
  durationInFrames: 135,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_SERIF =
  '"Noto Serif SC", "Songti SC", "SimSun", Georgia, serif';

export const CONFIG = {
  bookHeader: '商业运行底层笔记',
  leftChapter: '第 01 页 · 表层假象',
  leftTitle: '拼流量、打价格战，订单越多反而越累',
  leftBody: '单笔利润薄如纸，一遇退货或同行砸价，整月辛苦直接清零。',
  rightChapter: '第 02 页 · 破局关键',
  rightTitle: '卖「省事结果」，而不是卖低价本身',
  rightHighlight: '客户从来不是为了便宜下单，而是为了少踩坑、快拿到确定答案。',
  rightFoot: '边际成本越接近零，复利滚得越快',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  serifFamily: SYSTEM_SERIF,
};

export default function BookPageTurnReveal(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const bookEnter = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const turnP = interpolate(frame, [24, 68], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const hlP = interpolate(frame, [72, 98], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const angle = -turnP * 180;
  const pastMid = turnP > 0.5;
  const sheetOpacity = interpolate(turnP, [0.82, 1], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ background: '#1A130E', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 45%, #32241B 0%, #160F0B 100%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Hardcover Leather Shell */}
        <div
          style={{
            position: 'relative',
            width: 1540,
            height: 820,
            padding: 24,
            background: '#4A2511',
            borderRadius: 24,
            boxShadow: '0 40px 90px rgba(0, 0, 0, 0.72)',
            border: '3px solid #6D3B1F',
            display: 'flex',
            transform: `translateY(${(1 - bookEnter) * 60}px) scale(${0.92 + bookEnter * 0.08})`,
            opacity: bookEnter,
            boxSizing: 'border-box',
          }}
        >
          {/* Left Page */}
          <div
            style={{
              flex: 1,
              background: 'linear-gradient(90deg, #F5EFE2 86%, #E5DCCB 100%)',
              borderRadius: '12px 0 0 12px',
              padding: '64px 72px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              borderRight: '2px solid #C8BEA9',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  color: '#9A3412',
                  letterSpacing: '0.08em',
                  marginBottom: 24,
                }}
              >
                {cfg.leftChapter}
              </div>
              <div
                style={{
                  fontFamily: cfg.serifFamily,
                  fontSize: 44,
                  fontWeight: 900,
                  color: '#1C1917',
                  lineHeight: 1.35,
                  marginBottom: 32,
                }}
              >
                {cfg.leftTitle}
              </div>
              <div style={{ fontSize: 30, lineHeight: 1.7, color: '#57534E', fontWeight: 600 }}>
                {cfg.leftBody}
              </div>
            </div>

            <div
              style={{
                borderTop: '2px solid #D6CFC2',
                paddingTop: 22,
                fontSize: 22,
                fontWeight: 700,
                color: '#78716C',
              }}
            >
              {cfg.bookHeader} · 左页铺垫
            </div>
          </div>

          {/* Right Underlay Page (New Truth) */}
          <div
            style={{
              flex: 1,
              background: 'linear-gradient(90deg, #E8E0D0 0%, #FBF8F0 14%)',
              borderRadius: '0 12px 12px 0',
              padding: '64px 72px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              position: 'relative',
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-block',
                  padding: '6px 18px',
                  borderRadius: 6,
                  background: '#DC2626',
                  color: '#FFFFFF',
                  fontSize: 22,
                  fontWeight: 900,
                  marginBottom: 26,
                }}
              >
                {cfg.rightChapter}
              </div>
              <div
                style={{
                  fontFamily: cfg.serifFamily,
                  fontSize: 48,
                  fontWeight: 900,
                  color: '#0F172A',
                  lineHeight: 1.3,
                  marginBottom: 34,
                }}
              >
                {cfg.rightTitle}
              </div>

              <div style={{ position: 'relative', padding: '18px 22px', borderRadius: 10 }}>
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: `${hlP * 100}%`,
                    background: 'rgba(253, 224, 71, 0.72)',
                    borderRadius: 10,
                  }}
                />
                <div
                  style={{
                    position: 'relative',
                    fontSize: 32,
                    fontWeight: 800,
                    color: '#1E293B',
                    lineHeight: 1.55,
                  }}
                >
                  {cfg.rightHighlight}
                </div>
              </div>
            </div>

            <div
              style={{
                borderLeft: '6px solid #D97706',
                paddingLeft: 20,
                fontSize: 26,
                fontWeight: 800,
                color: '#92400E',
                opacity: hlP,
              }}
            >
              {cfg.rightFoot}
            </div>
          </div>

          {/* 3D Turning Leaf on Right Side */}
          {turnP < 0.99 && (
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: 24,
                width: 746,
                height: 772,
                transformOrigin: 'left center',
                transform: `perspective(2200px) rotateY(${angle}deg)`,
                background: pastMid
                  ? 'linear-gradient(90deg, #EFE8D8 0%, #E2D9C6 100%)'
                  : 'linear-gradient(90deg, #E5DCCB 0%, #F8F3E8 18%)',
                borderRadius: pastMid ? '12px 0 0 12px' : '0 12px 12px 0',
                boxShadow: pastMid
                  ? '14px 0 36px rgba(0,0,0,0.22)'
                  : '-14px 0 36px rgba(0,0,0,0.28)',
                opacity: sheetOpacity,
                padding: '64px 72px',
                boxSizing: 'border-box',
                pointerEvents: 'none',
                zIndex: 6,
              }}
            >
              {!pastMid && (
                <div
                  style={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#9A3412', marginBottom: 18 }}>
                    翻开下一页
                  </div>
                  <div
                    style={{
                      fontFamily: cfg.serifFamily,
                      fontSize: 52,
                      fontWeight: 900,
                      color: '#292524',
                    }}
                  >
                    揭晓核心规律 →
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
}
