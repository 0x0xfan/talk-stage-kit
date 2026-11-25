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

export type FunnelIconType = 'tag' | 'users' | 'rocket';

export interface FunnelTierItem {
  title: string;
  subtitle: string;
  badge: string;
  icon: FunnelIconType;
}

export const CONFIG = {
  title: 'AI SaaS 商业获客漏斗',
  tiers: [
    {
      title: '9.9元 轻量工具引流',
      subtitle: '高频刚需小工具，零决策门槛获客',
      badge: '高流量入口',
      icon: 'tag' as FunnelIconType,
    },
    {
      title: '团队协作版本升级',
      subtitle: '多成员共享工作区，按月席位订阅',
      badge: '月度复购',
      icon: 'users' as FunnelIconType,
    },
    {
      title: '年度企业定制方案',
      subtitle: '私有部署与专属SLA，锁定年度大单',
      badge: '高净利复利',
      icon: 'rocket' as FunnelIconType,
    },
  ],
  connectors: ['18% 升级转化', '3.4x 客单放大'],
  triggerFrames: [8, 42, 78],
  tierWidths: [620, 520, 420],
  palette: {
    ink: '#18181B',
    muted: '#64748B',
    blue: '#2563EB',
    red: '#D9481E',
  },
};

export type FunnelTiersProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function renderTierIcon(icon: FunnelIconType, active: boolean, accentColor: string): React.ReactNode {
  const stroke = '#18181B';
  const accent = active ? accentColor : '#64748B';

  if (icon === 'tag') {
    return (
      <svg width={44} height={44} viewBox="0 0 112 112" fill="none">
        <path
          d="M 22 52 L 54 20 H 88 V 54 L 56 86 C 52 90 45 90 41 86 L 22 67 C 18 63 18 56 22 52 Z"
          stroke={stroke}
          strokeWidth={5}
          fill="#FFFFFF"
          strokeLinejoin="round"
        />
        <circle cx={72} cy={36} r={5.5} fill={accent} />
        <path
          d="M 40 54 L 48 62 L 56 54 M 48 62 V 73"
          stroke={accent}
          strokeWidth={4.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (icon === 'users') {
    return (
      <svg width={44} height={44} viewBox="0 0 112 112" fill="none">
        <circle cx={44} cy={40} r={14} stroke={stroke} strokeWidth={5} fill="#FFFFFF" />
        <path
          d="M 20 84 C 20 67 31 59 44 59 C 57 59 68 67 68 84"
          stroke={stroke}
          strokeWidth={5}
          strokeLinecap="round"
          fill="#FFFFFF"
        />
        <circle cx={76} cy={45} r={10} stroke={accent} strokeWidth={4.5} fill="#EFF6FF" />
        <path
          d="M 68 84 H 92 C 92 71 84 64 74 64"
          stroke={accent}
          strokeWidth={4.5}
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg width={44} height={44} viewBox="0 0 112 112" fill="none">
      <path
        d="M 56 16 C 72 30 78 52 72 74 L 40 74 C 34 52 40 30 56 16 Z"
        stroke={stroke}
        strokeWidth={5}
        fill="#FFFFFF"
        strokeLinejoin="round"
      />
      <circle cx={56} cy={46} r={8.5} fill={accent} />
      <path
        d="M 40 62 L 26 76 L 40 74 M 72 62 L 86 76 L 72 74 M 48 76 L 56 96 L 64 76"
        stroke={accent}
        strokeWidth={4.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function FunnelTiers(props?: FunnelTiersProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const title = props?.title ?? CONFIG.title;
  const tiers = props?.tiers ?? CONFIG.tiers;
  const connectors = props?.connectors ?? CONFIG.connectors;
  const triggerFrames = props?.triggerFrames ?? CONFIG.triggerFrames;
  const tierWidths = props?.tierWidths ?? CONFIG.tierWidths;
  const palette = props?.palette ?? CONFIG.palette;

  const titleP = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const tierStyles = [
    { border: palette.ink, bg: '#FFFFFF', pillBg: palette.ink, accent: palette.ink },
    { border: palette.blue, bg: '#EFF6FF', pillBg: palette.blue, accent: palette.blue },
    { border: palette.red, bg: '#FFF7ED', pillBg: palette.red, accent: palette.red },
  ];

  const tierTops = [106, 218, 330];

  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(180deg, #F7F9FC 0%, #EEF2F7 65%, #E3EAF3 100%)',
        fontFamily:
          '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif',
        overflow: 'hidden',
      }}
    >
      {/* 极简工作室十字网格底床 */}
      <svg
        width={960}
        height={540}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <defs>
          <pattern id="tsk-grid-funnel" width={24} height={24} patternUnits="userSpaceOnUse">
            <path
              d="M 10 12 H 14 M 12 10 V 14"
              stroke="rgba(37, 99, 235, 0.11)"
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect width={960} height={540} fill="url(#tsk-grid-funnel)" />
      </svg>

      {/* 顶部标题 */}
      <div
        style={{
          position: 'absolute',
          left: 72,
          right: 72,
          top: 42,
          textAlign: 'center',
          fontSize: 25,
          fontWeight: 900,
          color: palette.ink,
          letterSpacing: '-0.3px',
          opacity: titleP,
          transform: `translate3d(0, ${((1 - titleP) * 10).toFixed(2)}px, 0)`,
        }}
      >
        {title}
      </div>

      {/* 三层漏斗卡片与层间转化箭头 */}
      {tiers.slice(0, 3).map((tier, idx) => {
        const triggerF = triggerFrames[idx] ?? idx * 34;
        const reached = frame >= triggerF;
        const pop = reached
          ? spring({
              frame: frame - triggerF,
              fps,
              config: { damping: 16, stiffness: 175, mass: 0.85 },
            })
          : 0;

        const w = tierWidths[idx] ?? 420;
        const top = tierTops[idx] ?? 106 + idx * 112;
        const st = tierStyles[idx] ?? tierStyles[2];
        const opacity = reached ? 0.22 + 0.78 * clamp01(pop * 1.25) : 0.22;
        const ty = reached ? (1 - pop) * 11 : 11;

        const connLabel = idx < 2 ? connectors[idx] : undefined;
        const connStart = Math.max(0, (triggerFrames[idx + 1] ?? 42) - 6);
        const connP =
          idx < 2
            ? interpolate(frame, [connStart, connStart + 12], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: Easing.out(Easing.cubic),
              })
            : 0;

        const finalPulse =
          idx === 2 && frame >= triggerF + 18
            ? 1 + 0.012 * Math.sin(((frame - (triggerF + 18)) / fps) * Math.PI * 2.2)
            : 1;

        return (
          <React.Fragment key={idx}>
            <div
              style={{
                position: 'absolute',
                left: (960 - w) / 2,
                top,
                width: w,
                height: 76,
                backgroundColor: st.bg,
                border: `2px solid ${reached ? st.border : 'rgba(148, 163, 184, 0.42)'}`,
                borderRadius: 14,
                boxShadow: reached ? '0 10px 24px rgba(15, 23, 42, 0.09)' : 'none',
                padding: '0 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 14,
                opacity,
                transform: `translate3d(0, ${ty.toFixed(2)}px, 0) scale(${finalPulse.toFixed(4)})`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 9,
                    backgroundColor: reached ? st.pillBg : '#CBD5E1',
                    color: '#FFFFFF',
                    fontSize: 14,
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {`0${idx + 1}`}
                </div>
                <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>
                  {renderTierIcon(tier.icon, reached, st.accent)}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 18,
                      fontWeight: 900,
                      color: palette.ink,
                      lineHeight: 1.2,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {tier.title}
                  </div>
                  <div
                    style={{
                      marginTop: 3,
                      fontSize: 12,
                      fontWeight: 600,
                      color: palette.muted,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {tier.subtitle}
                  </div>
                </div>
              </div>

              <div
                style={{
                  padding: '5px 12px',
                  borderRadius: 999,
                  backgroundColor: reached ? st.pillBg : '#E2E8F0',
                  color: reached ? '#FFFFFF' : '#64748B',
                  fontSize: 12,
                  fontWeight: 800,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {tier.badge}
              </div>
            </div>

            {idx < 2 ? (
              <div
                style={{
                  position: 'absolute',
                  left: 360,
                  top: top + 77,
                  width: 240,
                  height: 34,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  opacity: 0.25 + 0.75 * connP,
                  transform: `translate3d(0, ${((1 - connP) * -4).toFixed(2)}px, 0)`,
                }}
              >
                <svg width={16} height={24} viewBox="0 0 28 44" fill="none">
                  <path
                    d="M 14 4 V 38 M 5 29 L 14 39 L 23 29"
                    stroke={palette.red}
                    strokeWidth={4.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {connLabel ? (
                  <span
                    style={{
                      padding: '2px 10px',
                      borderRadius: 999,
                      backgroundColor: '#FEF2F2',
                      border: '1.5px solid rgba(217, 72, 30, 0.35)',
                      color: palette.red,
                      fontSize: 11.5,
                      fontWeight: 900,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {connLabel}
                  </span>
                ) : null}
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
}
