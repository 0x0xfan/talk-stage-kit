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
  durationInFrames: 135,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_SERIF =
  '"Noto Serif SC", "Songti SC", "SimSun", Georgia, serif';

export const CONFIG = {
  bookHeader: '商业运行底层笔记',
  leftChapter: '第 01 页 · 表层假象',
  leftTitle: '拼流量、打价格战，订单越多反而越累',
  leftBody: '单笔利润薄如纸，一遇退货或同行砸价，整月辛苦直接清零。',
  rightChapter: '第 02 页 · 破局关键',
  rightTitle: '卖「省事结果」，而不是卖低价本身',
  rightHighlight: '客户从来不是为了便宜下单，而是为了少踩坑、快拿到确定答案。',
  rightFoot: '边际成本越接近零，复利滚得越快',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  serifFamily: SYSTEM_SERIF,

  muted: false,
  sfxVolume: 0.56,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  paper_rustle: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAALAAAHcgAtLS0tLS0tLS1CQkJCQkJCQkJXV1dXV1dXV1dsbGxsbGxsbGyBgYGBgYGBgYGWlpaWlpaWlparq6urq6urq6vAwMDAwMDAwMDV1dXV1dXV1dXq6urq6urq6ur///////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAQNAAAAAAAAB3KaWPC3AAAAAAD/+zDEAAAHFKc8lBGACQqKsbcMYAIAAJQA//GMfP67/6J+7n0/6/HP9w7wDc/d3P/cOBvAMDFu7noBizwAREAHfHAMw9//4f4f+Y+GPgf///26/3eQSRWKBWQAd+/bfJ4AEumkNIAO2iJC/Bt5iEAuvfuTXCzRNo/Q9r3KjHhgmOOGnKYmgLGtP/MNZ6fgQoTVAId3ZEQ+5WCZmeD/+zLEBYAIXH9v3MGAERsQa7TWDLLgslEtldMZHxmSr3WhglHIRS5GFGZaBVW2RmWkWqqt1pcYMgdFw2VDTjaiM7a7q3URSHTwlJ44DC6WyOJIkACDmwdQvaCIYVr6DuehoTxzWmqgvqOSB8YUya9U6jvcOogWeU5PoS9WzuLE2iLiekH8YtK7tu0rUJy8BrZ3CCh6DNiWZ0dpGgSc//syxASACEBFZ+AwYYEchq08B5gZNBQkEsqPlYhVP39OHVzhpTehzzLwQVwwVPCGMjUkB0u8kTY/fkjQYdS+xPW5RkIQsA3iYLlRxH3rD8u2aJh7bGyuNk4JmaTcdL1NFxgCsUkWEpil84mo45ZNokkfi7G3E29/poUC9p6CgoLPeK6517f/3/NLb6n/xqL/6/xX38VVCYdnVlVZJP/7MsQDgAhMUXX0wYAxDxXtMxKAAGiQJkpmYtNUgnpHkS4sLXrUQwSVwMWaFJuHcwSHDCKYpQ1MK0gJboTCSQoaLqvnmomDIXNC5UDVR/xdokUiAAAJALywiggH/r1SNsiyCyANE2cF4f5XuKChxT1453sVymv4RPxpoq0+36fvcz1U7f/9fZZI1/PygEUBoV2fQMYqW8QAEA67uPD/+zDEBAAIiOdkuHKAAQyW6xcEYABEkxSquwpHh3sdBEC9xdIDAELkrR0IKKKAwClDte886AIKw8geSjbE9xstBoh/OS8hNzEFQ8NhKKf5oDL31oAgApTmhHUolw4p+gnHLbqeSqmis9KZgglrtsbTiDR6ZBtl5RzW/tGoy23W/+v+/gpV0gJo8RaJU0cDNR4UmPnzVQP62QAQH/7/+zLEA4AIcJFLfJQAAQwJrbwEmG+IVogEeRuFdisKliMkPVAhEcafcQSU9KIlDItIaa647R9Zhuafvpkaih1jnExaHhuWdUjI3WXpi5hy9jqACIh2VFWNtIkBcVEiaoMkqR0SfaGkVGW55mHMvuBLOrkvCg/92qox0iW29nIHezT/1H85YrbtF3ZVWfScm5f767//tQJHCgDRRxEw//syxAQACBDDQIAYY8EVCqjwAKRJULONJAw+RPVh7j7UfKwEKQpsKpF0triGNskZVQqtjkevaqyrcMnI0SV13jiKnh9hAAxiKZJbr9TwJNokXAAwGqNNJwGXGyVpVXE2G0B+KSRslEQfBxGYt8amgnQhg0tBP6KX+oXMt/+7jVXdGufguq6jxhLkm5InbGrDihSdAkm6laAZMfXFhP/7MsQFAAd8fUVgGGPA84vnrASIqAAFgpmudzD8w4svh8ZYxFiAOxz0iPL+pQGQ4TMmfS7WKwZHpvOiEUCQCCSGMWKhluwYAJHrZQElCDacQ+KRKKThZl5rR3S2wP1KzoOszmEhBakiARC4aTIN3LPOEKqlsYHVBowZLeEkAkBjxE1upQEk7btiKQfSz6rA3LmlETC7TSN+GizNpRv/+zDEDIIHPG09gKRJAOGN5zAAjIHbY6EdUeMKMQgVOwzi4MPFlQAOVi9CQVCHpHlgURORKtMllzmYHKqOwh3Cq7OxF/VVNqqt9yjHQYDMaKIATceDJu3v/QXxrJs3KXN1a8KWrv9Fv7X+SV2/dpUABJsCUDpstR5znq6SoX/9r+LcIiEiqroMQwghhE3rkvk9DixZjJpECBwPvYn/+zLEFoAHoJkvNCGAAbgYpzcW8ABQHMDitoADDTDxMguTJO/pADRkickl11zaKQAAAA5/zcgWrNcA+HgPAsPB9pDV7mnk9GhNbmwKxmhMTGzMDEUg3xhlvRa0dKeQ85DngmqSwyHkqvXJbSwwVbLLhnlbJ6W2/fyVrC/r81xak9KU9KN1YLC+fBxYZlHgSfhrugTylCgICZ/KFAbJ//syxAUDx2i1BhwkAAAAADSAAAAEFV2b9a+RUFICpxIqsNairSpIqbTFVDMzMzUzM3xezX7CwtRQsLHWoqKhUFQV/4NAy5VMQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==',
  pen_scribble: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  paper_rustle: 0.251,
  pen_scribble: 0.26,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 26, vol: 0.56 }, // 精装书右页沿书脊 3D 翻向左侧
  { name: 'pen_scribble', frame: 72, vol: 0.48 }, // 新对开页商业法则划出荧光重点条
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

