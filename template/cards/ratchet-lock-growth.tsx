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
  title: '好生意自带「棘轮效应」：每次增量都被死死锁住防回撤',
  steps: [
    { step: '+01', title: '沉淀第一批复购老客', val: '底盘稳固 30%' },
    { step: '+02', title: '跑通自动化交付流程', val: '效率稳固 65%' },
    { step: '+03', title: '触发老带新自然口碑网', val: '资产锁死 100%' },
  ],
  lockLabel: '止回棘爪死锁 · 遇到淡季也不退回起点',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.64,
  sfxOverrides: {} as Record<string, string>,
};

function buildRatchetPath(teeth: number, outerR: number, innerR: number): string {
  const step = (Math.PI * 2) / teeth;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.85;
    pts.push(
      `${i === 0 ? 'M' : 'L'} ${(Math.cos(a0) * innerR).toFixed(2)} ${(Math.sin(a0) * innerR).toFixed(2)}`,
      `L ${(Math.cos(a1) * outerR).toFixed(2)} ${(Math.sin(a1) * outerR).toFixed(2)}`,
    );
  }
  return pts.join(' ') + ' Z';
}

const RATCHET_PATH = buildRatchetPath(12, 235, 178);


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  gear_ratchet: 'data:audio/mpeg;base64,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',
  stamp_thud: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAIAAAFnAA8PDw8PDw8PDw8PDxYWFhYWFhYWFhYWFh0dHR0dHR0dHR0dHR0kJCQkJCQkJCQkJCQrKysrKysrKysrKysrMjIyMjIyMjIyMjIyOTk5OTk5OTk5OTk5OT///////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAZoAAAAAAAABZxNhg3wAAAAAAD/+zDEAAAHMQFClBKAAReTcP8MgAIAADVof/5AUn6X853EADD7kIomLoHxd//yN+QhJCejf/9TugfPSpzoJnknD4ugfF3zh8XiZ6wfLn64iIiIiHeGZjQLa5ZAgGAAJt8SyB/E9yBMiRpNRIynSYSG2sd1mELZWy/4fDreJjXq4/rx1t42u/JoAOcBDsRM7FTX/LGTSt///5GkgEL/+zLEA4AH8GdtnMGAMRwPKfqSYADG1R228wTCZCVFQ2uVyusNHaIhh3PsYoatDz2yZmBiBS8eRGKRuUgen6QlGMAFdNRiw6PRapBQ9oR4mWg1IQgSAiXVVJQqFSQgFJCSiVCXVQqkwtFOqkubyZ990a15x//0Xv1/87+TQ0K1KIlQkHQqTPX9XYBpZ+FWihuoGsViKg6BbbarTYLA//syxAQACFxza7ijABEElS1DBNAA2JEIQEANpOPPYBhTbCgnaVQiA+UfLtoWY6BALh2bNMQIT3at/dDowknjQPKoK1FxAIFO9KWeTf/+fAinrsLK2Mt8eqqKpeMiOYuylIjADoFyByElPDirdhPSWROnHRrW7cxJFMyNjJkPV9FJmUdNIUe60AiDWx/4bERj7FmYiZYxAhGNzCfdoP/7MsQGAAiog138kYABCw+ssMMNzpFhEPaFh9MlETaOAoAhJBmkOXJjRtfpAwgcYSKAoq2665ecIMQdUlRh4zuadKqeUY8UDJ+OR7v9hO73bVNJKhBzX2RIeSxG6oyHIrCEcP6HUo7gSSoxkaEPdxAnvSNcGGCCVRjP1KwKRWRIj1xdGWfqJlntSdUlWbt/25s3qXemIQAITcAQrJf/+zDEBgAI6FtR9MMAAREY8jcKIAKLAEiqTSkiPCucD15VODM3Cf85OZrfZa1Zn9kUBCZEFHqbc8UBsWFRQLmmvuXXYSMLfYL5IVR1FUe1pUfD4eizx6IR+MWCoZADdCh/Zg+AOdAcZvHEVLFnRhfd4QQRh/wM+piPB7c8jHOgoFYT/F8iuPHQGJ/hj2hZ3zRcP6jBCsy7qpVUKKH/+zLEA4AIQDdv/JGAARgK6nqSMABIBgRAGAoTLgiBkKjKIEiZchCqqFCzqpbBmcsFVHgaPFQVAoKw6DJUFQVBV4KuLPOqPeVd//iVvwa8GUeomJYmFUQMjs7BlCIhUIRUjGjALmiVwpEj8d3SgsBxMlpdGBCqRLCJyB5SsIkjQwEnNMkPeQPVGyTBMkUQizEpFtB7J5eMWi0OhSJx//syxAOACFiRUbglgADyHh7DgjAAsGApggAAA5aYCxlwwlw2SskrfcDpkwGTXXRSxn3HLaQPOYSa45/9t05LNYNzXU4sBFMKuA3FVh2sjf+khCE5hDmEOIS8ZmoUBahRK7BgImZv4xcY+hQE1Vdm/+qWzFs36rqvG1U6qrxm2Y/2ZeMx0KAmoCdEXljyakxBTUUzLjEwMSAoYmV0Yf/7MsQHg8AAAaQAAAAgAAA0gAAABCAzKaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  gear_ratchet: 0.28,
  stamp_thud: 0.159,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'gear_ratchet', frame: 18, vol: 0.52, rate: 0.94 }, // 棘轮顺时针第 1 格咔哒锁死推进
  { name: 'gear_ratchet', frame: 36, vol: 0.56 }, // 棘轮顺时针第 2 格咔哒锁死推进
  { name: 'gear_ratchet', frame: 54, vol: 0.6, rate: 1.08 }, // 棘轮顺时针第 3 格咔哒锁死推进
  { name: 'stamp_thud', frame: 74, vol: 0.74 }, // 逆向冲击被钢制棘爪死死卡锁弹回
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

