import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

export const CONFIG = {
  mythBadge: '大多数人深信不疑的「常识」',
  mythHeadline: '把货铺得越全、价格压得越低\n流量进来自然就能越做越大',
  crackPrompt: '⚡ 认知反转！',
  truthBadge: '截然相反的实战真相',
  truthHeadline: '砍掉 90% 无效低毛利杂货\n只打穿一个高复购刚需点才能滚起雪球',
  truthFoot: '少就是多 · 单点打透才产生溢价与回头客',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,

  muted: false,
  sfxVolume: 0.72,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  glass_shatter: 'data:audio/mpeg;base64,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B3x5m+YYTLDapLA0wI66hSJYvplrUeadtLd+l/upu/v3TsHl9NM0W+5/mpeRfzfXb1//5l//06haXLqtmZZdIkggCEXEwSTC4GSMjYwQMonjjokhyxUjBOMoB8XAT5RLrCaCIA5UMlNOhgzkUfeloVu/Ud0s1LupcABAoH4NT5oMDahxpNGwrLt3TNT0u8LuB8wN3Er2pP/7MsQvAAc0LXfkpMSA6QXuOMSYSHICFrFVXNEgsRdlOQddRmyPd94pcCE7qru7hUzZYRoLeQj5wG1jKRhB7Jih2Tb7nQAAGIpEk1FhLEZgS4/UdHMB2aUMY85/h0txOpf+noFWEL7HvMh1ONFEDgTdUIcd856j+KPJhoOTweXbR82yGpyVGnROYQ906AXBupfBRjq0syR6m/IuR///+zDEOQAHYH155IRRAOmFbzz0sJD9hYNKeYdoh2VI2mkqACqnmnScJa2HSwNj7EBPVCqw1XWZi5AjNPIuJrYRUYqlxzdYRePOar9F9YC//b6ZuM25uadDiRRIoCp4tRHhCG7jpkqKWEs4Jj9vVGyrgnYkFirnxdIwS+kOxvEzQk5TEzewRczV/sd9T9/vpo40kiRQc7hESbY5i6P/+zLEQYAHMI2F5gRTEOYFbjy2GCgMqgeKBDlnopueejDPkiRD23O1XpyFFHWjszoUKCxJrDK1RVo5/1nDRv///xasuqurmI2skbgCpUFFkATRIFmTg9EmbJRGj3oLrMuhF63Qq0BZaozhzp/WgBB4AjUhRnkL7//yQyqcy9ythWxSaCAFHELEaAChENoyYkTPHRUQkaKa2NxgsB0o//syxEwAB6B9d6eYqxDhC3M8kYnWSAnsE1JlA4SP2iV8GVJ55bVyDqgGz9NbXiiu7w7uyI2k0XA1nELIgJTYuLGl8GyMRNTSaUnWBboUb86y4OARbr2XmY/Wbag2FdMN0PK5b+BRDXc618cmJ3iamZdKkmCwK33Xt0vhCSkgLD7KJkiRoanJDls/hoTI1cKhKiYpMtMOYV4bI6P+8v/7MsRVAAd8OWvjJGOA84rt/GSM4pQp7lU2f1u5lT9YAlMUAAAhfIQdUAhT+rWDGKj3ywwrUrcvcrMFQUoYdet/8NaTWHY0P1zvQpGAkeDhVycRQ1iIO1Q74KhKFaoMyMjI/+layy5mUssyVlllR7/Zc2WWWWBgoYKCBhHECQIKCBgg4QH/+LCwsgBCwsLVTEFNRTMuMTAxIChiZXT/+zDEXIAHdLVX5IRVAPCYJiQRDXhhIDMpVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+zLEZAPGTNaQQARygAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
  curtain_whoosh: 'data:audio/mpeg;base64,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',
  heavy_press: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  glass_shatter: 0.42,
  curtain_whoosh: 0.24,
  heavy_press: 0.36,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'glass_shatter', frame: 40, vol: 0.72 }, // 亮白闪电裂纹劈过旧认知卡面
  { name: 'curtain_whoosh', frame: 58, vol: 0.56 }, // 卡牌 180° 翻转切换真相面
  { name: 'heavy_press', frame: 84, vol: 0.74 }, // 红金高反差颠覆真相砸落定调
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.72, overrides }) => {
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

export default function PlotTwistShatterFlip(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const inP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  // Crack line shoots across front card during [40..54]
  const crackP = interpolate(frame, [40, 54], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // 3D card flip across [58..84] -> normalized [0..1]
  // Keep front readable from 0..90 deg (flipP 0..0.5), then back readable from -90..0 deg (flipP 0.5..1)
  // This guarantees ZERO mirrored text on every single frame!
  const flipP = interpolate(frame, [58, 86], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const isBack = flipP >= 0.5;
  const rotDeg = isBack
    ? interpolate(flipP, [0.5, 1], [-90, 0])
    : interpolate(flipP, [0, 0.5], [0, 90]);

  const cardScale = isBack
    ? interpolate(flipP, [0.5, 1], [0.95, 1.04])
    : 0.92 + inP * 0.08;

  const footP = spring({
    frame: Math.max(0, frame - 86),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  return (
    <AbsoluteFill style={{ background: '#07090F', overflow: 'hidden' }}>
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
          background: isBack
            ? 'radial-gradient(ellipse at 50% 48%, rgba(220, 38, 38, 0.24) 0%, #07080D 72%)'
            : 'radial-gradient(ellipse at 50% 48%, #182338 0%, #070A12 75%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Main Flippable Stage Card */}
        <div
          style={{
            position: 'relative',
            width: 1320,
            height: 580,
            borderRadius: 32,
            background: isBack
              ? 'linear-gradient(155deg, #270C10 0%, #11131A 100%)'
              : 'linear-gradient(155deg, #1E293B 0%, #0F172A 100%)',
            border: isBack ? '4px solid #F59E0B' : '2.5px solid #475569',
            boxShadow: isBack
              ? '0 36px 96px rgba(245, 158, 11, 0.34)'
              : '0 28px 72px rgba(0, 0, 0, 0.55)',
            transform: `perspective(1800px) rotateY(${rotDeg}deg) scale(${cardScale})`,
            opacity: inP,
            padding: '64px 82px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            overflow: 'hidden',
          }}
        >
          {!isBack ? (
            <>
              <div
                style={{
                  padding: '10px 26px',
                  borderRadius: 999,
                  background: 'rgba(148, 163, 184, 0.16)',
                  border: '1.5px solid #64748B',
                  color: '#CBD5E1',
                  fontSize: 25,
                  fontWeight: 900,
                  marginBottom: 34,
                }}
              >
                {cfg.mythBadge}
              </div>
              <div
                style={{
                  fontSize: 58,
                  fontWeight: 900,
                  color: '#F1F5F9',
                  lineHeight: 1.38,
                  whiteSpace: 'pre-line',
                }}
              >
                {cfg.mythHeadline}
              </div>

              {/* Lightning Fracture Crack Overlay before flip */}
              {crackP > 0 && (
                <>
                  <svg
                    width="1320"
                    height="580"
                    viewBox="0 0 1320 580"
                    style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
                  >
                    <polyline
                      points="680,0 610,145 710,265 595,415 675,580"
                      fill="none"
                      stroke="#FDE047"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={900}
                      strokeDashoffset={(1 - crackP) * 900}
                    />
                  </svg>
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%) rotate(-4deg)',
                      padding: '14px 36px',
                      borderRadius: 14,
                      background: '#EF4444',
                      border: '3px solid #FEF08A',
                      color: '#FFFFFF',
                      fontSize: 36,
                      fontWeight: 900,
                      boxShadow: '0 14px 36px rgba(239, 68, 68, 0.55)',
                      opacity: crackP,
                    }}
                  >
                    {cfg.crackPrompt}
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <div
                style={{
                  padding: '10px 28px',
                  borderRadius: 999,
                  background: '#F59E0B',
                  color: '#111827',
                  fontSize: 25,
                  fontWeight: 900,
                  marginBottom: 34,
                }}
              >
                ★ {cfg.truthBadge}
              </div>
              <div
                style={{
                  fontSize: 60,
                  fontWeight: 900,
                  color: '#FEFCE8',
                  lineHeight: 1.36,
                  whiteSpace: 'pre-line',
                }}
              >
                {cfg.truthHeadline}
              </div>
            </>
          )}
        </div>

        {/* Bottom Footnote Pill */}
        <div
          style={{
            marginTop: 48,
            padding: '18px 44px',
            borderRadius: 999,
            background: 'rgba(245, 158, 11, 0.16)',
            border: '2px solid #FBBF24',
            fontSize: 30,
            fontWeight: 900,
            color: '#FDE68A',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 18}px)`,
          }}
        >
          {cfg.truthFoot}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
