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

export const CONFIG = {
  question: '为什么这套自动化服务能秒级响应？',
  nodes: [
    {
      title: '用户触发请求',
      subtitle: '前端埋点一键发起',
      icon: 'bolt' as const,
    },
    {
      title: '网关鉴权路由',
      subtitle: '校验签名并智能分发',
      icon: 'link' as const,
    },
    {
      title: '毫秒级返回',
      subtitle: '结果已送达',
      icon: 'phone' as const,
      phoneHeader: '实时回执',
      phoneCode: '28ms',
      phoneStatus: '● 服务状态正常',
    },
  ],
  connectors: ['加密透传', '并发直连'],
  triggerFrames: [8, 40, 74],
  palette: {
    ink: '#18181B',
    muted: '#64748B',
    red: '#D9481E',
    green: '#15803D',
  },
};

export type HorizontalFlowChainProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function renderFlowIcon(
  icon: 'bolt' | 'link',
  active: boolean,
  palette: typeof CONFIG.palette,
): React.ReactNode {
  const stroke = palette.ink;
  const accent = active ? palette.red : '#94A3B8';

  if (icon === 'bolt') {
    return (
      <svg width={62} height={62} viewBox="0 0 112 112" fill="none" style={{ margin: '0 auto', display: 'block' }}>
        <circle cx={56} cy={56} r={44} stroke={stroke} strokeWidth={4.5} fill="#FFFFFF" />
        <polygon
          points="62,22 34,60 54,60 48,90 78,50 58,50"
          fill={accent}
          stroke={stroke}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg width={62} height={62} viewBox="0 0 112 112" fill="none" style={{ margin: '0 auto', display: 'block' }}>
      <circle cx={56} cy={56} r={44} stroke={stroke} strokeWidth={4.5} fill="#FFFFFF" />
      <path
        d="M 46 66 L 66 46 M 38 56 L 48 46 C 54 40, 64 40, 70 46 C 76 52, 76 62, 70 68 L 60 78 M 74 56 L 64 66 C 58 72, 48 72, 42 66 C 36 60, 36 50, 42 44 L 52 34"
        stroke={accent}
        strokeWidth={4.5}
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function HorizontalFlowChain(props?: HorizontalFlowChainProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const question = props?.question ?? CONFIG.question;
  const nodes = props?.nodes ?? CONFIG.nodes;
  const connectors = props?.connectors ?? CONFIG.connectors;
  const triggerFrames = props?.triggerFrames ?? CONFIG.triggerFrames;
  const palette = props?.palette ?? CONFIG.palette;

  const titleP = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const nodeLayouts = [
    { left: 74, top: 186, width: 152 },
    { left: 360, top: 186, width: 170 },
    { left: 682, top: 132, width: 156 },
  ];

  const arrowLayouts = [
    { left: 234, top: 190 },
    { left: 540, top: 190 },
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
          <pattern id="tsk-grid-flow" width={24} height={24} patternUnits="userSpaceOnUse">
            <path
              d="M 10 12 H 14 M 12 10 V 14"
              stroke="rgba(37, 99, 235, 0.11)"
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect width={960} height={540} fill="url(#tsk-grid-flow)" />
      </svg>

      {/* 顶部左对齐标题 */}
      <div
        style={{
          position: 'absolute',
          left: 70,
          top: 56,
          fontSize: 24,
          fontWeight: 900,
          color: palette.ink,
          letterSpacing: '-0.3px',
          opacity: titleP,
          transform: `translate3d(0, ${((1 - titleP) * 10).toFixed(2)}px, 0)`,
        }}
      >
        {question}
      </div>

      {/* 三个动作节点 */}
      {nodes.slice(0, 3).map((node, idx) => {
        const triggerF = triggerFrames[idx] ?? idx * 32;
        const reached = frame >= triggerF;
        const pop = reached
          ? spring({
              frame: frame - triggerF,
              fps,
              config: { damping: 16, stiffness: 170, mass: 0.85 },
            })
          : 0;

        const opacity = reached ? 0.24 + 0.76 * clamp01(pop * 1.2) : 0.24;
        const scale = reached ? 0.96 + 0.04 * pop : 0.96;
        const pos = nodeLayouts[idx];

        if (node.icon === 'phone') {
          const latencyMs = reached
            ? Math.round(
                interpolate(frame, [triggerF, triggerF + 18], [180, 28], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                  easing: Easing.out(Easing.cubic),
                }),
              )
            : 180;

          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: pos.left,
                top: pos.top,
                width: pos.width,
                height: 250,
                backgroundColor: '#FFFFFF',
                border: `4.5px solid ${palette.ink}`,
                borderRadius: 22,
                boxShadow: reached ? '0 16px 34px rgba(24, 24, 27, 0.16)' : 'none',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 14,
                opacity,
                transform: `scale(${scale.toFixed(4)})`,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: 10,
                  width: 44,
                  height: 7,
                  backgroundColor: palette.ink,
                  borderRadius: 999,
                }}
              />
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 800,
                  color: palette.muted,
                  letterSpacing: '0.8px',
                }}
              >
                {node.phoneHeader || node.title}
              </div>
              <div
                style={{
                  marginTop: 10,
                  fontSize: 38,
                  fontWeight: 900,
                  color: palette.red,
                  lineHeight: 1,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {reached ? `${latencyMs}ms` : node.phoneCode}
              </div>
              <div
                style={{
                  marginTop: 18,
                  padding: '4px 10px',
                  borderRadius: 999,
                  backgroundColor: reached ? '#F0FDF4' : '#F1F5F9',
                  fontSize: 11,
                  fontWeight: 800,
                  color: reached ? palette.green : '#64748B',
                  whiteSpace: 'nowrap',
                }}
              >
                {node.phoneStatus || node.subtitle}
              </div>
            </div>
          );
        }

        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: pos.left,
              top: pos.top,
              width: pos.width,
              textAlign: 'center',
              opacity,
              transform: `scale(${scale.toFixed(4)})`,
            }}
          >
            {renderFlowIcon(node.icon, reached, palette)}
            <div
              style={{
                marginTop: 14,
                fontSize: 17,
                fontWeight: 900,
                color: palette.ink,
                whiteSpace: 'nowrap',
              }}
            >
              {node.title}
            </div>
            <div
              style={{
                marginTop: 5,
                fontSize: 12,
                fontWeight: 600,
                color: palette.muted,
                whiteSpace: 'nowrap',
              }}
            >
              {node.subtitle}
            </div>
          </div>
        );
      })}

      {/* 两条虚线弧形箭头 */}
      {connectors.slice(0, 2).map((label, cIdx) => {
        const startC = Math.max(4, (triggerFrames[cIdx + 1] ?? 40) - 10);
        const grow = interpolate(frame, [startC, startC + 16], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.cubic),
        });
        const pos = arrowLayouts[cIdx];
        const alpha = 0.24 + 0.76 * grow;

        return (
          <div
            key={cIdx}
            style={{
              position: 'absolute',
              left: pos.left,
              top: pos.top,
              width: 122,
              height: 62,
              opacity: alpha,
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: 2,
                width: 122,
                textAlign: 'center',
                fontSize: 12.5,
                fontWeight: 900,
                color: palette.red,
              }}
            >
              {label}
            </div>
            <svg
              width={122}
              height={44}
              viewBox="0 0 230 80"
              fill="none"
              style={{ marginTop: 18, overflow: 'visible' }}
            >
              <path
                d="M 12 36 Q 115 10 212 36"
                pathLength={100}
                stroke={palette.ink}
                strokeWidth={4.5}
                strokeDasharray="10 8"
                strokeLinecap="round"
                opacity={grow > 0.02 ? 1 : 0.25}
              />
              <path
                d="M 12 36 Q 115 10 212 36"
                pathLength={100}
                stroke={palette.red}
                strokeWidth={4.5}
                strokeDasharray="100"
                strokeDashoffset={100 * (1 - grow)}
                strokeLinecap="round"
                opacity={0.75}
              />
              <path
                d="M 192 22 L 216 37 L 190 48"
                stroke={palette.ink}
                strokeWidth={4.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={clamp01((grow - 0.55) / 0.45)}
              />
            </svg>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}
