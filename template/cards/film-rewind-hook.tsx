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
  durationInFrames: 126,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  rewLabel: '◀◀ 倒带回溯 · REWIND',
  playLabel: '▶ 定格起点 · 揭秘时刻',
  hookTitle: '半年净赚 35 万的转折点\n竟始于最初那次彻底重来',
  hookSub: '所有后来者居上的逆袭，都藏在第一天的那三个反常识动作里',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.72,
  sfxOverrides: {} as Record<string, string>,
};

function formatTC(pctRemaining: number): string {
  const totalSec = Math.round(pctRemaining * 13518); // ~03:45:18
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const f = Math.round((pctRemaining * 999) % 30);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
}


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  tape_rewind: 'data:audio/mpeg;base64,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lyRgANScIQ9EGjA1BIkUjXZCIhYuFIjpxJwLAa2ZeIf/Ysn/+zDEUwAHoItWbCRugQkL7jT1Gc6G+PW+mXajMd66QRQQfryhkE6da136/Vu/sBObAB6W5LkTDL5L6WCVRDmw8uACG7bT5bnZX1ai0BbplOb/D2PfWtA2OqIZT41Ihc1W2ZCfdNhz+5YH8XDiG301B7AFHy+KRpmEKAAJmGDv0yXOUOMNhcj/Py2okqx/R04xL5LI7iUUFzE06+H/+zLEVoAH8I9pRgRUOQOSKk2EClAWOjlIz4NmT4sqLP88DrGtfC6AZJsAEicAQwA5AB45gvAXakZVCEfErc1RgfFLQ4oE2VqqlByHtqVpJABVjSbg8Rih+1AssD+W6qla1oAISW8AchlL1wVqrwedfbVnnfshOx10GXg4UKtqGSLA2utLm2atLNx2tATXZBymCpkyHWaofLs32fpV//syxFoCB7xXTkw9LIDsCyrc9ImYgMHsAuhaPVAMQ/lem5U6sgzTxY02SvTgvJponGFeuKX52mDplKQZ84bH/9rjZG7UsOs/bPP4GinS7aqAUokpHGACGa4QA+QT8xWilIVRtyltYVSwErW4bl0UH1s6eU+VtcBQR9ESdv03nK2+9eZGmb2Z8Ta0drWlUAApkA7SeCLBileXUqECi//7MMRhgAdcZVjsJE0A6o8rWPSNn0PVQthLVQIsTTFSqZipmAf/882k95zRz6DGAB1PUSFCAlJq9QBOulWMPkuvTYBAKyAAcetBlMIHqvKlUDZgxSFwwDhvddaDNPyZI22ptAYPtWmEeixuPNS1ClNQreeCK8ba98Ri63NqNwpMlolp2UABMD8oTlVKZaT6JNA5pBhEIQMSF8RN0//7MsRqAAesr2VGGE9w8Q0qmPYNnrC11mME0ZMZXeMHmZlf0E2Uxjmsc7UfL6NI7C/ZqcKRWUlkAAXCV5VCHQLE4nIQlLDPoTVbTlLZ3K2vLyK3vPORP6iJqgi5axE4hTWOVzcGcFfEihLpek+8BhpLBUZTdMmI1dMVcoESDjIMmI5uqBsrlLkoqoOlmLCrWW5yogNUS5lpdhVr2tf/+zLEcQAHfHNM7CRuoPCOrDT0lV/9qsbgCi1Cy+Ed/UQBMinDfH4TceIYQQEO4mBppwVignHSa6eTrUkROFFmJqWZipEz///FsWFxX9Quz/4sxUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//syxHkAR2B9V0YZDzjoC6TJh43ZVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MMSCg8ZQQtAnpMpgAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==',
  heavy_press: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  tape_rewind: 0.58,
  heavy_press: 0.36,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'tape_rewind', frame: 6, vol: 0.66 }, // 35mm 胶片齿孔疾速倒带时间码归零
  { name: 'heavy_press', frame: 56, vol: 0.76 }, // 闪白急停炸出全片悬念钩子大标题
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

