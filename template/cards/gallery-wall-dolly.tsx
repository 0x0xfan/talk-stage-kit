import React, { useMemo } from 'react';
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
  durationInFrames: 180,
};

export type GalleryWallItem = {
  src: string;
  caption?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

const makeSampleShot = (title: string, price: string, note: string, tone: string): string => {
  const ns = ['http', '://www.w3.org/2000/svg'].join('');
  const svg = `<svg xmlns="${ns}" width="520" height="620" viewBox="0 0 520 620">
    <rect width="520" height="620" fill="#FFFFFF"/>
    <rect width="520" height="84" fill="${tone}"/>
    <text x="34" y="54" font-size="26" font-weight="900" fill="#FFFFFF" font-family="sans-serif">${title}</text>
    <text x="34" y="162" font-size="68" font-weight="900" fill="${tone}" font-family="sans-serif">${price}</text>
    <text x="34" y="218" font-size="24" font-weight="700" fill="#475569" font-family="sans-serif">${note}</text>
    <rect x="34" y="256" width="452" height="126" rx="12" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="2"/>
    <text x="56" y="308" font-size="22" font-weight="700" fill="#1E293B" font-family="sans-serif">实测交付记录：24 小时自动核销</text>
    <text x="56" y="352" font-size="20" font-weight="600" fill="#64748B" font-family="sans-serif">已核验真实后台账单截图存证</text>
    <rect x="34" y="410" width="452" height="156" rx="12" fill="#FFFBEB" stroke="#FDE68A" stroke-width="2"/>
    <text x="56" y="468" font-size="24" font-weight="800" fill="#B45309" font-family="sans-serif">核心差异点</text>
    <text x="56" y="516" font-size="22" font-weight="600" fill="#78350F" font-family="sans-serif">前端低价拉权重 · 后端长单吃利润</text>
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
  headline: '连续四家样本店横向巡检：价格带层层抬升',
  items: [
    { src: makeSampleShot('样本 A · 共享试用', '¥0.08', '单链 6.5 万人想要', '#2563EB'), caption: '低价引流入口' },
    { src: makeSampleShot('样本 B · 个人直充', '¥0.58', '直充自己账号到账', '#D9481E'), caption: '日常高复购款' },
    { src: makeSampleShot('样本 C · 季卡主力', '¥27.20', '利润率开始显著拉开', '#0F766E'), caption: '中端毛利主力' },
    { src: makeSampleShot('样本 D · 年卡收割', '¥76.60', '一单顶几十单日卡', '#7C3AED'), caption: '后端高毛利核心' },
  ] as GalleryWallItem[],
  theme: 'darkroom' as 'darkroom' | 'paper',
  wallAngleDeg: -11,
  accentColor: '#FACC15',
  fontFamily: SYSTEM_SANS,
  startFrame: 0,

  muted: false,
  sfxVolume: 0.6,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  curtain_whoosh: 'data:audio/mpeg;base64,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',
  shutter_snap: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAHAAAE/wBDQ0NDQ0NDQ0NDQ0NDQ2NjY2NjY2NjY2NjY2NjgoKCgoKCgoKCgoKCgoKhoaGhoaGhoaGhoaGhoaHBwcHBwcHBwcHBwcHBweDg4ODg4ODg4ODg4ODg//////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAUiAAAAAAAABP8H/jHQAAAAAAD/+zDEAAAHNDtV9DMAAROOr28MkAAIU0MAAAAAAAg+vzRHf0CACUghHgwhB4ACAiD7yk+UGggcxIsH1OBA4XD5c/yfKejg4GC4Pjgff/9W2rSLAAAAIgAG/Hku5MOJwUjBImDrrA1FazECTWRWy064Qs7HILotTnuTUl07juKC7hYOBQToPqamZTJrTcygdz22js7ViXVVQyIgimn/+zLEBAAImJGF/PQAEQ2W73gUjDosFpwHKaD40VKXxKxbKqEyutt7wFofse4y78i+b41NKm4tD//2utrWZiP+lcaaiQgxTept9XrWE9TvV25FYZFQhARAaaAxKcRRGwqbBAozCjesGCr4dFdco2XJoSMXvKn/r+zkChf8ahXAWe/nJS2jfhAYFXNT2nRN31PxFaOOyaqetlYSAAAA//syxAOACESPceSYcIEGEe48Jgh4QIwrtJUBxCEjUAqZWKdYo8bQypGC4+xv1DBaECaeWQZH/zAac9zkP+10BoFxdRS2oUZxvDR5zz1n/ZWHbDMZCIAEJl8aCiqNJBHU4WpdrUxl8vusHu6limhBShhJwtiqY1pnHTqb5Sl/yA2ofrYUWm18ja8OENchV0OtZL0MtWJTEAAKRPxaQ//7MsQFgAiot2nAMGHBFQls/AYMOFo/Cw5tG4QUilaJ0S9I+CtE6GxgLMphBSlDwuSF5wylIwaWf/cGLK7F+fG1L+gzgVkG6hRQdI6P+6TC+mKVAIQimk8K4hhITncLiw7gJKYlGRV9+GrA2As12UcoKjCTAiRdBs9Dg4i4UaCQLTJoSLM1iyFPQdraHZWm3dtdQ+BVAOiplSMi22n/+zDEBAAITI9p4CRj4QgP6jAGGGgoEmuBQAhQRkgiB4RW4hwmb+qNJ/UYU10UCDGuVQGh9zEXjqF9P+6OKWmgLrGVEHE7TslQorKbF/0SYH9kIAARTJadGBa/TGyYpxF4tAHelxuHbPVrS1iEZSim1HONZ8yap2danlVJULCUBI8jrOLkkJKhoSiEDNZ7tmptCgL/qyCKbITUvCH/+zLEBQAIXLlHgDBjwPwR5ZQUiXCNTLiEmE91gtGxyesdWB76YCRuJ1AspSJmDCUNj4KGKNrrG/2MKIJZ8Zouxl/qDV2KPsWBVrUj/ywGgA/EKENZtDEKgZeAoGVCbytXY0mhQ4siCoZQ5H2hxgz0McBbwwpytc0tRJ564aEriIlDYayzpZ4m3iJx2CtgAAAYVEaZkhGAQS6lrynb//syxAgDxsBw+sCYL0AAADSAAAAEddtyjThJZBc1s0+yz5s0aWnhIlwKFRZprFkPFeoXZxYk//9pphpMQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  curtain_whoosh: 0.24,
  shutter_snap: 0.14,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 45, vol: 0.46 }, // 3D 展墙镜头横扫滑移
  { name: 'shutter_snap', frame: 94, vol: 0.58 }, // 镜头弹簧锁死目标核心实证卡
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.6, overrides }) => {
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

export default function GalleryWallDolly(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const stageW = 1920;
  const stageH = 1080;
  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);
  const isDark = cfg.theme === 'darkroom';

  const bgGradient = isDark
    ? 'radial-gradient(ellipse 80% 68% at 50% 42%, #1D212B 0%, #0B0D12 78%)'
    : 'radial-gradient(ellipse 85% 75% at 50% 40%, #FAF9F5 0%, #ECE9E0 82%)';
  const ink = isDark ? '#F5F5F7' : '#18181B';
  const accent = cfg.accentColor || (isDark ? '#FACC15' : '#C83E2B');
  const cardBg = isDark ? '#F6F5F1' : '#FFFFFF';
  const cardBorder = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(24,24,27,0.10)';
  const cardShadow = isDark ? '0 24px 72px rgba(0,0,0,0.52)' : '0 20px 60px rgba(24,24,27,0.14)';
  const pillBg = isDark ? 'rgba(14,16,21,0.86)' : 'rgba(24,24,27,0.88)';

  const safeItems = cfg.items.slice(0, 5);
  const count = Math.max(1, safeItems.length);
  const cardW = 540;
  const cardH = 620;
  const gap = 110;
  const pitch = cardW + gap;
  const wallPad = 240;
  const wallW = wallPad * 2 + count * cardW + (count - 1) * gap;
  const pivotX = wallW / 2;
  const centerY = stageH * 0.5;

  const centers = useMemo(
    () => safeItems.map((_, i) => wallPad + cardW / 2 + i * pitch),
    [safeItems.length, wallPad, cardW, pitch],
  );

  const rad = (cfg.wallAngleDeg * Math.PI) / 180;
  const wallX = (x: number) => pivotX + (x - pivotX) * Math.cos(rad);

  const leadDur = Math.round(total * 0.11);
  const pullDur = Math.round(total * 0.13);
  const exitDur = Math.min(12, Math.round(total * 0.08));
  const tourDur = Math.max(1, total - leadDur - pullDur - exitDur);
  const perStop = tourDur / count;
  const moveFrac = 0.48;

  const wideZ = Math.min(0.76, (stageW * 0.86) / (wallW * Math.cos(rad)));
  const stopZ = 1.12;
  const wideTargetX = pivotX;

  let camZ = wideZ;
  let camPx = wideTargetX;
  let activeIndex = -1;
  let focusStrength = 0;

  if (t < leadDur) {
    camZ = wideZ;
    camPx = wideTargetX;
  } else if (t < leadDur + tourDur) {
    const local = t - leadDur;
    const idx = Math.min(count - 1, Math.floor(local / perStop));
    const stopLocal = local - idx * perStop;
    const moveDur = perStop * moveFrac;
    activeIndex = idx;

    const prevX = idx === 0 ? wideTargetX : wallX(centers[idx - 1]);
    const prevZ = idx === 0 ? wideZ : stopZ;
    const nextX = wallX(centers[idx]);

    if (stopLocal < moveDur) {
      const p = Easing.inOut(Easing.cubic)(clamp01(stopLocal / Math.max(1, moveDur)));
      camPx = prevX + (nextX - prevX) * p;
      camZ = prevZ + (stopZ - prevZ) * p;
      focusStrength = interpolate(p, [0.45, 0.95], [0, 1], CLAMP);
    } else {
      camPx = nextX;
      camZ = stopZ;
      focusStrength = 1;
    }
  } else {
    const pullLocal = t - (leadDur + tourDur);
    const p = Easing.inOut(Easing.cubic)(clamp01(pullLocal / Math.max(1, pullDur)));
    const lastX = wallX(centers[count - 1]);
    camPx = lastX + (wideTargetX - lastX) * p;
    camZ = stopZ + (wideZ - stopZ) * p;
    activeIndex = count - 1;
    focusStrength = 1 - p;
  }

  const camTx = stageW / 2 - camZ * camPx;
  const camTy = stageH * 0.5 - camZ * centerY;
  const enterOpacity = interpolate(t, [0, 10], [0, 1], CLAMP);
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  return (
    <div style={{ position: 'relative', width, height, overflow: 'hidden', background: isDark ? '#0B0D12' : '#ECE9E0' }}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: stageW,
          height: stageH,
          transformOrigin: 'top left',
          transform: `scale(${scale.toFixed(5)})`,
          background: bgGradient,
          perspective: 1800,
          perspectiveOrigin: '50% 50%',
          overflow: 'hidden',
          fontFamily: cfg.fontFamily || SYSTEM_SANS,
          opacity: enterOpacity * exitOpacity,
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformOrigin: '0 0',
            transformStyle: 'preserve-3d',
            transform: `translate3d(${camTx.toFixed(2)}px, ${camTy.toFixed(2)}px, 0px) scale(${camZ.toFixed(4)})`,
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: wallW,
              height: stageH,
              transformStyle: 'preserve-3d',
              transformOrigin: `${pivotX}px ${centerY}px`,
              transform: `rotateY(${cfg.wallAngleDeg}deg)`,
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: -320,
                right: -320,
                top: centerY + cardH / 2 + 28,
                height: 420,
                background: isDark
                  ? 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, transparent 65%)'
                  : 'linear-gradient(180deg, rgba(24,24,27,0.06) 0%, transparent 65%)',
                transform: 'rotateX(78deg)',
                transformOrigin: 'top center',
              }}
            />

            {safeItems.map((item, i) => {
              const left = wallPad + i * pitch;
              const isFocused = activeIndex === i;
              const dimAmount = activeIndex >= 0 && !isFocused ? focusStrength : 0;
              const brightness = 1 - dimAmount * 0.48;
              const blurPx = dimAmount * 4.5;
              const stopStart = leadDur + i * perStop + perStop * moveFrac * 0.65;
              const innerPush = interpolate(t, [stopStart, stopStart + perStop * 0.65], [1, 1.032], CLAMP);

              return (
                <div
                  key={`${item.caption ?? 'item'}-${i}`}
                  style={{
                    position: 'absolute',
                    left,
                    top: centerY - cardH / 2,
                    width: cardW,
                    height: cardH,
                    padding: 14,
                    borderRadius: 18,
                    backgroundColor: cardBg,
                    border: isFocused && focusStrength > 0.5 ? `3px solid ${accent}` : `1px solid ${cardBorder}`,
                    boxShadow: cardShadow,
                    boxSizing: 'border-box',
                    filter: `brightness(${brightness.toFixed(3)}) blur(${blurPx.toFixed(2)}px)`,
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: 10,
                      overflow: 'hidden',
                      backgroundColor: isDark ? '#12141A' : '#F7F6F2',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Img
                      src={resolveMediaSrc(item.src)}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        transform: `scale(${innerPush.toFixed(4)})`,
                      }}
                    />
                  </div>
                  {item.caption ? (
                    <div
                      style={{
                        position: 'absolute',
                        left: 26,
                        bottom: 26,
                        maxWidth: cardW - 52,
                        padding: '8px 18px',
                        borderRadius: 10,
                        backgroundColor: pillBg,
                        color: '#F5F5F7',
                        fontSize: 24,
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        opacity: isFocused ? 0.4 + 0.6 * focusStrength : 0.72,
                      }}
                    >
                      {item.caption}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        {cfg.headline ? (
          <div
            style={{
              position: 'absolute',
              top: 44,
              left: 96,
              right: 96,
              textAlign: 'center',
              fontSize: 40,
              fontWeight: 900,
              color: ink,
              textShadow: isDark ? '0 4px 20px rgba(0,0,0,0.45)' : undefined,
            }}
          >
            {cfg.headline}
          </div>
        ) : null}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
