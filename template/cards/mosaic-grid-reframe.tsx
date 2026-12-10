import React from 'react';
import {
  AbsoluteFill,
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

export type MosaicImageItem = {
  src: string;
  caption?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const makeMosaicCellSvg = (
  badge: string,
  title: string,
  metric: string,
  accent: string,
  highlighted: boolean,
): string => {
  const ns = ['http', '://www.w3.org/2000/svg'].join('');
  const svg = `<svg xmlns="${ns}" width="580" height="310" viewBox="0 0 580 310">
    <rect width="580" height="310" fill="${highlighted ? '#172554' : '#0F172A'}"/>
    <rect x="28" y="26" width="132" height="36" rx="18" fill="${accent}"/>
    <text x="94" y="50" text-anchor="middle" font-size="18" font-weight="800" fill="#111827" font-family="sans-serif">${badge}</text>
    <text x="28" y="122" font-size="34" font-weight="900" fill="#F8FAFC" font-family="sans-serif">${title}</text>
    <text x="28" y="216" font-size="70" font-weight="900" fill="${accent}" font-family="sans-serif">${metric}</text>
    <text x="28" y="274" font-size="22" font-weight="600" fill="#94A3B8" font-family="sans-serif">实测后台样本归档 · 已剥离无效噪音</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const DEFAULT_IMAGES: MosaicImageItem[] = [
  {
    src: makeMosaicCellSvg('样本 A', '纯铺货低价流', '2.1%', '#94A3B8', false),
    caption: '泛流量点击高但几乎不转化',
  },
  {
    src: makeMosaicCellSvg('样本 B', '同质图文搬运', '4.8%', '#94A3B8', false),
    caption: '缺少差异化证据难以留人',
  },
  {
    src: makeMosaicCellSvg('关键证据', '前端钩子+后台核销', '34.2%', '#FACC15', true),
    caption: '真正拉开差距的，是这一条高复购核销链路',
  },
  {
    src: makeMosaicCellSvg('样本 D', '无引导自然静默', '6.3%', '#94A3B8', false),
    caption: '没有承接动作白白流失老客',
  },
];

function resolveAssetSrc(src: string): string {
  if (!src) return DEFAULT_IMAGES[0].src;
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
  title: '四组实测横向一字排开，唯一跑通的是这一张',
  images: DEFAULT_IMAGES,
  focusIndex: 2,
  focusStartFrame: 32,
  columns: 2 as 2 | 3,
  accentColor: '#D9481E',
  background: '#0F172A',
  fontFamily: SYSTEM_SANS,
};

export default function MosaicGridReframe(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const safeImages = (cfg.images.length ? cfg.images : DEFAULT_IMAGES).slice(0, 6);
  const count = safeImages.length;
  const cols = cfg.columns ?? (count <= 4 ? 2 : 3);
  const rows = Math.ceil(count / cols);
  const targetIdx = Math.max(0, Math.min(count - 1, cfg.focusIndex));

  const gridW = cols === 2 ? 1240 : 1500;
  const gridH = rows === 2 ? 660 : 520;
  const gap = 28;
  const cellW = (gridW - gap * (cols - 1)) / cols;
  const cellH = (gridH - gap * (rows - 1)) / rows;

  const targetCol = targetIdx % cols;
  const targetRow = Math.floor(targetIdx / cols);
  const targetCenterX = targetCol * (cellW + gap) + cellW / 2 - gridW / 2;
  const targetCenterY = targetRow * (cellH + gap) + cellH / 2 - gridH / 2;

  const targetScale = Math.min(1080 / cellW, 600 / cellH);

  const reframeProgress = spring({
    frame: Math.max(0, frame - cfg.focusStartFrame),
    fps,
    config: { damping: 18, stiffness: 95, mass: 1.05 },
  });

  const cameraScale = interpolate(reframeProgress, [0, 1], [1, targetScale]);
  const cameraTx = -targetCenterX * reframeProgress;
  const cameraTy = -targetCenterY * reframeProgress;

  const captionProgress = spring({
    frame: Math.max(0, frame - (cfg.focusStartFrame + 16)),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const focusedCaption = safeImages[targetIdx].caption;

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
              top: 68,
              left: 120,
              right: 120,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 52,
              fontWeight: 900,
              color: '#F8FAFC',
              letterSpacing: '0.02em',
              zIndex: 30,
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
            paddingTop: cfg.title ? 48 : 0,
            paddingBottom: focusedCaption ? 96 : 56,
            perspective: '1600px',
          }}
        >
          <div
            style={{
              width: gridW,
              height: gridH,
              position: 'relative',
              transformStyle: 'preserve-3d',
              transform: `scale(${cameraScale}) translate3d(${cameraTx}px, ${cameraTy}px, 0px)`,
              transformOrigin: 'center center',
            }}
          >
            {safeImages.map((item, idx) => {
              const c = idx % cols;
              const r = Math.floor(idx / cols);
              const left = c * (cellW + gap);
              const top = r * (cellH + gap);
              const isTarget = idx === targetIdx;

              const staggerEnter = spring({
                frame: Math.max(0, frame - idx * 3),
                fps,
                config: { damping: 16, stiffness: 160 },
              });

              const otherFade = isTarget
                ? 1
                : interpolate(reframeProgress, [0, 0.75, 1], [1, 0.14, 0.06]);
              const otherRecedeZ = isTarget ? 0 : -220 * reframeProgress;

              return (
                <div
                  key={`mosaic-cell-${idx}`}
                  style={{
                    position: 'absolute',
                    left,
                    top,
                    width: cellW,
                    height: cellH,
                    borderRadius: 18,
                    padding: 12,
                    boxSizing: 'border-box',
                    background: '#1E293B',
                    border: isTarget
                      ? `${Math.max(1.5, 3 / cameraScale)}px solid ${cfg.accentColor}`
                      : '1.5px solid rgba(255, 255, 255, 0.14)',
                    boxShadow: isTarget
                      ? `0 24px 64px rgba(0, 0, 0, 0.48), 0 0 ${Math.round(
                          32 * reframeProgress,
                        )}px ${cfg.accentColor}55`
                      : '0 12px 28px rgba(0, 0, 0, 0.28)',
                    opacity: staggerEnter * otherFade,
                    transform: `translate3d(0px, ${(1 - staggerEnter) * 26}px, ${otherRecedeZ}px)`,
                    filter: isTarget
                      ? 'none'
                      : `grayscale(${Math.round(reframeProgress * 90)}%)`,
                    zIndex: isTarget ? 10 : 1,
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: 10,
                      overflow: 'hidden',
                      background: '#0F172A',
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

        {focusedCaption ? (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              bottom: 136,
              transform: `translate(-50%, ${(1 - captionProgress) * 22}px)`,
              opacity: captionProgress,
              background: 'rgba(15, 23, 42, 0.92)',
              border: `2px solid ${cfg.accentColor}`,
              color: '#F8FAFC',
              padding: '14px 36px',
              borderRadius: 999,
              fontFamily: cfg.fontFamily,
              fontSize: 32,
              fontWeight: 700,
              maxWidth: 1320,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              zIndex: 35,
            }}
          >
            {focusedCaption}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
}
