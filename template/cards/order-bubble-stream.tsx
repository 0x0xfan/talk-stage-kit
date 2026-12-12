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
};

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
    </AbsoluteFill>
  );
}
