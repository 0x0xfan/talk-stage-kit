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

export type ChatBubbleMsg = {
  side: 'buyer' | 'bot';
  text: string;
  tag?: string;
};

export type OrderCardEv = {
  step: string;
  title: string;
  detail: string;
  amount: string;
  accent: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_MSGS: ChatBubbleMsg[] = [
  { side: 'buyer', text: '在吗？标准年卡现在拍下多久能用？' },
  {
    side: 'bot',
    tag: 'AI 自动秒回',
    text: '24 小时全自动发货！拍下 3 秒直发兑换凭证，直接点下面链接即可 👇',
  },
  { side: 'buyer', text: '收到！已经付好了，秒到账真快 👍' },
];

const DEFAULT_ORDERS: OrderCardEv[] = [
  {
    step: '14:22:01',
    title: '买家拍下并完成实付',
    detail: '订单号 #88241 · 旗舰数字年卡',
    amount: '+¥168.00',
    accent: '#38BDF8',
  },
  {
    step: '14:22:02',
    title: 'API 自动校验并下发凭证',
    detail: '直充接口响应 0.8s · 扣成本 ¥38.00',
    amount: '已自动发货',
    accent: '#FBBF24',
  },
  {
    step: '14:22:04',
    title: '买家核销确认 · 净利落袋',
    detail: '零人工客服介入 · 自动记账归档',
    amount: '纯赚 ¥130.00',
    accent: '#10B981',
  },
];

export const CONFIG = {
  title: '顾客刚发一句咨询，后台 3 秒把单自动成交了',
  messages: DEFAULT_MSGS,
  orders: DEFAULT_ORDERS,
  footerStat: '全程 0 人工打字 · 耗时 3.0 秒',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.58,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  msg_bubble: 'data:audio/mpeg;base64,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',
  toast_notify: 'data:audio/mpeg;base64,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',
  coin_cash: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  msg_bubble: 0.22,
  toast_notify: 0.24,
  coin_cash: 0.48,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'msg_bubble', frame: 14, vol: 0.48, rate: 0.96 }, // 顾客发起私聊咨询气泡弹出
  { name: 'msg_bubble', frame: 36, vol: 0.5, rate: 1.04 }, // 自动秒回并抛出拍单链接
  { name: 'toast_notify', frame: 58, vol: 0.46 }, // 自动发码凭证送达
  { name: 'coin_cash', frame: 82, vol: 0.62 }, // 入账收款三连流达成
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.58, overrides }) => {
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

export default function OrderBubbleStream(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const panelPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const bridgeDraw = interpolate(frame, [38, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const stampPop = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 13, stiffness: 190 },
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
            'radial-gradient(ellipse 85% 75% at 50% 45%, #162238 0%, #0B1120 78%)',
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

        {/* Left panel: Chat dialogue */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 204,
            width: 790,
            height: 756,
            borderRadius: 26,
            background: '#111827',
            border: '1.5px solid rgba(148,163,184,0.22)',
            boxShadow: '0 22px 54px rgba(0,0,0,0.48)',
            overflow: 'hidden',
            opacity: panelPop,
            transform: `translateY(${(1 - panelPop) * 20}px)`,
          }}
        >
          <div
            style={{
              height: 78,
              background: '#1E293B',
              borderBottom: '1px solid rgba(148,163,184,0.16)',
              padding: '0 32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: '50%',
                  background: '#10B981',
                  boxShadow: '0 0 10px #10B981',
                }}
              />
              <span style={{ fontSize: 27, fontWeight: 900, color: '#F8FAFC' }}>
                买家私聊窗口
              </span>
            </div>
            <span
              style={{
                padding: '5px 14px',
                borderRadius: 999,
                background: 'rgba(16,185,129,0.16)',
                color: '#34D399',
                fontSize: 19,
                fontWeight: 800,
              }}
            >
              自动托管中
            </span>
          </div>

          <div
            style={{
              padding: '34px 32px',
              display: 'flex',
              flexDirection: 'column',
              gap: 28,
            }}
          >
            {cfg.messages.map((m, mi) => {
              const mp = spring({
                frame: Math.max(0, frame - (14 + mi * 22)),
                fps,
                config: { damping: 14, stiffness: 175 },
              });
              const isBot = m.side === 'bot';
              return (
                <div
                  key={`cm-${mi}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isBot ? 'flex-end' : 'flex-start',
                    opacity: mp,
                    transform: `translateY(${(1 - mp) * 18}px)`,
                  }}
                >
                  {m.tag && (
                    <span
                      style={{
                        fontSize: 17,
                        fontWeight: 900,
                        color: '#34D399',
                        marginBottom: 8,
                      }}
                    >
                      ⚡ {m.tag}
                    </span>
                  )}
                  <div
                    style={{
                      maxWidth: '84%',
                      padding: '22px 26px',
                      borderRadius: isBot ? '22px 6px 22px 22px' : '6px 22px 22px 22px',
                      background: isBot ? '#059669' : '#1F2937',
                      border: isBot
                        ? '1px solid #34D399'
                        : '1px solid rgba(148,163,184,0.2)',
                      color: '#F8FAFC',
                      fontSize: 25,
                      fontWeight: 700,
                      lineHeight: 1.45,
                      boxShadow: '0 8px 20px rgba(0,0,0,0.25)',
                    }}
                  >
                    {m.text}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Center trigger beam */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <line
            x1={900}
            y1={560}
            x2={900 + 120 * bridgeDraw}
            y2={560}
            stroke="#34D399"
            strokeWidth={6}
            strokeDasharray="10 8"
          />
          {bridgeDraw > 0.8 && (
            <polygon points="1024,560 1002,546 1002,574" fill="#34D399" opacity={bridgeDraw} />
          )}
        </svg>

        {/* Right panel: Order stream */}
        <div
          style={{
            position: 'absolute',
            left: 1020,
            top: 204,
            width: 790,
            height: 756,
            borderRadius: 26,
            background: '#0F172A',
            border: '1.5px solid rgba(52,211,153,0.32)',
            boxShadow: '0 22px 54px rgba(0,0,0,0.48)',
            padding: '30px 32px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: panelPop,
            transform: `translateY(${(1 - panelPop) * 20}px)`,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 28, fontWeight: 900, color: '#F8FAFC' }}>
              实时成交订单气泡流
            </span>
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 20,
                fontWeight: 800,
                color: '#38BDF8',
              }}
            >
              LIVE STREAM
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {cfg.orders.map((ord, oi) => {
              const op = spring({
                frame: Math.max(0, frame - (42 + oi * 14)),
                fps,
                config: { damping: 14, stiffness: 180 },
              });
              const isLast = oi === cfg.orders.length - 1;
              return (
                <div
                  key={`ord-${oi}`}
                  style={{
                    borderRadius: 20,
                    background: isLast
                      ? 'linear-gradient(135deg, rgba(16,185,129,0.22) 0%, rgba(30,41,59,0.92) 75%)'
                      : 'rgba(30, 41, 59, 0.85)',
                    border: `2px solid ${ord.accent}66`,
                    padding: '22px 26px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    opacity: op,
                    transform: `translateX(${(1 - op) * 26}px)`,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: cfg.monoFontFamily,
                        fontSize: 18,
                        fontWeight: 800,
                        color: ord.accent,
                      }}
                    >
                      {ord.step}
                    </div>
                    <div
                      style={{
                        fontSize: 27,
                        fontWeight: 900,
                        color: '#F8FAFC',
                        marginTop: 4,
                      }}
                    >
                      {ord.title}
                    </div>
                    <div
                      style={{
                        fontSize: 20,
                        fontWeight: 600,
                        color: '#94A3B8',
                        marginTop: 4,
                      }}
                    >
                      {ord.detail}
                    </div>
                  </div>
                  <div
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: isLast ? 30 : 25,
                      fontWeight: 900,
                      color: ord.accent,
                      flexShrink: 0,
                    }}
                  >
                    {ord.amount}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom verdict strip */}
          <div
            style={{
              height: 70,
              borderRadius: 16,
              background: '#059669',
              color: '#FFFFFF',
              fontSize: 26,
              fontWeight: 900,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 10px 28px rgba(5,150,105,0.4)',
              opacity: stampPop,
              transform: `scale(${0.86 + 0.14 * stampPop})`,
            }}
          >
            ✓ {cfg.footerStat}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
