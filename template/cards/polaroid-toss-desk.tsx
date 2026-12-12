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
  durationInFrames: 150,
};

export type TactileTheme = 'paper' | 'darkroom';

export type PolaroidItem = {
  src: string;
  caption?: string;
  angleDeg?: number;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_HAND =
  '"Smiley Sans", "得意黑", "Noto Sans SC", "PingFang SC", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const makeMockPhotoUri = (
  bg: string,
  badge: string,
  title: string,
  metric: string,
  accent: string,
): string => {
  const ns = ['http', '://www.w3.org/2000/svg'].join('');
  const svg = `<svg xmlns="${ns}" width="420" height="440" viewBox="0 0 420 440">
    <rect width="420" height="440" fill="${bg}"/>
    <rect x="28" y="28" width="136" height="38" rx="19" fill="${accent}"/>
    <text x="96" y="54" text-anchor="middle" font-size="20" font-weight="800" fill="#111827" font-family="sans-serif">${badge}</text>
    <text x="32" y="138" font-size="34" font-weight="900" fill="#F8FAFC" font-family="sans-serif">${title}</text>
    <text x="32" y="256" font-size="76" font-weight="900" fill="${accent}" font-family="sans-serif">${metric}</text>
    <rect x="32" y="310" width="356" height="92" rx="14" fill="rgba(255,255,255,0.08)"/>
    <text x="52" y="366" font-size="24" font-weight="600" fill="#E2E8F0" font-family="sans-serif">后台实拍核验留存样本</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const DEFAULT_ITEMS: PolaroidItem[] = [
  {
    src: makeMockPhotoUri('#181B24', '样本 01', '前端钩子价', '¥0.58', '#FACC15'),
    caption: '引流钩子先起量',
  },
  {
    src: makeMockPhotoUri('#1A222D', '样本 02', '老客复购率', '34.2%', '#38BDF8'),
    caption: '复购沉淀真实口碑',
  },
  {
    src: makeMockPhotoUri('#24181C', '样本 03', '升级净毛利', '44.0%', '#FB7185'),
    caption: '长单才赚真钱',
  },
];

function resolveMediaSrc(src: string): string {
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

export const CONFIG = {
  items: DEFAULT_ITEMS,
  headline: '三张后台实拍，看清赚钱的真实链条',
  theme: 'paper' as TactileTheme,
  fontFamily: SYSTEM_SANS,
  captionFontFamily: SYSTEM_HAND,
  startFrame: 0,

  muted: false,
  sfxVolume: 0.62,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  paper_rustle: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  paper_rustle: 0.251,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 8, vol: 0.56, rate: 0.95 }, // 第 1 张拍立得相纸甩落桌面
  { name: 'paper_rustle', frame: 34, vol: 0.58, rate: 1.01 }, // 第 2 张拍立得相纸甩落桌面
  { name: 'paper_rustle', frame: 62, vol: 0.6, rate: 1.07 }, // 第 3 张拍立得相纸甩落桌面
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.62, overrides }) => {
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

export default function PolaroidTossDesk(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);

  const isDark = cfg.theme === 'darkroom';
  const palette = isDark
    ? {
        bgGradient:
          'radial-gradient(ellipse 82% 70% at 50% 42%, #1C202A 0%, #0A0C10 80%)',
        ink: '#F5F5F7',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 85% 75% at 50% 38%, #FAF9F4 0%, #E9E5DB 84%)',
        ink: '#18181B',
      };

  const safeItems = (cfg.items.length ? cfg.items : DEFAULT_ITEMS).slice(0, 4);
  const n = Math.max(1, safeItems.length);
  const cardW = n <= 3 ? 430 : 386;
  const mediaH = n <= 3 ? 440 : 410;
  const captionH = 82;
  const pad = 16;
  const cardH = pad + mediaH + captionH;

  const defaultAngles = [-6.5, 4.2, -3.4, 5.8];
  const spreadSpan = n <= 3 ? 410 : 350;
  const mid = (n - 1) / 2;

  const dropStep = Math.max(12, Math.round((total * 0.56) / n));
  const exitDur = Math.min(12, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  return (
    <AbsoluteFill style={{ background: palette.bgGradient, overflow: 'hidden' }}>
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
          opacity: exitOpacity,
          overflow: 'hidden',
        }}
      >
        {cfg.headline ? (
          <div
            style={{
              position: 'absolute',
              top: 46,
              left: 120,
              right: 120,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 44,
              fontWeight: 800,
              color: palette.ink,
            }}
          >
            {cfg.headline}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '48%',
            width: 0,
            height: 0,
          }}
        >
          {safeItems.map((item, i) => {
            const dropAt = Math.round(fps * 0.12) + i * dropStep;
            if (t < dropAt) return null;
            const local = t - dropAt;
            const land = spring({
              frame: local,
              fps,
              config: { damping: 14, stiffness: 140, mass: 0.88 },
            });

            const targetX = (i - mid) * spreadSpan;
            const targetY = (i % 2 === 0 ? -18 : 22) + (cfg.headline ? 14 : 0);
            const targetAngle = item.angleDeg ?? defaultAngles[i % defaultAngles.length];

            const fromX = targetX + (i % 2 === 0 ? -340 : 340);
            const fromY = -740;
            const fromAngle = targetAngle + (i % 2 === 0 ? -26 : 26);

            const x = fromX + (targetX - fromX) * land;
            const y = fromY + (targetY - fromY) * land;
            const angle = fromAngle + (targetAngle - fromAngle) * land;
            const cardScale = 1.18 - 0.18 * land;

            const captionOpacity = interpolate(local, [10, 22], [0, 1], CLAMP);

            return (
              <div
                key={`${i}-${item.caption ?? ''}`}
                style={{
                  position: 'absolute',
                  left: -cardW / 2,
                  top: -cardH / 2,
                  width: cardW,
                  height: cardH,
                  paddingTop: pad,
                  boxSizing: 'border-box',
                  backgroundColor: '#FDFCF8',
                  borderRadius: 6,
                  boxShadow: isDark
                    ? '0 24px 56px rgba(0,0,0,0.58), 0 4px 12px rgba(0,0,0,0.34)'
                    : '0 18px 44px rgba(24,24,27,0.18), 0 3px 10px rgba(24,24,27,0.10)',
                  transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(
                    1,
                  )}px, 0) rotate(${angle.toFixed(2)}deg) scale(${cardScale.toFixed(4)})`,
                  zIndex: i + 1,
                }}
              >
                <div
                  style={{
                    width: cardW - pad * 2,
                    height: mediaH,
                    margin: '0 auto',
                    backgroundColor: '#12141A',
                    borderRadius: 3,
                    overflow: 'hidden',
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
                    }}
                  />
                </div>
                <div
                  style={{
                    height: captionH,
                    padding: '0 22px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: cfg.captionFontFamily,
                    fontSize: 30,
                    fontWeight: 600,
                    color: '#26242C',
                    opacity: captionOpacity,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {item.caption ?? ''}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
