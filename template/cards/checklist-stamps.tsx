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
} as const;

export type ChecklistIconType = 'shield' | 'layers' | 'coins';

export interface ChecklistStampItem {
  title: string;
  subtitle: string;
  stamp: string;
  icon: ChecklistIconType;
}

export const CONFIG = {
  question: '轻量订阅模式：三大零门槛优势',
  items: [
    {
      title: '无需预存保证金',
      subtitle: '零资金占压，按需开通即用',
      stamp: '零预付',
      icon: 'shield' as ChecklistIconType,
    },
    {
      title: '无需自建服务器',
      subtitle: '全托管弹性扩容，免运维',
      stamp: '免部署',
      icon: 'layers' as ChecklistIconType,
    },
    {
      title: '按实际调用结算',
      subtitle: '用多少算多少，拒绝闲置浪费',
      stamp: '真透明',
      icon: 'coins' as ChecklistIconType,
    },
  ],
  triggerFrames: [10, 38, 66],
  stampDelayFrames: 6,
  palette: {
    ink: '#18181B',
    muted: '#64748B',
    red: '#D9481E',
    green: '#15803D',
    blue: '#2563EB',
  },

  muted: false,
  sfxVolume: 0.66,
  sfxOverrides: {} as Record<string, string>,
};

export type ChecklistStampsProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function renderIcon(
  icon: ChecklistIconType,
  active: boolean,
  palette: typeof CONFIG.palette,
): React.ReactNode {
  const stroke = palette.ink;
  const accent = active ? palette.red : '#94A3B8';

  if (icon === 'shield') {
    return (
      <svg width={62} height={62} viewBox="0 0 112 112" fill="none">
        <path
          d="M 56 16 L 88 28 V 54 C 88 74 73 90 56 97 C 39 90 24 74 24 54 V 28 Z"
          stroke={stroke}
          strokeWidth={4.5}
          fill="#FFFFFF"
          strokeLinejoin="round"
        />
        <path
          d="M 42 56 L 52 67 L 72 44"
          stroke={active ? palette.green : stroke}
          strokeWidth={5.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (icon === 'layers') {
    return (
      <svg width={62} height={62} viewBox="0 0 112 112" fill="none">
        <polygon
          points="56,18 92,36 56,54 20,36"
          stroke={stroke}
          strokeWidth={4.5}
          fill="#FFFFFF"
          strokeLinejoin="round"
        />
        <path
          d="M 20 56 L 56 74 L 92 56"
          stroke={active ? palette.blue : stroke}
          strokeWidth={4.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 20 76 L 56 94 L 92 76"
          stroke={accent}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg width={62} height={62} viewBox="0 0 112 112" fill="none">
      <circle cx={48} cy={52} r={26} stroke={stroke} strokeWidth={4.5} fill="#FFFFFF" />
      <path
        d="M 39 42 L 48 53 L 57 42 M 40 55 H 56 M 40 62 H 56 M 48 53 V 68"
        stroke={accent}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={72} cy={68} r={20} stroke={accent} strokeWidth={4} fill="#FFF7ED" />
      <path
        d="M 65 62 L 72 70 L 79 62 M 72 70 V 79"
        stroke={accent}
        strokeWidth={3.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  stamp_thud: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAIAAAFnAA8PDw8PDw8PDw8PDxYWFhYWFhYWFhYWFh0dHR0dHR0dHR0dHR0kJCQkJCQkJCQkJCQrKysrKysrKysrKysrMjIyMjIyMjIyMjIyOTk5OTk5OTk5OTk5OT///////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAZoAAAAAAAABZxNhg3wAAAAAAD/+zDEAAAHMQFClBKAAReTcP8MgAIAADVof/5AUn6X853EADD7kIomLoHxd//yN+QhJCejf/9TugfPSpzoJnknD4ugfF3zh8XiZ6wfLn64iIiIiHeGZjQLa5ZAgGAAJt8SyB/E9yBMiRpNRIynSYSG2sd1mELZWy/4fDreJjXq4/rx1t42u/JoAOcBDsRM7FTX/LGTSt///5GkgEL/+zLEA4AH8GdtnMGAMRwPKfqSYADG1R228wTCZCVFQ2uVyusNHaIhh3PsYoatDz2yZmBiBS8eRGKRuUgen6QlGMAFdNRiw6PRapBQ9oR4mWg1IQgSAiXVVJQqFSQgFJCSiVCXVQqkwtFOqkubyZ990a15x//0Xv1/87+TQ0K1KIlQkHQqTPX9XYBpZ+FWihuoGsViKg6BbbarTYLA//syxAQACFxza7ijABEElS1DBNAA2JEIQEANpOPPYBhTbCgnaVQiA+UfLtoWY6BALh2bNMQIT3at/dDowknjQPKoK1FxAIFO9KWeTf/+fAinrsLK2Mt8eqqKpeMiOYuylIjADoFyByElPDirdhPSWROnHRrW7cxJFMyNjJkPV9FJmUdNIUe60AiDWx/4bERj7FmYiZYxAhGNzCfdoP/7MsQGAAiog138kYABCw+ssMMNzpFhEPaFh9MlETaOAoAhJBmkOXJjRtfpAwgcYSKAoq2665ecIMQdUlRh4zuadKqeUY8UDJ+OR7v9hO73bVNJKhBzX2RIeSxG6oyHIrCEcP6HUo7gSSoxkaEPdxAnvSNcGGCCVRjP1KwKRWRIj1xdGWfqJlntSdUlWbt/25s3qXemIQAITcAQrJf/+zDEBgAI6FtR9MMAAREY8jcKIAKLAEiqTSkiPCucD15VODM3Cf85OZrfZa1Zn9kUBCZEFHqbc8UBsWFRQLmmvuXXYSMLfYL5IVR1FUe1pUfD4eizx6IR+MWCoZADdCh/Zg+AOdAcZvHEVLFnRhfd4QQRh/wM+piPB7c8jHOgoFYT/F8iuPHQGJ/hj2hZ3zRcP6jBCsy7qpVUKKH/+zLEA4AIQDdv/JGAARgK6nqSMABIBgRAGAoTLgiBkKjKIEiZchCqqFCzqpbBmcsFVHgaPFQVAoKw6DJUFQVBV4KuLPOqPeVd//iVvwa8GUeomJYmFUQMjs7BlCIhUIRUjGjALmiVwpEj8d3SgsBxMlpdGBCqRLCJyB5SsIkjQwEnNMkPeQPVGyTBMkUQizEpFtB7J5eMWi0OhSJx//syxAOACFiRUbglgADyHh7DgjAAsGApggAAA5aYCxlwwlw2SskrfcDpkwGTXXRSxn3HLaQPOYSa45/9t05LNYNzXU4sBFMKuA3FVh2sjf+khCE5hDmEOIS8ZmoUBahRK7BgImZv4xcY+hQE1Vdm/+qWzFs36rqvG1U6qrxm2Y/2ZeMx0KAmoCdEXljyakxBTUUzLjEwMSAoYmV0Yf/7MsQHg8AAAaQAAAAgAAA0gAAABCAzKaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  stamp_thud: 0.159,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'stamp_thud', frame: 16, vol: 0.7, rate: 0.96 }, // 第一列优势绿色印章砸落
  { name: 'stamp_thud', frame: 44, vol: 0.72 }, // 第二列优势绿色印章砸落
  { name: 'stamp_thud', frame: 72, vol: 0.76, rate: 1.05 }, // 第三列优势绿色印章砸落
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.66, overrides }) => {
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

export default function ChecklistStamps(props?: ChecklistStampsProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const question = props?.question ?? CONFIG.question;
  const items = props?.items ?? CONFIG.items;
  const triggerFrames = props?.triggerFrames ?? CONFIG.triggerFrames;
  const stampDelayFrames = props?.stampDelayFrames ?? CONFIG.stampDelayFrames;
  const palette = props?.palette ?? CONFIG.palette;

  const titleP = interpolate(frame, [0, 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const colLefts = [74, 358, 642];

  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(180deg, #F7F9FC 0%, #EEF2F7 65%, #E3EAF3 100%)',
        fontFamily:
          '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif',
        overflow: 'hidden',
      }}
    >
      <svg
        width={960}
        height={540}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <defs>
          <pattern id="tsk-grid-stamps" width={24} height={24} patternUnits="userSpaceOnUse">
            <path
              d="M 10 12 H 14 M 12 10 V 14"
              stroke="rgba(37, 99, 235, 0.11)"
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect width={960} height={540} fill="url(#tsk-grid-stamps)" />
      </svg>

      {/* 左对齐主标题 */}
      <div
        style={{
          position: 'absolute',
          left: 74,
          top: 50,
          fontSize: 24,
          fontWeight: 900,
          color: palette.ink,
          letterSpacing: '-0.3px',
          opacity: titleP,
          transform: `translate3d(0, ${((1 - titleP) * 10).toFixed(2)}px, 0)`,
        }}
      >
        {question}
      </div>

      {/* 三栏无箭头卡片 */}
      {items.slice(0, 3).map((item, idx) => {
        const triggerF = triggerFrames[idx] ?? 10 + idx * 28;
        const reached = frame >= triggerF;
        const pop = reached
          ? spring({
              frame: frame - triggerF,
              fps,
              config: { damping: 14, stiffness: 195, mass: 0.8 },
            })
          : 0;

        const stampFrame = triggerF + stampDelayFrames;
        const stampSpring =
          frame >= stampFrame
            ? spring({
                frame: frame - stampFrame,
                fps,
                config: { damping: 11, stiffness: 240, mass: 0.7 },
              })
            : 0;

        const opacity = reached ? 0.24 + 0.76 * clamp01(pop * 1.25) : 0.24;
        const scale = reached ? 0.94 + 0.06 * pop : 0.94;

        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: colLefts[idx] ?? 74 + idx * 284,
              top: 112,
              width: 244,
              height: 316,
              backgroundColor: reached ? '#FFFFFF' : 'rgba(255, 255, 255, 0.72)',
              border: `2px solid ${reached ? palette.ink : 'rgba(148, 163, 184, 0.4)'}`,
              borderRadius: 16,
              boxShadow: reached ? '0 14px 30px rgba(15, 23, 42, 0.11)' : 'none',
              padding: '20px 18px 22px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'space-between',
              textAlign: 'center',
              opacity,
              transform: `scale(${scale.toFixed(4)})`,
            }}
          >
            <div
              style={{
                alignSelf: 'flex-start',
                fontSize: 22,
                fontWeight: 900,
                color: reached ? 'rgba(217, 72, 30, 0.26)' : 'rgba(148, 163, 184, 0.28)',
                lineHeight: 1,
              }}
            >
              {`0${idx + 1}`}
            </div>

            <div>{renderIcon(item.icon, reached, palette)}</div>

            <div>
              <div style={{ fontSize: 19, fontWeight: 900, color: palette.ink, lineHeight: 1.25 }}>
                {item.title}
              </div>
              <div
                style={{
                  marginTop: 7,
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: palette.muted,
                  lineHeight: 1.4,
                }}
              >
                {item.subtitle}
              </div>
            </div>

            <div
              style={{
                padding: '5px 16px',
                borderRadius: 8,
                border: `2px solid ${reached ? palette.green : '#94A3B8'}`,
                backgroundColor: reached ? '#F0FDF4' : '#F8FAFC',
                color: reached ? palette.green : '#94A3B8',
                fontSize: 13.5,
                fontWeight: 900,
                transform: `rotate(-3deg) scale(${(0.8 + 0.2 * stampSpring).toFixed(4)})`,
              }}
            >
              {item.stamp}
            </div>
          </div>
        );
      })}
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
