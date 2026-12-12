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
  durationInFrames: 165,
};

export type FanCardItem = {
  src: string;
  caption?: string;
  highlight?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const makeEvidenceCard = (tag: string, stat: string, sub: string, color: string): string => {
  const ns = ['http', '://www.w3.org/2000/svg'].join('');
  const svg = `<svg xmlns="${ns}" width="360" height="500" viewBox="0 0 360 500">
    <rect width="360" height="500" fill="#FFFFFF"/>
    <rect width="360" height="68" fill="${color}"/>
    <text x="24" y="44" font-size="22" font-weight="900" fill="#FFFFFF" font-family="sans-serif">${tag}</text>
    <text x="24" y="160" font-size="60" font-weight="900" fill="${color}" font-family="sans-serif">${stat}</text>
    <text x="24" y="212" font-size="20" font-weight="700" fill="#475569" font-family="sans-serif">${sub}</text>
    <rect x="24" y="250" width="312" height="198" rx="12" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="2"/>
    <text x="42" y="302" font-size="18" font-weight="700" fill="#1E293B" font-family="sans-serif">数据已核验 · 真实留存曲线</text>
    <path d="M 44 410 L 106 376 L 172 390 L 242 332 L 310 304" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round"/>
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
  headline: '四张核心成交截屏一字摊开：真正拉流与吃利润各司其职',
  items: [
    { src: makeEvidenceCard('引流款 · 日卡', '¥0.08', '单链 6.5 万想要', '#2563EB'), caption: '用 8 分钱日卡把进店点击拉爆' },
    { src: makeEvidenceCard('直充款 · 单天', '¥0.58', '直充用户自己账号', '#D9481E'), caption: '批卡进价 5 分，转手翻倍走量' },
    { src: makeEvidenceCard('主力款 · 月卡', '¥11.90', '官网原价 21 元', '#0F766E'), caption: '高毛利主力款开始拉大净赚差价' },
    { src: makeEvidenceCard('利润牛 · 年卡', '¥76.60', '单笔顶几十单日卡', '#B91C1C'), caption: '后端年卡才是整家店赚钱核心' },
  ] as FanCardItem[],
  flattenToRow: true,
  theme: 'paper' as 'paper' | 'darkroom',
  accentColor: '#C83E2B',
  fontFamily: SYSTEM_SANS,
  startFrame: 0,

  muted: false,
  sfxVolume: 0.56,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  paper_rustle: 'data:audio/mpeg;base64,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',
  toast_notify: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  paper_rustle: 0.251,
  toast_notify: 0.24,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 22, vol: 0.54 }, // 叠放案例卡片扑克般扇形弹开
  { name: 'toast_notify', frame: 65, vol: 0.54 }, // 目标案例卡片上浮居中高亮
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.56, overrides }) => {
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

export default function CardFanSpread(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);
  const isDark = cfg.theme === 'darkroom';

  const bgGradient = isDark
    ? 'radial-gradient(ellipse 80% 68% at 50% 42%, #1D212B 0%, #0B0D12 78%)'
    : 'radial-gradient(ellipse 85% 75% at 50% 40%, #FAF9F5 0%, #ECE9E0 82%)';
  const ink = isDark ? '#F5F5F7' : '#18181B';
  const accent = cfg.accentColor || (isDark ? '#FACC15' : '#C83E2B');
  const cardBg = isDark ? '#F6F5F1' : '#FFFFFF';
  const cardInnerBg = isDark ? '#12141A' : '#F7F6F2';
  const cardBorder = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(24,24,27,0.10)';
  const cardShadow = isDark ? '0 24px 72px rgba(0,0,0,0.52)' : '0 20px 60px rgba(24,24,27,0.14)';
  const pillBg = isDark ? 'rgba(14,16,21,0.88)' : 'rgba(24,24,27,0.88)';

  const safeItems = cfg.items.slice(0, 5);
  const n = Math.max(1, safeItems.length);
  const mid = (n - 1) / 2;

  const baseW = 360;
  const baseH = 500;
  const flatW = n <= 3 ? 420 : n === 4 ? 360 : 316;
  const flatGap = n <= 3 ? 48 : 30;
  const flatPitch = flatW + flatGap;
  const fanAngle = n <= 3 ? 20 : 26;
  const arcRadius = 960;

  const fanStart = Math.round(fps * 0.42);
  const fanDur = Math.round(fps * 0.62);
  const flatStart = fanStart + fanDur + Math.round(fps * 0.45);
  const flatDur = Math.round(fps * 0.5);
  const exitDur = Math.min(12, Math.round(total * 0.08));
  const highlightStart = cfg.flattenToRow ? flatStart + flatDur : fanStart + fanDur + 6;
  const highlightSpan = Math.max(1, total - exitDur - highlightStart);

  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  const fanP = Easing.out(Easing.cubic)(clamp01((t - fanStart) / Math.max(1, fanDur)));
  const flatP = cfg.flattenToRow
    ? Easing.inOut(Easing.cubic)(clamp01((t - flatStart) / Math.max(1, flatDur)))
    : 0;

  let activeHighlight = -1;
  if (t >= highlightStart && t < total - exitDur) {
    const localH = t - highlightStart;
    const perCard = highlightSpan / n;
    activeHighlight = Math.min(n - 1, Math.floor(localH / Math.max(1, perCard)));
  }

  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  const titleEnter = spring({
    frame: t,
    fps,
    config: { damping: 20, stiffness: 150, mass: 0.85 },
  });

  const activeCaption = activeHighlight >= 0 ? safeItems[activeHighlight]?.caption : undefined;

  return (
    <div style={{ position: 'relative', width, height, overflow: 'hidden', background: isDark ? '#0B0D12' : '#ECE9E0' }}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 1920,
          height: 1080,
          transformOrigin: 'top left',
          transform: `scale(${scale.toFixed(5)})`,
          background: bgGradient,
          overflow: 'hidden',
          fontFamily: cfg.fontFamily || SYSTEM_SANS,
          opacity: exitOpacity,
        }}
      >
        {cfg.headline ? (
          <div
            style={{
              position: 'absolute',
              top: 56,
              left: 120,
              right: 120,
              textAlign: 'center',
              fontSize: 48,
              fontWeight: 900,
              color: ink,
              letterSpacing: '-0.015em',
              opacity: clamp01(titleEnter),
              transform: `translateY(${((1 - titleEnter) * 18).toFixed(2)}px)`,
            }}
          >
            {cfg.headline}
          </div>
        ) : null}

        <div style={{ position: 'absolute', left: '50%', top: '48%', width: 0, height: 0 }}>
          {safeItems.map((item, i) => {
            const stackIn = spring({
              frame: Math.max(0, t - i * 2),
              fps,
              config: { damping: 18, stiffness: 170, mass: 0.8 },
            });

            const stackX = (i - mid) * 7;
            const stackY = (i - mid) * -5;
            const stackRot = (i - mid) * 1.6;

            const deg = n === 1 ? 0 : -fanAngle + i * ((2 * fanAngle) / (n - 1));
            const rad = (deg * Math.PI) / 180;
            const fanX = Math.sin(rad) * arcRadius;
            const fanY = (1 - Math.cos(rad)) * arcRadius - 24;

            const flatX = (i - mid) * flatPitch;
            const flatY = 0;
            const flatScale = flatW / baseW;

            const x1 = stackX + (fanX - stackX) * fanP;
            const y1 = stackY + (fanY - stackY) * fanP;
            const r1 = stackRot + (deg - stackRot) * fanP;

            const x = x1 + (flatX - x1) * flatP;
            const yBase = y1 + (flatY - y1) * flatP;
            const rot = r1 * (1 - flatP);
            const scaleBase = 1 + (flatScale - 1) * flatP;

            const isHighlighted = activeHighlight === i;
            const hasHighlight = activeHighlight >= 0;
            const liftY = isHighlighted ? -18 : 0;
            const boostScale = isHighlighted ? 1.07 : hasHighlight ? 0.96 : 1;
            const cardOpacity = clamp01(stackIn) * (hasHighlight ? (isHighlighted ? 1 : 0.56) : 1);

            return (
              <div
                key={`${item.caption ?? 'card'}-${i}`}
                style={{
                  position: 'absolute',
                  left: -baseW / 2,
                  top: -baseH / 2,
                  width: baseW,
                  height: baseH,
                  padding: 12,
                  borderRadius: 18,
                  backgroundColor: cardBg,
                  border: isHighlighted ? `3px solid ${accent}` : `1px solid ${cardBorder}`,
                  boxShadow: isHighlighted
                    ? `0 28px 72px rgba(0, 0, 0, ${isDark ? '0.58' : '0.22'})`
                    : cardShadow,
                  boxSizing: 'border-box',
                  opacity: cardOpacity,
                  zIndex: isHighlighted ? 20 : i + 1,
                  transform: `translate3d(${x.toFixed(2)}px, ${(yBase + liftY).toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${(scaleBase * boostScale).toFixed(4)})`,
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    borderRadius: 10,
                    overflow: 'hidden',
                    backgroundColor: cardInnerBg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Img src={resolveMediaSrc(item.src)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </div>
              </div>
            );
          })}
        </div>

        {activeCaption ? (
          <div
            style={{
              position: 'absolute',
              bottom: 120,
              left: 160,
              right: 160,
              display: 'flex',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                padding: '12px 28px',
                borderRadius: 999,
                backgroundColor: pillBg,
                color: '#FAFAF9',
                fontSize: 30,
                fontWeight: 700,
                boxShadow: '0 10px 30px rgba(0,0,0,0.18)',
              }}
            >
              {activeCaption}
            </div>
          </div>
        ) : null}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