export default function FilmRewindHook(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const rewP = interpolate(frame, [8, 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const isStopped = frame >= 56;
  const sprocketShift = interpolate(frame, [0, 56], [0, 720], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const flashOp = interpolate(frame, [54, 58, 68], [0, 0.42, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const titleP = spring({
    frame: Math.max(0, frame - 60),
    fps,
    config: { damping: 16, stiffness: 175 },
  });

  const tcStr = isStopped ? '00:00:00:00' : formatTC(1 - rewP);

  return (
    <AbsoluteFill style={{ background: '#070709', overflow: 'hidden' }}>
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
          background: 'radial-gradient(circle at 50% 50%, #1F171A 0%, #060608 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Top & Bottom 35mm Film Sprocket Strips */}
        {[0, 960].map((yPos, si) => (
          <div
            key={si}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: yPos,
              height: 120,
              background: '#0C0C0E',
              borderTop: si === 1 ? '3px solid #27272A' : 'none',
              borderBottom: si === 0 ? '3px solid #27272A' : 'none',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                display: 'flex',
                gap: 44,
                transform: `translateX(${(sprocketShift % 94) - 94}px)`,
              }}
            >
              {Array.from({ length: 24 }).map((_, hi) => (
                <div
                  key={hi}
                  style={{
                    width: 50,
                    height: 36,
                    borderRadius: 7,
                    background: '#27272A',
                    border: '2px solid #3F3F46',
                    flexShrink: 0,
                  }}
                />
              ))}
            </div>
          </div>
        ))}

        {/* Viewfinder corner reticles */}
        <div style={{ position: 'absolute', left: 96, top: 170, width: 54, height: 54, borderTop: '4px solid #71717A', borderLeft: '4px solid #71717A' }} />
        <div style={{ position: 'absolute', right: 96, top: 170, width: 54, height: 54, borderTop: '4px solid #71717A', borderRight: '4px solid #71717A' }} />
        <div style={{ position: 'absolute', left: 96, bottom: 170, width: 54, height: 54, borderBottom: '4px solid #71717A', borderLeft: '4px solid #71717A' }} />
        <div style={{ position: 'absolute', right: 96, bottom: 170, width: 54, height: 54, borderBottom: '4px solid #71717A', borderRight: '4px solid #71717A' }} />

        {/* HUD Bar (Top) */}
        <div
          style={{
            position: 'absolute',
            left: 140,
            right: 140,
            top: 196,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div
            style={{
              padding: '12px 28px',
              borderRadius: 10,
              background: isStopped ? 'rgba(250, 204, 21, 0.16)' : 'rgba(220, 38, 38, 0.24)',
              border: `2px solid ${isStopped ? '#FACC15' : '#EF4444'}`,
              color: isStopped ? '#FEF08A' : '#FCA5A5',
              fontFamily: cfg.monoFontFamily,
              fontSize: 28,
              fontWeight: 900,
              letterSpacing: '0.08em',
            }}
          >
            {isStopped ? cfg.playLabel : cfg.rewLabel}
          </div>

          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 42,
              fontWeight: 900,
              color: isStopped ? '#FACC15' : '#F8FAFC',
              letterSpacing: '0.12em',
            }}
          >
            {tcStr}
          </div>
        </div>

        {/* During rewind: large streaking timecode silhouette */}
        {!isStopped && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: '50%',
              transform: 'translateY(-50%)',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 164,
                fontWeight: 900,
                color: '#EF4444',
                letterSpacing: '0.08em',
                opacity: 0.9,
              }}
            >
              {tcStr}
            </div>
            <div style={{ fontSize: 34, fontWeight: 800, color: '#A1A1AA', marginTop: 14 }}>
              正在回溯关键决策现场…
            </div>
          </div>
        )}

        {/* After Rewind Flash: Cinematic Story Hook Title */}
        {isStopped && (
          <div
            style={{
              position: 'absolute',
              left: 150,
              right: 150,
              top: '51%',
              transform: `translateY(-50%) scale(${0.92 + titleP * 0.08})`,
              opacity: titleP,
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontSize: 78,
                fontWeight: 900,
                color: '#FEFCE8',
                lineHeight: 1.24,
                whiteSpace: 'pre-line',
                letterSpacing: '-0.02em',
                marginBottom: 34,
                textShadow: '0 14px 40px rgba(0,0,0,0.65)',
              }}
            >
              {cfg.hookTitle}
            </div>
            <div
              style={{
                display: 'inline-block',
                padding: '16px 38px',
                borderRadius: 12,
                background: 'rgba(255, 255, 255, 0.08)',
                borderLeft: '6px solid #FACC15',
                fontSize: 32,
                fontWeight: 700,
                color: '#E4E4E7',
              }}
            >
              {cfg.hookSub}
            </div>
          </div>
        )}

        {/* Gentle white flash overlay */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: '#FFFFFF',
            opacity: flashOp,
            pointerEvents: 'none',
          }}
        />
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