export default function BookPageTurnReveal(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const bookEnter = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const turnP = interpolate(frame, [24, 68], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const hlP = interpolate(frame, [72, 98], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const angle = -turnP * 180;
  const pastMid = turnP > 0.5;
  const sheetOpacity = interpolate(turnP, [0.82, 1], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ background: '#1A130E', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 45%, #32241B 0%, #160F0B 100%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Hardcover Leather Shell */}
        <div
          style={{
            position: 'relative',
            width: 1540,
            height: 820,
            padding: 24,
            background: '#4A2511',
            borderRadius: 24,
            boxShadow: '0 40px 90px rgba(0, 0, 0, 0.72)',
            border: '3px solid #6D3B1F',
            display: 'flex',
            transform: `translateY(${(1 - bookEnter) * 60}px) scale(${0.92 + bookEnter * 0.08})`,
            opacity: bookEnter,
            boxSizing: 'border-box',
          }}
        >
          {/* Left Page */}
          <div
            style={{
              flex: 1,
              background: 'linear-gradient(90deg, #F5EFE2 86%, #E5DCCB 100%)',
              borderRadius: '12px 0 0 12px',
              padding: '64px 72px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              borderRight: '2px solid #C8BEA9',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  color: '#9A3412',
                  letterSpacing: '0.08em',
                  marginBottom: 24,
                }}
              >
                {cfg.leftChapter}
              </div>
              <div
                style={{
                  fontFamily: cfg.serifFamily,
                  fontSize: 44,
                  fontWeight: 900,
                  color: '#1C1917',
                  lineHeight: 1.35,
                  marginBottom: 32,
                }}
              >
                {cfg.leftTitle}
              </div>
              <div style={{ fontSize: 30, lineHeight: 1.7, color: '#57534E', fontWeight: 600 }}>
                {cfg.leftBody}
              </div>
            </div>

            <div
              style={{
                borderTop: '2px solid #D6CFC2',
                paddingTop: 22,
                fontSize: 22,
                fontWeight: 700,
                color: '#78716C',
              }}
            >
              {cfg.bookHeader} · 左页铺垫
            </div>
          </div>

          {/* Right Underlay Page (New Truth) */}
          <div
            style={{
              flex: 1,
              background: 'linear-gradient(90deg, #E8E0D0 0%, #FBF8F0 14%)',
              borderRadius: '0 12px 12px 0',
              padding: '64px 72px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              position: 'relative',
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-block',
                  padding: '6px 18px',
                  borderRadius: 6,
                  background: '#DC2626',
                  color: '#FFFFFF',
                  fontSize: 22,
                  fontWeight: 900,
                  marginBottom: 26,
                }}
              >
                {cfg.rightChapter}
              </div>
              <div
                style={{
                  fontFamily: cfg.serifFamily,
                  fontSize: 48,
                  fontWeight: 900,
                  color: '#0F172A',
                  lineHeight: 1.3,
                  marginBottom: 34,
                }}
              >
                {cfg.rightTitle}
              </div>

              <div style={{ position: 'relative', padding: '18px 22px', borderRadius: 10 }}>
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: `${hlP * 100}%`,
                    background: 'rgba(253, 224, 71, 0.72)',
                    borderRadius: 10,
                  }}
                />
                <div
                  style={{
                    position: 'relative',
                    fontSize: 32,
                    fontWeight: 800,
                    color: '#1E293B',
                    lineHeight: 1.55,
                  }}
                >
                  {cfg.rightHighlight}
                </div>
              </div>
            </div>

            <div
              style={{
                borderLeft: '6px solid #D97706',
                paddingLeft: 20,
                fontSize: 26,
                fontWeight: 800,
                color: '#92400E',
                opacity: hlP,
              }}
            >
              {cfg.rightFoot}
            </div>
          </div>

          {/* 3D Turning Leaf on Right Side */}
          {turnP < 0.99 && (
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: 24,
                width: 746,
                height: 772,
                transformOrigin: 'left center',
                transform: `perspective(2200px) rotateY(${angle}deg)`,
                background: pastMid
                  ? 'linear-gradient(90deg, #EFE8D8 0%, #E2D9C6 100%)'
                  : 'linear-gradient(90deg, #E5DCCB 0%, #F8F3E8 18%)',
                borderRadius: pastMid ? '12px 0 0 12px' : '0 12px 12px 0',
                boxShadow: pastMid
                  ? '14px 0 36px rgba(0,0,0,0.22)'
                  : '-14px 0 36px rgba(0,0,0,0.28)',
                opacity: sheetOpacity,
                padding: '64px 72px',
                boxSizing: 'border-box',
                pointerEvents: 'none',
                zIndex: 6,
              }}
            >
              {!pastMid && (
                <div
                  style={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#9A3412', marginBottom: 18 }}>
                    翻开下一页
                  </div>
                  <div
                    style={{
                      fontFamily: cfg.serifFamily,
                      fontSize: 52,
                      fontWeight: 900,
                      color: '#292524',
                    }}
                  >
                    揭晓核心规律 →
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
