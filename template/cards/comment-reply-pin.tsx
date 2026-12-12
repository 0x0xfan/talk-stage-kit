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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '评论区被问爆的一个问题，今天直接置顶讲清楚',
  userName: '实战观察员_阿杰',
  userMeta: '2 小时前 · 热评第 1',
  userLikes: 428,
  userText: '讲得很透！但普通人不懂写代码，这套自动履约工具到底能不能直接上手用？',
  authorName: '圣矾笔记',
  authorBadge: '作者置顶回复',
  replyText: '完全不用自己从零写代码！我已经把现成参数模板和对照表整理好了，新手按 3 步填好就能直接跑通。',
  pinLinkText: '📌 置顶链接 · 《全自动履约模板 & 选品核对清单》',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.56,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  msg_bubble: 'data:audio/mpeg;base64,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',
  mouse_click: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAFAAADxQBZWVlZWVlZWVlZWVlZWVlZWVlZg4ODg4ODg4ODg4ODg4ODg4ODg4OsrKysrKysrKysrKysrKysrKysrNbW1tbW1tbW1tbW1tbW1tbW1tbW//////////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAXZAAAAAAAAA8V84rRNAAAAAAD/+zDEAAAHWEs0FYMAARCPqpc0sABiEgfd348jwWkTUQnm5xsInw3NMddc9DEOBZNNoj3ZBCPZ5O2PD8ThYHyiwfEZ+XHA+90u/858Mcp4YAAC20AXkAAMCsL7KjcqTxCDRWRJSmhNFv30caM3uAhCBgleDshCtdx788TiYyW0l/pIuXf87f/NHNAZ34YDhnZ62CwuhRAxN3Fw2Az/+zLEBAAIpHlhuYmAERAJJNu6YAEFAAAAAAe+UaS32MLVWc5XbKDJpbxfF+UADyP7eUoAsYgOBUwXN8iackCHFH02zcniqT//m5cL5ic/KgQBgDqwAGZOuAAVMJgxCA8MOx+M40ENK5wOW0iM7C3MQAGAIfgoWEo0JRc1mDzAsNRyRGZn7VVKL4itxQYFd/NAqkI7n/lVAARtNxNO//syxAMABfQfLVWRACFJB+PDPZAAC5nhnEHLQGmG8cJzXEHn7kEuqsU++umettr4otFTOW9s1aj2abf9XjB8Fu0j0YHgLkSMAcB5givDAMAPNGYxAx6EfzZ4RTcvIxggiDBKAmMcwMkwVgLZHYPENmDorp3/sknrE4FsSEwoAx2yNUz5coZf9iGo/8Tpar/8SAAgFUEpfmYSqAIIYf/7MsQGAgeYKR7dsYAAxwRiXMwkkKJGRiRgC4ebJGyNZqyqID40EqMdCmlrtYLHkFPiV232zv9ehVakWsamd++hFLd67aSMwFqcZ+IZUBdSBz4AjgZS1n1GEbDcAfZgr2kMRfE3yp234lO2sktQdKhsse4lpa7+mhLnA0yhgcBAwQMEzJgVYZioqKiop4sLNpFhYWNAIFhYSA+ZcLf/+zDEEoPFXBqcoARgIAAANIAAAAQWb/4sLC1MQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  msg_bubble: 0.22,
  mouse_click: 0.084,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'msg_bubble', frame: 12, vol: 0.46 }, // 高赞质疑评论气泡弹出
  { name: 'msg_bubble', frame: 36, vol: 0.48, rate: 1.06 }, // 作者硬核解答回复滑出
  { name: 'mouse_click', frame: 64, vol: 0.54 }, // 点亮「置顶作者回复」红标锁定
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.56, overrides }) => {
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

export default function CommentReplyPin(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const commentPop = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  const replyPop = spring({
    frame: Math.max(0, frame - 36),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  const pinPop = spring({
    frame: Math.max(0, frame - 64),
    fps,
    config: { damping: 13, stiffness: 190 },
  });

  const likeCount = Math.round(
    interpolate(frame, [14, 44], [380, cfg.userLikes], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    }),
  );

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
          background: '#EEF2F7',
          backgroundImage:
            'linear-gradient(rgba(15,23,42,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.045) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 160,
            right: 160,
            fontSize: 54,
            fontWeight: 900,
            color: '#0F172A',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Main comment thread card */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            top: 198,
            width: 1600,
            borderRadius: 28,
            background: '#FFFFFF',
            border: '1.5px solid #DCE3EE',
            boxShadow: '0 24px 60px rgba(15, 23, 42, 0.08)',
            padding: '48px 56px',
            boxSizing: 'border-box',
            opacity: commentPop,
            transform: `translateY(${(1 - commentPop) * 22}px)`,
          }}
        >
          {/* User comment block */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 26 }}>
            <div
              style={{
                width: 82,
                height: 82,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #38BDF8, #2563EB)',
                color: '#FFFFFF',
                fontSize: 34,
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              杰
            </div>

            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <span style={{ fontSize: 30, fontWeight: 900, color: '#0F172A' }}>
                    {cfg.userName}
                  </span>
                  <span
                    style={{
                      padding: '4px 14px',
                      borderRadius: 999,
                      background: '#FEF3C7',
                      color: '#B45309',
                      fontSize: 19,
                      fontWeight: 900,
                    }}
                  >
                    {cfg.userMeta}
                  </span>
                </div>

                <div
                  style={{
                    padding: '6px 18px',
                    borderRadius: 999,
                    background: '#FEF2F2',
                    color: '#EF4444',
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 23,
                    fontWeight: 900,
                  }}
                >
                  ♥ {likeCount}
                </div>
              </div>

              <div
                style={{
                  fontSize: 36,
                  fontWeight: 800,
                  color: '#1E293B',
                  lineHeight: 1.48,
                  marginTop: 16,
                }}
              >
                {cfg.userText}
              </div>
            </div>
          </div>

          {/* Indented Author Pinned Reply */}
          <div
            style={{
              marginTop: 38,
              marginLeft: 108,
              padding: '34px 40px',
              borderRadius: 22,
              background: '#F8FAFC',
              borderLeft: '6px solid #D9481E',
              borderTop: '1.5px solid #E2E8F0',
              borderRight: '1.5px solid #E2E8F0',
              borderBottom: '1.5px solid #E2E8F0',
              opacity: replyPop,
              transform: `translateY(${(1 - replyPop) * 20}px)`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: '50%',
                  background: '#0F172A',
                  color: '#FACC15',
                  fontSize: 22,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                答
              </div>
              <span style={{ fontSize: 28, fontWeight: 900, color: '#0F172A' }}>
                {cfg.authorName}
              </span>
              <span
                style={{
                  padding: '5px 16px',
                  borderRadius: 999,
                  background: '#D9481E',
                  color: '#FFFFFF',
                  fontSize: 19,
                  fontWeight: 900,
                }}
              >
                {cfg.authorBadge}
              </span>
            </div>

            <div
              style={{
                fontSize: 32,
                fontWeight: 700,
                color: '#0F172A',
                lineHeight: 1.5,
                marginTop: 18,
              }}
            >
              {cfg.replyText}
            </div>

            {/* Pinned resource link strip */}
            <div
              style={{
                marginTop: 24,
                padding: '16px 26px',
                borderRadius: 14,
                background: 'rgba(37, 99, 235, 0.08)',
                border: '1.5px solid rgba(37, 99, 235, 0.35)',
                color: '#1D4ED8',
                fontSize: 25,
                fontWeight: 900,
                opacity: pinPop,
                transform: `scale(${0.92 + 0.08 * pinPop})`,
              }}
            >
              {cfg.pinLinkText}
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
