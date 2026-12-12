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
  durationInFrames: 144,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '一笔 ¥100 成交背后，四方利益链条怎么切分这块蛋糕？',
  nodes: [
    { role: '终端买家', sub: '实付 ¥100', pos: 'left', color: '#38BDF8', badge: '资金源头' },
    { role: '公域平台', sub: '抽走 ¥28 投流/佣金', pos: 'top', color: '#F87171', badge: '刚性抽水' },
    { role: '多层中间商', sub: '加价剥掉 ¥38', pos: 'bottom', color: '#FB923C', badge: '信息摩擦' },
    { role: '直连操盘方', sub: '传统仅剩 ¥14', pos: 'right', color: '#34D399', badge: '整合破局点' },
  ],
  centerTag: '砍掉中间摩擦',
  centerBig: '净利 ¥14 → ¥58',
  centerSub: '直接掌控直连通道，利润翻 4 倍',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function StakeholderWebGraph(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const lineP = interpolate(frame, [30, 68], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const centerP = spring({
    frame: Math.max(0, frame - 70),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const pulse = (frame % 45) / 45;

  const coords: Record<string, { x: number; y: number }> = {
    left: { x: 110, y: 455 },
    top: { x: 740, y: 178 },
    bottom: { x: 740, y: 805 },
    right: { x: 1370, y: 455 },
  };

  return (
    <AbsoluteFill style={{ background: '#0A0F1A', overflow: 'hidden' }}>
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
          background: 'radial-gradient(circle at 50% 52%, #19243B 0%, #090D16 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 52,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 44,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Network Edge Layer */}
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {/* Left -> Top (Commission) */}
          <path
            d="M 330 455 Q 480 250 740 258"
            fill="none"
            stroke="#EF4444"
            strokeWidth={4}
            strokeDasharray={600}
            strokeDashoffset={(1 - lineP) * 600}
          />
          {/* Left -> Bottom (Middleman) */}
          <path
            d="M 330 625 Q 480 865 740 875"
            fill="none"
            stroke="#F97316"
            strokeWidth={4}
            strokeDasharray={600}
            strokeDashoffset={(1 - lineP) * 600}
          />
          {/* Top -> Right */}
          <path
            d="M 1180 258 Q 1420 265 1560 455"
            fill="none"
            stroke="#EF4444"
            strokeWidth={4}
            strokeDasharray={600}
            strokeDashoffset={(1 - lineP) * 600}
          />
          {/* Bottom -> Right */}
          <path
            d="M 1180 875 Q 1420 865 1560 625"
            fill="none"
            stroke="#F97316"
            strokeWidth={4}
            strokeDasharray={600}
            strokeDashoffset={(1 - lineP) * 600}
          />
          {/* Direct bypass line across center */}
          <path
            d="M 550 540 L 1370 540"
            fill="none"
            stroke="#10B981"
            strokeWidth={6}
            strokeDasharray="16 10"
            opacity={centerP}
          />
          {/* Moving money pulse along direct green line */}
          {centerP > 0.5 && (
            <circle
              cx={interpolate(pulse, [0, 1], [560, 1360])}
              cy={540}
              r={10}
              fill="#34D399"
            />
          )}
        </svg>

        {/* 4 Stakeholder Cards */}
        {cfg.nodes.map((node, idx) => {
          const c = coords[node.pos];
          const p = spring({
            frame: Math.max(0, frame - (10 + idx * 6)),
            fps,
            config: { damping: 16, stiffness: 165 },
          });
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: c.x,
                top: c.y,
                width: 440,
                height: 170,
                borderRadius: 20,
                background: 'rgba(15, 23, 42, 0.92)',
                border: `2.5px solid ${node.color}`,
                boxShadow: `0 18px 42px rgba(0, 0, 0, 0.45)`,
                padding: '24px 30px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: p,
                transform: `scale(${0.88 + p * 0.12})`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC' }}>{node.role}</span>
                <span
                  style={{
                    padding: '5px 14px',
                    borderRadius: 999,
                    background: `${node.color}28`,
                    color: node.color,
                    fontSize: 19,
                    fontWeight: 900,
                  }}
                >
                  {node.badge}
                </span>
              </div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 30,
                  fontWeight: 900,
                  color: node.color,
                }}
              >
                {node.sub}
              </div>
            </div>
          );
        })}

        {/* Central Arbitrage Core Card */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 540,
            width: 560,
            padding: '32px 38px',
            borderRadius: 24,
            background: 'linear-gradient(145deg, #064E3B 0%, #022C22 100%)',
            border: '3px solid #34D399',
            boxShadow: '0 26px 64px rgba(16, 185, 129, 0.35)',
            transform: `translate(-50%, -50%) scale(${0.84 + centerP * 0.16})`,
            opacity: centerP,
            textAlign: 'center',
            zIndex: 5,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '6px 18px',
              borderRadius: 999,
              background: '#10B981',
              color: '#022C22',
              fontSize: 22,
              fontWeight: 900,
              marginBottom: 14,
            }}
          >
            {cfg.centerTag}
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 50,
              fontWeight: 900,
              color: '#ECFDF5',
              marginBottom: 10,
            }}
          >
            {cfg.centerBig}
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, color: '#A7F3D0' }}>
            {cfg.centerSub}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
