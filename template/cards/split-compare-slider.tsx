import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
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

export type EvidenceTheme = 'darkroom' | 'paper';

export type SplitCompareSide = {
  src?: string;
  label: string;
  value?: string;
  detail?: string;
  tint?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

const makePortraitCompareUri = (
  bg: string,
  badge: string,
  title: string,
  price: string,
  note: string,
  accent: string,
): string => {
  const ns = ['http', '://www.w3.org/2000/svg'].join('');
  const svg = `<svg xmlns="${ns}" width="460" height="720" viewBox="0 0 460 720">
    <rect width="460" height="720" fill="${bg}"/>
    <rect x="32" y="34" width="160" height="40" rx="20" fill="${accent}"/>
    <text x="112" y="60" text-anchor="middle" font-size="20" font-weight="800" fill="#111827" font-family="sans-serif">${badge}</text>
    <text x="34" y="140" font-size="34" font-weight="900" fill="#F8FAFC" font-family="sans-serif">${title}</text>
    <text x="34" y="246" font-size="74" font-weight="900" fill="${accent}" font-family="sans-serif">${price}</text>
    <rect x="34" y="300" width="392" height="190" rx="18" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.12)"/>
    <text x="56" y="356" font-size="24" font-weight="700" fill="#E2E8F0" font-family="sans-serif">${note}</text>
    <text x="56" y="408" font-size="22" font-weight="600" fill="#94A3B8" font-family="sans-serif">实拍竖屏单据核验 · 完整留存</text>
    <rect x="34" y="530" width="392" height="130" rx="18" fill="rgba(255,255,255,0.04)"/>
    <text x="56" y="602" font-size="22" font-weight="700" fill="${accent}" font-family="sans-serif">同源服务自动履约对照样本</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

function resolveMediaSrc(src: string): string {
  if (!src) return '';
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
  left: {
    src: makePortraitCompareUri(
      '#241417',
      '零售前台',
      '官方包月挂牌价',
      '¥38.0',
      '单月买断面向散客公开零售',
      '#FB7185',
    ),
    label: '前台零售标价',
    value: '¥38.0 / 月',
    detail: '面向散户的官方包月挂牌价，单笔看似便宜实则几十倍溢价',
    tint: '#201517',
  } as SplitCompareSide,
  right: {
    src: makePortraitCompareUri(
      '#10241A',
      '源头后台',
      '渠道单日结算价',
      '¥0.58',
      '全自动接口直采叠加 44% 净毛利',
      '#FACC15',
    ),
    label: '同源真实底价',
    value: '¥0.58 / 天',
    detail: '全自动接口直采单日成本，复购毛利净留存高达 44%',
    tint: '#14201A',
  } as SplitCompareSide,
  headline: '同一套服务左右一拉对比，立刻看懂高价差怎么来的',
  theme: 'darkroom' as EvidenceTheme,
  accentColor: '#FACC15',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
  startFrame: 0,
};

export default function SplitCompareSlider(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);

  const isDark = cfg.theme === 'darkroom';
  const tokens = isDark
    ? {
        bgGradient:
          'radial-gradient(ellipse 84% 72% at 50% 42%, #1C202B 0%, #090B10 82%)',
        cardInnerBg: '#12141A',
        cardBorder: 'rgba(255, 255, 255, 0.14)',
        cardShadow: '0 24px 72px rgba(0, 0, 0, 0.52)',
        ink: '#F5F5F7',
        muted: 'rgba(245, 245, 247, 0.72)',
        accent: cfg.accentColor || '#FACC15',
        pillBg: 'rgba(12, 14, 20, 0.88)',
        pillText: '#F8FAFC',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 86% 76% at 50% 38%, #FAF9F4 0%, #E9E5DB 84%)',
        cardInnerBg: '#FFFFFF',
        cardBorder: 'rgba(24, 24, 27, 0.12)',
        cardShadow: '0 22px 60px rgba(24, 24, 27, 0.14)',
        ink: '#18181B',
        muted: '#52525B',
        accent: cfg.accentColor || '#C83E2B',
        pillBg: 'rgba(24, 24, 27, 0.88)',
        pillText: '#FFFFFF',
      };

  const u = clamp01(t / total);
  const seg = (a: number, b: number, from: number, to: number) => {
    const k = Easing.inOut(Easing.cubic)(clamp01((u - a) / Math.max(1e-4, b - a)));
    return from + (to - from) * k;
  };

  let p = 100;
  if (u < 0.08) {
    p = 100;
  } else if (u < 0.24) {
    p = seg(0.08, 0.24, 100, 50);
  } else if (u < 0.4) {
    p = 50;
  } else if (u < 0.47) {
    p = seg(0.4, 0.47, 50, 40);
  } else if (u < 0.54) {
    p = seg(0.47, 0.54, 40, 50);
  } else if (u < 0.68) {
    p = seg(0.54, 0.68, 50, 12);
  } else if (u < 0.8) {
    p = 12;
  } else if (u < 0.9) {
    p = seg(0.8, 0.9, 12, 50);
  } else {
    p = 50;
  }

  const pushScale = interpolate(t, [0, total], [1, 1.032], CLAMP);
  const exitDur = Math.min(12, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  const renderPaneContent = (side: SplitCompareSide, isRight: boolean) => {
    const defaultTint = isRight
      ? isDark
        ? '#14201A'
        : '#EEF6F1'
      : isDark
        ? '#201517'
        : '#F7EFEF';
    const bg = side.tint ?? defaultTint;

    if (side.src) {
      const resolvedSrc = resolveMediaSrc(side.src);
      return (
        <div
          style={{
            width: '100%',
            height: '100%',
            backgroundColor: bg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <Img
            src={resolvedSrc}
            style={{
              position: 'absolute',
              inset: -28,
              width: 'calc(100% + 56px)',
              height: 'calc(100% + 56px)',
              objectFit: 'cover',
              filter: isDark
                ? 'blur(28px) saturate(1.15) brightness(0.42)'
                : 'blur(26px) saturate(1.05) brightness(0.92)',
              opacity: isDark ? 0.92 : 0.34,
              transform: `scale(${(pushScale * 1.08).toFixed(4)})`,
            }}
          />
          <Img
            src={resolvedSrc}
            style={{
              position: 'relative',
              zIndex: 2,
              maxWidth: '92%',
              maxHeight: '92%',
              width: 'auto',
              height: '100%',
              objectFit: 'contain',
              borderRadius: 14,
              boxShadow: '0 20px 56px rgba(0,0,0,0.42)',
              transform: `scale(${pushScale.toFixed(4)})`,
            }}
          />
          {side.value ? (
            <div
              style={{
                position: 'absolute',
                zIndex: 3,
                top: '50%',
                ...(isRight ? { right: 44 } : { left: 44 }),
                transform: 'translateY(-50%)',
                padding: '14px 28px',
                borderRadius: 14,
                backgroundColor: tokens.pillBg,
                color: isRight ? tokens.accent : tokens.pillText,
                fontFamily: cfg.monoFontFamily,
                fontSize: 44,
                fontWeight: 800,
                boxShadow: '0 12px 32px rgba(0,0,0,0.34)',
              }}
            >
              {side.value}
            </div>
          ) : null}
        </div>
      );
    }

    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: bg,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 20,
          padding: 64,
          boxSizing: 'border-box',
          transform: `scale(${pushScale.toFixed(4)})`,
        }}
      >
        <div
          style={{
            fontSize: 32,
            fontWeight: 700,
            color: tokens.muted,
          }}
        >
          {side.label}
        </div>
        {side.value ? (
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 124,
              fontWeight: 900,
              letterSpacing: '-0.03em',
              color: isRight ? tokens.accent : tokens.ink,
              lineHeight: 1.05,
            }}
          >
            {side.value}
          </div>
        ) : null}
        {side.detail ? (
          <div
            style={{
              fontSize: 30,
              fontWeight: 500,
              color: tokens.muted,
              textAlign: 'center',
              maxWidth: 760,
            }}
          >
            {side.detail}
          </div>
        ) : null}
      </div>
    );
  };

  const showLeftLabel = p >= 34;
  const showRightLabel = 100 - p >= 34;

  return (
    <AbsoluteFill style={{ background: tokens.bgGradient, overflow: 'hidden' }}>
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
          overflow: 'hidden',
        }}
      >
        {cfg.headline ? (
          <div
            style={{
              position: 'absolute',
              top: 42,
              left: 120,
              right: 120,
              textAlign: 'center',
              fontSize: 44,
              fontWeight: 800,
              color: tokens.ink,
            }}
          >
            {cfg.headline}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            left: 140,
            right: 140,
            top: cfg.headline ? 124 : 74,
            bottom: 152,
            borderRadius: 22,
            overflow: 'hidden',
            border: `1.5px solid ${tokens.cardBorder}`,
            boxShadow: tokens.cardShadow,
            backgroundColor: tokens.cardInnerBg,
          }}
        >
          <AbsoluteFill style={{ zIndex: 1, isolation: 'isolate' }}>
            {renderPaneContent(cfg.right, true)}
          </AbsoluteFill>
          <AbsoluteFill
            style={{
              zIndex: 2,
              isolation: 'isolate',
              clipPath: `inset(0 ${(100 - p).toFixed(3)}% 0 0)`,
            }}
          >
            {renderPaneContent(cfg.left, false)}
          </AbsoluteFill>

          <div
            style={{
              position: 'absolute',
              zIndex: 3,
              top: 0,
              bottom: 0,
              left: `${p.toFixed(3)}%`,
              width: 4,
              marginLeft: -2,
              backgroundColor: '#FFFFFF',
              boxShadow: `0 0 18px ${tokens.accent}, 0 0 36px rgba(255,255,255,0.65)`,
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                width: 58,
                height: 58,
                marginLeft: -29,
                marginTop: -29,
                borderRadius: '50%',
                backgroundColor: '#FFFFFF',
                border: `2.5px solid ${tokens.accent}`,
                boxShadow: `0 6px 24px rgba(0,0,0,0.42), 0 0 20px ${tokens.accent}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg
                width={28}
                height={28}
                viewBox="0 0 28 28"
                fill="none"
                stroke="#18181B"
                strokeWidth={2.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M11 8 L5 14 L11 20" />
                <path d="M17 8 L23 14 L17 20" />
              </svg>
            </div>
          </div>

          <div
            style={{
              position: 'absolute',
              zIndex: 4,
              top: 28,
              left: 28,
              padding: '8px 20px',
              borderRadius: 999,
              backgroundColor: tokens.pillBg,
              color: tokens.pillText,
              fontSize: 24,
              fontWeight: 700,
              opacity: showLeftLabel ? 1 : 0,
            }}
          >
            {cfg.left.label}
          </div>
          <div
            style={{
              position: 'absolute',
              zIndex: 4,
              top: 28,
              right: 28,
              padding: '8px 20px',
              borderRadius: 999,
              backgroundColor: tokens.pillBg,
              color: tokens.accent,
              fontSize: 24,
              fontWeight: 700,
              opacity: showRightLabel ? 1 : 0,
            }}
          >
            {cfg.right.label}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
