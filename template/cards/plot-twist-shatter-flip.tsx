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

export const CONFIG = {
  mythBadge: '大多数人深信不疑的「常识」',
  mythHeadline: '把货铺得越全、价格压得越低\n流量进来自然就能越做越大',
  crackPrompt: '⚡ 认知反转！',
  truthBadge: '截然相反的实战真相',
  truthHeadline: '砍掉 90% 无效低毛利杂货\n只打穿一个高复购刚需点才能滚起雪球',
  truthFoot: '少就是多 · 单点打透才产生溢价与回头客',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
};

export default function PlotTwistShatterFlip(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const inP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  // Crack line shoots across front card during [40..54]
  const crackP = interpolate(frame, [40, 54], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // 3D card flip across [58..84] -> normalized [0..1]
  // Keep front readable from 0..90 deg (flipP 0..0.5), then back readable from -90..0 deg (flipP 0.5..1)
  // This guarantees ZERO mirrored text on every single frame!
  const flipP = interpolate(frame, [58, 86], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const isBack = flipP >= 0.5;
  const rotDeg = isBack
    ? interpolate(flipP, [0.5, 1], [-90, 0])
    : interpolate(flipP, [0, 0.5], [0, 90]);

  const cardScale = isBack
    ? interpolate(flipP, [0.5, 1], [0.95, 1.04])
    : 0.92 + inP * 0.08;

  const footP = spring({
    frame: Math.max(0, frame - 86),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  return (
    <AbsoluteFill style={{ background: '#07090F', overflow: 'hidden' }}>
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
          background: isBack
            ? 'radial-gradient(ellipse at 50% 48%, rgba(220, 38, 38, 0.24) 0%, #07080D 72%)'
            : 'radial-gradient(ellipse at 50% 48%, #182338 0%, #070A12 75%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Main Flippable Stage Card */}
        <div
          style={{
            position: 'relative',
            width: 1320,
            height: 580,
            borderRadius: 32,
            background: isBack
              ? 'linear-gradient(155deg, #270C10 0%, #11131A 100%)'
              : 'linear-gradient(155deg, #1E293B 0%, #0F172A 100%)',
            border: isBack ? '4px solid #F59E0B' : '2.5px solid #475569',
            boxShadow: isBack
              ? '0 36px 96px rgba(245, 158, 11, 0.34)'
              : '0 28px 72px rgba(0, 0, 0, 0.55)',
            transform: `perspective(1800px) rotateY(${rotDeg}deg) scale(${cardScale})`,
            opacity: inP,
            padding: '64px 82px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            overflow: 'hidden',
          }}
        >
          {!isBack ? (
            <>
              <div
                style={{
                  padding: '10px 26px',
                  borderRadius: 999,
                  background: 'rgba(148, 163, 184, 0.16)',
                  border: '1.5px solid #64748B',
                  color: '#CBD5E1',
                  fontSize: 25,
                  fontWeight: 900,
                  marginBottom: 34,
                }}
              >
                {cfg.mythBadge}
              </div>
              <div
                style={{
                  fontSize: 58,
                  fontWeight: 900,
                  color: '#F1F5F9',
                  lineHeight: 1.38,
                  whiteSpace: 'pre-line',
                }}
              >
                {cfg.mythHeadline}
              </div>

              {/* Lightning Fracture Crack Overlay before flip */}
              {crackP > 0 && (
                <>
                  <svg
                    width="1320"
                    height="580"
                    viewBox="0 0 1320 580"
                    style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
                  >
                    <polyline
                      points="680,0 610,145 710,265 595,415 675,580"
                      fill="none"
                      stroke="#FDE047"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={900}
                      strokeDashoffset={(1 - crackP) * 900}
                    />
                  </svg>
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%) rotate(-4deg)',
                      padding: '14px 36px',
                      borderRadius: 14,
                      background: '#EF4444',
                      border: '3px solid #FEF08A',
                      color: '#FFFFFF',
                      fontSize: 36,
                      fontWeight: 900,
                      boxShadow: '0 14px 36px rgba(239, 68, 68, 0.55)',
                      opacity: crackP,
                    }}
                  >
                    {cfg.crackPrompt}
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <div
                style={{
                  padding: '10px 28px',
                  borderRadius: 999,
                  background: '#F59E0B',
                  color: '#111827',
                  fontSize: 25,
                  fontWeight: 900,
                  marginBottom: 34,
                }}
              >
                ★ {cfg.truthBadge}
              </div>
              <div
                style={{
                  fontSize: 60,
                  fontWeight: 900,
                  color: '#FEFCE8',
                  lineHeight: 1.36,
                  whiteSpace: 'pre-line',
                }}
              >
                {cfg.truthHeadline}
              </div>
            </>
          )}
        </div>

        {/* Bottom Footnote Pill */}
        <div
          style={{
            marginTop: 48,
            padding: '18px 44px',
            borderRadius: 999,
            background: 'rgba(245, 158, 11, 0.16)',
            border: '2px solid #FBBF24',
            fontSize: 30,
            fontWeight: 900,
            color: '#FDE68A',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 18}px)`,
          }}
        >
          {cfg.truthFoot}
        </div>
      </div>
    </AbsoluteFill>
  );
}
