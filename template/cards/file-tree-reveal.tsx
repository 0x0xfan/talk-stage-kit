import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Audio,
  Sequence,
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

  muted: false,
  sfxVolume: 0.52,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  mouse_click: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAFAAADxQBZWVlZWVlZWVlZWVlZWVlZWVlZg4ODg4ODg4ODg4ODg4ODg4ODg4OsrKysrKysrKysrKysrKysrKysrNbW1tbW1tbW1tbW1tbW1tbW1tbW//////////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAXZAAAAAAAAA8V84rRNAAAAAAD/+zDEAAAHWEs0FYMAARCPqpc0sABiEgfd348jwWkTUQnm5xsInw3NMddc9DEOBZNNoj3ZBCPZ5O2PD8ThYHyiwfEZ+XHA+90u/858Mcp4YAAC20AXkAAMCsL7KjcqTxCDRWRJSmhNFv30caM3uAhCBgleDshCtdx788TiYyW0l/pIuXf87f/NHNAZ34YDhnZ62CwuhRAxN3Fw2Az/+zLEBAAIpHlhuYmAERAJJNu6YAEFAAAAAAe+UaS32MLVWc5XbKDJpbxfF+UADyP7eUoAsYgOBUwXN8iackCHFH02zcniqT//m5cL5ic/KgQBgDqwAGZOuAAVMJgxCA8MOx+M40ENK5wOW0iM7C3MQAGAIfgoWEo0JRc1mDzAsNRyRGZn7VVKL4itxQYFd/NAqkI7n/lVAARtNxNO//syxAMABfQfLVWRACFJB+PDPZAAC5nhnEHLQGmG8cJzXEHn7kEuqsU++umettr4otFTOW9s1aj2abf9XjB8Fu0j0YHgLkSMAcB5givDAMAPNGYxAx6EfzZ4RTcvIxggiDBKAmMcwMkwVgLZHYPENmDorp3/sknrE4FsSEwoAx2yNUz5coZf9iGo/8Tpar/8SAAgFUEpfmYSqAIIYf/7MsQGAgeYKR7dsYAAxwRiXMwkkKJGRiRgC4ebJGyNZqyqID40EqMdCmlrtYLHkFPiV232zv9ehVakWsamd++hFLd67aSMwFqcZ+IZUBdSBz4AjgZS1n1GEbDcAfZgr2kMRfE3yp234lO2sktQdKhsse4lpa7+mhLnA0yhgcBAwQMEzJgVYZioqKiop4sLNpFhYWNAIFhYSA+ZcLf/+zDEEoPFXBqcoARgIAAANIAAAAQWb/4sLC1MQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
  toast_notify: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  mouse_click: 0.084,
  toast_notify: 0.24,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'mouse_click', frame: 28, vol: 0.44 }, // IDE 目录展开点选核心配置文件
  { name: 'toast_notify', frame: 56, vol: 0.52 }, // 右侧切出文件可读摘要
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.52, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (volume <= 0 || CARD_SFX_CUES.length === 0) return null;
  return (
    <>
      {CARD_SFX_CUES.map((c, idx) => {
        const src = overrides?.[c.name] ?? CARD_SFX_URIS[c.name];
        if (!src) return null;
        const durFrames = Math.min(
          Math.max(4, Math.ceil(((CARD_SFX_DURATIONS[c.name] ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        );
        return (
          <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={durFrames} layout="none">
            <Audio src={src} volume={Math.max(0, Math.min(1, c.vol * volume))} playbackRate={c.rate ?? 1} />
          </Sequence>
        );
      })}
    </>
  );
};
// === END SFX ENGINE ===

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
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
