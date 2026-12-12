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
  tapeLabel: 'A 面归档 · 回到第一天看真相',
  startCounter: 486,
  verdictBadge: '回溯终点 · 关键拐点',
  verdictText: '真正拉爆后期利润的动作，早在第 14 天就埋下了伏笔',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.64,
  sfxOverrides: {} as Record<string, string>,
};

function SpoolWheel({ rot }: { rot: number }) {
  return (
    <div
      style={{
        width: 148,
        height: 148,
        borderRadius: '50%',
        background: '#1E293B',
        border: '10px solid #E2E8F0',
        position: 'relative',
        transform: `rotate(${rot}deg)`,
        boxShadow: 'inset 0 6px 14px rgba(0,0,0,0.6)',
      }}
    >
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <div
          key={deg}
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: 18,
            height: 30,
            marginLeft: -9,
            marginTop: -64,
            background: '#F8FAFC',
            borderRadius: 4,
            transformOrigin: '9px 64px',
            transform: `rotate(${deg}deg)`,
          }}
        />
      ))}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 44,
          height: 44,
          marginLeft: -22,
          marginTop: -22,
          borderRadius: '50%',
          background: '#0F172A',
          border: '4px solid #94A3B8',
        }}
      />
    </div>
  );
}


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  tape_rewind: 'data:audio/mpeg;base64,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lyRgANScIQ9EGjA1BIkUjXZCIhYuFIjpxJwLAa2ZeIf/Ysn/+zDEUwAHoItWbCRugQkL7jT1Gc6G+PW+mXajMd66QRQQfryhkE6da136/Vu/sBObAB6W5LkTDL5L6WCVRDmw8uACG7bT5bnZX1ai0BbplOb/D2PfWtA2OqIZT41Ihc1W2ZCfdNhz+5YH8XDiG301B7AFHy+KRpmEKAAJmGDv0yXOUOMNhcj/Py2okqx/R04xL5LI7iUUFzE06+H/+zLEVoAH8I9pRgRUOQOSKk2EClAWOjlIz4NmT4sqLP88DrGtfC6AZJsAEicAQwA5AB45gvAXakZVCEfErc1RgfFLQ4oE2VqqlByHtqVpJABVjSbg8Rih+1AssD+W6qla1oAISW8AchlL1wVqrwedfbVnnfshOx10GXg4UKtqGSLA2utLm2atLNx2tATXZBymCpkyHWaofLs32fpV//syxFoCB7xXTkw9LIDsCyrc9ImYgMHsAuhaPVAMQ/lem5U6sgzTxY02SvTgvJponGFeuKX52mDplKQZ84bH/9rjZG7UsOs/bPP4GinS7aqAUokpHGACGa4QA+QT8xWilIVRtyltYVSwErW4bl0UH1s6eU+VtcBQR9ESdv03nK2+9eZGmb2Z8Ta0drWlUAApkA7SeCLBileXUqECi//7MMRhgAdcZVjsJE0A6o8rWPSNn0PVQthLVQIsTTFSqZipmAf/882k95zRz6DGAB1PUSFCAlJq9QBOulWMPkuvTYBAKyAAcetBlMIHqvKlUDZgxSFwwDhvddaDNPyZI22ptAYPtWmEeixuPNS1ClNQreeCK8ba98Ri63NqNwpMlolp2UABMD8oTlVKZaT6JNA5pBhEIQMSF8RN0//7MsRqAAesr2VGGE9w8Q0qmPYNnrC11mME0ZMZXeMHmZlf0E2Uxjmsc7UfL6NI7C/ZqcKRWUlkAAXCV5VCHQLE4nIQlLDPoTVbTlLZ3K2vLyK3vPORP6iJqgi5axE4hTWOVzcGcFfEihLpek+8BhpLBUZTdMmI1dMVcoESDjIMmI5uqBsrlLkoqoOlmLCrWW5yogNUS5lpdhVr2tf/+zLEcQAHfHNM7CRuoPCOrDT0lV/9qsbgCi1Cy+Ed/UQBMinDfH4TceIYQQEO4mBppwVignHSa6eTrUkROFFmJqWZipEz///FsWFxX9Quz/4sxUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//syxHkAR2B9V0YZDzjoC6TJh43ZVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MMSCg8ZQQtAnpMpgAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==',
  reel_stop: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAGAAAEYgBNTU1NTU1NTU1NTU1NTU1NcHBwcHBwcHBwcHBwcHBwcHCUlJSUlJSUlJSUlJSUlJSUuLi4uLi4uLi4uLi4uLi4uLjc3Nzc3Nzc3Nzc3Nzc3Nzc3P////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAO+AAAAAAAABGIcIJXYAAAAAAD/+zDEAAAHBEE4VYSAASAQ7fcyoAIAYANI1vAhByweKGwSvHTa/FMX3Yeu9nb935QAcAYGwTFaPVEArFaNvRACAPnxACDogDGo50YIdDaAP2oGHwHA4GAAAAABgBGmI6IMulZK8EAVxYmqinUNtwxyBJ+MC206F6BN4RCsAt2MURYihFDP/BucYiKK/+PTiElkP6AmCKoBxTjAABf/+zLEAwIIMDM2/cMAKPkF446yIAC5I1LkKhQxyZjWMoPd8I5yujOpQMPBNCGCGvX4zDtmVAEJw4klsU6KTCjkw3FQNFUBXCmILsU4a3ftf8AAAJgLYvwkM+4hSAUZ6YkkAk+QgooKifmGpdGpdlMGAhQdEoNB0qCobeCoKxKCsRAziJlKaujMfosss+3/ov+MQaIwoxQF/3HpSIiM//syxAcACLyXTBm5AAEejKu3MvACxVv+efg8y2MoEcQYXwPNBvblwnEw/MTaLM9A0XFbk2RAg//lstFcvF3+/pF4xETfygjDBr/mStsiKAIllsttggAAAAAAByGkgSLbYZF8EiJ5KkyfP2IMYaPeoaOq8J8XMJKBowanMQw4EbBg4/ZT1iL6dfPn28byuaLuK8JeLrq1/K4YBmDEX//7MsQEAAgYu0oZuYABHY+ogzjQAP2XmRBBpEh/1OHZSRowBmjADgC1f3C94guL7/FKDKEaOP/ybKROGBj/+T51I0Uj//m4mCAD/5M4ZMOBsaBrO3ZaFswuKDGqkKoIcC4iCePgZhMNGh14JI8wIAWWAFEAPwDmE6MWBPRwiUki5jxjE4liayLJedLpkpKr/Owkn9qlVQBRww7jhKb/+zDEA4EGuD8WXZGAASCiH9jwjQEs+ru2dVqarS2dZv7O3cIxhgJxNE+4mg9USOkTsFeeOuMPDSlcZ3+v7rda3FavoBAAGBORyMyVYpZZWGiXWFhekdhwM2zqqxp+3GhsepSa0tSX61JjwoCrVVgrnV9m6vsx+TRyZmMmh7cZm+NyoKaplPcMN8FJKgDYS0BdQCLE1EhsMiECeFT/+zLECAAJJFDwDD0gSMsL1uTzDGF1EqoKsTJUtwifisGrSautW3FliqGUklpKopkqliUWlL5uMnXTHY+w8Z8LhXxuWuHWFRf6aK+KyblIQiRdYAK6USLUA8YtEkDFwtVLLY5GUoIFUMjstjkassBOJRA1cNVFVTKqSrttWqmyrFdMQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVV',
  toast_notify: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  tape_rewind: 0.58,
  reel_stop: 0.122,
  toast_notify: 0.24,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'tape_rewind', frame: 16, vol: 0.62 }, // 复古磁带双齿卷轴高速逆向倒带
  { name: 'reel_stop', frame: 78, vol: 0.64 }, // 机械计数器归零卡锁停止
  { name: 'toast_notify', frame: 84, vol: 0.5 }, // 弹出当年关键抉择标牌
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

