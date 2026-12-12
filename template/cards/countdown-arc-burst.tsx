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
  durationInFrames: 108,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  preLabel: '自动化交付倒计时',
  steps: ['3', '2', '1'],
  burstTag: '✓ 交付完成',
  burstHeadline: '3 秒钟跑完原本 15 分钟的人工活',
  burstSub: '时间省下来做选品与复盘，单产效率直接拉满',
  accentColor: '#F59E0B',
  background: '#090D16',
  startFrame: 0,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.68,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  radar_ping: 'data:audio/mpeg;base64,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',
  heavy_press: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  radar_ping: 0.46,
  heavy_press: 0.36,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'radar_ping', frame: 2, vol: 0.52, rate: 0.92 }, // 倒计时 "3" 脉冲收口
  { name: 'radar_ping', frame: 18, vol: 0.56 }, // 倒计时 "2" 脉冲收口
  { name: 'radar_ping', frame: 36, vol: 0.6, rate: 1.1 }, // 倒计时 "1" 脉冲收口
  { name: 'heavy_press', frame: 54, vol: 0.72 }, // 归零瞬间圆环爆散揭晓大字
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.68, overrides }) => {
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

export default function CountdownArcBurst(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  // 0..54 countdown (18 frames per beat: 3, 2, 1)
  // 54..108 burst reveal
  const countEnd = 54;
  const isBurst = frame >= countEnd;
  const stepIdx = Math.min(2, Math.floor(frame / 18));
  const localBeat = frame - stepIdx * 18;
  const beatPop = spring({
    frame: localBeat,
    fps,
    config: { damping: 12, stiffness: 220, mass: 0.7 },
  });

  const arcP = interpolate(frame, [0, countEnd], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const ringExpand = interpolate(frame, [countEnd, countEnd + 16], [1, 1.85], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const ringFade = interpolate(frame, [countEnd, countEnd + 14], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const burstPop = spring({
    frame: Math.max(0, frame - countEnd),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  const cx = 960;
  const cy = 530;
  const r = 190;
  const circ = 2 * Math.PI * r;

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
          background: 'radial-gradient(ellipse 80% 70% at 50% 48%, #18233A 0%, #070A12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Countdown Arc Phase */}
        {ringFade > 0.01 && (
          <div style={{ position: 'absolute', inset: 0, opacity: ringFade }}>
            <div
              style={{
                position: 'absolute',
                top: 165,
                left: 0,
                right: 0,
                textAlign: 'center',
                fontSize: 36,
                fontWeight: 800,
                color: '#94A3B8',
              }}
            >
              {cfg.preLabel}
            </div>

            <svg
              width={1920}
              height={1080}
              style={{
                position: 'absolute',
                inset: 0,
                transform: `scale(${ringExpand})`,
                transformOrigin: `${cx}px ${cy}px`,
              }}
            >
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke="rgba(148, 163, 184, 0.16)"
                strokeWidth={20}
              />
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={cfg.accentColor}
                strokeWidth={20}
                strokeLinecap="round"
                strokeDasharray={`${(circ * arcP).toFixed(2)} ${circ.toFixed(2)}`}
                transform={`rotate(-90 ${cx} ${cy})`}
              />
            </svg>

            <div
              style={{
                position: 'absolute',
                left: cx - 150,
                top: cy - 115,
                width: 300,
                height: 230,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: cfg.monoFontFamily,
                fontSize: 200,
                fontWeight: 900,
                color: '#FACC15',
                transform: `scale(${0.7 + 0.3 * beatPop})`,
              }}
            >
              {cfg.steps[stepIdx]}
            </div>
          </div>
        )}

        {/* Burst Reveal Phase */}
        {isBurst && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 200px 56px',
              boxSizing: 'border-box',
              textAlign: 'center',
              gap: 30,
              opacity: burstPop,
              transform: `scale(${0.86 + 0.14 * burstPop})`,
            }}
          >
            <div
              style={{
                padding: '12px 34px',
                borderRadius: 999,
                background: '#10B981',
                color: '#052E16',
                fontSize: 32,
                fontWeight: 900,
                boxShadow: '0 14px 36px rgba(16, 185, 129, 0.35)',
              }}
            >
              {cfg.burstTag}
            </div>
            <div
              style={{
                fontSize: 82,
                fontWeight: 900,
                color: '#FFFFFF',
                lineHeight: 1.2,
              }}
            >
              {cfg.burstHeadline}
            </div>
            <div
              style={{
                fontSize: 34,
                fontWeight: 700,
                color: '#CBD5E1',
              }}
            >
              {cfg.burstSub}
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
