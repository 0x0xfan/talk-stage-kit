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

export type PricingTier = {
  name: string;
  desc: string;
  price: string;
  origPrice?: string;
  unit: string;
  badge?: string;
  recommended?: boolean;
  features: string[];
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_TIERS: PricingTier[] = [
  {
    name: '单次体验档',
    desc: '用来衬托中档很划算',
    price: '¥39',
    unit: '/ 次',
    features: ['仅限单次基础履约', '无批量自动化额度', '无历史数据留存'],
  },
  {
    name: '高复利年卡档',
    desc: '80% 客户最终都会选这档',
    price: '¥168',
    origPrice: '¥299',
    unit: '/ 年',
    badge: '锚点主推 · 转化最高',
    recommended: true,
    features: ['全年 24h 自动发码', '专属异常兜底赔付', '送 3 套高转化模板'],
  },
  {
    name: '高价尊享档',
    desc: '拉高价格心理天花板',
    price: '¥880',
    unit: '/ 年',
    features: ['包含全部年卡权益', '1v1 定制化接口对接', '独立高并发专属通道'],
  },
];

export const CONFIG = {
  title: '为什么聪明商家都会设这三档报价？',
  tiers: DEFAULT_TIERS,
  background: '#F4F6FA',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function PricingTierAnchor(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const tiers = (cfg.tiers.length >= 3 ? cfg.tiers : DEFAULT_TIERS).slice(0, 3);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const focusPhase = interpolate(frame, [46, 68], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 52),
    fps,
    config: { damping: 13, stiffness: 195 },
  });

  const strikeDraw = interpolate(frame, [56, 72], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const cardW = 500;
  const gap = 56;
  const startX = (1920 - (cardW * 3 + gap * 2)) / 2;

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
          background: '#F4F6FA',
          backgroundImage:
            'radial-gradient(rgba(15,23,42,0.06) 1.5px, transparent 1.5px)',
          backgroundSize: '36px 36px',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 74,
            left: 120,
            right: 120,
            textAlign: 'center',
            fontSize: 58,
            fontWeight: 900,
            color: '#0F172A',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {tiers.map((tier, idx) => {
          const isRec = Boolean(tier.recommended);
          const pop = spring({
            frame: Math.max(0, frame - (11 + idx * 8)),
            fps,
            config: { damping: 15, stiffness: 165 },
          });
          const dim = isRec ? 1 : 1 - focusPhase * 0.24;
          const lift = isRec ? focusPhase * -22 : 0;
          const sc = (0.9 + 0.1 * pop) * (isRec ? 1 + focusPhase * 0.045 : 1);
          const left = startX + idx * (cardW + gap);

          return (
            <div
              key={`tier-${idx}`}
              style={{
                position: 'absolute',
                left,
                top: 254,
                width: cardW,
                height: 706,
                borderRadius: 28,
                background: isRec
                  ? 'linear-gradient(165deg, #0F172A 0%, #1E293B 100%)'
                  : '#FFFFFF',
                border: isRec
                  ? `3px solid rgba(217, 72, 30, ${0.4 + focusPhase * 0.6})`
                  : '1.5px solid #DCE3EE',
                boxShadow: isRec
                  ? `0 28px 64px rgba(217, 72, 30, ${0.14 + focusPhase * 0.2})`
                  : '0 14px 36px rgba(15, 23, 42, 0.06)',
                padding: '44px 40px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: pop * dim,
                transform: `translateY(${(1 - pop) * 28 + lift}px) scale(${sc})`,
              }}
            >
              {isRec && tier.badge && (
                <div
                  style={{
                    position: 'absolute',
                    top: -22,
                    left: '50%',
                    transform: `translateX(-50%) scale(${badgePop})`,
                    opacity: badgePop,
                    background: '#D9481E',
                    color: '#FFFFFF',
                    fontSize: 21,
                    fontWeight: 900,
                    padding: '7px 24px',
                    borderRadius: 999,
                    whiteSpace: 'nowrap',
                    boxShadow: '0 8px 22px rgba(217,72,30,0.35)',
                  }}
                >
                  {tier.badge}
                </div>
              )}

              <div>
                <div
                  style={{
                    fontSize: 34,
                    fontWeight: 900,
                    color: isRec ? '#F8FAFC' : '#0F172A',
                  }}
                >
                  {tier.name}
                </div>
                <div
                  style={{
                    fontSize: 22,
                    fontWeight: 600,
                    color: isRec ? '#94A3B8' : '#64748B',
                    marginTop: 8,
                  }}
                >
                  {tier.desc}
                </div>

                <div
                  style={{
                    marginTop: 34,
                    paddingBottom: 28,
                    borderBottom: isRec
                      ? '1.5px solid rgba(148,163,184,0.22)'
                      : '1.5px solid #E2E8F0',
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: 14,
                  }}
                >
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: isRec ? 82 : 70,
                      fontWeight: 900,
                      color: isRec ? '#FBBF24' : '#0F172A',
                      lineHeight: 1,
                    }}
                  >
                    {tier.price}
                  </span>
                  <span
                    style={{
                      fontSize: 24,
                      fontWeight: 700,
                      color: isRec ? '#CBD5E1' : '#64748B',
                    }}
                  >
                    {tier.unit}
                  </span>

                  {tier.origPrice && (
                    <span
                      style={{
                        position: 'relative',
                        fontFamily: cfg.monoFontFamily,
                        fontSize: 30,
                        fontWeight: 800,
                        color: '#94A3B8',
                        marginLeft: 8,
                      }}
                    >
                      {tier.origPrice}
                      <span
                        style={{
                          position: 'absolute',
                          left: -4,
                          top: '50%',
                          height: 4,
                          width: `${strikeDraw * 108}%`,
                          background: '#EF4444',
                          transform: 'rotate(-8deg)',
                          borderRadius: 2,
                        }}
                      />
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
                {tier.features.map((feat, fi) => (
                  <div
                    key={`f-${fi}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      fontSize: 25,
                      fontWeight: 700,
                      color: isRec ? '#E2E8F0' : '#334155',
                    }}
                  >
                    <span
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: '50%',
                        background: isRec
                          ? 'rgba(52, 211, 153, 0.2)'
                          : 'rgba(15, 23, 42, 0.08)',
                        color: isRec ? '#34D399' : '#475569',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 18,
                        fontWeight: 900,
                        flexShrink: 0,
                      }}
                    >
                      ✓
                    </span>
                    <span>{feat}</span>
                  </div>
                ))}
              </div>

              <div
                style={{
                  height: 68,
                  borderRadius: 16,
                  background: isRec ? '#D9481E' : '#F1F5F9',
                  color: isRec ? '#FFFFFF' : '#475569',
                  fontSize: 24,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {isRec ? '主力收割成交档' : idx === 0 ? '低价引流垫脚石' : '高价锚定参照物'}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
