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
} as const;

export interface QuadrantSpec {
  indexLabel: string;
  problem: string;
  solution: string;
  badge: string;
}

export const CONFIG = {
  quadrants: [
    {
      indexLabel: '01',
      problem: '开头 3 秒流失',
      solution: '首帧亮出强反差钩子',
      badge: '黄金前3秒',
    },
    {
      indexLabel: '02',
      problem: '中段节奏拖沓',
      solution: '每 4 秒切镜推拉不冷场',
      badge: '呼吸节拍',
    },
    {
      indexLabel: '03',
      problem: '论据无实图',
      solution: '紧裁数据截图配红框标注',
      badge: '核心卡点 · 重点排查',
    },
    {
      indexLabel: '04',
      problem: '结尾无转化',
      solution: '收口留清单一键收藏',
      badge: '互动收口',
    },
  ] as QuadrantSpec[],
  activeQuadrant: 2,
  tourFrames: [16, 40, 64],
  inactiveOpacity: 0.22,
  palette: {
    ink: '#18181B',
    muted: '#64748B',
    red: '#D9481E',
    yellow: 'rgba(250, 204, 21, 0.88)',
  },
};

export type CrosshairQuadrantProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function renderProofMiniCard(accentColor: string): React.ReactNode {
  return (
    <div
      style={{
        width: 118,
        height: 112,
        borderRadius: 10,
        backgroundColor: '#FFFFFF',
        border: '1.5px solid rgba(24, 24, 27, 0.16)',
        boxShadow: '0 12px 26px rgba(24, 24, 27, 0.18)',
        transform: 'rotate(2.2deg)',
        padding: 10,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        flexShrink: 0,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 9.5, fontWeight: 900, color: '#64748B' }}>实证截图</span>
        <span
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            backgroundColor: '#15803D',
          }}
        />
      </div>
      <svg width={96} height={54} viewBox="0 0 96 54" fill="none">
        <rect x={2} y={36} width={16} height={14} rx={2} fill="#CBD5E1" />
        <rect x={24} y={26} width={16} height={24} rx={2} fill="#94A3B8" />
        <rect x={46} y={16} width={16} height={34} rx={2} fill="#2563EB" />
        <rect x={68} y={6} width={16} height={44} rx={2} fill={accentColor} />
        <rect
          x={65}
          y={3}
          width={22}
          height={49}
          rx={3}
          stroke={accentColor}
          strokeWidth={2}
          strokeDasharray="3 2"
        />
      </svg>
      <div style={{ fontSize: 9.5, fontWeight: 900, color: accentColor, textAlign: 'right' }}>
        ROI +38.4%
      </div>
    </div>
  );
}

