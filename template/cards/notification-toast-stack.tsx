import React from 'react';
import {
  AbsoluteFill,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
};

export type ToastNoticeItem = {
  channel: string;
  title: string;
  detail: string;
  amount: string;
  time: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_TOASTS: ToastNoticeItem[] = [
  {
    channel: '自动履约',
    title: '新订单自动回调完成',
    detail: '买家已收货确认 · 零人工介入',
    amount: '+¥39.00',
    time: '刚刚',
  },
  {
    channel: '自动履约',
    title: '复购老客续费到账',
    detail: '年度升级套餐自动开通',
    amount: '+¥198.00',
    time: '1 分钟前',
  },
  {
    channel: '自动履约',
    title: '长尾词自然搜索成交',
    detail: '脚本 2.1 秒下发数字凭证',
    amount: '+¥59.00',
    time: '3 分钟前',
  },
  {
    channel: '收款汇总',
    title: '今日自动结算突破千单节点',
    detail: '系统运行稳定 · 异常拦截 0 漏单',
    amount: '+¥320.00',
    time: '4 分钟前',
  },
];

export const CONFIG = {
  title: '跑通自动交付后，提醒就是这样一条条弹出来的',
  toasts: DEFAULT_TOASTS,
  accentColor: '#10B981',
  background: '#090D16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function NotificationToastStack(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const toasts = (cfg.toasts.length >= 3 ? cfg.toasts : DEFAULT_TOASTS).slice(0, 4);
  const triggerFrames = [14, 34, 54, 74];

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  // Order newest at top (reverse index push down)
  const slotPitch = 166;
  const baseTop = 215;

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
          background: 'radial-gradient(ellipse 85% 75% at 50% 35%, #162238 0%, #070A12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 200,
            right: 200,
            textAlign: 'center',
            fontSize: 54,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {toasts.map((item, idx) => {
          const trig = triggerFrames[idx] ?? 14 + idx * 20;
          const enter = spring({
            frame: Math.max(0, frame - trig),
            fps,
            config: { damping: 15, stiffness: 185 },
          });

          // How many subsequent toasts have entered to push this one down
          let pushSlots = 0;
          for (let j = idx + 1; j < toasts.length; j++) {
            const nextTrig = triggerFrames[j] ?? 14 + j * 20;
            const np = spring({
              frame: Math.max(0, frame - nextTrig),
              fps,
              config: { damping: 16, stiffness: 170 },
            });
            pushSlots += np;
          }

          const yPos = baseTop + pushSlots * slotPitch;
          const cardScale = (1 - pushSlots * 0.045) * (0.86 + 0.14 * enter);
          const isTopNewest = pushSlots < 0.3;
          const cardOpacity = enter * Math.max(0.45, 1 - pushSlots * 0.16);

          if (frame < trig) return null;

          return (
            <div
              key={`nts-${idx}`}
              style={{
                position: 'absolute',
                left: 340,
                right: 340,
                top: yPos,
                height: 142,
                borderRadius: 24,
                background: isTopNewest
                  ? 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)'
                  : 'rgba(30, 41, 59, 0.86)',
                border: isTopNewest
                  ? `2.5px solid ${cfg.accentColor}`
                  : '1.5px solid rgba(148, 163, 184, 0.2)',
                boxShadow: isTopNewest
                  ? '0 22px 54px rgba(16, 185, 129, 0.28)'
                  : '0 10px 26px rgba(0, 0, 0, 0.35)',
                padding: '0 40px',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 24,
                opacity: cardOpacity,
                transform: `scale(${cardScale}) translateY(${(1 - enter) * -36}px)`,
                zIndex: 10 + idx,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 18,
                    background: isTopNewest
                      ? cfg.accentColor
                      : 'rgba(16, 185, 129, 0.2)',
                    color: isTopNewest ? '#052E16' : '#34D399',
                    fontSize: 32,
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  ¥
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <span style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC' }}>
                      {item.title}
                    </span>
                    <span
                      style={{
                        fontSize: 22,
                        fontWeight: 700,
                        color: '#94A3B8',
                      }}
                    >
                      · {item.time}
                    </span>
                  </div>
                  <div style={{ fontSize: 25, fontWeight: 600, color: '#CBD5E1', marginTop: 6 }}>
                    {item.detail}
                  </div>
                </div>
              </div>

              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 44,
                  fontWeight: 900,
                  color: isTopNewest ? '#FACC15' : '#34D399',
                  fontVariantNumeric: 'tabular-nums',
                  flexShrink: 0,
                }}
              >
                {item.amount}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
