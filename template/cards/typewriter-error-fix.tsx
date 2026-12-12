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
  durationInFrames: 120,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

export const CONFIG = {
  eyebrow: '先纠偏一个最常见的误区',
  prefix: '决定长期能不能赚到钱的，从来不是',
  wrongWord: '一味压低售价',
  rightWord: '自动化复购闭环',
  subNote: '靠低价只能换来一锤子买卖，靠复利结构才越做越轻松',
  wrongColor: '#DC2626',
  rightColor: '#15803D',
  background: '#FAF9F4',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
};

export default function TypewriterErrorFix(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const enterPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const wrongChars = Array.from(cfg.wrongWord);
  const rightChars = Array.from(cfg.rightWord);

  // Timeline:
  // 8..30: type wrongWord
  // 34..42: red strike across wrongWord
  // 46..58: backspace delete wrongWord
  // 60..84: type rightWord
  let displayWord = '';
  let isWrongPhase = true;
  let strikeP = 0;

  if (frame < 46) {
    const cnt = Math.floor(
      interpolate(frame, [8, 30], [0, wrongChars.length], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }),
    );
    displayWord = wrongChars.slice(0, cnt).join('');
    strikeP = interpolate(frame, [34, 42], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else if (frame < 58) {
    const rem = Math.ceil(
      interpolate(frame, [46, 57], [wrongChars.length, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }),
    );
    displayWord = wrongChars.slice(0, rem).join('');
  } else {
    isWrongPhase = false;
    const cnt = Math.floor(
      interpolate(frame, [60, 82], [0, rightChars.length], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }),
    );
    displayWord = rightChars.slice(0, cnt).join('');
  }

  const caretOn = frame >= 8 && frame < 94 && frame % 12 < 7;
  const donePop = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 14, stiffness: 180 },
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
          padding: '0 180px 60px',
          boxSizing: 'border-box',
          gap: 36,
        }}
      >
        <div
          style={{
            padding: '8px 24px',
            borderRadius: 999,
            background: '#18181B',
            color: '#FACC15',
            fontSize: 28,
            fontWeight: 900,
            opacity: enterPop,
          }}
        >
          {cfg.eyebrow}
        </div>

        <div
          style={{
            fontSize: 56,
            fontWeight: 900,
            color: '#3F3F46',
            textAlign: 'center',
            opacity: enterPop,
          }}
        >
          {cfg.prefix}
        </div>

        {/* Inline Typing & Correction Stage */}
        <div
          style={{
            minWidth: 820,
            height: 176,
            padding: '0 56px',
            borderRadius: 28,
            background: isWrongPhase ? '#FFFFFF' : '#18181B',
            border: isWrongPhase
              ? `3.5px solid ${cfg.wrongColor}`
              : `4px solid ${cfg.rightColor}`,
            boxShadow: isWrongPhase
              ? '0 16px 40px rgba(220, 38, 38, 0.14)'
              : '0 26px 64px rgba(21, 128, 61, 0.28)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            opacity: enterPop,
            transform: `scale(${!isWrongPhase ? 1 + 0.03 * donePop : 1})`,
          }}
        >
          <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
            <span
              style={{
                fontSize: 84,
                fontWeight: 900,
                color: isWrongPhase ? cfg.wrongColor : '#FACC15',
                letterSpacing: '0.02em',
                whiteSpace: 'nowrap',
              }}
            >
              {displayWord}
            </span>
            {caretOn && (
              <span
                style={{
                  display: 'inline-block',
                  width: 8,
                  height: 78,
                  background: isWrongPhase ? cfg.wrongColor : '#34D399',
                  marginLeft: 8,
                }}
              />
            )}

            {/* Strikethrough Bar */}
            {strikeP > 0 && (
              <div
                style={{
                  position: 'absolute',
                  left: -12,
                  right: -12,
                  top: '50%',
                  height: 10,
                  marginTop: -5,
                  borderRadius: 6,
                  background: cfg.wrongColor,
                  transformOrigin: 'left center',
                  transform: `scaleX(${strikeP}) rotate(-2deg)`,
                }}
              />
            )}
          </div>
        </div>

        <div
          style={{
            fontSize: 34,
            fontWeight: 800,
            color: '#18181B',
            textAlign: 'center',
            opacity: donePop,
            transform: `translateY(${(1 - donePop) * 14}px)`,
          }}
        >
          {cfg.subNote}
        </div>
      </div>
    </AbsoluteFill>
  );
}
