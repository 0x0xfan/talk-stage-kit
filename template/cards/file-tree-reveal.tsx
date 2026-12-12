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
  durationInFrames: 126,
};

export type TreeNodeItem = {
  depth: number;
  name: string;
  kind: 'folder' | 'file';
  tag?: string;
  target?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_TREE: TreeNodeItem[] = [
  { depth: 0, name: 'auto-commerce-kit/', kind: 'folder' },
  { depth: 1, name: 'prompts/', kind: 'folder' },
  { depth: 2, name: 'customer-reply.md', kind: 'file', tag: '客服话术' },
  { depth: 1, name: 'workflows/', kind: 'folder' },
  { depth: 2, name: 'auto-pricing.yaml', kind: 'file', tag: '核心定价', target: true },
  { depth: 2, name: 'webhook-dispatch.ts', kind: 'file', tag: '秒级发货' },
  { depth: 1, name: 'ledger-template.csv', kind: 'file', tag: '利润台账' },
];

export const CONFIG = {
  title: '整套自动化工程包，核心就看这 1 个规则文件',
  tree: DEFAULT_TREE,
  previewPath: 'workflows/auto-pricing.yaml',
  previewHeadline: '智能毛利锁死与动态改价引擎',
  previewNotes: [
    ['最低净利率护城河', '低于 35% 自动拦截不下架'],
    ['竞品实时跟价策略', '保持比均价低 ¥1 且保底赚 ¥18'],
    ['上游断货熔断保护', '库存 < 5 自动切备用直采通道'],
  ],
  previewBadge: '复制即跑 · 零手动配置',
  background: '#0B101B',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function FileTreeReveal(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const idePop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const lockPhase = interpolate(frame, [52, 70], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const rightPop = spring({
    frame: Math.max(0, frame - 56),
    fps,
    config: { damping: 15, stiffness: 170 },
  });

  return (
    <AbsoluteFill style={{ background: cfg.background, overflow: 'hidden' }}>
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
          background:
            'radial-gradient(ellipse 85% 75% at 50% 45%, #162038 0%, #0B101B 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 110,
            right: 110,
            fontSize: 54,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* IDE window */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 204,
            width: 1700,
            height: 756,
            borderRadius: 24,
            background: '#0F172A',
            border: '1.5px solid rgba(148,163,184,0.24)',
            boxShadow: '0 28px 70px rgba(0,0,0,0.58)',
            display: 'flex',
            overflow: 'hidden',
            opacity: idePop,
            transform: `translateY(${(1 - idePop) * 20}px)`,
          }}
        >
          {/* Left Explorer tree */}
          <div
            style={{
              width: 720,
              background: '#0C1220',
              borderRight: '1.5px solid rgba(148,163,184,0.18)',
              padding: '28px 26px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 19,
                fontWeight: 800,
                color: '#64748B',
                letterSpacing: '0.06em',
                marginBottom: 20,
                paddingLeft: 12,
              }}
            >
              EXPLORER · PROJECT STRUCTURE
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {cfg.tree.map((node, ni) => {
                const np = spring({
                  frame: Math.max(0, frame - (12 + ni * 5)),
                  fps,
                  config: { damping: 16, stiffness: 175 },
                });
                const isTgt = Boolean(node.target);
                const activeBg = isTgt
                  ? `rgba(37, 99, 235, ${0.28 * lockPhase})`
                  : 'transparent';

                return (
                  <div
                    key={`tn-${ni}`}
                    style={{
                      height: 74,
                      borderRadius: 14,
                      background: activeBg,
                      border:
                        isTgt && lockPhase > 0.2
                          ? `2px solid rgba(96, 165, 250, ${lockPhase})`
                          : '1px solid transparent',
                      paddingLeft: 18 + node.depth * 42,
                      paddingRight: 18,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      opacity: np,
                      transform: `translateX(${(1 - np) * -16}px)`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <span style={{ fontSize: 24 }}>
                        {node.kind === 'folder' ? '📂' : isTgt ? '⚡' : '📄'}
                      </span>
                      <span
                        style={{
                          fontFamily: cfg.monoFontFamily,
                          fontSize: 25,
                          fontWeight: isTgt || node.kind === 'folder' ? 900 : 600,
                          color: isTgt
                            ? '#FFFFFF'
                            : node.kind === 'folder'
                              ? '#93C5FD'
                              : '#CBD5E1',
                        }}
                      >
                        {node.name}
                      </span>
                    </div>

                    {node.tag && (
                      <span
                        style={{
                          padding: '4px 12px',
                          borderRadius: 999,
                          background: isTgt
                            ? '#2563EB'
                            : 'rgba(148, 163, 184, 0.14)',
                          color: isTgt ? '#FFFFFF' : '#94A3B8',
                          fontSize: 18,
                          fontWeight: 800,
                        }}
                      >
                        {node.tag}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right File detail preview */}
          <div
            style={{
              flex: 1,
              padding: '40px 48px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              opacity: rightPop,
              transform: `translateX(${(1 - rightPop) * 24}px)`,
            }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 22,
                    fontWeight: 800,
                    color: '#60A5FA',
                  }}
                >
                  {cfg.previewPath}
                </span>
                <span
                  style={{
                    padding: '6px 18px',
                    borderRadius: 999,
                    background: 'rgba(16,185,129,0.18)',
                    border: '1px solid #34D399',
                    color: '#34D399',
                    fontSize: 20,
                    fontWeight: 900,
                  }}
                >
                  {cfg.previewBadge}
                </span>
              </div>

              <div
                style={{
                  fontSize: 42,
                  fontWeight: 900,
                  color: '#F8FAFC',
                  marginTop: 22,
                }}
              >
                {cfg.previewHeadline}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              {cfg.previewNotes.map(([nk, nv], nki) => {
                const itemPop = spring({
                  frame: Math.max(0, frame - (62 + nki * 8)),
                  fps,
                  config: { damping: 15, stiffness: 175 },
                });
                return (
                  <div
                    key={`pn-${nki}`}
                    style={{
                      borderRadius: 18,
                      background: 'rgba(30, 41, 59, 0.78)',
                      border: '1.5px solid rgba(96, 165, 250, 0.28)',
                      padding: '24px 30px',
                      opacity: itemPop,
                      transform: `translateY(${(1 - itemPop) * 14}px)`,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 24,
                        fontWeight: 900,
                        color: '#93C5FD',
                      }}
                    >
                      {nk}
                    </div>
                    <div
                      style={{
                        fontSize: 26,
                        fontWeight: 700,
                        color: '#F1F5F9',
                        marginTop: 8,
                      }}
                    >
                      {nv}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
