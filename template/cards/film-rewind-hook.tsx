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
  rewLabel: '◀◀ 倒带回溯 · REWIND',
  playLabel: '▶ 定格起点 · 揭秘时刻',
  hookTitle: '半年净赚 35 万的转折点\n竟始于最初那次彻底重来',
  hookSub: '所有后来者居上的逆袭，都藏在第一天的那三个反常识动作里',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

function formatTC(pctRemaining: number): string {
  const totalSec = Math.round(pctRemaining * 13518); // ~03:45:18
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const f = Math.round((pctRemaining * 999) % 30);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
}

export default function FilmRewindHook(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const rewP = interpolate(frame, [8, 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const isStopped = frame >= 56;
  const sprocketShift = interpolate(frame, [0, 56], [0, 720], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const flashOp = interpolate(frame, [54, 58, 68], [0, 0.42, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const titleP = spring({
    frame: Math.max(0, frame - 60),
    fps,
    config: { damping: 16, stiffness: 175 },
  });

  const tcStr = isStopped ? '00:00:00:00' : formatTC(1 - rewP);

  return (
    <AbsoluteFill style={{ background: '#070709', overflow: 'hidden' }}>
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
          background: 'radial-gradient(circle at 50% 50%, #1F171A 0%, #060608 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Top & Bottom 35mm Film Sprocket Strips */}
        {[0, 960].map((yPos, si) => (
          <div
            key={si}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: yPos,
              height: 120,
              background: '#0C0C0E',
              borderTop: si === 1 ? '3px solid #27272A' : 'none',
              borderBottom: si === 0 ? '3px solid #27272A' : 'none',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                display: 'flex',
                gap: 44,
                transform: `translateX(${(sprocketShift % 94) - 94}px)`,
              }}
            >
              {Array.from({ length: 24 }).map((_, hi) => (
                <div
                  key={hi}
                  style={{
                    width: 50,
                    height: 36,
                    borderRadius: 7,
                    background: '#27272A',
                    border: '2px solid #3F3F46',
                    flexShrink: 0,
                  }}
                />
              ))}
            </div>
          </div>
        ))}

        {/* Viewfinder corner reticles */}
        <div style={{ position: 'absolute', left: 96, top: 170, width: 54, height: 54, borderTop: '4px solid #71717A', borderLeft: '4px solid #71717A' }} />
        <div style={{ position: 'absolute', right: 96, top: 170, width: 54, height: 54, borderTop: '4px solid #71717A', borderRight: '4px solid #71717A' }} />
        <div style={{ position: 'absolute', left: 96, bottom: 170, width: 54, height: 54, borderBottom: '4px solid #71717A', borderLeft: '4px solid #71717A' }} />
        <div style={{ position: 'absolute', right: 96, bottom: 170, width: 54, height: 54, borderBottom: '4px solid #71717A', borderRight: '4px solid #71717A' }} />

        {/* HUD Bar (Top) */}
        <div
          style={{
            position: 'absolute',
            left: 140,
            right: 140,
            top: 196,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div
            style={{
              padding: '12px 28px',
              borderRadius: 10,
              background: isStopped ? 'rgba(250, 204, 21, 0.16)' : 'rgba(220, 38, 38, 0.24)',
              border: `2px solid ${isStopped ? '#FACC15' : '#EF4444'}`,
              color: isStopped ? '#FEF08A' : '#FCA5A5',
              fontFamily: cfg.monoFontFamily,
              fontSize: 28,
              fontWeight: 900,
              letterSpacing: '0.08em',
            }}
          >
            {isStopped ? cfg.playLabel : cfg.rewLabel}
          </div>

          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 42,
              fontWeight: 900,
              color: isStopped ? '#FACC15' : '#F8FAFC',
              letterSpacing: '0.12em',
            }}
          >
            {tcStr}
          </div>
        </div>

        {/* During rewind: large streaking timecode silhouette */}
        {!isStopped && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: '50%',
              transform: 'translateY(-50%)',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 164,
                fontWeight: 900,
                color: '#EF4444',
                letterSpacing: '0.08em',
                opacity: 0.9,
              }}
            >
              {tcStr}
            </div>
            <div style={{ fontSize: 34, fontWeight: 800, color: '#A1A1AA', marginTop: 14 }}>
              正在回溯关键决策现场…
            </div>
          </div>
        )}

        {/* After Rewind Flash: Cinematic Story Hook Title */}
        {isStopped && (
          <div
            style={{
              position: 'absolute',
              left: 150,
              right: 150,
              top: '51%',
              transform: `translateY(-50%) scale(${0.92 + titleP * 0.08})`,
              opacity: titleP,
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontSize: 78,
                fontWeight: 900,
                color: '#FEFCE8',
                lineHeight: 1.24,
                whiteSpace: 'pre-line',
                letterSpacing: '-0.02em',
                marginBottom: 34,
                textShadow: '0 14px 40px rgba(0,0,0,0.65)',
              }}
            >
              {cfg.hookTitle}
            </div>
            <div
              style={{
                display: 'inline-block',
                padding: '16px 38px',
                borderRadius: 12,
                background: 'rgba(255, 255, 255, 0.08)',
                borderLeft: '6px solid #FACC15',
                fontSize: 32,
                fontWeight: 700,
                color: '#E4E4E7',
              }}
            >
              {cfg.hookSub}
            </div>
          </div>
        )}

        {/* Gentle white flash overlay */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: '#FFFFFF',
            opacity: flashOp,
            pointerEvents: 'none',
          }}
        />
      </div>
    </AbsoluteFill>
  );
}
