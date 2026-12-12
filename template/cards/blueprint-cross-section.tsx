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
  title: '拆开这套跑通系统的外壳，底层是四层精密工程架构',
  specCode: 'DWG NO. TK-200 // SCALE 1:1',
  callouts: [
    { tag: 'LAYER 01', title: '前端入口触发器', desc: '过滤出精准付费意向', side: 'left', y: 230, anchor: [750, 355], knee: [620, 290] },
    { tag: 'LAYER 02', title: '核心校验中枢', desc: '0.8s 自动拦截异常风险', side: 'left', y: 640, anchor: [750, 625], knee: [620, 700] },
    { tag: 'LAYER 03', title: '标准化发货接口', desc: '全自动回传免人工盯盘', side: 'right', y: 230, anchor: [1170, 445], knee: [1300, 290] },
    { tag: 'LAYER 04', title: '复购唤醒账本', desc: '周期到期自动回捞留存', side: 'right', y: 640, anchor: [1170, 715], knee: [1300, 700] },
  ],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function BlueprintCrossSection(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const drawP = interpolate(frame, [16, 58], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  return (
    <AbsoluteFill style={{ background: '#072442', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 48%, #0E3F73 0%, #072240 100%)',
          fontFamily: cfg.fontFamily,
          border: '18px solid #05182E',
          boxSizing: 'border-box',
        }}
      >
        {/* Blueprint Engineering Grid */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'linear-gradient(rgba(186, 230, 253, 0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(186, 230, 253, 0.14) 1px, transparent 1px), linear-gradient(rgba(186, 230, 253, 0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(186, 230, 253, 0.06) 1px, transparent 1px)',
            backgroundSize: '120px 120px, 120px 120px, 24px 24px, 24px 24px',
          }}
        />

        {/* Inner Technical Frame */}
        <div
          style={{
            position: 'absolute',
            inset: 34,
            border: '2px solid rgba(186, 230, 253, 0.4)',
            pointerEvents: 'none',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 66,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 44,
            fontWeight: 900,
            color: '#F0F9FF',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 14}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Isometric Cross-Section Stack & Leader Lines SVG */}
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0 }}
        >
          {/* Central 3 isometric plates */}
          {[0, 1, 2, 3].map((li) => {
            const cy = 355 + li * 120;
            const isCore = li === 1 || li === 2;
            const d = `M 960 ${cy - 76} L 1185 ${cy} L 960 ${cy + 76} L 735 ${cy} Z`;
            return (
              <g key={li}>
                <path
                  d={d}
                  fill={isCore ? 'rgba(56, 189, 248, 0.18)' : 'rgba(224, 242, 254, 0.08)'}
                  stroke={isCore ? '#7DD3FC' : '#E0F2FE'}
                  strokeWidth="4"
                  strokeDasharray={1000}
                  strokeDashoffset={(1 - drawP) * 1000}
                />
                {/* Vertical cross-section ticks */}
                <path
                  d={`M 735 ${cy} L 735 ${cy + 26} L 960 ${cy + 102} L 1185 ${cy + 26} L 1185 ${cy}`}
                  fill="none"
                  stroke="rgba(186, 230, 253, 0.65)"
                  strokeWidth="3"
                  strokeDasharray={1000}
                  strokeDashoffset={(1 - drawP) * 1000}
                />
              </g>
            );
          })}

          {/* Vertical center axis dashed */}
          <line
            x1="960"
            y1="230"
            x2="960"
            y2="870"
            stroke="#FACC15"
            strokeWidth="2.5"
            strokeDasharray="10 8"
            opacity={drawP * 0.85}
          />

          {/* Leader callout polylines */}
          {cfg.callouts.map((c, idx) => {
            const lp = interpolate(frame, [54 + idx * 9, 76 + idx * 9], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const endX = c.side === 'left' ? 500 : 1420;
            return (
              <g key={idx}>
                <polyline
                  points={`${c.anchor[0]},${c.anchor[1]} ${c.knee[0]},${c.knee[1]} ${endX},${c.knee[1]}`}
                  fill="none"
                  stroke="#FACC15"
                  strokeWidth="3.5"
                  strokeDasharray={500}
                  strokeDashoffset={(1 - lp) * 500}
                />
                <circle cx={c.anchor[0]} cy={c.anchor[1]} r="8" fill="#FACC15" opacity={lp} />
              </g>
            );
          })}
        </svg>

        {/* 4 Callout Spec Boxes */}
        {cfg.callouts.map((c, idx) => {
          const p = spring({
            frame: Math.max(0, frame - (62 + idx * 9)),
            fps,
            config: { damping: 16, stiffness: 170 },
          });
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: c.side === 'left' ? 92 : undefined,
                right: c.side === 'right' ? 92 : undefined,
                top: c.y,
                width: 400,
                padding: '22px 26px',
                background: 'rgba(6, 31, 58, 0.92)',
                border: '2px solid #7DD3FC',
                boxShadow: '0 14px 32px rgba(0,0,0,0.35)',
                boxSizing: 'border-box',
                opacity: p,
                transform: `translateY(${(1 - p) * 14}px)`,
              }}
            >
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 18,
                  fontWeight: 900,
                  color: '#FACC15',
                  letterSpacing: '0.1em',
                  marginBottom: 8,
                }}
              >
                {c.tag}
              </div>
              <div style={{ fontSize: 32, fontWeight: 900, color: '#FFFFFF', marginBottom: 8 }}>
                {c.title}
              </div>
              <div style={{ fontSize: 23, fontWeight: 600, color: '#BAE6FD', lineHeight: 1.45 }}>
                {c.desc}
              </div>
            </div>
          );
        })}

        {/* Bottom-Right Blueprint Stamp Block */}
        <div
          style={{
            position: 'absolute',
            right: 60,
            bottom: 54,
            padding: '12px 26px',
            border: '2px solid rgba(186, 230, 253, 0.55)',
            background: 'rgba(5, 24, 46, 0.85)',
            fontFamily: cfg.monoFontFamily,
            fontSize: 20,
            fontWeight: 800,
            color: '#BAE6FD',
            letterSpacing: '0.08em',
          }}
        >
          {cfg.specCode}
        </div>
      </div>
    </AbsoluteFill>
  );
}
