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
  durationInFrames: 132,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '同样干满一年，两种打法留下的真金白银差多少？',
  leftLabel: '传统拼低价走量',
  leftAmount: '¥4.2 万',
  leftCount: 3,
  rightLabel: '高复购自动模型',
  rightAmount: '¥35.8 万',
  rightCount: 11,
  ratioTag: '净留存相差 8.5 倍',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

function BillBundle({
  yOffset,
  accent,
  bandColor,
  opacity,
  dropOffset,
}: {
  yOffset: number;
  accent: 'green' | 'amber';
  bandColor: string;
  opacity: number;
  dropOffset: number;
}) {
  const faceBg =
    accent === 'green'
      ? 'linear-gradient(135deg, #22C55E 0%, #15803D 100%)'
      : 'linear-gradient(135deg, #94A3B8 0%, #64748B 100%)';
  const sideBg = accent === 'green' ? '#14532D' : '#334155';

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        bottom: yOffset + dropOffset,
        width: 380,
        height: 46,
        opacity,
      }}
    >
      {/* Stack side thickness */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 22,
          background: sideBg,
          borderRadius: '0 0 12px 12px',
          border: '2px solid rgba(0,0,0,0.28)',
        }}
      />
      {/* Top bill face */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: 30,
          background: faceBg,
          borderRadius: 10,
          border: '2px solid rgba(255,255,255,0.28)',
          boxShadow: '0 4px 10px rgba(0,0,0,0.25)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: 82,
            height: 30,
            background: bandColor,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 16,
            fontWeight: 900,
            color: '#1E293B',
          }}
        >
          ¥¥¥
        </div>
      </div>
    </div>
  );
}

export default function CashStackComparison(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const leftValP = interpolate(frame, [16, 46], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const rightValP = interpolate(frame, [34, 90], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const badgeP = spring({
    frame: Math.max(0, frame - 88),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  return (
    <AbsoluteFill style={{ background: '#11161C', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 30%, #1E293B 0%, #0B0F15 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 62,
            left: 120,
            right: 120,
            textAlign: 'center',
            fontSize: 48,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Desk floor line */}
        <div
          style={{
            position: 'absolute',
            left: 180,
            right: 180,
            bottom: 165,
            height: 4,
            background: 'rgba(148, 163, 184, 0.3)',
            borderRadius: 2,
          }}
        />

        {/* Left stack (3 bundles) */}
        <div style={{ position: 'absolute', left: 320, bottom: 168, width: 380, height: 640 }}>
          {Array.from({ length: cfg.leftCount }).map((_, idx) => {
            const p = spring({
              frame: Math.max(0, frame - (14 + idx * 7)),
              fps,
              config: { damping: 16, stiffness: 200 },
            });
            return (
              <BillBundle
                key={idx}
                yOffset={idx * 34}
                accent="amber"
                bandColor="#E2E8F0"
                opacity={p}
                dropOffset={(1 - p) * 90}
              />
            );
          })}

          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: cfg.leftCount * 34 + 34,
              textAlign: 'center',
              opacity: leftValP,
            }}
          >
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 58,
                fontWeight: 900,
                color: '#CBD5E1',
              }}
            >
              {cfg.leftAmount}
            </div>
          </div>

          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: -76,
              textAlign: 'center',
              fontSize: 32,
              fontWeight: 800,
              color: '#94A3B8',
            }}
          >
            {cfg.leftLabel}
          </div>
        </div>

        {/* Dashed reference line from left top */}
        <div
          style={{
            position: 'absolute',
            left: 320,
            right: 320,
            bottom: 168 + cfg.leftCount * 34 + 10,
            borderTop: '3px dashed rgba(148, 163, 184, 0.45)',
            opacity: leftValP,
          }}
        />

        {/* Right stack (11 bundles) */}
        <div style={{ position: 'absolute', right: 320, bottom: 168, width: 380, height: 640 }}>
          {Array.from({ length: cfg.rightCount }).map((_, idx) => {
            const p = spring({
              frame: Math.max(0, frame - (32 + idx * 4)),
              fps,
              config: { damping: 16, stiffness: 220 },
            });
            return (
              <BillBundle
                key={idx}
                yOffset={idx * 34}
                accent="green"
                bandColor="#FDE047"
                opacity={p}
                dropOffset={(1 - p) * 110}
              />
            );
          })}

          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: cfg.rightCount * 34 + 34,
              textAlign: 'center',
              opacity: rightValP,
            }}
          >
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 66,
                fontWeight: 900,
                color: '#4ADE80',
                textShadow: '0 8px 24px rgba(34, 197, 94, 0.35)',
              }}
            >
              {cfg.rightAmount}
            </div>
          </div>

          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: -76,
              textAlign: 'center',
              fontSize: 34,
              fontWeight: 900,
              color: '#F8FAFC',
            }}
          >
            {cfg.rightLabel}
          </div>
        </div>

        {/* Center multiplier badge */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 470,
            transform: `translate(-50%, -50%) scale(${0.8 + badgeP * 0.2})`,
            opacity: badgeP,
            padding: '18px 36px',
            borderRadius: 16,
            background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
            color: '#111827',
            fontSize: 32,
            fontWeight: 900,
            boxShadow: '0 18px 42px rgba(245, 158, 11, 0.4)',
          }}
        >
          {cfg.ratioTag}
        </div>
      </div>
    </AbsoluteFill>
  );
}
