import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 135,
};

export const CONFIG = {
  bg: '#0C0E14',
  accentColor: '#F59E0B',
  eyebrow: 'DARKROOM OPTICS · 3D PLANE RIG',
  title: '3D 透视悬浮 + 聚光锁定关键指标',
  perspectivePx: 1500,
  planeW: 700,
  planeH: 380,
  sourceW: 900,
  sourceH: 520,
  dimStrength: 0.46,
  spotlight: { x: 470, y: 112, w: 388, h: 148 },

  muted: false as boolean,
  sfxVolume: 0 as number,
  sfxOverrides: {} as Record<string, string>,
} as const;

// 音效设计：克制留白（零主动音效，保留口播与情绪呼吸感）

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const DashboardCanvas: React.FC = () => {
  const rows = [
    { channel: '内容自然推荐流', exposure: '84,200', ctr: '7.4%', conv: '21.6%', trend: '+6.2%' },
    { channel: '主动搜索精准词', exposure: '31,600', ctr: '9.1%', conv: '28.3%', trend: '+9.4%' },
    { channel: '主页深度回访', exposure: '12,600', ctr: '5.2%', conv: '14.9%', trend: '+2.1%' },
  ];

  const bars = [38, 46, 42, 58, 64, 72, 86, 94];

  return (
    <div
      style={{
        width: CONFIG.sourceW,
        height: CONFIG.sourceH,
        backgroundColor: '#F8FAFC',
        color: '#0F172A',
        fontFamily: '"HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
        padding: '26px 32px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
      }}
    >
      {/* 顶栏（纯后台导航，无系统圆点） */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid #E2E8F0',
          paddingBottom: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 12,
              height: 28,
              borderRadius: 4,
              backgroundColor: '#2563EB',
            }}
          />
          <span style={{ fontSize: 22, fontWeight: 800, letterSpacing: 0.5 }}>
            运营增长诊断面板 · Q4
          </span>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <span
            style={{
              fontSize: 14,
              fontWeight: 700,
              padding: '6px 14px',
              borderRadius: 6,
              backgroundColor: '#EFF6FF',
              color: '#1D4ED8',
            }}
          >
            近 30 日样本
          </span>
          <span
            style={{
              fontSize: 14,
              fontWeight: 700,
              padding: '6px 14px',
              borderRadius: 6,
              backgroundColor: '#F1F5F9',
              color: '#475569',
            }}
          >
            已核验口径
          </span>
        </div>
      </div>

      {/* 中部两列对比块（右侧为聚光锁定目标） */}
      <div style={{ display: 'flex', gap: 20 }}>
        <div
          style={{
            flex: 1,
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: 12,
            padding: '18px 22px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ fontSize: 15, fontWeight: 700, color: '#64748B' }}>
            近 30 日累计触达
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginTop: 6 }}>
            <span
              style={{
                fontSize: 40,
                fontWeight: 900,
                fontVariantNumeric: 'tabular-nums',
                color: '#0F172A',
              }}
            >
              128,400
            </span>
            <span style={{ fontSize: 15, fontWeight: 700, color: '#15803D' }}>
              环比 +18.2%
            </span>
          </div>
          <div style={{ fontSize: 13, color: '#64748B', marginTop: 8 }}>
            覆盖 3 类核心流量入口 · 日均波动 &lt; 4%
          </div>
        </div>

        <div
          style={{
            width: 388,
            backgroundColor: '#FFFBEB',
            border: '1.5px solid #FDE68A',
            borderRadius: 12,
            padding: '18px 22px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            boxSizing: 'border-box',
          }}
        >
          <div>
            <div style={{ fontSize: 15, fontWeight: 800, color: '#B45309' }}>
              核心指标 · 有效咨询转化率
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 6 }}>
              <span
                style={{
                  fontSize: 46,
                  fontWeight: 900,
                  fontVariantNumeric: 'tabular-nums',
                  color: '#0F172A',
                }}
              >
                21.6%
              </span>
              <span
                style={{
                  fontSize: 15,
                  fontWeight: 800,
                  padding: '3px 9px',
                  borderRadius: 999,
                  backgroundColor: '#DCFCE7',
                  color: '#15803D',
                }}
              >
                +6.2pp
              </span>
            </div>
            <div style={{ fontSize: 13, color: '#92400E', marginTop: 6 }}>
              高意向搜索词贡献主要增量
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 74 }}>
            {bars.map((v, i) => (
              <div
                key={i}
                style={{
                  width: 9,
                  height: `${Math.round(v * 0.72)}px`,
                  borderRadius: 3,
                  backgroundColor: i >= 6 ? '#D97706' : '#FCD34D',
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* 底部明细分流表 */}
      <div
        style={{
          flex: 1,
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 12,
          padding: '14px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '2fr 1.2fr 1fr 1fr 1fr',
            fontSize: 13,
            fontWeight: 700,
            color: '#64748B',
            borderBottom: '1px solid #F1F5F9',
            paddingBottom: 8,
          }}
        >
          <span>流量来源渠道</span>
          <span>曝光样本</span>
          <span>点击率</span>
          <span>转化率</span>
          <span>净增幅</span>
        </div>
        {rows.map((r, idx) => (
          <div
            key={idx}
            style={{
              display: 'grid',
              gridTemplateColumns: '2fr 1.2fr 1fr 1fr 1fr',
              fontSize: 16,
              fontWeight: 700,
              color: '#1E293B',
              alignItems: 'center',
              padding: '6px 0',
              borderBottom: idx < rows.length - 1 ? '1px dashed #E2E8F0' : 'none',
            }}
          >
            <span>{r.channel}</span>
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>{r.exposure}</span>
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>{r.ctr}</span>
            <span style={{ fontVariantNumeric: 'tabular-nums', color: '#B45309' }}>
              {r.conv}
            </span>
            <span style={{ fontVariantNumeric: 'tabular-nums', color: '#15803D' }}>
              {r.trend}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function PerspectivePlane3d(props?: Partial<typeof CONFIG>) {
  const frame = useCurrentFrame();

  const enterP = interpolate(frame, [0, 26], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const panP = interpolate(frame, [20, 96], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.33, 0, 0.18, 1),
  });

  const spotP = interpolate(frame, [45, 64], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const rotateX = 13 - 8.5 * enterP - 1.5 * panP;
  const rotateY = -14 * (1 - enterP) + (-8 + 13.5 * panP);
  const rotateZ = -1.2 * (1 - enterP);
  const planeScale = 0.88 + 0.12 * enterP;

  const zoom = 0.86 + 0.42 * panP;
  const focusSrcX = 450 + 188 * panP;
  const focusSrcY = 260 - 66 * panP;

  const halfVisW = CONFIG.planeW / (2 * zoom);
  const halfVisH = CONFIG.planeH / (2 * zoom);
  const safeFocusX = Math.min(
    Math.max(focusSrcX, halfVisW),
    Math.max(halfVisW, CONFIG.sourceW - halfVisW),
  );
  const safeFocusY = Math.min(
    Math.max(focusSrcY, halfVisH),
    Math.max(halfVisH, CONFIG.sourceH - halfVisH),
  );

  const imgTx = CONFIG.planeW / 2 - safeFocusX * zoom;
  const imgTy = CONFIG.planeH / 2 - safeFocusY * zoom;

  const pulse = 0.72 + 0.28 * Math.sin(frame * 0.16);
  const grainBreath = 0.88 + 0.12 * Math.sin(frame * 0.045);

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        backgroundColor: CONFIG.bg,
        overflow: 'hidden',
        fontFamily: '"HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
      }}
    >
      {/* 暗房环境暖光 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 54% 48%, rgba(245, 158, 11, 0.13) 0%, rgba(37, 99, 235, 0.08) 42%, rgba(12, 14, 20, 0) 76%)',
        }}
      />

      {/* 顶部标题带 */}
      <div
        style={{
          position: 'absolute',
          top: 22,
          left: 48,
          right: 48,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: enterP,
          transform: `translate3d(0, ${((1 - enterP) * 10).toFixed(2)}px, 0)`,
          zIndex: 20,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span
            style={{
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: 2,
              color: CONFIG.accentColor,
              padding: '4px 10px',
              borderRadius: 4,
              border: '1px solid rgba(245, 158, 11, 0.45)',
              backgroundColor: 'rgba(245, 158, 11, 0.1)',
            }}
          >
            {CONFIG.eyebrow}
          </span>
          <span style={{ fontSize: 19, fontWeight: 800, color: '#F5F2EB' }}>
            {CONFIG.title}
          </span>
        </div>
        <span
          style={{
            fontSize: 13,
            fontWeight: 700,
            color: '#94A3B8',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          RX {rotateX.toFixed(1)}° · RY {rotateY.toFixed(1)}° · {zoom.toFixed(2)}x
        </span>
      </div>

      {/* 3D 透视舞台 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          perspective: `${CONFIG.perspectivePx}px`,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: meta.width / 2 - CONFIG.planeW / 2,
            top: 294 - CONFIG.planeH / 2,
            width: CONFIG.planeW,
            height: CONFIG.planeH,
            borderRadius: 14,
            overflow: 'hidden',
            backgroundColor: '#FFFFFF',
            opacity: enterP,
            boxShadow:
              '0 34px 90px rgba(0, 0, 0, 0.78), 0 12px 28px rgba(0, 0, 0, 0.55), 0 0 0 1.5px rgba(255, 255, 255, 0.16)',
            transformStyle: 'preserve-3d',
            transform: `scale(${planeScale.toFixed(4)}) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) rotateZ(${rotateZ.toFixed(2)}deg)`,
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: CONFIG.sourceW,
              height: CONFIG.sourceH,
              transformOrigin: '0 0',
              transform: `translate3d(${imgTx.toFixed(2)}px, ${imgTy.toFixed(2)}px, 0) scale(${zoom.toFixed(4)})`,
            }}
          >
            <DashboardCanvas />

            {spotP > 0.01 && (
              <>
                <div
                  style={{
                    position: 'absolute',
                    left: CONFIG.spotlight.x - 8,
                    top: CONFIG.spotlight.y - 6,
                    width: CONFIG.spotlight.w + 16,
                    height: CONFIG.spotlight.h + 12,
                    borderRadius: 10,
                    boxShadow: `0 0 0 2400px rgba(12, 10, 9, ${(CONFIG.dimStrength * spotP).toFixed(3)})`,
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: CONFIG.spotlight.x - 8,
                    top: CONFIG.spotlight.y - 6,
                    width: CONFIG.spotlight.w + 16,
                    height: CONFIG.spotlight.h + 12,
                    borderRadius: 10,
                    border: `2.5px solid ${CONFIG.accentColor}`,
                    opacity: clamp01(0.82 * spotP * pulse + 0.18 * spotP),
                    boxShadow: `0 0 24px rgba(245, 158, 11, ${(0.5 * spotP * pulse).toFixed(3)}), inset 0 0 12px rgba(245, 158, 11, 0.16)`,
                  }}
                />
              </>
            )}
          </div>

          {/* 玻璃斜向反光层 */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(125deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.02) 38%, rgba(0,0,0,0.08) 100%)',
            }}
          />
        </div>
      </div>

      {/* 暗房呼吸暗角 + 确定性颗粒 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          opacity: grainBreath,
          background:
            'radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 56%, rgba(8,8,12,0.42) 100%)',
          zIndex: 80,
        }}
      />
      <svg
        width="100%"
        height="100%"
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.04,
          mixBlendMode: 'overlay',
          pointerEvents: 'none',
          zIndex: 85,
        }}
      >
        <defs>
          <filter id="pp3d-grain" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.75"
              numOctaves={3}
              seed={19}
              stitchTiles="stitch"
            />
          </filter>
        </defs>
        <rect width="100%" height="100%" filter="url(#pp3d-grain)" />
      </svg>
    </div>
  );
}
