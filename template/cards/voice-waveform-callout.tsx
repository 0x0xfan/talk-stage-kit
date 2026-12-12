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
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  speakerTag: '一线店长复盘原声 · 稳定运行第 6 个月',
  quotePre: '真正把流程跑顺之后才发现，',
  quoteHighlight: '选对高频复购切口，比天天硬找新客轻松十倍',
  durationText: '00:14',
  accentColor: '#F59E0B',
  background: '#090D16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

// 音效设计：克制留白（零主动音效，保留口播与情绪呼吸感）

export default function VoiceWaveformCallout(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const cardPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const playP = interpolate(frame, [14, 84], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });

  const highlightP = interpolate(frame, [38, 68], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const barCount = 24;
  const activeBars = playP * barCount;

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
          background: 'radial-gradient(ellipse 85% 75% at 50% 45%, #18233A 0%, #070A12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 180px 56px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: '100%',
            borderRadius: 32,
            background: '#111827',
            border: '2px solid rgba(245, 158, 11, 0.42)',
            boxShadow: '0 32px 84px rgba(0, 0, 0, 0.56)',
            padding: '60px 72px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            gap: 42,
            opacity: cardPop,
            transform: `scale(${0.92 + 0.08 * cardPop})`,
          }}
        >
          {/* Speaker Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <span
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: '50%',
                  background: '#10B981',
                  boxShadow: '0 0 14px #10B981',
                }}
              />
              <span style={{ fontSize: 30, fontWeight: 900, color: '#FACC15' }}>
                {cfg.speakerTag}
              </span>
            </div>
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 28,
                fontWeight: 800,
                color: '#94A3B8',
              }}
            >
              {cfg.durationText}
            </span>
          </div>

          {/* Quote Text with Progressive Highlight */}
          <div
            style={{
              fontSize: 58,
              fontWeight: 900,
              color: '#F8FAFC',
              lineHeight: 1.4,
            }}
          >
            <span>{cfg.quotePre}</span>
            <span
              style={{
                background: `linear-gradient(90deg, rgba(245,158,11,0.34) ${(highlightP * 100).toFixed(1)}%, transparent ${(highlightP * 100).toFixed(1)}%)`,
                color: highlightP > 0.25 ? '#FEF08A' : '#E2E8F0',
                padding: '4px 10px',
                borderRadius: 10,
                borderBottom: `4px solid ${highlightP > 0.1 ? cfg.accentColor : 'transparent'}`,
              }}
            >
              {cfg.quoteHighlight}
            </span>
          </div>

          {/* Deterministic Audio Waveform */}
          <div
            style={{
              height: 120,
              borderRadius: 20,
              background: '#0B1120',
              padding: '0 32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
            }}
          >
            {Array.from({ length: barCount }).map((_, idx) => {
              const wave =
                0.35 +
                0.35 * Math.abs(Math.sin(idx * 0.68 + frame * 0.18)) +
                0.3 * Math.abs(Math.cos(idx * 1.15 - frame * 0.12));
              const h = Math.round(24 + wave * 64);
              const isPlayed = idx < activeBars;

              return (
                <div
                  key={`wf-b-${idx}`}
                  style={{
                    flex: 1,
                    height: h,
                    borderRadius: 999,
                    background: isPlayed
                      ? 'linear-gradient(180deg, #FACC15 0%, #D9481E 100%)'
                      : 'rgba(148, 163, 184, 0.28)',
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
