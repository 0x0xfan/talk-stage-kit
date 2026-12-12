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

export type TrackingNode = {
  elapsed: string;
  title: string;
  desc: string;
  badge?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_NODES: TrackingNode[] = [
  {
    elapsed: '0.0s',
    title: '买家付款成功 · 触发订单回调',
    desc: '系统瞬间接收规格与充值账号信息',
  },
  {
    elapsed: '0.4s',
    title: '智能风控校验通过',
    desc: '自动排查异常黑名单与重复拍单',
  },
  {
    elapsed: '1.2s',
    title: '源头直连通道发码回执',
    desc: 'API 自动下发官方兑换凭证并回传单号',
  },
  {
    elapsed: '1.8s',
    title: '自动标记发货 · 净利入账归档',
    desc: '全程零人工客服介入，自动完成台账登记',
    badge: '✓ 已履约完结',
  },
];

export const CONFIG = {
  eyebrow: 'REAL-TIME FULFILLMENT',
  title: '一笔订单从付款到交付，一共只要 1.8 秒',
  subtitle: '没有漫长等待，也不用半夜爬起来手动发卡密，全链路按毫秒自动闭环。',
  orderId: 'NO.2026-89041',
  amount: '实付 ¥168.00',
  nodes: DEFAULT_NODES,
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function LogisticsTrackingTimeline(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const leftPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const cardPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const lineProg = interpolate(frame, [16, 74], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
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
          background: '#EEF2F7',
          backgroundImage:
            'linear-gradient(rgba(15,23,42,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.045) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Left editorial verdict */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 250,
            width: 650,
            opacity: leftPop,
            transform: `translateY(${(1 - leftPop) * 20}px)`,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '8px 20px',
              borderRadius: 999,
              background: 'rgba(5, 150, 105, 0.12)',
              color: '#047857',
              fontFamily: cfg.monoFontFamily,
              fontSize: 20,
              fontWeight: 900,
              marginBottom: 22,
            }}
          >
            实时履约轨迹追踪
          </div>

          <div
            style={{
              fontSize: 64,
              fontWeight: 900,
              color: '#0F172A',
              lineHeight: 1.18,
              letterSpacing: '-0.02em',
            }}
          >
            {cfg.title}
          </div>

          <div
            style={{
              fontSize: 28,
              fontWeight: 600,
              color: '#475569',
              lineHeight: 1.55,
              marginTop: 28,
            }}
          >
            {cfg.subtitle}
          </div>

          <div
            style={{
              marginTop: 46,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 18,
              padding: '18px 30px',
              borderRadius: 18,
              background: '#0F172A',
              color: '#F8FAFC',
              boxShadow: '0 14px 32px rgba(15,23,42,0.18)',
            }}
          >
            <span style={{ fontSize: 24, fontWeight: 700, color: '#94A3B8' }}>
              平均端到端耗时
            </span>
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 42,
                fontWeight: 900,
                color: '#34D399',
              }}
            >
              1.8 秒
            </span>
          </div>
        </div>

        {/* Right tracking detail card */}
        <div
          style={{
            position: 'absolute',
            left: 840,
            top: 108,
            width: 970,
            height: 864,
            borderRadius: 28,
            background: '#FFFFFF',
            border: '1.5px solid #DCE3EE',
            boxShadow: '0 24px 60px rgba(15, 23, 42, 0.08)',
            overflow: 'hidden',
            opacity: cardPop,
            transform: `translateX(${(1 - cardPop) * 24}px)`,
          }}
        >
          {/* Card top summary header */}
          <div
            style={{
              height: 112,
              background: '#0F172A',
              padding: '0 42px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 20,
                  fontWeight: 700,
                  color: '#94A3B8',
                }}
              >
                订单追踪号 · {cfg.orderId}
              </div>
              <div
                style={{
                  fontSize: 30,
                  fontWeight: 900,
                  color: '#F8FAFC',
                  marginTop: 4,
                }}
              >
                标准数字年卡 · 自动直充
              </div>
            </div>
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 34,
                fontWeight: 900,
                color: '#34D399',
              }}
            >
              {cfg.amount}
            </div>
          </div>

          {/* Timeline body */}
          <div style={{ position: 'relative', padding: '48px 48px 40px' }}>
            {/* Base track line */}
            <div
              style={{
                position: 'absolute',
                left: 196,
                top: 76,
                width: 5,
                height: 516,
                background: '#E2E8F0',
                borderRadius: 3,
              }}
            />
            {/* Active green line */}
            <div
              style={{
                position: 'absolute',
                left: 196,
                top: 76,
                width: 5,
                height: 516 * lineProg,
                background: 'linear-gradient(180deg, #38BDF8 0%, #10B981 100%)',
                borderRadius: 3,
              }}
            />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 58 }}>
              {cfg.nodes.map((nd, ni) => {
                const np = spring({
                  frame: Math.max(0, frame - (16 + ni * 16)),
                  fps,
                  config: { damping: 14, stiffness: 180 },
                });
                const isLast = ni === cfg.nodes.length - 1;
                const dotColor = isLast ? '#10B981' : '#2563EB';

                return (
                  <div
                    key={`tn-${ni}`}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 34,
                      opacity: np,
                      transform: `translateY(${(1 - np) * 14}px)`,
                    }}
                  >
                    <div
                      style={{
                        width: 112,
                        textAlign: 'right',
                        fontFamily: cfg.monoFontFamily,
                        fontSize: 25,
                        fontWeight: 900,
                        color: isLast ? '#059669' : '#475569',
                        paddingTop: 6,
                        flexShrink: 0,
                      }}
                    >
                      +{nd.elapsed}
                    </div>

                    <div
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: '50%',
                        background: isLast ? '#10B981' : '#FFFFFF',
                        border: `5px solid ${dotColor}`,
                        boxShadow: isLast
                          ? '0 0 0 8px rgba(16,185,129,0.18)'
                          : '0 4px 12px rgba(37,99,235,0.18)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 20,
                        fontWeight: 900,
                        color: isLast ? '#FFFFFF' : '#2563EB',
                        flexShrink: 0,
                        zIndex: 2,
                      }}
                    >
                      {isLast ? '✓' : ''}
                    </div>

                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <span
                          style={{
                            fontSize: 30,
                            fontWeight: 900,
                            color: isLast ? '#047857' : '#0F172A',
                          }}
                        >
                          {nd.title}
                        </span>
                        {nd.badge && (
                          <span
                            style={{
                              padding: '4px 14px',
                              borderRadius: 999,
                              background: '#059669',
                              color: '#FFFFFF',
                              fontSize: 18,
                              fontWeight: 900,
                            }}
                          >
                            {nd.badge}
                          </span>
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: 22,
                          fontWeight: 600,
                          color: '#64748B',
                          marginTop: 8,
                        }}
                      >
                        {nd.desc}
                      </div>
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