export default function RatchetLockGrowth(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  // 3 forward clicks during [16..70], then small reverse bounce against pawl at [76..92]
  const s1 = interpolate(frame, [16, 30], [0, 30], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const s2 = interpolate(frame, [34, 48], [0, 30], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const s3 = interpolate(frame, [52, 66], [0, 30], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const kickBack = interpolate(frame, [74, 81, 90], [0, -5, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const wheelDeg = s1 + s2 + s3 + kickBack;

  // Pawl lifts slightly during each tooth passage
  const lift1 = Math.sin(interpolate(frame, [16, 30], [0, Math.PI], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })) * 12;
  const lift2 = Math.sin(interpolate(frame, [34, 48], [0, Math.PI], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })) * 12;
  const lift3 = Math.sin(interpolate(frame, [52, 66], [0, Math.PI], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })) * 12;
  const pawlRot = -(lift1 + lift2 + lift3);

  const lockGlow = interpolate(frame, [74, 82, 102], [0, 1, 0.75], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ background: '#0A0F17', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 36% 48%, #182336 0%, #080C12 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 56,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left: Ratchet Wheel + Locking Pawl SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Guide rotation arc */}
          <path
            d="M 330 330 A 280 280 0 0 1 780 350"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="5"
            strokeDasharray="12 10"
            opacity="0.7"
          />
          <polygon points="786,362 764,342 794,332" fill="#38BDF8" opacity="0.85" />
          <text x="550" y="242" textAnchor="middle" fill="#7DD3FC" fontSize="24" fontWeight="900">
            复利单向推进 ↻
          </text>

          {/* Ratchet wheel at (550, 560) */}
          <g transform={`translate(550, 560) rotate(${wheelDeg})`}>
            <path d={RATCHET_PATH} fill="#1E293B" stroke="#38BDF8" strokeWidth="6" />
            <circle r="118" fill="#0F172A" stroke="#7DD3FC" strokeWidth="4" />
            <circle r="34" fill="#38BDF8" />
          </g>

          {/* Locking Pawl anchored at (820, 440) engaging wheel tooth */}
          <g transform={`translate(835, 445) rotate(${pawlRot})`}>
            <path
              d="M 0 0 L -116 34 L -102 68 L 16 26 Z"
              fill={lockGlow > 0.2 ? '#10B981' : '#F59E0B'}
              stroke="#FEFCE8"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <circle cx="0" cy="12" r="20" fill="#334155" stroke="#E2E8F0" strokeWidth="4" />
          </g>

          {/* Impact Shield Flash at Pawl tip when kickback hits */}
          <circle
            cx="725"
            cy="486"
            r={24 + lockGlow * 34}
            fill="none"
            stroke="#34D399"
            strokeWidth="6"
            opacity={lockGlow}
          />
        </svg>

        {/* Pawl Lock Status Callout below wheel */}
        <div
          style={{
            position: 'absolute',
            left: 245,
            bottom: 84,
            width: 620,
            padding: '18px 30px',
            borderRadius: 16,
            background: lockGlow > 0.2 ? 'rgba(16, 185, 129, 0.18)' : 'rgba(245, 158, 11, 0.14)',
            border: `2px solid ${lockGlow > 0.2 ? '#34D399' : '#FBBF24'}`,
            textAlign: 'center',
            fontSize: 27,
            fontWeight: 900,
            color: lockGlow > 0.2 ? '#ECFDF5' : '#FEF3C7',
          }}
        >
          🔒 {cfg.lockLabel}
        </div>

        {/* Right: 3 Locked Asset Tiers */}
        <div
          style={{
            position: 'absolute',
            left: 980,
            top: 230,
            right: 120,
            display: 'flex',
            flexDirection: 'column',
            gap: 32,
          }}
        >
          {cfg.steps.map((st, idx) => {
            const trig = 20 + idx * 18;
            const p = spring({
              frame: Math.max(0, frame - trig),
              fps,
              config: { damping: 16, stiffness: 170 },
            });
            return (
              <div
                key={idx}
                style={{
                  padding: '32px 36px',
                  borderRadius: 22,
                  background: idx === 2 ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.22), rgba(15, 23, 42, 0.94))' : 'rgba(30, 41, 59, 0.85)',
                  border: `2.5px solid ${idx === 2 ? '#34D399' : '#38BDF8'}`,
                  boxShadow: '0 18px 42px rgba(0, 0, 0, 0.38)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  opacity: p,
                  transform: `translateX(${(1 - p) * 32}px)`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
                  <span
                    style={{
                      padding: '8px 18px',
                      borderRadius: 12,
                      background: idx === 2 ? '#10B981' : '#0EA5E9',
                      color: '#090D14',
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 24,
                      fontWeight: 900,
                    }}
                  >
                    {st.step}
                  </span>
                  <span style={{ fontSize: 33, fontWeight: 900, color: '#F8FAFC' }}>
                    {st.title}
                  </span>
                </div>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 27,
                    fontWeight: 900,
                    color: idx === 2 ? '#34D399' : '#7DD3FC',
                  }}
                >
                  🔒 {st.val}
                </span>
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
