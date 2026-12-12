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
const SYSTEM_SERIF =
  '"Noto Serif SC", "Songti SC", "SimSun", Georgia, serif';

export const CONFIG = {
  paperName: '产业观察日报 · 头版深度',
  issueDate: '第 1084 期 · 特刊归档',
  headline: '公域投流见顶后：真正留住利润的只有深度复购',
  leadLine: '针对 320 家一线实体与线上服务团队的连续十二个月账本追踪显示：',
  highlightSentence: '老客复购三次以上的账号，单客净留存达到新客首单的 3.4 倍。',
  tailLine: '其余盲目追逐一次性低价爆款的店铺，正被越来越高的退货与客服人力成本吞噬现金流。',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  serifFamily: SYSTEM_SERIF,
};

export default function NewspaperFrontpageZoom(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const enterP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const zoomP = interpolate(frame, [20, 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const hlP = interpolate(frame, [56, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const circleP = interpolate(frame, [80, 106], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const paperScale = interpolate(zoomP, [0, 1], [0.92, 1.15]);
  const paperRot = interpolate(zoomP, [0, 1], [-2.5, 0]);
  const paperY = interpolate(zoomP, [0, 1], [18, -36]);

  return (
    <AbsoluteFill style={{ background: '#171412', overflow: 'hidden' }}>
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
          background: 'radial-gradient(circle at 50% 45%, #2D2622 0%, #14110F 100%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: 1460,
            padding: '54px 72px 64px',
            background: '#F4EFE4',
            color: '#1C1917',
            borderRadius: 6,
            boxShadow: '0 36px 90px rgba(0, 0, 0, 0.68)',
            border: '2px solid #D6CFC2',
            transform: `translateY(${paperY + (1 - enterP) * 90}px) scale(${paperScale}) rotate(${paperRot}deg)`,
            opacity: enterP,
            position: 'relative',
          }}
        >
          {/* Newspaper masthead */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              borderBottom: '6px double #1C1917',
              paddingBottom: 16,
              marginBottom: 28,
            }}
          >
            <div style={{ fontSize: 28, fontWeight: 900, fontFamily: cfg.serifFamily }}>
              {cfg.paperName}
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#57534E' }}>
              {cfg.issueDate}
            </div>
          </div>

          {/* Big headline */}
          <div
            style={{
              fontFamily: cfg.serifFamily,
              fontSize: 54,
              fontWeight: 900,
              lineHeight: 1.24,
              color: '#111827',
              marginBottom: 34,
              letterSpacing: '-0.02em',
            }}
          >
            {cfg.headline}
          </div>

          {/* 3-column body with left-center focus block */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.9fr 0.9fr', gap: 46 }}>
            <div
              style={{
                borderRight: '2px solid #D6CFC2',
                paddingRight: 42,
                position: 'relative',
              }}
            >
              <p
                style={{
                  fontSize: 28,
                  lineHeight: 1.68,
                  color: '#44403C',
                  margin: '0 0 22px 0',
                  fontWeight: 600,
                }}
              >
                {cfg.leadLine}
              </p>

              {/* Highlighted key sentence */}
              <div
                style={{
                  position: 'relative',
                  padding: '18px 22px',
                  margin: '0 0 22px 0',
                  borderRadius: 6,
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: `${hlP * 100}%`,
                    background: 'rgba(250, 204, 21, 0.72)',
                    borderRadius: 6,
                  }}
                />
                <span
                  style={{
                    position: 'relative',
                    fontSize: 34,
                    fontWeight: 900,
                    lineHeight: 1.55,
                    color: '#111827',
                  }}
                >
                  {cfg.highlightSentence}
                </span>

                {/* Hand-drawn red oval around highlight */}
                <svg
                  width="860"
                  height="156"
                  viewBox="0 0 860 156"
                  style={{
                    position: 'absolute',
                    left: -18,
                    top: -12,
                    width: 'calc(100% + 36px)',
                    height: 'calc(100% + 24px)',
                    pointerEvents: 'none',
                  }}
                >
                  <path
                    d="M 28 78 C 28 16, 828 12, 832 76 C 836 142, 34 146, 26 82"
                    fill="none"
                    stroke="#DC2626"
                    strokeWidth={6}
                    strokeLinecap="round"
                    strokeDasharray={1850}
                    strokeDashoffset={(1 - circleP) * 1850}
                  />
                </svg>
              </div>

              <p
                style={{
                  fontSize: 26,
                  lineHeight: 1.65,
                  color: '#78716C',
                  margin: 0,
                }}
              >
                {cfg.tailLine}
              </p>
            </div>

            {/* Secondary side column texture */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18, opacity: 0.7 }}>
              <div style={{ fontSize: 24, fontWeight: 900, color: '#292524', borderBottom: '2px solid #292524', paddingBottom: 8 }}>
                旁证简讯 · 行业对照
              </div>
              {[92, 100, 84, 96, 78, 88].map((w, i) => (
                <div
                  key={i}
                  style={{
                    height: 18,
                    width: `${w}%`,
                    background: '#D6CFC2',
                    borderRadius: 3,
                  }}
                />
              ))}
              <div
                style={{
                  marginTop: 12,
                  padding: '20px 18px',
                  border: '2px solid #A8A29E',
                  borderRadius: 4,
                  fontSize: 24,
                  fontWeight: 800,
                  color: '#44403C',
                  lineHeight: 1.45,
                }}
              >
                数据口径：剔除刷单及售后退款后净成交额对比
              </div>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
