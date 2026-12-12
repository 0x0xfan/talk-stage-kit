import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  staticFile,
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

  muted: false,
  sfxVolume: 0.58,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  scan_laser: 'data:audio/mpeg;base64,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',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  scan_laser: 0.52,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'scan_laser', frame: 14, vol: 0.44 }, // 发光拉帘滑轨启动向右清扫对比
  { name: 'check_ok', frame: 102, vol: 0.54 }, // 同框价差对比定格落位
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
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