export default function CrosshairQuadrant(props?: CrosshairQuadrantProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const quadrants = props?.quadrants ?? CONFIG.quadrants;
  const activeQuadrant = props?.activeQuadrant ?? CONFIG.activeQuadrant;
  const tourFrames = props?.tourFrames ?? CONFIG.tourFrames;
  const inactiveOpacity = props?.inactiveOpacity ?? CONFIG.inactiveOpacity;
  const palette = props?.palette ?? CONFIG.palette;

  const axisDraw = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // 顺序预扫描 01 -> 02 后锁定到第3象限（idx = activeQuadrant）
  const stops = [
    { idx: 0, at: tourFrames[0] ?? 16 },
    { idx: 1, at: tourFrames[1] ?? 40 },
    { idx: activeQuadrant, at: tourFrames[2] ?? 64 },
  ];

  let resolvedActive = activeQuadrant;
  let activeStart = 0;
  for (const s of stops) {
    if (frame >= s.at) {
      resolvedActive = s.idx;
      activeStart = s.at;
    }
  }
  if (frame < stops[0].at) {
    resolvedActive = 0;
    activeStart = 0;
  }

  const spotSpring = spring({
    frame: Math.max(0, frame - activeStart),
    fps,
    config: { damping: 16, stiffness: 170, mass: 0.85 },
  });

  const brushGrow = interpolate(frame, [activeStart + 4, activeStart + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const cellRects = [
    { left: 54, top: 54, width: 416, height: 196 }, // Q1 左上
    { left: 470, top: 54, width: 436, height: 196 }, // Q2 右上
    { left: 54, top: 250, width: 416, height: 196 }, // Q3 左下（第3象限）
    { left: 470, top: 250, width: 436, height: 196 }, // Q4 右下
  ];

  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(180deg, #F7F9FC 0%, #EEF2F7 65%, #E3EAF3 100%)',
        fontFamily:
          '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif',
        overflow: 'hidden',
      }}
    >
      <svg
        width={960}
        height={540}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <defs>
          <pattern id="tsk-grid-crosshair" width={24} height={24} patternUnits="userSpaceOnUse">
            <path
              d="M 10 12 H 14 M 12 10 V 14"
              stroke="rgba(37, 99, 235, 0.11)"
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect width={960} height={540} fill="url(#tsk-grid-crosshair)" />
      </svg>

      {/* 两条 1.5px 极细十字轴线 */}
      <div
        style={{
          position: 'absolute',
          left: 470,
          top: 54 + (1 - axisDraw) * 196,
          width: 1.5,
          height: 392 * axisDraw,
          backgroundColor: 'rgba(24, 24, 27, 0.36)',
          zIndex: 5,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 54 + (1 - axisDraw) * 416,
          top: 250,
          width: 852 * axisDraw,
          height: 1.5,
          backgroundColor: 'rgba(24, 24, 27, 0.36)',
          zIndex: 5,
        }}
      />

      {/* 十字中心定位点 */}
      <div
        style={{
          position: 'absolute',
          left: 466,
          top: 246,
          width: 9,
          height: 9,
          borderRadius: '50%',
          backgroundColor: palette.red,
          opacity: axisDraw,
          zIndex: 6,
        }}
      />

      {quadrants.slice(0, 4).map((q, idx) => {
        const rect = cellRects[idx];
        const isActive = idx === resolvedActive;

        if (!isActive) {
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: rect.left,
                top: rect.top,
                width: rect.width,
                height: rect.height,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 18px',
                opacity: inactiveOpacity,
                fontSize: 15.5,
                fontWeight: 800,
                color: palette.ink,
                letterSpacing: '0.3px',
                textAlign: 'center',
                zIndex: 10,
              }}
            >
              {`${q.indexLabel} ${q.problem} · ${q.solution}`}
            </div>
          );
        }

        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: rect.left + 20,
              top: rect.top + 18,
              width: rect.width - 38,
              height: rect.height - 36,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
              zIndex: 15,
              opacity: clamp01(spotSpring * 1.25),
              transform: `translate3d(0, ${((1 - spotSpring) * 9).toFixed(2)}px, 0)`,
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  display: 'inline-block',
                  padding: '2px 9px',
                  borderRadius: 999,
                  backgroundColor: 'rgba(217, 72, 30, 0.1)',
                  color: palette.red,
                  fontSize: 10.5,
                  fontWeight: 900,
                  marginBottom: 8,
                }}
              >
                {q.badge}
              </div>

              <div
                style={{
                  fontSize: 22,
                  fontWeight: 900,
                  color: palette.red,
                  lineHeight: 1.2,
                  whiteSpace: 'nowrap',
                }}
              >
                {`${q.indexLabel} ${q.problem}`}
              </div>

              <div
                style={{
                  position: 'relative',
                  marginTop: 12,
                  display: 'inline-block',
                }}
              >
                <span
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    fontSize: 17.5,
                    fontWeight: 900,
                    color: palette.ink,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {q.solution}
                </span>
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    bottom: -2,
                    height: 6,
                    width: `${(brushGrow * 100).toFixed(1)}%`,
                    backgroundColor: palette.yellow,
                    mixBlendMode: 'multiply',
                    zIndex: 1,
                  }}
                />
              </div>
            </div>

            {renderProofMiniCard(palette.red)}
          </div>
        );
      })}
    </AbsoluteFill>
  );
}
