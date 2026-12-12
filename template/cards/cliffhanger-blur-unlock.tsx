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
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '拉高利润十倍的真正底牌，外行从来没留意过这一行',
  unlockPrompt: '正在解密核心底牌…',
  cardBadge: '核心底层底牌 · 已解锁',
  bigStat: '78.4% 净利留存',
  headline: '锁定高频消耗刚需 + 自动化复购唤醒闭环',
  bullets: ['首单几乎零人工客服介入', '90 天内自然复购率高达 3.6 次'],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.64,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  meter_rise: 'data:audio/mpeg;base64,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',
  glass_shatter: 'data:audio/mpeg;base64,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B3x5m+YYTLDapLA0wI66hSJYvplrUeadtLd+l/upu/v3TsHl9NM0W+5/mpeRfzfXb1//5l//06haXLqtmZZdIkggCEXEwSTC4GSMjYwQMonjjokhyxUjBOMoB8XAT5RLrCaCIA5UMlNOhgzkUfeloVu/Ud0s1LupcABAoH4NT5oMDahxpNGwrLt3TNT0u8LuB8wN3Er2pP/7MsQvAAc0LXfkpMSA6QXuOMSYSHICFrFVXNEgsRdlOQddRmyPd94pcCE7qru7hUzZYRoLeQj5wG1jKRhB7Jih2Tb7nQAAGIpEk1FhLEZgS4/UdHMB2aUMY85/h0txOpf+noFWEL7HvMh1ONFEDgTdUIcd856j+KPJhoOTweXbR82yGpyVGnROYQ906AXBupfBRjq0syR6m/IuR///+zDEOQAHYH155IRRAOmFbzz0sJD9hYNKeYdoh2VI2mkqACqnmnScJa2HSwNj7EBPVCqw1XWZi5AjNPIuJrYRUYqlxzdYRePOar9F9YC//b6ZuM25uadDiRRIoCp4tRHhCG7jpkqKWEs4Jj9vVGyrgnYkFirnxdIwS+kOxvEzQk5TEzewRczV/sd9T9/vpo40kiRQc7hESbY5i6P/+zLEQYAHMI2F5gRTEOYFbjy2GCgMqgeKBDlnopueejDPkiRD23O1XpyFFHWjszoUKCxJrDK1RVo5/1nDRv///xasuqurmI2skbgCpUFFkATRIFmTg9EmbJRGj3oLrMuhF63Qq0BZaozhzp/WgBB4AjUhRnkL7//yQyqcy9ythWxSaCAFHELEaAChENoyYkTPHRUQkaKa2NxgsB0o//syxEwAB6B9d6eYqxDhC3M8kYnWSAnsE1JlA4SP2iV8GVJ55bVyDqgGz9NbXiiu7w7uyI2k0XA1nELIgJTYuLGl8GyMRNTSaUnWBboUb86y4OARbr2XmY/Wbag2FdMN0PK5b+BRDXc618cmJ3iamZdKkmCwK33Xt0vhCSkgLD7KJkiRoanJDls/hoTI1cKhKiYpMtMOYV4bI6P+8v/7MsRVAAd8OWvjJGOA84rt/GSM4pQp7lU2f1u5lT9YAlMUAAAhfIQdUAhT+rWDGKj3ywwrUrcvcrMFQUoYdet/8NaTWHY0P1zvQpGAkeDhVycRQ1iIO1Q74KhKFaoMyMjI/+layy5mUssyVlllR7/Zc2WWWWBgoYKCBhHECQIKCBgg4QH/+LCwsgBCwsLVTEFNRTMuMTAxIChiZXT/+zDEXIAHdLVX5IRVAPCYJiQRDXhhIDMpVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+zLEZAPGTNaQQARygAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
  reveal_chime: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  meter_rise: 0.48,
  glass_shatter: 0.42,
  reveal_chime: 0.52,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'meter_rise', frame: 14, vol: 0.42 }, // 密码锁倒数读条紧张蓄能
  { name: 'glass_shatter', frame: 50, vol: 0.64 }, // 密码锁扣满格弹开解锁
  { name: 'reveal_chime', frame: 68, vol: 0.6 }, // 磨砂雾面消散露出终极底牌
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.64, overrides }) => {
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

export default function CliffhangerBlurUnlock(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  // Lock loading progress [10..50]
  const loadP = interpolate(frame, [10, 50], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  // Unblur reveal [52..76]
  const unlockP = interpolate(frame, [52, 76], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const lockHide = interpolate(frame, [50, 66], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const blurPx = interpolate(unlockP, [0, 1], [24, 0]);
  const cardScale = interpolate(unlockP, [0, 1], [0.96, 1.02]);

  return (
    <AbsoluteFill style={{ background: '#070B12', overflow: 'hidden' }}>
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
          background:
            unlockP > 0.5
              ? 'radial-gradient(ellipse at 50% 50%, rgba(16, 185, 129, 0.16) 0%, #060A10 70%)'
              : 'radial-gradient(ellipse at 50% 50%, #172033 0%, #060A10 74%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 62,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 46,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Underlying Secret Card (Blurred -> Sharp) */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 560,
            width: 1180,
            padding: '62px 72px',
            borderRadius: 32,
            background: 'linear-gradient(155deg, #0E2924 0%, #0F172A 100%)',
            border: `3.5px solid ${unlockP > 0.6 ? '#34D399' : '#334155'}`,
            boxShadow: unlockP > 0.6
              ? '0 34px 88px rgba(16, 185, 129, 0.35)'
              : '0 24px 60px rgba(0, 0, 0, 0.6)',
            transform: `translate(-50%, -50%) scale(${cardScale})`,
            filter: `blur(${blurPx}px)`,
            textAlign: 'center',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '8px 24px',
              borderRadius: 999,
              background: '#10B981',
              color: '#022C22',
              fontSize: 23,
              fontWeight: 900,
              marginBottom: 24,
            }}
          >
            {cfg.cardBadge}
          </div>

          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 108,
              fontWeight: 900,
              color: '#34D399',
              lineHeight: 1.08,
              marginBottom: 20,
              textShadow: '0 10px 32px rgba(16, 185, 129, 0.35)',
            }}
          >
            {cfg.bigStat}
          </div>

          <div style={{ fontSize: 42, fontWeight: 900, color: '#F8FAFC', marginBottom: 34 }}>
            {cfg.headline}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 26 }}>
            {cfg.bullets.map((b, bi) => (
              <div
                key={bi}
                style={{
                  padding: '18px 32px',
                  borderRadius: 16,
                  background: 'rgba(16, 185, 129, 0.14)',
                  border: '1.5px solid rgba(52, 211, 153, 0.45)',
                  fontSize: 27,
                  fontWeight: 800,
                  color: '#D1FAE5',
                }}
              >
                ✓ {b}
              </div>
            ))}
          </div>
        </div>

        {/* Crisp Forefront Lock Shield Overlay */}
        {lockHide > 0.02 && (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: 560,
              transform: `translate(-50%, -50%) scale(${1 + (1 - lockHide) * 0.2})`,
              opacity: lockHide,
              padding: '44px 66px',
              borderRadius: 28,
              background: 'rgba(15, 23, 42, 0.88)',
              border: '2.5px solid #38BDF8',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 22,
              zIndex: 6,
            }}
          >
            <svg width="86" height="86" viewBox="0 0 86 86">
              <path
                d="M 25 38 V 26 A 18 18 0 0 1 61 26 V 38"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <rect x="16" y="38" width="54" height="38" rx="10" fill="#0EA5E9" />
              <circle cx="43" cy="57" r="6" fill="#0F172A" />
            </svg>
            <div style={{ fontSize: 32, fontWeight: 900, color: '#E0F2FE' }}>
              {cfg.unlockPrompt}
            </div>
            <div
              style={{
                width: 420,
                height: 16,
                borderRadius: 999,
                background: '#1E293B',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${loadP * 100}%`,
                  borderRadius: 999,
                  background: 'linear-gradient(90deg, #38BDF8, #34D399)',
                }}
              />
            </div>
          </div>
        )}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
