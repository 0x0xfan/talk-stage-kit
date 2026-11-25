import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 150,
};

export const CONFIG = {
  bg: '#EEF2F7',
  ink: '#18181B',
  red: '#FF5338',
  amber: '#F59E0B',
  blue: '#2563EB',
  crimson: '#DC2626',
  green: '#15803D',
  headerTitle: '手绘圈选与下划线标注（pathLength=100 真运笔）',
  timings: {
    circleStart: 12,
    circleDur: 27,
    underlineStart: 42,
    underlineDur: 24,
    crossStart: 69,
    crossDur: 21,
    arrowStart: 93,
    arrowDur: 27,
  },
} as const;

type MarkerType = 'circle' | 'underline' | 'arrow' | 'cross';

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const sub = (progress: number, from: number, to: number): number => {
  if (to <= from) return progress >= to ? 1 : 0;
  return clamp01((progress - from) / (to - from));
};

function markerPaths(
  type: MarkerType,
  w: number,
  h: number,
): Array<{ d: string; from: number; to: number; weight: number }> {
  switch (type) {
    case 'circle': {
      const px = Math.max(12, w * 0.08);
      const py = Math.max(8, h * 0.16);
      return [
        {
          d: `M 0,${(-py * 0.65).toFixed(1)}
              C ${(w * 0.32).toFixed(1)},${(-py * 1.25).toFixed(1)} ${(w * 0.72).toFixed(1)},${(-py * 1.15).toFixed(1)} ${w},${(-py * 0.6).toFixed(1)}
              C ${(w + px * 1.25).toFixed(1)},${(-py * 0.15).toFixed(1)} ${(w + px * 1.25).toFixed(1)},${(h + py * 0.15).toFixed(1)} ${w},${(h + py * 0.65).toFixed(1)}
              C ${(w * 0.68).toFixed(1)},${(h + py * 1.25).toFixed(1)} ${(w * 0.28).toFixed(1)},${(h + py * 1.2).toFixed(1)} 0,${(h + py * 0.6).toFixed(1)}
              C ${(-px * 1.25).toFixed(1)},${(h + py * 0.15).toFixed(1)} ${(-px * 1.25).toFixed(1)},${(-py * 0.15).toFixed(1)} ${(w * 0.08).toFixed(1)},${(-py * 0.85).toFixed(1)}`,
          from: 0,
          to: 1,
          weight: 0.75,
        },
      ];
    }
    case 'underline':
      return [
        {
          d: `M ${(w * 0.02).toFixed(1)},${(h * 0.56).toFixed(1)}
              C ${(w * 0.18).toFixed(1)},${(h * 0.34).toFixed(1)} ${(w * 0.34).toFixed(1)},${(h * 0.76).toFixed(1)} ${(w * 0.5).toFixed(1)},${(h * 0.54).toFixed(1)}
              C ${(w * 0.66).toFixed(1)},${(h * 0.34).toFixed(1)} ${(w * 0.82).toFixed(1)},${(h * 0.7).toFixed(1)} ${(w * 0.98).toFixed(1)},${(h * 0.48).toFixed(1)}`,
          from: 0,
          to: 0.8,
          weight: 1,
        },
        {
          d: `M ${(w * 0.1).toFixed(1)},${(h * 0.84).toFixed(1)}
              C ${(w * 0.34).toFixed(1)},${(h * 0.68).toFixed(1)} ${(w * 0.62).toFixed(1)},${(h * 0.94).toFixed(1)} ${(w * 0.92).toFixed(1)},${(h * 0.74).toFixed(1)}`,
          from: 0.7,
          to: 1,
          weight: 0.62,
        },
      ];
    case 'arrow':
      return [
        {
          d: `M ${(w * 0.06).toFixed(1)},${(h * 0.86).toFixed(1)}
              C ${(w * 0.24).toFixed(1)},${(h * 0.36).toFixed(1)} ${(w * 0.58).toFixed(1)},${(h * 0.2).toFixed(1)} ${(w * 0.91).toFixed(1)},${(h * 0.24).toFixed(1)}`,
          from: 0,
          to: 0.7,
          weight: 1,
        },
        {
          d: `M ${(w * 0.68).toFixed(1)},${(h * 0.08).toFixed(1)} L ${(w * 0.92).toFixed(1)},${(h * 0.24).toFixed(1)}`,
          from: 0.62,
          to: 0.9,
          weight: 0.9,
        },
        {
          d: `M ${(w * 0.76).toFixed(1)},${(h * 0.52).toFixed(1)} L ${(w * 0.92).toFixed(1)},${(h * 0.24).toFixed(1)}`,
          from: 0.75,
          to: 1,
          weight: 0.9,
        },
      ];
    case 'cross':
    default:
      return [
        {
          d: `M ${(w * 0.06).toFixed(1)},${(h * 0.14).toFixed(1)} C ${(w * 0.34).toFixed(1)},${(h * 0.36).toFixed(1)} ${(w * 0.66).toFixed(1)},${(h * 0.66).toFixed(1)} ${(w * 0.94).toFixed(1)},${(h * 0.88).toFixed(1)}`,
          from: 0,
          to: 0.6,
          weight: 1,
        },
        {
          d: `M ${(w * 0.92).toFixed(1)},${(h * 0.12).toFixed(1)} C ${(w * 0.66).toFixed(1)},${(h * 0.36).toFixed(1)} ${(w * 0.34).toFixed(1)},${(h * 0.64).toFixed(1)} ${(w * 0.08).toFixed(1)},${(h * 0.88).toFixed(1)}`,
          from: 0.45,
          to: 1,
          weight: 1,
        },
      ];
  }
}

