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
};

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
    </AbsoluteFill>
  );
}
