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
  Audio,
  Sequence,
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
  { name: 'curtain_whoosh', frame: 12, vol: 0.52 }, // 3D 环形展架开始飞转掠过
  { name: 'shutter_snap', frame: 54, vol: 0.62 }, // 展架弹簧锁死目标核心证据卡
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
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
