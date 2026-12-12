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
  title: '掀开智能引擎的「黑盒」外壳：0.4 秒内到底发生了什么？',
  inputs: ['买家自然提问', '历史复购记录', '实时库存成本'],
  outputBadge: '决策准确率 99.4%',
  outputTitle: '精准触发\n自动化最优交付',
  outputSub: '替代人工 8 轮来回翻表核对',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

const L1 = [340, 540, 740];
const L2 = [285, 455, 625, 795];
const L3 = [430, 650];

export default function BlackboxNeuralPulse(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const openP = interpolate(frame, [12, 38], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const pulse1 = interpolate(frame, [38, 60], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const pulse2 = interpolate(frame, [56, 80], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const outP = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  return (
    <AbsoluteFill style={{ background: '#070B12', overflow: 'hidden' }}>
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
          background: 'radial-gradient(circle at 50% 50%, #151E34 0%, #060910 100%)',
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

        {/* Left Inputs */}
        {cfg.inputs.map((inp, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 96,
              top: L1[i] - 40,
              width: 320,
              height: 80,
              borderRadius: 16,
              background: 'rgba(15, 23, 42, 0.9)',
              border: '2px solid #38BDF8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 27,
              fontWeight: 900,
              color: '#E0F2FE',
            }}
          >
            {inp}
          </div>
        ))}

        {/* Neural Network Core Stage */}
        <div
          style={{
            position: 'absolute',
            left: 480,
            top: 205,
            width: 820,
            height: 690,
            borderRadius: 28,
            background: '#090F1B',
            border: '2.5px solid rgba(99, 102, 241, 0.5)',
            boxShadow: '0 26px 68px rgba(79, 70, 229, 0.25)',
            overflow: 'hidden',
          }}
        >
          <svg width="820" height="690" viewBox="0 0 820 690">
            {/* Ambient dark edges */}
            {L1.map((y1, i) =>
              L2.map((y2, j) => (
                <line
                  key={`a-${i}-${j}`}
                  x1="130"
                  y1={y1 - 205}
                  x2="410"
                  y2={y2 - 205}
                  stroke="rgba(148, 163, 184, 0.16)"
                  strokeWidth="2.5"
                />
              )),
            )}
            {L2.map((y2, i) =>
              L3.map((y3, j) => (
                <line
                  key={`b-${i}-${j}`}
                  x1="410"
                  y1={y2 - 205}
                  x2="690"
                  y2={y3 - 205}
                  stroke="rgba(148, 163, 184, 0.16)"
                  strokeWidth="2.5"
                />
              )),
            )}

            {/* Highlight Active Inference Paths */}
            {[
              [L1[0], L2[1]],
              [L1[1], L2[1]],
              [L1[1], L2[2]],
              [L1[2], L2[2]],
            ].map(([y1, y2], idx) => (
              <line
                key={`hp1-${idx}`}
                x1="130"
                y1={y1 - 205}
                x2="410"
                y2={y2 - 205}
                stroke="#38BDF8"
                strokeWidth="5"
                strokeDasharray={360}
                strokeDashoffset={(1 - pulse1) * 360}
              />
            ))}

            {[
              [L2[1], L3[0]],
              [L2[2], L3[0]],
              [L2[2], L3[1]],
            ].map(([y2, y3], idx) => (
              <line
                key={`hp2-${idx}`}
                x1="410"
                y1={y2 - 205}
                x2="690"
                y2={y3 - 205}
                stroke="#A855F7"
                strokeWidth="5.5"
                strokeDasharray={360}
                strokeDashoffset={(1 - pulse2) * 360}
              />
            ))}

            {/* Layer 1 Nodes */}
            {L1.map((y, i) => (
              <circle
                key={`n1-${i}`}
                cx="130"
                cy={y - 205}
                r="26"
                fill={pulse1 > 0.1 ? '#0EA5E9' : '#1E293B'}
                stroke="#7DD3FC"
                strokeWidth="4"
              />
            ))}

            {/* Layer 2 Nodes */}
            {L2.map((y, i) => {
              const hot = (i === 1 || i === 2) && pulse1 > 0.8;
              return (
                <circle
                  key={`n2-${i}`}
                  cx="410"
                  cy={y - 205}
                  r={hot ? 30 : 22}
                  fill={hot ? '#8B5CF6' : '#1E293B'}
                  stroke={hot ? '#E9D5FF' : '#475569'}
                  strokeWidth="4"
                />
              );
            })}

            {/* Layer 3 Nodes */}
            {L3.map((y, i) => {
              const hot = i === 0 && pulse2 > 0.75;
              return (
                <circle
                  key={`n3-${i}`}
                  cx="690"
                  cy={y - 205}
                  r={hot ? 34 : 24}
                  fill={hot ? '#10B981' : '#1E293B'}
                  stroke={hot ? '#6EE7B7' : '#475569'}
                  strokeWidth="4"
                />
              );
            })}
          </svg>

          {/* Sliding Blackbox Shutter Doors */}
          <div
            style={{
              position: 'absolute',
              left: `${-openP * 52}%`,
              top: 0,
              width: '50%',
              height: '100%',
              background: '#18181B',
              borderRight: '3px solid #6366F1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              paddingRight: 28,
            }}
          >
            <span style={{ fontSize: 34, fontWeight: 900, color: '#94A3B8' }}>黑盒</span>
          </div>
          <div
            style={{
              position: 'absolute',
              right: `${-openP * 52}%`,
              top: 0,
              width: '50%',
              height: '100%',
              background: '#18181B',
              borderLeft: '3px solid #6366F1',
              display: 'flex',
              alignItems: 'center',
              paddingLeft: 28,
            }}
          >
            <span style={{ fontSize: 34, fontWeight: 900, color: '#94A3B8' }}>引擎</span>
          </div>
        </div>

        {/* Connector lines from Inputs -> Core -> Output */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          {L1.map((y, i) => (
            <line key={i} x1="416" y1={y} x2="480" y2={y} stroke="#38BDF8" strokeWidth="4" />
          ))}
          <line x1="1300" y1="540" x2="1400" y2="540" stroke="#34D399" strokeWidth="6" opacity={outP} />
        </svg>

        {/* Right Result Card */}
        <div
          style={{
            position: 'absolute',
            right: 96,
            top: 340,
            width: 424,
            padding: '44px 36px',
            borderRadius: 26,
            background: 'linear-gradient(155deg, #064E3B 0%, #09131F 100%)',
            border: '3px solid #34D399',
            boxShadow: '0 26px 68px rgba(16, 185, 129, 0.3)',
            boxSizing: 'border-box',
            opacity: outP,
            transform: `translateX(${(1 - outP) * 28}px)`,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '7px 18px',
              borderRadius: 999,
              background: '#10B981',
              color: '#022C22',
              fontFamily: cfg.monoFontFamily,
              fontSize: 21,
              fontWeight: 900,
              marginBottom: 22,
            }}
          >
            {cfg.outputBadge}
          </div>
          <div
            style={{
              fontSize: 44,
              fontWeight: 900,
              color: '#ECFDF5',
              lineHeight: 1.28,
              whiteSpace: 'pre-line',
              marginBottom: 18,
            }}
          >
            {cfg.outputTitle}
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, color: '#A7F3D0', lineHeight: 1.45 }}>
            {cfg.outputSub}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
