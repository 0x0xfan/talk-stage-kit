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
  durationInFrames: 114,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

export const CONFIG = {
  ribbonTop: '高频刚需  ✦  零边际成本  ✦  自动交付  ✦  稳定复购  ✦  ',
  ribbonBottom: '拒绝低价内卷  ✦  不做重资产  ✦  放大结构优势  ✦  ',
  heroTag: '核心底层心法',
  heroTitle: '用系统代替人力，才是唯一解法',
  heroSub: '标准化程度越高，单位时间产出的杠杆就越大',
  accentColor: '#FACC15',
  background: '#090B10',
  startFrame: 2,
  fontFamily: SYSTEM_SANS,
};

export default function NeonMarqueeRibbon(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const ribbonPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const cardPop = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const shiftTop = interpolate(frame, [0, 114], [0, -540]);
  const shiftBottom = interpolate(frame, [0, 114], [-540, 0]);

  const topStr = cfg.ribbonTop.repeat(4);
  const botStr = cfg.ribbonBottom.repeat(4);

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
          background: 'radial-gradient(ellipse 80% 70% at 50% 50%, #171F30 0%, #07090F 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Top Marquee Ribbon */}
        <div
          style={{
            position: 'absolute',
            left: -160,
            right: -160,
            top: 108,
            height: 82,
            background: cfg.accentColor,
            transform: 'rotate(-3.2deg)',
            display: 'flex',
            alignItems: 'center',
            overflow: 'hidden',
            opacity: ribbonPop,
            boxShadow: '0 14px 36px rgba(250, 204, 21, 0.22)',
          }}
        >
          <div
            style={{
              whiteSpace: 'nowrap',
              fontSize: 34,
              fontWeight: 900,
              color: '#18181B',
              letterSpacing: '0.04em',
              transform: `translateX(${shiftTop}px)`,
            }}
          >
            {topStr}
          </div>
        </div>

        {/* Bottom Marquee Ribbon */}
        <div
          style={{
            position: 'absolute',
            left: -160,
            right: -160,
            bottom: 120,
            height: 82,
            background: '#D9481E',
            transform: 'rotate(3.2deg)',
            display: 'flex',
            alignItems: 'center',
            overflow: 'hidden',
            opacity: ribbonPop,
            boxShadow: '0 14px 36px rgba(217, 72, 30, 0.28)',
          }}
        >
          <div
            style={{
              whiteSpace: 'nowrap',
              fontSize: 34,
              fontWeight: 900,
              color: '#FFFFFF',
              letterSpacing: '0.04em',
              transform: `translateX(${shiftBottom}px)`,
            }}
          >
            {botStr}
          </div>
        </div>

        {/* Center Hero Card */}
        <div
          style={{
            position: 'absolute',
            left: 240,
            right: 240,
            top: 290,
            height: 450,
            borderRadius: 32,
            background: 'linear-gradient(145deg, #18181B 0%, #0F172A 100%)',
            border: `3px solid ${cfg.accentColor}`,
            boxShadow: '0 34px 90px rgba(0, 0, 0, 0.72)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 84px',
            boxSizing: 'border-box',
            textAlign: 'center',
            gap: 28,
            zIndex: 10,
            opacity: cardPop,
            transform: `scale(${0.86 + 0.14 * cardPop})`,
          }}
        >
          <div
            style={{
              padding: '8px 24px',
              borderRadius: 999,
              background: 'rgba(250, 204, 21, 0.14)',
              border: '1.5px solid rgba(250, 204, 21, 0.5)',
              color: '#FACC15',
              fontSize: 26,
              fontWeight: 900,
            }}
          >
            {cfg.heroTag}
          </div>
          <div
            style={{
              fontSize: 74,
              fontWeight: 900,
              color: '#FFFFFF',
              lineHeight: 1.2,
            }}
          >
            {cfg.heroTitle}
          </div>
          <div
            style={{
              fontSize: 34,
              fontWeight: 700,
              color: '#94A3B8',
            }}
          >
            {cfg.heroSub}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
