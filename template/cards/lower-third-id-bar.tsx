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
  durationInFrames: 108,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

export const CONFIG = {
  kicker: '真实案例出处 · 实操窗口',
  primary: '自动化垂直效率工具月度营收拆解',
  secondary: '单人轻量化运维 · 日均稳定处理 80+ 订单',
  accentColor: '#D9481E',
  background: '#0F172A',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,

  muted: false,
  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

// 音效设计：克制留白（零主动音效，保留口播与情绪呼吸感）

export default function LowerThirdIdBar(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  // Enter 4..28, Hold 28..88, Exit 88..106
  const barIn = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 16, stiffness: 185 },
  });
  const barOut = interpolate(frame, [90, 106], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });
  const barScaleY = Math.max(0, barIn - barOut);

  const plateIn = interpolate(frame, [10, 28], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const plateOut = interpolate(frame, [84, 100], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });
  const plateP = Math.max(0, plateIn - plateOut);

  const textIn = interpolate(frame, [14, 30], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const textOpacity = Math.max(0, textIn - plateOut * 1.2);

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
          background: 'radial-gradient(ellipse 85% 75% at 60% 35%, #1E293B 0%, #0B1120 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Simulated subtle B-roll backdrop frame */}
        <div
          style={{
            position: 'absolute',
            inset: 90,
            borderRadius: 28,
            border: '1.5px dashed rgba(148, 163, 184, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'rgba(148, 163, 184, 0.28)',
            fontSize: 34,
            fontWeight: 700,
          }}
        >
          [ 底层实拍 / 录屏主画面安全透出区 ]
        </div>

        {/* Lower Third Nameplate (safely above subtitle zone at bottom: 168px) */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            bottom: 168,
            height: 176,
            display: 'flex',
            alignItems: 'stretch',
          }}
        >
          {/* Left Accent Pillar */}
          <div
            style={{
              width: 14,
              borderRadius: 8,
              background: cfg.accentColor,
              boxShadow: '0 0 24px rgba(217, 72, 30, 0.45)',
              transform: `scaleY(${barScaleY})`,
              transformOrigin: 'center center',
              flexShrink: 0,
            }}
          />

          {/* Sliding Nameplate Body */}
          <div
            style={{
              overflow: 'hidden',
              marginLeft: 16,
              display: 'flex',
            }}
          >
            <div
              style={{
                borderRadius: 20,
                background: 'rgba(15, 23, 42, 0.92)',
                border: '1.5px solid rgba(255, 255, 255, 0.16)',
                boxShadow: '0 22px 54px rgba(0, 0, 0, 0.5)',
                padding: '24px 44px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 8,
                transform: `translateX(${(1 - plateP) * -102}%)`,
                opacity: plateP > 0.02 ? 1 : 0,
              }}
            >
              <div
                style={{
                  fontSize: 24,
                  fontWeight: 900,
                  color: '#FACC15',
                  opacity: textOpacity,
                }}
              >
                {cfg.kicker}
              </div>
              <div
                style={{
                  fontSize: 44,
                  fontWeight: 900,
                  color: '#FFFFFF',
                  whiteSpace: 'nowrap',
                  opacity: textOpacity,
                }}
              >
                {cfg.primary}
              </div>
              <div
                style={{
                  fontSize: 26,
                  fontWeight: 600,
                  color: '#CBD5E1',
                  whiteSpace: 'nowrap',
                  opacity: textOpacity,
                }}
              >
                {cfg.secondary}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
