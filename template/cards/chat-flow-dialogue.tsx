import React, { useMemo } from 'react';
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
  durationInFrames: 150,
};

export type TactileTheme = 'paper' | 'darkroom';
export type ChatPlatform = 'wechat' | 'c2c';

export type ChatMessageItem = {
  from: 'them' | 'me';
  text: string;
  atFrame?: number;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const DEFAULT_MESSAGES: ChatMessageItem[] = [
  { from: 'them', text: '你们这张月卡怎么比官网便宜这么多？' },
  { from: 'me', text: '源头渠道直采，扫码直充到你本人账号。' },
  { from: 'them', text: '会中途失效或者被找回吗？' },
  { from: 'me', text: '支持官方后台实时核验订单，先充后确认。' },
];

export const CONFIG = {
  contactName: '直采老客户 · 小陈',
  messages: DEFAULT_MESSAGES,
  platform: 'wechat' as ChatPlatform,
  headline: '成交前最后一问，决定转化率高出三倍',
  theme: 'paper' as TactileTheme,
  accentColor: '#C83E2B',
  fontFamily: SYSTEM_SANS,
  startFrame: 0,
};

export default function ChatFlowDialogue(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);

  const isDark = cfg.theme === 'darkroom';
  const palette = isDark
    ? {
        bgGradient:
          'radial-gradient(ellipse 82% 70% at 50% 42%, #1C202A 0%, #0A0C10 80%)',
        surfaceBorder: 'rgba(255, 255, 255, 0.12)',
        ink: '#F5F5F7',
        accent: cfg.accentColor || '#FACC15',
        shadow: '0 26px 70px rgba(0, 0, 0, 0.52)',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 85% 75% at 50% 38%, #FAF9F4 0%, #E9E5DB 84%)',
        surfaceBorder: 'rgba(24, 24, 27, 0.10)',
        ink: '#18181B',
        accent: cfg.accentColor || '#C83E2B',
        shadow: '0 22px 60px rgba(24, 24, 27, 0.14)',
      };

  const safeMsgs = (cfg.messages.length ? cfg.messages : DEFAULT_MESSAGES).slice(0, 6);
  const count = Math.max(1, safeMsgs.length);
  const typingDur = Math.round(fps * 0.55);
  const lead = Math.round(fps * 0.25);
  const usable = Math.max(1, total - lead - Math.round(fps * 0.6));
  const stepFrames = usable / count;

  const schedule = useMemo(
    () =>
      safeMsgs.map((msg, i) => ({
        ...msg,
        appearAt:
          msg.atFrame ??
          Math.round(lead + i * stepFrames + (msg.from === 'them' ? typingDur : 0)),
      })),
    [safeMsgs, lead, stepFrames, typingDur],
  );

  const isTypingNow = schedule.some(
    (m) => m.from === 'them' && t >= m.appearAt - typingDur && t < m.appearAt,
  );

  const chatBg =
    cfg.platform === 'c2c'
      ? isDark
        ? '#141519'
        : '#F6F7F9'
      : isDark
        ? '#111214'
        : '#EDEDED';
  const headerBg = isDark ? '#1A1C21' : '#F7F7F7';
  const theirBubbleBg = isDark ? '#262932' : '#FFFFFF';
  const theirBubbleText = isDark ? '#F4F4F5' : '#18181B';
  const myBubbleBg = cfg.platform === 'c2c' ? '#FFE60F' : '#95EC69';
  const myBubbleText = '#111827';

  const frameEnter = spring({
    frame: t,
    fps,
    config: { damping: 20, stiffness: 150, mass: 0.9 },
  });

  const exitDur = Math.min(12, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  return (
    <AbsoluteFill style={{ background: palette.bgGradient, overflow: 'hidden' }}>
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
          fontFamily: cfg.fontFamily,
          opacity: exitOpacity,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 92,
          padding: '64px 128px 154px',
          boxSizing: 'border-box',
        }}
      >
        {cfg.headline ? (
          <div
            style={{
              flex: '0 0 540px',
              display: 'flex',
              flexDirection: 'column',
              gap: 22,
              opacity: frameEnter,
              transform: `translateY(${((1 - frameEnter) * 20).toFixed(2)}px)`,
            }}
          >
            <div
              style={{
                width: 52,
                height: 5,
                borderRadius: 3,
                backgroundColor: palette.accent,
              }}
            />
            <div
              style={{
                fontSize: 54,
                fontWeight: 800,
                lineHeight: 1.24,
                color: palette.ink,
                letterSpacing: '-0.02em',
              }}
            >
              {cfg.headline}
            </div>
          </div>
        ) : null}

        <div
          style={{
            width: cfg.headline ? 760 : 880,
            height: 780,
            borderRadius: 28,
            backgroundColor: chatBg,
            border: `1.5px solid ${palette.surfaceBorder}`,
            boxShadow: palette.shadow,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            opacity: frameEnter,
            transform: `translateY(${((1 - frameEnter) * 24).toFixed(2)}px) scale(${(
              0.95 +
              0.05 * frameEnter
            ).toFixed(4)})`,
          }}
        >
          <div
            style={{
              height: 82,
              backgroundColor: headerBg,
              borderBottom: `1px solid ${palette.surfaceBorder}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 28px',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                fontSize: 28,
                fontWeight: 700,
                color: isDark ? '#F4F4F5' : '#18181B',
              }}
            >
              {isTypingNow ? '对方正在输入...' : cfg.contactName}
            </div>
          </div>

          <div
            style={{
              flex: 1,
              padding: '32px 34px',
              display: 'flex',
              flexDirection: 'column',
              gap: 22,
              overflow: 'hidden',
            }}
          >
            {schedule.map((msg, i) => {
              if (t < msg.appearAt) return null;
              const pop = spring({
                frame: t - msg.appearAt,
                fps,
                config: { damping: 16, stiffness: 210, mass: 0.78 },
              });
              const isMe = msg.from === 'me';

              return (
                <div
                  key={`${i}-${msg.text}`}
                  style={{
                    display: 'flex',
                    justifyContent: isMe ? 'flex-end' : 'flex-start',
                    opacity: pop,
                    transform: `translateY(${((1 - pop) * 18).toFixed(2)}px) scale(${(
                      0.9 +
                      0.1 * pop
                    ).toFixed(4)})`,
                    transformOrigin: isMe ? 'right bottom' : 'left bottom',
                  }}
                >
                  <div
                    style={{
                      maxWidth: '78%',
                      padding: '18px 24px',
                      borderRadius: isMe ? '20px 6px 20px 20px' : '6px 20px 20px 20px',
                      backgroundColor: isMe ? myBubbleBg : theirBubbleBg,
                      color: isMe ? myBubbleText : theirBubbleText,
                      fontSize: 30,
                      fontWeight: 600,
                      lineHeight: 1.45,
                      boxShadow: '0 4px 14px rgba(0, 0, 0, 0.08)',
                    }}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}

            {isTypingNow ? (
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <div
                  style={{
                    padding: '18px 26px',
                    borderRadius: '6px 20px 20px 20px',
                    backgroundColor: theirBubbleBg,
                    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  {[0, 1, 2].map((dot) => {
                    const phase = (t * 0.28 + dot * 1.1) % (Math.PI * 2);
                    const bounce = Math.max(0, Math.sin(phase));
                    return (
                      <div
                        key={dot}
                        style={{
                          width: 11,
                          height: 11,
                          borderRadius: '50%',
                          backgroundColor: isDark ? '#A1A1AA' : '#71717A',
                          opacity: 0.45 + 0.55 * bounce,
                          transform: `translateY(${(-bounce * 7).toFixed(2)}px)`,
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
