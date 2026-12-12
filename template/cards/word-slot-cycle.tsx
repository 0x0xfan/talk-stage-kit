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
  durationInFrames: 114,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

export const CONFIG = {
  eyebrow: '一套底层能力 · 多场景直接复用',
  prefix: '同一套自动化脚本，可直接接管',
  slots: ['蓝海词挖掘', '自动核销发货', '售后异常拦截', '老客复购召回'],
  suffix: '全程无需人工盯盘',
  accentColor: '#D9481E',
  background: '#FAF9F4',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
};

export default function WordSlotCycle(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const slots = cfg.slots.length >= 2 ? cfg.slots : ['场景一', '场景二'];

  const enterPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  // Switch timings: 0..26, 26..44, 44..62, 62..114
  const stepFrames = [14, 32, 50, 68];
  let activeIdx = 0;
  for (let i = 0; i < slots.length; i++) {
    if (frame >= (stepFrames[i] ?? 14 + i * 18)) activeIdx = i;
  }

  const curStart = stepFrames[activeIdx] ?? 14 + activeIdx * 18;
  const localSlide = interpolate(frame, [curStart, curStart + 10], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.back(1.3)),
  });

  const isFinal = activeIdx === slots.length - 1;
  const finalPop = spring({
    frame: Math.max(0, frame - curStart),
    fps,
    config: { damping: 12, stiffness: 190 },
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
          background: 'radial-gradient(ellipse 86% 76% at 50% 42%, #FAF9F4 0%, #EAE4D7 88%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 160px 64px',
          boxSizing: 'border-box',
          gap: 36,
        }}
      >
        <div
          style={{
            fontSize: 30,
            fontWeight: 800,
            color: '#64748B',
            letterSpacing: '0.06em',
            opacity: enterPop,
          }}
        >
          {cfg.eyebrow}
        </div>

        <div
          style={{
            fontSize: 64,
            fontWeight: 900,
            color: '#18181B',
            textAlign: 'center',
            opacity: enterPop,
            transform: `translateY(${(1 - enterPop) * 16}px)`,
          }}
        >
          {cfg.prefix}
        </div>

        {/* Highlight Slot Pill */}
        <div
          style={{
            width: 780,
            height: 164,
            borderRadius: 32,
            background: isFinal ? '#18181B' : '#FFFFFF',
            border: isFinal
              ? `4px solid ${cfg.accentColor}`
              : '3px solid rgba(24, 24, 27, 0.16)',
            boxShadow: isFinal
              ? '0 26px 64px rgba(217, 72, 30, 0.28)'
              : '0 16px 40px rgba(24, 24, 27, 0.08)',
            overflow: 'hidden',
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: enterPop,
            transform: `scale(${isFinal ? 1 + 0.04 * finalPop : 1})`,
          }}
        >
          <div
            style={{
              fontSize: 78,
              fontWeight: 900,
              color: isFinal ? '#FACC15' : cfg.accentColor,
              transform: `translateY(${(localSlide * 76).toFixed(1)}px)`,
              opacity: 1 - localSlide * 0.4,
              whiteSpace: 'nowrap',
            }}
          >
            {slots[activeIdx]}
          </div>
        </div>

        {/* Progress Dots */}
        <div style={{ display: 'flex', gap: 14, opacity: enterPop }}>
          {slots.map((_, idx) => (
            <div
              key={`sd-${idx}`}
              style={{
                width: idx === activeIdx ? 42 : 14,
                height: 14,
                borderRadius: 999,
                background: idx === activeIdx ? cfg.accentColor : 'rgba(24, 24, 27, 0.16)',
              }}
            />
          ))}
        </div>

        <div
          style={{
            fontSize: 52,
            fontWeight: 900,
            color: '#3F3F46',
            opacity: enterPop,
          }}
        >
          {cfg.suffix}
        </div>
      </div>
    </AbsoluteFill>
  );
}
