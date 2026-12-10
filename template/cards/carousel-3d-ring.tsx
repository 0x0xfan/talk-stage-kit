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

export type Carousel3DItem = {
  src: string;
  caption?: string;
  conclusion?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const makeSlideSvg = (
  bg: string,
  tag: string,
  title: string,
  metric: string,
  accent: string,
): string => {
  const ns = ['http', '://www.w3.org/2000/svg'].join('');
  const svg = `<svg xmlns="${ns}" width="520" height="520" viewBox="0 0 520 520">
    <rect width="520" height="520" fill="${bg}"/>
    <rect x="34" y="34" width="150" height="42" rx="21" fill="${accent}"/>
    <text x="109" y="62" text-anchor="middle" font-size="22" font-weight="800" fill="#FFFFFF" font-family="sans-serif">${tag}</text>
    <text x="36" y="156" font-size="38" font-weight="900" fill="#0F172A" font-family="sans-serif">${title}</text>
    <text x="36" y="288" font-size="88" font-weight="900" fill="${accent}" font-family="sans-serif">${metric}</text>
    <rect x="36" y="348" width="448" height="128" rx="16" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2"/>
    <text x="60" y="402" font-size="24" font-weight="700" fill="#334155" font-family="sans-serif">实测履约面板 · 核心转化节点</text>
    <text x="60" y="446" font-size="22" font-weight="500" fill="#64748B" font-family="sans-serif">已核验真实后台结算流水</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const DEFAULT_ITEMS: Carousel3DItem[] = [
  {
    src: makeSlideSvg('#F8FAFC', '节点 01', '前端引流商品', '¥0.58', '#64748B'),
    caption: '极低门槛先吸引精准询单',
  },
  {
    src: makeSlideSvg('#FEFCE8', '节点 02', '首单试用转化', '34.2%', '#D97706'),
    caption: '体验闭环打消首单顾虑',
  },
  {
    src: makeSlideSvg('#EFF6FF', '节点 03', '周期复购续费', '68.0%', '#2563EB'),
    caption: '老客留存撑起稳定底盘',
  },
  {
    src: makeSlideSvg('#FEF2F2', '节点 04', '高毛利升级单', '44.0%', '#D9481E'),
    caption: '第四步高毛利升级才是真正利润池',
  },
];

function resolveAssetSrc(src: string): string {
  if (!src) return DEFAULT_ITEMS[0].src;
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

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export const CONFIG = {
  title: '四步拆穿完整闭环，真正赚钱的是最后一张牌',
  items: DEFAULT_ITEMS,
  focusIndex: 3,
  spinStartFrame: 8,
  spinDurationFrames: 52,
  radius: 520,
  cardWidth: 520,
  cardHeight: 520,
  accentColor: '#D9481E',
  background: '#EEF2F7',
  fontFamily: SYSTEM_SANS,
};

export default function Carousel3DRing(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const safeItems = (cfg.items.length ? cfg.items : DEFAULT_ITEMS).slice(0, 5);
  const count = safeItems.length;
  const targetIdx = Math.max(0, Math.min(count - 1, cfg.focusIndex ?? count - 1));
  const angleStep = 360 / count;
  const totalAngle = targetIdx === 0 ? 360 : targetIdx * angleStep;

  const stageEnter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  const spinRaw = interpolate(
    frame,
    [cfg.spinStartFrame, cfg.spinStartFrame + cfg.spinDurationFrames],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.22, 0.88, 0.24, 1),
    },
  );

  const settleStart = cfg.spinStartFrame + Math.max(10, cfg.spinDurationFrames - 10);
  const settleSpring = spring({
    frame: Math.max(0, frame - settleStart),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const baseRotation = spinRaw * totalAngle;
  const currentRotation =
    frame >= settleStart
      ? baseRotation + (totalAngle - baseRotation) * settleSpring
      : baseRotation;

  const lockProgress = spring({
    frame: Math.max(0, frame - (cfg.spinStartFrame + cfg.spinDurationFrames - 6)),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const focusedItem = safeItems[targetIdx];
  const conclusionText = focusedItem.conclusion ?? focusedItem.caption;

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
          background: cfg.background,
          overflow: 'hidden',
          fontFamily: cfg.fontFamily,
        }}
      >
        {cfg.title ? (
          <div
            style={{
              position: 'absolute',
              top: 76,
              left: 120,
              right: 120,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 54,
              fontWeight: 900,
              color: '#18181B',
              letterSpacing: '0.02em',
              lineHeight: 1.15,
              opacity: stageEnter,
              transform: `translateY(${(1 - stageEnter) * 20}px)`,
              zIndex: 20,
            }}
          >
            {cfg.title}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: cfg.title ? 40 : 0,
            paddingBottom: conclusionText ? 110 : 60,
            perspective: '1700px',
            perspectiveOrigin: '50% 48%',
          }}
        >
          <div
            style={{
              width: cfg.cardWidth,
              height: cfg.cardHeight,
              position: 'relative',
              transformStyle: 'preserve-3d',
              transform: `translateY(${(1 - stageEnter) * 32}px) rotateX(${interpolate(
                lockProgress,
                [0, 1],
                [-7, -2],
              )}deg) rotateY(${-currentRotation}deg)`,
            }}
          >
            {safeItems.map((item, idx) => {
              const itemAngle = idx * angleStep;
              const rawDiff = (((itemAngle - currentRotation) % 360) + 540) % 360 - 180;
              const absDiff = Math.abs(rawDiff);
              const depthRatio = clamp01(absDiff / 180);
              const isTarget = idx === targetIdx;
              const focusScale = isTarget
                ? 1 + 0.1 * lockProgress
                : interpolate(depthRatio, [0, 0.5, 1], [1.0, 0.9, 0.82]);
              const cardOpacity = isTarget
                ? 1
                : interpolate(depthRatio, [0, 0.45, 1], [0.95, 0.45, 0.18]) *
                  interpolate(lockProgress, [0, 1], [1, 0.55]);

              return (
                <div
                  key={`carousel-card-${idx}`}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    transform: `rotateY(${itemAngle}deg) translateZ(${cfg.radius}px) scale(${focusScale})`,
                    opacity: cardOpacity,
                    background: '#FFFFFF',
                    borderRadius: 24,
                    padding: 18,
                    boxSizing: 'border-box',
                    border: isTarget
                      ? `${2 + Math.round(lockProgress * 2)}px solid ${cfg.accentColor}`
                      : '1.5px solid rgba(15, 23, 42, 0.12)',
                    boxShadow: isTarget
                      ? `0 28px 64px rgba(15, 23, 42, 0.22), 0 0 0 ${Math.round(
                          lockProgress * 6,
                        )}px ${cfg.accentColor}22`
                      : '0 14px 36px rgba(15, 23, 42, 0.10)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    backfaceVisibility: 'visible',
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: 14,
                      overflow: 'hidden',
                      background: '#F8FAFC',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Img
                      src={resolveAssetSrc(item.src)}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {conclusionText ? (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              bottom: 138,
              transform: `translate(-50%, ${(1 - lockProgress) * 24}px) scale(${
                0.94 + lockProgress * 0.06
              })`,
              opacity: lockProgress,
              background: '#18181B',
              color: '#F8FAFC',
              padding: '16px 38px',
              borderRadius: 999,
              fontFamily: cfg.fontFamily,
              fontSize: 32,
              fontWeight: 700,
              letterSpacing: '0.02em',
              boxShadow: '0 16px 40px rgba(15, 23, 42, 0.24)',
              borderLeft: `6px solid ${cfg.accentColor}`,
              maxWidth: 1360,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              zIndex: 25,
            }}
          >
            {conclusionText}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
}