export default function VinylCassetteRewind(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const casP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const rewP = interpolate(frame, [16, 78], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const verdictP = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const rotDeg = -rewP * 1140;
  const counterVal = Math.round(cfg.startCounter * (1 - rewP));
  const counterStr = String(counterVal).padStart(4, '0');
  const isRewinding = frame >= 16 && frame <= 78;

  return (
    <AbsoluteFill style={{ background: '#141117', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 42%, #292130 0%, #110E14 100%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 44,
        }}
      >
        {/* Top Rewind Status + Mechanical Counter */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 36,
            opacity: casP,
          }}
        >
          <div
            style={{
              padding: '12px 26px',
              borderRadius: 12,
              background: isRewinding ? 'rgba(239, 68, 68, 0.2)' : 'rgba(34, 197, 94, 0.18)',
              border: isRewinding ? '2px solid #EF4444' : '2px solid #22C55E',
              color: isRewinding ? '#FCA5A5' : '#86EFAC',
              fontFamily: cfg.monoFontFamily,
              fontSize: 28,
              fontWeight: 900,
              letterSpacing: '0.06em',
            }}
          >
            {isRewinding ? '◀◀ 正在倒带溯源 REW' : '■ 已回到初始节点 STOP'}
          </div>

          <div
            style={{
              padding: '12px 30px',
              borderRadius: 12,
              background: '#09090B',
              border: '3px solid #3F3F46',
              color: '#FACC15',
              fontFamily: cfg.monoFontFamily,
              fontSize: 40,
              fontWeight: 900,
              letterSpacing: '0.18em',
            }}
          >
            {counterStr}
          </div>
        </div>

        {/* Cassette Shell */}
        <div
          style={{
            width: 1120,
            height: 540,
            background: 'linear-gradient(160deg, #27272A 0%, #18181B 100%)',
            borderRadius: 34,
            border: '5px solid #52525B',
            boxShadow: '0 34px 80px rgba(0, 0, 0, 0.65)',
            padding: '44px 66px',
            boxSizing: 'border-box',
            position: 'relative',
            opacity: casP,
            transform: `scale(${0.9 + casP * 0.1})`,
          }}
        >
          {/* Paper Sticker */}
          <div
            style={{
              width: '100%',
              height: 340,
              background: '#FAF5E8',
              borderRadius: 20,
              border: '3px solid #E2D9C4',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Orange-Red Header Stripe */}
            <div
              style={{
                height: 92,
                background: 'linear-gradient(90deg, #EA580C 0%, #DC2626 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 40px',
              }}
            >
              <span style={{ fontSize: 34, fontWeight: 900, color: '#FFFFFF' }}>
                {cfg.tapeLabel}
              </span>
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 24,
                  fontWeight: 900,
                  color: '#FEF3C7',
                }}
              >
                SIDE A · 90 MIN
              </span>
            </div>

            {/* Spool Window */}
            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-around',
                padding: '0 90px',
                background: '#F3ECE0',
              }}
            >
              <SpoolWheel rot={rotDeg} />

              <div
                style={{
                  width: 300,
                  height: 82,
                  background: '#18181B',
                  borderRadius: 14,
                  border: '4px solid #D4D4D8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0 22px',
                  boxSizing: 'border-box',
                }}
              >
                <div
                  style={{
                    width: interpolate(rewP, [0, 1], [34, 140]),
                    height: 54,
                    background: '#3F3F46',
                    borderRadius: 8,
                  }}
                />
                <div
                  style={{
                    width: interpolate(rewP, [0, 1], [140, 34]),
                    height: 54,
                    background: '#3F3F46',
                    borderRadius: 8,
                  }}
                />
              </div>

              <SpoolWheel rot={rotDeg} />
            </div>
          </div>

          {/* Bottom Trapezoid Capstan Bar */}
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: '50%',
              marginLeft: -310,
              width: 620,
              height: 68,
              background: '#09090B',
              borderRadius: '20px 20px 0 0',
              borderTop: '4px solid #3F3F46',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-around',
              padding: '0 60px',
              boxSizing: 'border-box',
            }}
          >
            {[0, 1, 2, 3].map((h) => (
              <div
                key={h}
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  background: '#27272A',
                  border: '3px solid #52525B',
                }}
              />
            ))}
          </div>
        </div>

        {/* Verdict bar appearing after rewind completes */}
        <div
          style={{
            padding: '22px 46px',
            borderRadius: 18,
            background: 'rgba(254, 243, 199, 0.12)',
            border: '2px solid #F59E0B',
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            opacity: verdictP,
            transform: `translateY(${(1 - verdictP) * 24}px)`,
          }}
        >
          <span
            style={{
              padding: '6px 18px',
              borderRadius: 8,
              background: '#F59E0B',
              color: '#111827',
              fontSize: 22,
              fontWeight: 900,
            }}
          >
            {cfg.verdictBadge}
          </span>
          <span style={{ fontSize: 34, fontWeight: 900, color: '#FEFCE8' }}>
            {cfg.verdictText}
          </span>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
