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
} as const;

export type VerdictRowIconType = 'coins' | 'users' | 'rocket';

export interface VerdictRowItem {
  title: string;
  subtitle: string;
  icon: VerdictRowIconType;
}

export const CONFIG = {
  kicker: '核心要点拆解',
  verdict: '复购率决定商业模型的利润天花板',
  rows: [
    {
      title: '首单仅覆盖获客成本',
      subtitle: '一次性流量采买毛利极薄，难以支撑长期增长',
      icon: 'coins' as VerdictRowIconType,
    },
    {
      title: '二次留存几乎零获客费',
      subtitle: '老客户自然回访，边际履约成本趋近于零',
      icon: 'users' as VerdictRowIconType,
    },
    {
      title: '复利叠加推高 LTV 倍数',
      subtitle: '稳定续费池让年度利润率呈现指数级抬升',
      icon: 'rocket' as VerdictRowIconType,
    },
  ],
  triggerFrames: [18, 48, 78],
  palette: {
    ink: '#18181B',
    muted: '#64748B',
    red: '#D9481E',
    blue: '#2563EB',
  },
};

export type LeftVerdictRowsProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function renderRowIcon(
  icon: VerdictRowIconType,
  active: boolean,
  palette: typeof CONFIG.palette,
): React.ReactNode {
  const stroke = palette.ink;
  const accent = active ? palette.red : '#94A3B8';

  if (icon === 'coins') {
    return (
      <svg width={48} height={48} viewBox="0 0 112 112" fill="none">
        <circle cx={48} cy={52} r={26} stroke={stroke} strokeWidth={4.5} fill="#FFFFFF" />
        <path
          d="M 39 42 L 48 53 L 57 42 M 40 55 H 56 M 40 62 H 56 M 48 53 V 68"
          stroke={accent}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx={72} cy={68} r={20} stroke={accent} strokeWidth={4} fill="#FFF7ED" />
        <path
          d="M 65 62 L 72 70 L 79 62 M 72 70 V 79"
          stroke={accent}
          strokeWidth={3.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (icon === 'users') {
    return (
      <svg width={48} height={48} viewBox="0 0 112 112" fill="none">
        <circle cx={44} cy={40} r={14} stroke={stroke} strokeWidth={4.5} fill="#FFFFFF" />
        <path
          d="M 20 84 C 20 67 31 59 44 59 C 57 59 68 67 68 84"
          stroke={stroke}
          strokeWidth={4.5}
          strokeLinecap="round"
          fill="#FFFFFF"
        />
        <circle cx={76} cy={45} r={10} stroke={accent} strokeWidth={4} fill="#FFF7ED" />
        <path
          d="M 68 84 H 92 C 92 71 84 64 74 64"
          stroke={accent}
          strokeWidth={4}
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg width={48} height={48} viewBox="0 0 112 112" fill="none">
      <path
        d="M 56 16 C 72 30 78 52 72 74 L 40 74 C 34 52 40 30 56 16 Z"
        stroke={stroke}
        strokeWidth={4.5}
        fill="#FFFFFF"
        strokeLinejoin="round"
      />
      <circle cx={56} cy={46} r={8.5} fill={accent} />
      <path
        d="M 40 62 L 26 76 L 40 74 M 72 62 L 86 76 L 72 74 M 48 76 L 56 96 L 64 76"
        stroke={accent}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function LeftVerdictRows(props?: LeftVerdictRowsProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const kicker = props?.kicker ?? CONFIG.kicker;
  const verdict = props?.verdict ?? CONFIG.verdict;
  const rows = props?.rows ?? CONFIG.rows;
  const triggerFrames = props?.triggerFrames ?? CONFIG.triggerFrames;
  const palette = props?.palette ?? CONFIG.palette;

  const barP = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const textP = interpolate(frame, [2, 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const rowTops = [92, 198, 304];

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
          <pattern id="tsk-grid-verdict" width={24} height={24} patternUnits="userSpaceOnUse">
            <path
              d="M 10 12 H 14 M 12 10 V 14"
              stroke="rgba(37, 99, 235, 0.11)"
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect width={960} height={540} fill="url(#tsk-grid-verdict)" />
      </svg>

      {/* 左侧红竖线 + 核心论断 */}
      <div
        style={{
          position: 'absolute',
          left: 70,
          top: 138,
          width: 262,
          paddingLeft: 18,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 4.5,
            height: `${(barP * 100).toFixed(1)}%`,
            backgroundColor: palette.red,
            borderRadius: 4,
          }}
        />
        <div
          style={{
            opacity: textP,
            transform: `translate3d(${((1 - textP) * -10).toFixed(2)}px, 0, 0)`,
          }}
        >
          <div
            style={{
              fontSize: 12,
              fontWeight: 900,
              color: palette.red,
              letterSpacing: '1.5px',
            }}
          >
            {kicker}
          </div>
          <div
            style={{
              marginTop: 10,
              fontSize: 25,
              fontWeight: 900,
              color: palette.ink,
              lineHeight: 1.35,
            }}
          >
            {verdict}
          </div>
        </div>
      </div>

      {/* 右侧三行实证逐条点亮 */}
      {rows.slice(0, 3).map((row, idx) => {
        const triggerF = triggerFrames[idx] ?? 18 + idx * 30;
        const reached = frame >= triggerF;
        const pop = reached
          ? spring({
              frame: frame - triggerF,
              fps,
              config: { damping: 16, stiffness: 180, mass: 0.85 },
            })
          : 0;

        const opacity = reached ? 0.24 + 0.76 * clamp01(pop * 1.2) : 0.24;
        const tx = reached ? (1 - pop) * 14 : 14;

        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: 360,
              top: rowTops[idx] ?? 92 + idx * 106,
              width: 530,
              height: 88,
              backgroundColor: reached ? '#FFFFFF' : 'rgba(255, 255, 255, 0.68)',
              border: `2px solid ${reached ? palette.ink : 'rgba(148, 163, 184, 0.36)'}`,
              borderRadius: 14,
              boxShadow: reached ? '0 10px 24px rgba(15, 23, 42, 0.09)' : 'none',
              padding: '0 20px',
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              opacity,
              transform: `translate3d(${tx.toFixed(2)}px, 0, 0)`,
            }}
          >
            <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>
              {renderRowIcon(row.icon, reached, palette)}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 18, fontWeight: 900, color: palette.ink, lineHeight: 1.25 }}>
                {row.title}
              </div>
              <div style={{ marginTop: 4, fontSize: 12.5, fontWeight: 600, color: palette.muted }}>
                {row.subtitle}
              </div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}