const HandDrawnMarker: React.FC<{
  type: MarkerType;
  width: number;
  height: number;
  progress: number;
  color: string;
  strokeWidth?: number;
  label?: string;
  style?: React.CSSProperties;
}> = ({ type, width, height, progress, color, strokeWidth = 5.5, label, style }) => {
  const p = clamp01(progress);
  const paths = markerPaths(type, width, height);
  const labelT = sub(p, 0.35, 0.64);
  const labelPop = Easing.out(Easing.back(2))(labelT);

  return (
    <div
      style={{
        position: 'absolute',
        width,
        height,
        pointerEvents: 'none',
        ...style,
      }}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        style={{ overflow: 'visible', display: 'block' }}
      >
        {paths.map((path, idx) => {
          const local = sub(p, path.from, path.to);
          return (
            <path
              key={idx}
              d={path.d}
              pathLength={100}
              fill="none"
              stroke={color}
              strokeWidth={strokeWidth * path.weight}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="100"
              strokeDashoffset={100 * (1 - local)}
              style={{
                filter: `drop-shadow(0 3px 8px ${color}55)`,
                opacity: local > 0 ? 1 : 0,
              }}
            />
          );
        })}
      </svg>

      {label && p > 0.35 && (
        <div
          style={{
            position: 'absolute',
            top: -38,
            left: '50%',
            transform: `translateX(-50%) scale(${labelPop.toFixed(3)}) rotate(-2.5deg)`,
            backgroundColor: color,
            color: '#FFFFFF',
            fontSize: 15,
            fontWeight: 900,
            padding: '5px 14px',
            borderRadius: 999,
            whiteSpace: 'nowrap',
            boxShadow: `0 8px 18px ${color}66`,
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};

export default function HandDrawnMarkers() {
  const frame = useCurrentFrame();

  const cardP = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const drawProg = (start: number, dur: number): number =>
    interpolate(frame, [start, start + dur], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });

  const circleP = drawProg(CONFIG.timings.circleStart, CONFIG.timings.circleDur);
  const underlineP = drawProg(CONFIG.timings.underlineStart, CONFIG.timings.underlineDur);
  const crossP = drawProg(CONFIG.timings.crossStart, CONFIG.timings.crossDur);
  const arrowP = drawProg(CONFIG.timings.arrowStart, CONFIG.timings.arrowDur);
  const resultPop = interpolate(frame, [110, 126], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.back(1.5)),
  });

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        background: 'linear-gradient(155deg, #F8FAFC 0%, #EEF2F7 54%, #E3EAF3 100%)',
        overflow: 'hidden',
        fontFamily: '"HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
      }}
    >
      {/* 顶部轻量说明 */}
      <div
        style={{
          position: 'absolute',
          top: 22,
          left: 56,
          right: 56,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: cardP,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: 1.5,
              color: CONFIG.red,
              padding: '4px 10px',
              borderRadius: 6,
              backgroundColor: 'rgba(255, 83, 56, 0.1)',
            }}
          >
            VECTOR DRAW · 4 MARKERS
          </span>
          <span style={{ fontSize: 18, fontWeight: 900, color: CONFIG.ink }}>
            {CONFIG.headerTitle}
          </span>
        </div>
        <span style={{ fontSize: 13, fontWeight: 700, color: '#64748B' }}>
          零淡入 · 纯笔画生长
        </span>
      </div>

      {/* 居中干净白底报告摘要卡 */}
      <div
        style={{
          position: 'absolute',
          left: 84,
          top: 76,
          width: 792,
          height: 416,
          backgroundColor: '#FFFFFF',
          borderRadius: 18,
          border: '1px solid #CBD5E1',
          boxShadow: '0 24px 54px rgba(15, 23, 42, 0.1), 0 4px 14px rgba(15, 23, 42, 0.05)',
          padding: '28px 36px',
          boxSizing: 'border-box',
          opacity: cardP,
          transform: `translate3d(0, ${((1 - cardP) * 18).toFixed(2)}px, 0)`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* 摘要卡抬头 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #E2E8F0',
            paddingBottom: 14,
          }}
        >
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#64748B', letterSpacing: 1.2 }}>
              Q4 EFFICIENCY AUDIT REPORT
            </div>
            <div style={{ fontSize: 22, fontWeight: 900, color: CONFIG.ink, marginTop: 2 }}>
              渠道投放效率复盘摘要
            </div>
          </div>
          <span
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: '#475569',
              backgroundColor: '#F1F5F9',
              padding: '6px 12px',
              borderRadius: 8,
            }}
          >
            样本周期：90 天
          </span>
        </div>

        {/* Row 1: 荧光红圈目标 */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 16px',
            backgroundColor: '#F8FAFC',
            borderRadius: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#64748B' }}>
              01 · 搜索长尾词自然留资率
            </div>
            <div style={{ fontSize: 17, fontWeight: 800, color: '#334155', marginTop: 4 }}>
              精准词进店后直接达成有效沟通占比
            </div>
          </div>
          <div style={{ position: 'relative', padding: '4px 14px' }}>
            <span
              style={{
                fontSize: 38,
                fontWeight: 900,
                color: CONFIG.ink,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              24.8%
            </span>
            <HandDrawnMarker
              type="circle"
              width={136}
              height={50}
              progress={circleP}
              color={CONFIG.red}
              strokeWidth={5.5}
              label="核心拐点"
              style={{ left: 2, top: 2 }}
            />
          </div>
        </div>

        {/* Row 2: 波浪双层下划线目标 */}
        <div style={{ padding: '4px 16px' }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#64748B', marginBottom: 6 }}>
            02 · 核心归因结论
          </div>
          <div style={{ position: 'relative', display: 'inline-block', paddingBottom: 14 }}>
            <span style={{ fontSize: 25, fontWeight: 900, color: CONFIG.ink }}>
              长尾精准词贡献了全盘{' '}
              <span style={{ color: CONFIG.amber }}>72% 净增量</span>
            </span>
            <HandDrawnMarker
              type="underline"
              width={446}
              height={22}
              progress={underlineP}
              color={CONFIG.amber}
              strokeWidth={5}
              style={{ left: 0, bottom: -2 }}
            />
          </div>
        </div>

        {/* Row 3: 左侧斜劈叉号 + 弯箭头 + 右侧优化结论 */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: 8,
            borderTop: '1px dashed #E2E8F0',
          }}
        >
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 16, fontWeight: 700, color: '#64748B' }}>
              旧泛投单次成本：
            </span>
            <div style={{ position: 'relative', padding: '4px 10px' }}>
              <span
                style={{
                  fontSize: 26,
                  fontWeight: 900,
                  color: '#475569',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                ¥ 148 / 次
              </span>
              <HandDrawnMarker
                type="cross"
                width={136}
                height={42}
                progress={crossP}
                color={CONFIG.crimson}
                strokeWidth={5.5}
                style={{ left: 0, top: 0 }}
              />
            </div>
          </div>

          {/* 弯曲牵引箭头 */}
          <HandDrawnMarker
            type="arrow"
            width={118}
            height={54}
            progress={arrowP}
            color={CONFIG.blue}
            strokeWidth={5}
            style={{ left: 298, top: 2 }}
          />

          <div
            style={{
              backgroundColor: '#ECFDF5',
              border: '1.5px solid #86EFAC',
              borderRadius: 12,
              padding: '10px 18px',
              transform: `scale(${(0.86 + 0.14 * resultPop).toFixed(3)})`,
              opacity: clamp01(0.35 + 0.65 * resultPop),
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 800, color: CONFIG.green }}>
              结构精简后成本
            </div>
            <div
              style={{
                fontSize: 28,
                fontWeight: 900,
                color: CONFIG.green,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              ¥ 42 / 次
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
