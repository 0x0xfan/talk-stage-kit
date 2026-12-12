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
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  tapeLabel: 'A 面归档 · 回到第一天看真相',
  startCounter: 486,
  verdictBadge: '回溯终点 · 关键拐点',
  verdictText: '真正拉爆后期利润的动作，早在第 14 天就埋下了伏笔',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

function SpoolWheel({ rot }: { rot: number }) {
  return (
    <div
      style={{
        width: 148,
        height: 148,
        borderRadius: '50%',
        background: '#1E293B',
        border: '10px solid #E2E8F0',
        position: 'relative',
        transform: `rotate(${rot}deg)`,
        boxShadow: 'inset 0 6px 14px rgba(0,0,0,0.6)',
      }}
    >
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <div
          key={deg}
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: 18,
            height: 30,
            marginLeft: -9,
            marginTop: -64,
            background: '#F8FAFC',
            borderRadius: 4,
            transformOrigin: '9px 64px',
            transform: `rotate(${deg}deg)`,
          }}
        />
      ))}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 44,
          height: 44,
          marginLeft: -22,
          marginTop: -22,
          borderRadius: '50%',
          background: '#0F172A',
          border: '4px solid #94A3B8',
        }}
      />
    </div>
  );
}

export default function VinylCassetteRewind(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const casP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const rewP = interpolate(frame, [16, 78], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const verdictP = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const rotDeg = -rewP * 1140;
  const counterVal = Math.round(cfg.startCounter * (1 - rewP));
  const counterStr = String(counterVal).padStart(4, '0');
  const isRewinding = frame >= 16 && frame <= 78;

  return (
    <AbsoluteFill style={{ background: '#141117', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 42%, #292130 0%, #110E14 100%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 44,
        }}
      >
        {/* Top Rewind Status + Mechanical Counter */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 36,
            opacity: casP,
          }}
        >
          <div
            style={{
              padding: '12px 26px',
              borderRadius: 12,
              background: isRewinding ? 'rgba(239, 68, 68, 0.2)' : 'rgba(34, 197, 94, 0.18)',
              border: isRewinding ? '2px solid #EF4444' : '2px solid #22C55E',
              color: isRewinding ? '#FCA5A5' : '#86EFAC',
              fontFamily: cfg.monoFontFamily,
              fontSize: 28,
              fontWeight: 900,
              letterSpacing: '0.06em',
            }}
          >
            {isRewinding ? '◀◀ 正在倒带溯源 REW' : '■ 已回到初始节点 STOP'}
          </div>

          <div
            style={{
              padding: '12px 30px',
              borderRadius: 12,
              background: '#09090B',
              border: '3px solid #3F3F46',
              color: '#FACC15',
              fontFamily: cfg.monoFontFamily,
              fontSize: 40,
              fontWeight: 900,
              letterSpacing: '0.18em',
            }}
          >
            {counterStr}
          </div>
        </div>

        {/* Cassette Shell */}
        <div
          style={{
            width: 1120,
            height: 540,
            background: 'linear-gradient(160deg, #27272A 0%, #18181B 100%)',
            borderRadius: 34,
            border: '5px solid #52525B',
            boxShadow: '0 34px 80px rgba(0, 0, 0, 0.65)',
            padding: '44px 66px',
            boxSizing: 'border-box',
            position: 'relative',
            opacity: casP,
            transform: `scale(${0.9 + casP * 0.1})`,
          }}
        >
          {/* Paper Sticker */}
          <div
            style={{
              width: '100%',
              height: 340,
              background: '#FAF5E8',
              borderRadius: 20,
              border: '3px solid #E2D9C4',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Orange-Red Header Stripe */}
            <div
              style={{
                height: 92,
                background: 'linear-gradient(90deg, #EA580C 0%, #DC2626 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 40px',
              }}
            >
              <span style={{ fontSize: 34, fontWeight: 900, color: '#FFFFFF' }}>
                {cfg.tapeLabel}
              </span>
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 24,
                  fontWeight: 900,
                  color: '#FEF3C7',
                }}
              >
                SIDE A · 90 MIN
              </span>
            </div>

            {/* Spool Window */}
            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-around',
                padding: '0 90px',
                background: '#F3ECE0',
              }}
            >
              <SpoolWheel rot={rotDeg} />

              <div
                style={{
                  width: 300,
                  height: 82,
                  background: '#18181B',
                  borderRadius: 14,
                  border: '4px solid #D4D4D8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0 22px',
                  boxSizing: 'border-box',
                }}
              >
                <div
                  style={{
                    width: interpolate(rewP, [0, 1], [34, 140]),
                    height: 54,
                    background: '#3F3F46',
                    borderRadius: 8,
                  }}
                />
                <div
                  style={{
                    width: interpolate(rewP, [0, 1], [140, 34]),
                    height: 54,
                    background: '#3F3F46',
                    borderRadius: 8,
                  }}
                />
              </div>

              <SpoolWheel rot={rotDeg} />
            </div>
          </div>

          {/* Bottom Trapezoid Capstan Bar */}
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: '50%',
              marginLeft: -310,
              width: 620,
              height: 68,
              background: '#09090B',
              borderRadius: '20px 20px 0 0',
              borderTop: '4px solid #3F3F46',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-around',
              padding: '0 60px',
              boxSizing: 'border-box',
            }}
          >
            {[0, 1, 2, 3].map((h) => (
              <div
                key={h}
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  background: '#27272A',
                  border: '3px solid #52525B',
                }}
              />
            ))}
          </div>
        </div>

        {/* Verdict bar appearing after rewind completes */}
        <div
          style={{
            padding: '22px 46px',
            borderRadius: 18,
            background: 'rgba(254, 243, 199, 0.12)',
            border: '2px solid #F59E0B',
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            opacity: verdictP,
            transform: `translateY(${(1 - verdictP) * 24}px)`,
          }}
        >
          <span
            style={{
              padding: '6px 18px',
              borderRadius: 8,
              background: '#F59E0B',
              color: '#111827',
              fontSize: 22,
              fontWeight: 900,
            }}
          >
            {cfg.verdictBadge}
          </span>
          <span style={{ fontSize: 34, fontWeight: 900, color: '#FEFCE8' }}>
            {cfg.verdictText}
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
}
