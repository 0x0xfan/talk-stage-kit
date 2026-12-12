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
  title: '好生意自带「棘轮效应」：每次增量都被死死锁住防回撤',
  steps: [
    { step: '+01', title: '沉淀第一批复购老客', val: '底盘稳固 30%' },
    { step: '+02', title: '跑通自动化交付流程', val: '效率稳固 65%' },
    { step: '+03', title: '触发老带新自然口碑网', val: '资产锁死 100%' },
  ],
  lockLabel: '止回棘爪死锁 · 遇到淡季也不退回起点',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

function buildRatchetPath(teeth: number, outerR: number, innerR: number): string {
  const step = (Math.PI * 2) / teeth;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.85;
    pts.push(
      `${i === 0 ? 'M' : 'L'} ${(Math.cos(a0) * innerR).toFixed(2)} ${(Math.sin(a0) * innerR).toFixed(2)}`,
      `L ${(Math.cos(a1) * outerR).toFixed(2)} ${(Math.sin(a1) * outerR).toFixed(2)}`,
    );
  }
  return pts.join(' ') + ' Z';
}

const RATCHET_PATH = buildRatchetPath(12, 235, 178);

export default function RatchetLockGrowth(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  // 3 forward clicks during [16..70], then small reverse bounce against pawl at [76..92]
  const s1 = interpolate(frame, [16, 30], [0, 30], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const s2 = interpolate(frame, [34, 48], [0, 30], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const s3 = interpolate(frame, [52, 66], [0, 30], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const kickBack = interpolate(frame, [74, 81, 90], [0, -5, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const wheelDeg = s1 + s2 + s3 + kickBack;

  // Pawl lifts slightly during each tooth passage
  const lift1 = Math.sin(interpolate(frame, [16, 30], [0, Math.PI], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })) * 12;
  const lift2 = Math.sin(interpolate(frame, [34, 48], [0, Math.PI], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })) * 12;
  const lift3 = Math.sin(interpolate(frame, [52, 66], [0, Math.PI], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })) * 12;
  const pawlRot = -(lift1 + lift2 + lift3);

  const lockGlow = interpolate(frame, [74, 82, 102], [0, 1, 0.75], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ background: '#0A0F17', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 36% 48%, #182336 0%, #080C12 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 56,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left: Ratchet Wheel + Locking Pawl SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Guide rotation arc */}
          <path
            d="M 330 330 A 280 280 0 0 1 780 350"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="5"
            strokeDasharray="12 10"
            opacity="0.7"
          />
          <polygon points="786,362 764,342 794,332" fill="#38BDF8" opacity="0.85" />
          <text x="550" y="242" textAnchor="middle" fill="#7DD3FC" fontSize="24" fontWeight="900">
            复利单向推进 ↻
          </text>

          {/* Ratchet wheel at (550, 560) */}
          <g transform={`translate(550, 560) rotate(${wheelDeg})`}>
            <path d={RATCHET_PATH} fill="#1E293B" stroke="#38BDF8" strokeWidth="6" />
            <circle r="118" fill="#0F172A" stroke="#7DD3FC" strokeWidth="4" />
            <circle r="34" fill="#38BDF8" />
          </g>

          {/* Locking Pawl anchored at (820, 440) engaging wheel tooth */}
          <g transform={`translate(835, 445) rotate(${pawlRot})`}>
            <path
              d="M 0 0 L -116 34 L -102 68 L 16 26 Z"
              fill={lockGlow > 0.2 ? '#10B981' : '#F59E0B'}
              stroke="#FEFCE8"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <circle cx="0" cy="12" r="20" fill="#334155" stroke="#E2E8F0" strokeWidth="4" />
          </g>

          {/* Impact Shield Flash at Pawl tip when kickback hits */}
          <circle
            cx="725"
            cy="486"
            r={24 + lockGlow * 34}
            fill="none"
            stroke="#34D399"
            strokeWidth="6"
            opacity={lockGlow}
          />
        </svg>

        {/* Pawl Lock Status Callout below wheel */}
        <div
          style={{
            position: 'absolute',
            left: 245,
            bottom: 84,
            width: 620,
            padding: '18px 30px',
            borderRadius: 16,
            background: lockGlow > 0.2 ? 'rgba(16, 185, 129, 0.18)' : 'rgba(245, 158, 11, 0.14)',
            border: `2px solid ${lockGlow > 0.2 ? '#34D399' : '#FBBF24'}`,
            textAlign: 'center',
            fontSize: 27,
            fontWeight: 900,
            color: lockGlow > 0.2 ? '#ECFDF5' : '#FEF3C7',
          }}
        >
          🔒 {cfg.lockLabel}
        </div>

        {/* Right: 3 Locked Asset Tiers */}
        <div
          style={{
            position: 'absolute',
            left: 980,
            top: 230,
            right: 120,
            display: 'flex',
            flexDirection: 'column',
            gap: 32,
          }}
        >
          {cfg.steps.map((st, idx) => {
            const trig = 20 + idx * 18;
            const p = spring({
              frame: Math.max(0, frame - trig),
              fps,
              config: { damping: 16, stiffness: 170 },
            });
            return (
              <div
                key={idx}
                style={{
                  padding: '32px 36px',
                  borderRadius: 22,
                  background: idx === 2 ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.22), rgba(15, 23, 42, 0.94))' : 'rgba(30, 41, 59, 0.85)',
                  border: `2.5px solid ${idx === 2 ? '#34D399' : '#38BDF8'}`,
                  boxShadow: '0 18px 42px rgba(0, 0, 0, 0.38)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  opacity: p,
                  transform: `translateX(${(1 - p) * 32}px)`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
                  <span
                    style={{
                      padding: '8px 18px',
                      borderRadius: 12,
                      background: idx === 2 ? '#10B981' : '#0EA5E9',
                      color: '#090D14',
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 24,
                      fontWeight: 900,
                    }}
                  >
                    {st.step}
                  </span>
                  <span style={{ fontSize: 33, fontWeight: 900, color: '#F8FAFC' }}>
                    {st.title}
                  </span>
                </div>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 27,
                    fontWeight: 900,
                    color: idx === 2 ? '#34D399' : '#7DD3FC',
                  }}
                >
                  🔒 {st.val}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
}
