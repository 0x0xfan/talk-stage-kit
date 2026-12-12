import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 135,
};

export const CONFIG = {
  bg: '#EEF2F7',
  ink: '#18181B',
  blue: '#2563EB',
  green: '#15803D',
  amber: '#D97706',
  perspectivePx: 1400,
  title: 'Z 轴三层景深错位视差',
  subtitle: 'FAR GRID (-160px) · MID BOARD (0px) · FORE CARDS (+120px)',

  muted: false as boolean,
  sfxVolume: 0 as number,
  sfxOverrides: {} as Record<string, string>,
} as const;

// 音效设计：克制留白（零主动音效，保留口播与情绪呼吸感）

export default function ParallaxLayerStack(props?: Partial<typeof CONFIG>) {
  const frame = useCurrentFrame();

  const progress = interpolate(frame, [0, meta.durationInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.35, 0.05, 0.2, 1),
  });

  const enterP = interpolate(frame, [0, 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const badge1P = interpolate(frame, [26, 46], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.back(1.6)),
  });

  const badge2P = interpolate(frame, [40, 60], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.back(1.6)),
  });

  const rotateYDeg = -4.5 + 9.0 * progress;
  const rotateXDeg = 2.5 - 4.3 * progress;

  // 三层 Z 轴与 X/Y 错位位移
  const farTx = -32 * (progress - 0.5);
  const farTy = -10 * (progress - 0.5);

  const midTx = 28 * (progress - 0.5);
  const midTy = 8 * (progress - 0.5);

  const foreTx = 88 * (progress - 0.5);
  const foreTy = -18 * (progress - 0.5);

  // 点阵坐标节点（确定性生成）
  const dots: Array<{ x: number; y: number }> = [];
  for (let gx = 40; gx <= 1040; gx += 64) {
    for (let gy = 30; gy <= 560; gy += 64) {
      dots.push({ x: gx, y: gy });
    }
  }

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        background: 'linear-gradient(155deg, #F7F9FC 0%, #EEF2F7 52%, #E2E8F0 100%)',
        overflow: 'hidden',
        fontFamily: '"HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
        perspective: `${CONFIG.perspectivePx}px`,
        perspectiveOrigin: '50% 50%',
      }}
    >
      {/* 顶部标题区（屏幕空间锚定） */}
      <div
        style={{
          position: 'absolute',
          top: 22,
          left: 44,
          right: 44,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 40,
          opacity: enterP,
        }}
      >
        <div>
          <div style={{ fontSize: 12, fontWeight: 800, color: CONFIG.blue, letterSpacing: 1.6 }}>
            {CONFIG.subtitle}
          </div>
          <div style={{ fontSize: 22, fontWeight: 900, color: CONFIG.ink, marginTop: 2 }}>
            {CONFIG.title}
          </div>
        </div>
        <div
          style={{
            fontSize: 13,
            fontWeight: 800,
            color: '#475569',
            backgroundColor: 'rgba(255,255,255,0.78)',
            border: '1px solid #CBD5E1',
            padding: '6px 12px',
            borderRadius: 999,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          YAW {rotateYDeg >= 0 ? '+' : ''}
          {rotateYDeg.toFixed(1)}°
        </div>
      </div>

      {/* 3D 视差叠层容器 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transformStyle: 'preserve-3d',
          transform: `rotateX(${rotateXDeg.toFixed(3)}deg) rotateY(${rotateYDeg.toFixed(3)}deg)`,
        }}
      >
        {/* Layer 0: 远景坐标点阵与几何环 (Z = -160px) */}
        <div
          style={{
            position: 'absolute',
            inset: -60,
            transformStyle: 'preserve-3d',
            transform: `translate3d(${farTx.toFixed(2)}px, ${farTy.toFixed(2)}px, -160px)`,
          }}
        >
          <svg width={1080} height={660} style={{ display: 'block' }}>
            {dots.map((d, i) => (
              <circle
                key={i}
                cx={d.x}
                cy={d.y}
                r={i % 5 === 0 ? 2.6 : 1.5}
                fill={i % 5 === 0 ? 'rgba(37, 99, 235, 0.25)' : 'rgba(100, 116, 139, 0.22)'}
              />
            ))}
            <circle
              cx={540}
              cy={340}
              r={210}
              fill="none"
              stroke="rgba(37, 99, 235, 0.1)"
              strokeWidth={1.5}
              strokeDasharray="8 8"
            />
            <line
              x1={100}
              y1={340}
              x2={980}
              y2={340}
              stroke="rgba(37, 99, 235, 0.08)"
              strokeWidth={1}
            />
          </svg>
        </div>

        {/* Layer 1: 中景主数据看板 (Z = 0px) */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: 42,
            transformStyle: 'preserve-3d',
            transform: `translate3d(${midTx.toFixed(2)}px, ${midTy.toFixed(2)}px, 0px)`,
            opacity: enterP,
          }}
        >
          <div
            style={{
              width: 590,
              height: 334,
              backgroundColor: '#FFFFFF',
              borderRadius: 16,
              border: '1px solid rgba(203, 213, 225, 0.9)',
              boxShadow: '0 24px 54px rgba(15, 23, 42, 0.12), 0 4px 12px rgba(15, 23, 42, 0.05)',
              padding: '22px 26px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#64748B' }}>
                  MIDGROUND · 核心业务看板
                </div>
                <div style={{ fontSize: 21, fontWeight: 900, color: CONFIG.ink, marginTop: 2 }}>
                  连续六个月留存与客单走势
                </div>
              </div>
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 800,
                  color: CONFIG.blue,
                  backgroundColor: '#EFF6FF',
                  padding: '5px 12px',
                  borderRadius: 8,
                }}
              >
                Z = 0px
              </span>
            </div>

            {/* 趋势曲线 SVG */}
            <svg width={538} height={148} viewBox="0 0 538 148" style={{ display: 'block' }}>
              <defs>
                <linearGradient id="pls-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <line x1="0" y1="36" x2="538" y2="36" stroke="#F1F5F9" strokeWidth="1" />
              <line x1="0" y1="78" x2="538" y2="78" stroke="#F1F5F9" strokeWidth="1" />
              <line x1="0" y1="120" x2="538" y2="120" stroke="#E2E8F0" strokeWidth="1" />
              <path
                d="M 12 114 C 95 104, 150 90, 224 72 C 300 54, 385 44, 524 20 L 524 128 L 12 128 Z"
                fill="url(#pls-area)"
              />
              <path
                d="M 12 114 C 95 104, 150 90, 224 72 C 300 54, 385 44, 524 20"
                fill="none"
                stroke="#2563EB"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              {[
                { cx: 12, cy: 114, lbl: 'M1' },
                { cx: 118, cy: 96, lbl: 'M2' },
                { cx: 224, cy: 72, lbl: 'M3' },
                { cx: 330, cy: 52, lbl: 'M4' },
                { cx: 428, cy: 36, lbl: 'M5' },
                { cx: 524, cy: 20, lbl: 'M6' },
              ].map((pt, idx) => (
                <g key={idx}>
                  <circle cx={pt.cx} cy={pt.cy} r={5} fill="#FFFFFF" stroke="#2563EB" strokeWidth={3} />
                  <text
                    x={pt.cx}
                    y={144}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill="#64748B"
                  >
                    {pt.lbl}
                  </text>
                </g>
              ))}
            </svg>

            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #F1F5F9', paddingTop: 12 }}>
              <div>
                <div style={{ fontSize: 12, color: '#64748B', fontWeight: 700 }}>样本周期</div>
                <div style={{ fontSize: 18, fontWeight: 900, color: CONFIG.ink }}>180 天追踪</div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: '#64748B', fontWeight: 700 }}>均单贡献</div>
                <div style={{ fontSize: 18, fontWeight: 900, color: CONFIG.blue }}>¥ 328.0</div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: '#64748B', fontWeight: 700 }}>净留存爬坡</div>
                <div style={{ fontSize: 18, fontWeight: 900, color: CONFIG.green }}>+41.5%</div>
              </div>
            </div>
          </div>
        </div>

        {/* Layer 2: 前景悬浮标签卡片 (Z = +120px) */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformStyle: 'preserve-3d',
            transform: `translate3d(${foreTx.toFixed(2)}px, ${foreTy.toFixed(2)}px, 120px)`,
            pointerEvents: 'none',
          }}
        >
          {/* 右上前景浮卡 */}
          <div
            style={{
              position: 'absolute',
              right: 84,
              top: 108,
              backgroundColor: '#18181B',
              color: '#FFFFFF',
              borderRadius: 14,
              padding: '14px 18px',
              boxShadow: '0 22px 44px rgba(15, 23, 42, 0.28)',
              transform: `scale(${(0.85 + 0.15 * badge1P).toFixed(3)})`,
              opacity: badge1P,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 800, color: '#FACC15', letterSpacing: 1 }}>
              FOREGROUND · Z +120px
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#CBD5E1', marginTop: 4 }}>
              老客二次复购贡献
            </div>
            <div style={{ fontSize: 30, fontWeight: 900, fontVariantNumeric: 'tabular-nums', marginTop: 2 }}>
              64.2%
            </div>
          </div>

          {/* 左下前景浮卡 */}
          <div
            style={{
              position: 'absolute',
              left: 84,
              bottom: 66,
              backgroundColor: '#FFFFFF',
              border: '2px solid #2563EB',
              borderRadius: 14,
              padding: '12px 18px',
              boxShadow: '0 20px 40px rgba(37, 99, 235, 0.22)',
              transform: `scale(${(0.85 + 0.15 * badge2P).toFixed(3)})`,
              opacity: badge2P,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: CONFIG.green,
                }}
              />
              <span style={{ fontSize: 13, fontWeight: 800, color: '#475569' }}>
                决策转化周期缩短
              </span>
            </div>
            <div
              style={{
                fontSize: 28,
                fontWeight: 900,
                color: CONFIG.blue,
                fontVariantNumeric: 'tabular-nums',
                marginTop: 2,
              }}
            >
              -38.4%
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
