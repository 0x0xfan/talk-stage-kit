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
  durationInFrames: 120,
};

export type DiagonalCampSpec = {
  heading: string;
  value?: string;
  detail?: string;
  imageSrc?: string;
  background?: string;
  textColor?: string;
  accentColor?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

function resolveAssetSrc(src: string): string {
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
  title: '硬拼一次性差价 vs 搭建长周期复购结构',
  left: {
    heading: '普通散户单买差价',
    value: '¥2.4',
    detail: '纯靠比价抢单，一单结束即流失，广告费越来越贵',
    background: '#0F172A',
    textColor: '#F8FAFC',
    accentColor: '#FACC15',
  } as DiagonalCampSpec,
  right: {
    heading: '后端升级复购闭环',
    value: '¥148',
    detail: '前端低价筛精准买家，后端自动化承接长期升级服务',
    background: '#EEF2F7',
    textColor: '#18181B',
    accentColor: '#D9481E',
  } as DiagonalCampSpec,
  slashAngleShift: 8,
  startFrame: 0,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function DiagonalSplitVs(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const splitProgress = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 115 },
  });

  const contentProgress = spring({
    frame: Math.max(0, frame - (cfg.startFrame + 10)),
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  const topX = 50 + cfg.slashAngleShift;
  const botX = 50 - cfg.slashAngleShift;

  const leftBg = cfg.left.background ?? '#0F172A';
  const leftText = cfg.left.textColor ?? '#F8FAFC';
  const leftAccent = cfg.left.accentColor ?? '#FACC15';

  const rightBg = cfg.right.background ?? '#EEF2F7';
  const rightText = cfg.right.textColor ?? '#18181B';
  const rightAccent = cfg.right.accentColor ?? '#D9481E';

  const leftOffset = (1 - splitProgress) * -120;
  const rightOffset = (1 - splitProgress) * 120;

  const renderCamp = (
    camp: DiagonalCampSpec,
    textColor: string,
    accent: string,
    align: 'left' | 'right',
  ) => (
    <div
      style={{
        position: 'absolute',
        top: cfg.title ? 210 : 140,
        bottom: 160,
        left: align === 'left' ? 96 : undefined,
        right: align === 'right' ? 96 : undefined,
        width: 720,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: align === 'left' ? 'flex-start' : 'flex-end',
        textAlign: align,
        gap: 20,
        opacity: contentProgress,
        transform: `translateY(${(1 - contentProgress) * 26}px)`,
      }}
    >
      <div
        style={{
          fontFamily: cfg.fontFamily,
          fontSize: 60,
          fontWeight: 900,
          color: textColor,
          lineHeight: 1.15,
        }}
      >
        {camp.heading}
      </div>

      {camp.value ? (
        <div
          style={{
            fontFamily: cfg.monoFontFamily,
            fontSize: 104,
            fontWeight: 900,
            color: accent,
            lineHeight: 1.05,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {camp.value}
        </div>
      ) : null}

      {camp.detail ? (
        <div
          style={{
            fontFamily: cfg.fontFamily,
            fontSize: 32,
            fontWeight: 600,
            color: textColor,
            opacity: 0.82,
            lineHeight: 1.45,
            maxWidth: 620,
          }}
        >
          {camp.detail}
        </div>
      ) : null}

      {camp.imageSrc ? (
        <div
          style={{
            marginTop: 8,
            width: 580,
            height: 360,
            borderRadius: 20,
            padding: 12,
            boxSizing: 'border-box',
            background:
              align === 'left' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.06)',
            border: `2px solid ${accent}55`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Img
            src={resolveAssetSrc(camp.imageSrc)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
            }}
          />
        </div>
      ) : null}
    </div>
  );

  const lineX1 = (topX / 100) * 1920;
  const lineX2 = (botX / 100) * 1920;
  const lineProgress = interpolate(
    frame,
    [cfg.startFrame + 4, cfg.startFrame + 22],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    },
  );

  return (
    <AbsoluteFill style={{ background: rightBg, overflow: 'hidden' }}>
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
          background: rightBg,
          overflow: 'hidden',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: rightBg,
            clipPath: `polygon(${topX}% 0%, 100% 0%, 100% 100%, ${botX}% 100%)`,
            transform: `translateX(${rightOffset}px)`,
          }}
        >
          {renderCamp(cfg.right, rightText, rightAccent, 'right')}
        </div>

        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: leftBg,
            clipPath: `polygon(0% 0%, ${topX}% 0%, ${botX}% 100%, 0% 100%)`,
            transform: `translateX(${leftOffset}px)`,
          }}
        >
          {renderCamp(cfg.left, leftText, leftAccent, 'left')}
        </div>

        <svg
          width={1920}
          height={1080}
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 15 }}
          aria-hidden="true"
        >
          <line
            x1={lineX1}
            y1={0}
            x2={lineX1 + (lineX2 - lineX1) * lineProgress}
            y2={1080 * lineProgress}
            stroke="#D9481E"
            strokeWidth={10}
            strokeLinecap="round"
          />
        </svg>

        {cfg.title ? (
          <div
            style={{
              position: 'absolute',
              top: 66,
              left: '50%',
              transform: `translate(-50%, ${(1 - splitProgress) * -20}px)`,
              opacity: splitProgress,
              background: '#18181B',
              color: '#F8FAFC',
              padding: '14px 44px',
              borderRadius: 999,
              fontFamily: cfg.fontFamily,
              fontSize: 44,
              fontWeight: 900,
              letterSpacing: '0.03em',
              boxShadow: '0 14px 36px rgba(0, 0, 0, 0.28)',
              border: '2px solid #FACC15',
              zIndex: 25,
              whiteSpace: 'nowrap',
            }}
          >
            {cfg.title}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
}
