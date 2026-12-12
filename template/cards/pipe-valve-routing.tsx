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
  durationInFrames: 138,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '精力与预算分散在三条管道里，永远跑不出规模收益',
  inputLabel: '100% 每日精力',
  branches: [
    { name: '低价杂牌内卷管道', y: 310, active: false, status: '已拧死止损' },
    { name: '高复购自动主管道', y: 550, active: true, status: '全开 3× 增压' },
    { name: '纯人工接单耗损管', y: 790, active: false, status: '已拧死止损' },
  ],
  outputLabel: '净利产出',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function PipeValveRouting(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const valveP = interpolate(frame, [26, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const surgeP = interpolate(frame, [56, 102], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const outVal = Math.round(interpolate(surgeP, [0, 1], [32, 100]));
  const flowOffset = (frame * 8) % 48;

  return (
    <AbsoluteFill style={{ background: '#0A1017', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 45%, #162334 0%, #090D14 100%)',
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

        {/* SVG Pipe Network */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Main left trunk */}
          <path d="M 320 550 L 520 550" fill="none" stroke="#334155" strokeWidth="44" strokeLinecap="round" />
          <path d="M 320 550 L 520 550" fill="none" stroke="#38BDF8" strokeWidth="14" strokeDasharray="24 24" strokeDashoffset={-flowOffset} />

          {/* Top & Bottom diverging branches */}
          <path d="M 520 550 C 610 550, 610 310, 720 310 L 1380 310" fill="none" stroke="#1E293B" strokeWidth="36" strokeLinecap="round" />
          <path d="M 520 550 C 610 550, 610 790, 720 790 L 1380 790" fill="none" stroke="#1E293B" strokeWidth="36" strokeLinecap="round" />

          {/* Blocked red flow indicators up to valve x=850 */}
          <path
            d="M 520 550 C 610 550, 610 310, 720 310 L 850 310"
            fill="none"
            stroke="#EF4444"
            strokeWidth="10"
            strokeOpacity={1 - valveP * 0.72}
          />
          <path
            d="M 520 550 C 610 550, 610 790, 720 790 L 850 790"
            fill="none"
            stroke="#EF4444"
            strokeWidth="10"
            strokeOpacity={1 - valveP * 0.72}
          />

          {/* Center High-Flow Pipe */}
          <path d="M 520 550 L 1480 550" fill="none" stroke="#064E3B" strokeWidth={38 + surgeP * 14} strokeLinecap="round" />
          <path
            d="M 520 550 L 1480 550"
            fill="none"
            stroke="#34D399"
            strokeWidth={12 + surgeP * 10}
            strokeDasharray="26 22"
            strokeDashoffset={-flowOffset * 1.4}
          />

          {/* 3 Valve Wheels at x = 850 */}
          {cfg.branches.map((br, idx) => {
            const rot = br.active ? valveP * 180 : -valveP * 90;
            const ringCol = br.active ? '#10B981' : '#EF4444';
            return (
              <g key={idx} transform={`translate(850, ${br.y})`}>
                <circle r="44" fill="#0F172A" stroke={ringCol} strokeWidth="7" />
                <g transform={`rotate(${rot})`}>
                  <line x1="-30" y1="0" x2="30" y2="0" stroke={ringCol} strokeWidth="8" strokeLinecap="round" />
                  <line x1="0" y1="-30" x2="0" y2="30" stroke={ringCol} strokeWidth="8" strokeLinecap="round" />
                </g>
                <circle r="11" fill="#F8FAFC" />
              </g>
            );
          })}
        </svg>

        {/* Left Tank */}
        <div
          style={{
            position: 'absolute',
            left: 100,
            top: 425,
            width: 240,
            height: 250,
            borderRadius: 24,
            background: '#0F172A',
            border: '3px solid #38BDF8',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: 20,
            boxSizing: 'border-box',
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 800, color: '#7DD3FC', marginBottom: 10 }}>总投入池</div>
          <div style={{ fontSize: 34, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.3 }}>
            {cfg.inputLabel}
          </div>
        </div>

        {/* Branch Status Labels (x = 930..1360) */}
        {cfg.branches.map((br, idx) => {
          const dim = br.active ? 1 : 1 - valveP * 0.45;
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: 935,
                top: br.y - 46,
                width: 470,
                height: 92,
                borderRadius: 16,
                background: br.active ? 'rgba(6, 78, 59, 0.9)' : 'rgba(30, 41, 59, 0.85)',
                border: `2px solid ${br.active ? '#34D399' : '#EF4444'}`,
                padding: '0 26px',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: dim,
              }}
            >
              <span style={{ fontSize: 27, fontWeight: 900, color: br.active ? '#ECFDF5' : '#CBD5E1' }}>
                {br.name}
              </span>
              <span
                style={{
                  padding: '6px 14px',
                  borderRadius: 8,
                  background: br.active ? '#10B981' : '#DC2626',
                  color: br.active ? '#022C22' : '#FFFFFF',
                  fontSize: 19,
                  fontWeight: 900,
                }}
              >
                {br.status}
              </span>
            </div>
          );
        })}

        {/* Right Output High-Yield Tank */}
        <div
          style={{
            position: 'absolute',
            right: 100,
            top: 390,
            width: 330,
            height: 320,
            borderRadius: 26,
            background: 'linear-gradient(160deg, #064E3B 0%, #022C22 100%)',
            border: '3px solid #34D399',
            boxShadow: '0 24px 60px rgba(16, 185, 129, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 28,
            boxSizing: 'border-box',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 24, fontWeight: 800, color: '#A7F3D0', marginBottom: 12 }}>
            {cfg.outputLabel}聚流效率
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 96,
              fontWeight: 900,
              color: '#34D399',
              lineHeight: 1,
            }}
          >
            {outVal}%
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: '#ECFDF5', marginTop: 14 }}>
            单管集中跑穿满载收益
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
