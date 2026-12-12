import React, { useMemo } from 'react';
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

  muted: false,
  sfxVolume: 0.56,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  msg_bubble: 'data:audio/mpeg;base64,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',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  msg_bubble: 0.22,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'msg_bubble', frame: 18, vol: 0.48, rate: 0.94 }, // 对方第 1 条气泡消息弹出
  { name: 'msg_bubble', frame: 52, vol: 0.5, rate: 1.06 }, // 我方回复气泡弹出
  { name: 'msg_bubble', frame: 86, vol: 0.5, rate: 0.96 }, // 对方追问气泡弹出
  { name: 'check_ok', frame: 112, vol: 0.54 }, // 最终成交确认气泡弹出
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
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
