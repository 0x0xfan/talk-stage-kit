import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 135,
};

export type EchoTheme = 'darkroom' | 'paper';
export type EchoLayout = 'side' | 'bottom';

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

const makeReceiptMockUri = (): string => {
  const ns = ['http', '://www.w3.org/2000/svg'].join('');
  const svg = `<svg xmlns="${ns}" width="760" height="960" viewBox="0 0 760 960">
    <rect width="760" height="960" fill="#FFFFFF"/>
    <rect width="760" height="104" fill="#18181B"/>
    <text x="48" y="64" font-size="30" font-weight="900" fill="#FACC15" font-family="sans-serif">实测采购结算凭单 · 样本核验</text>
    <text x="48" y="168" font-size="24" font-weight="700" fill="#64748B" font-family="sans-serif">零售前台标价</text>
    <text x="48" y="246" font-size="78" font-weight="900" fill="#18181B" font-family="sans-serif">¥38.00 / 月</text>
    <line x1="48" y1="292" x2="712" y2="292" stroke="#E2E8F0" stroke-width="3"/>
    <text x="48" y="358" font-size="26" font-weight="700" fill="#D9481E" font-family="sans-serif">同源底价直供记录</text>
    <rect x="48" y="388" width="664" height="154" rx="16" fill="#FEF2F2" stroke="#FCA5A5" stroke-width="3"/>
    <text x="82" y="456" font-size="56" font-weight="900" fill="#D9481E" font-family="sans-serif">单日仅 ¥0.08 ～ ¥0.58</text>
    <text x="82" y="510" font-size="26" font-weight="700" fill="#7F1D1D" font-family="sans-serif">累计成交 93.6 万条真实评价 · 自动履约</text>
    <rect x="48" y="580" width="664" height="310" rx="16" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="2"/>
    <text x="82" y="644" font-size="26" font-weight="800" fill="#1E293B" font-family="sans-serif">核验字段 A：商品来源与授权链路已完成截屏备案</text>
    <text x="82" y="704" font-size="26" font-weight="700" fill="#475569" font-family="sans-serif">核验字段 B：单客获客钩子留存转化率 34.2%</text>
    <text x="82" y="764" font-size="26" font-weight="700" fill="#475569" font-family="sans-serif">核验字段 C：长周期升级单毛利空间 44.0%</text>
    <text x="82" y="838" font-size="24" font-weight="800" fill="#15803D" font-family="sans-serif">状态：实测全流程闭环可用</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const DEFAULT_SRC = makeReceiptMockUri();

function resolveMediaSrc(src: string): string {
  if (!src) return DEFAULT_SRC;
  if (
    src.startsWith('data:') ||
    src.startsWith('blob:') ||
    src.startsWith('/') ||
    src.indexOf('://') !== -1
  ) {
    return src;
  }
  return staticFile(src);
}

export const CONFIG = {
  src: '',
  headline: '同源单据一查到底：零售价与源头底价差出几十倍',
  subline: '全流程实测录屏与真实成交凭证对比，结论直给不绕弯',
  layout: 'side' as EchoLayout,
  theme: 'darkroom' as EchoTheme,
  accentColor: '#FACC15',
  fontFamily: SYSTEM_SANS,
  startFrame: 0,

  muted: false,
  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

// 音效设计：克制留白（零主动音效，保留口播与情绪呼吸感）

export default function EchoBlurBed(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);
  const mediaUrl = resolveMediaSrc(cfg.src);

  const isDark = cfg.theme === 'darkroom';
  const tokens = isDark
    ? {
        bg: '#0E1015',
        cardBg: '#F6F5F1',
        cardInnerBg: '#12141A',
        cardBorder: 'rgba(255, 255, 255, 0.14)',
        cardShadow: '0 24px 72px rgba(0, 0, 0, 0.52)',
        ink: '#F5F5F7',
        muted: 'rgba(245, 245, 247, 0.72)',
        accent: cfg.accentColor || '#FACC15',
      }
    : {
        bg: '#F4F2EC',
        cardBg: '#FFFFFF',
        cardInnerBg: '#F7F6F2',
        cardBorder: 'rgba(24, 24, 27, 0.10)',
        cardShadow: '0 20px 60px rgba(24, 24, 27, 0.14)',
        ink: '#18181B',
        muted: '#52525B',
        accent: cfg.accentColor || '#C83E2B',
      };

  const bedScale = interpolate(t, [0, total], [1.24, 1.31], CLAMP);
  const cardEnter = spring({
    frame: Math.max(0, t - Math.round(fps * 0.15)),
    fps,
    config: { damping: 19, stiffness: 135, mass: 0.9 },
  });
  const cardPush = interpolate(t, [Math.round(fps * 0.65), total], [1, 1.032], CLAMP);
  const cardScale = (0.93 + 0.07 * cardEnter) * cardPush;
  const cardY = (1 - cardEnter) * 28;

  const textEnter = spring({
    frame: Math.max(0, t - Math.round(fps * 0.35)),
    fps,
    config: { damping: 20, stiffness: 140, mass: 0.9 },
  });
  const subEnter = spring({
    frame: Math.max(0, t - Math.round(fps * 0.5)),
    fps,
    config: { damping: 20, stiffness: 140, mass: 0.9 },
  });

  const exitFrames = Math.min(12, Math.floor(total * 0.12));
  const exitOpacity = interpolate(t, [total - exitFrames, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  const bedFilter = isDark
    ? 'blur(28px) brightness(0.42) saturate(0.82)'
    : 'blur(34px) brightness(1.06) saturate(0.48)';

  const isSide = cfg.layout === 'side';

  return (
    <div style={{ position: 'relative', width, height, overflow: 'hidden', backgroundColor: tokens.bg }}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 1920,
          height: 1080,
          transformOrigin: 'top left',
          transform: `scale(${scale.toFixed(5)})`,
          overflow: 'hidden',
          fontFamily: cfg.fontFamily || SYSTEM_SANS,
          opacity: exitOpacity,
        }}
      >
        <AbsoluteFill
          style={{
            transform: `scale(${bedScale.toFixed(4)})`,
            transformOrigin: '50% 50%',
            filter: bedFilter,
          }}
        >
          <Img src={mediaUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </AbsoluteFill>

        <AbsoluteFill
          style={{
            background: isDark
              ? 'linear-gradient(120deg, rgba(10,12,18,0.74) 0%, rgba(10,12,18,0.42) 55%, rgba(10,12,18,0.60) 100%)'
              : 'linear-gradient(120deg, rgba(246,244,238,0.88) 0%, rgba(246,244,238,0.70) 55%, rgba(246,244,238,0.80) 100%)',
          }}
        />

        <AbsoluteFill
          style={{
            display: 'flex',
            flexDirection: isSide ? 'row' : 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: isSide ? 84 : 36,
            padding: isSide ? '72px 128px 120px' : '56px 140px 120px',
            boxSizing: 'border-box',
          }}
        >
          {isSide ? (
            <>
              <div style={{ flex: '0 0 640px', display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div
                  style={{
                    width: 64,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: tokens.accent,
                    opacity: clamp01(textEnter),
                    transform: `scaleX(${(0.3 + 0.7 * textEnter).toFixed(3)})`,
                    transformOrigin: 'left center',
                  }}
                />
                <div
                  style={{
                    fontSize: 58,
                    fontWeight: 900,
                    lineHeight: 1.22,
                    letterSpacing: '-0.02em',
                    color: tokens.ink,
                    opacity: clamp01(textEnter),
                    transform: `translateY(${((1 - textEnter) * 22).toFixed(2)}px)`,
                  }}
                >
                  {cfg.headline}
                </div>
                {cfg.subline ? (
                  <div
                    style={{
                      fontSize: 28,
                      fontWeight: 500,
                      lineHeight: 1.55,
                      color: tokens.muted,
                      opacity: clamp01(subEnter),
                      transform: `translateY(${((1 - subEnter) * 18).toFixed(2)}px)`,
                    }}
                  >
                    {cfg.subline}
                  </div>
                ) : null}
              </div>

              <div
                style={{
                  flex: '0 0 auto',
                  height: 780,
                  width: 680,
                  padding: 14,
                  borderRadius: 20,
                  backgroundColor: tokens.cardBg,
                  boxShadow: tokens.cardShadow,
                  border: `1px solid ${tokens.cardBorder}`,
                  boxSizing: 'border-box',
                  opacity: clamp01(cardEnter),
                  transform: `translateY(${cardY.toFixed(2)}px) scale(${cardScale.toFixed(4)})`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    borderRadius: 10,
                    overflow: 'hidden',
                    backgroundColor: tokens.cardInnerBg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Img src={mediaUrl} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </div>
              </div>
            </>
          ) : (
            <>
              <div
                style={{
                  height: 620,
                  width: 1200,
                  padding: 14,
                  borderRadius: 20,
                  backgroundColor: tokens.cardBg,
                  boxShadow: tokens.cardShadow,
                  border: `1px solid ${tokens.cardBorder}`,
                  boxSizing: 'border-box',
                  opacity: clamp01(cardEnter),
                  transform: `translateY(${cardY.toFixed(2)}px) scale(${cardScale.toFixed(4)})`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    borderRadius: 10,
                    overflow: 'hidden',
                    backgroundColor: tokens.cardInnerBg,
                  }}
                >
                  <Img src={mediaUrl} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </div>
              </div>
              <div style={{ maxWidth: 1280, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div
                  style={{
                    fontSize: 50,
                    fontWeight: 900,
                    lineHeight: 1.24,
                    color: tokens.ink,
                    opacity: clamp01(textEnter),
                    transform: `translateY(${((1 - textEnter) * 18).toFixed(2)}px)`,
                  }}
                >
                  {cfg.headline}
                </div>
                {cfg.subline ? (
                  <div
                    style={{
                      fontSize: 26,
                      fontWeight: 500,
                      color: tokens.muted,
                      opacity: clamp01(subEnter),
                    }}
                  >
                    {cfg.subline}
                  </div>
                ) : null}
              </div>
            </>
          )}
        </AbsoluteFill>
      </div>
    </div>
  );
}
