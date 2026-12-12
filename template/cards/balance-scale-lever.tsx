import React from 'react';
import {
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
  durationInFrames: 150,
};

export type ScaleTone = 'ink' | 'red' | 'muted' | 'blue';

export type ScaleSide = {
  value: string;
  sub?: string;
  tone?: ScaleTone;
};

export const CONFIG = {
  headline: '单次买断小单 vs 年度订阅复购池',
  leftSide: {
    value: '28 元/次',
    sub: '单次买断小单 · 停手归零',
    tone: 'muted' as ScaleTone,
  },
  rightSide: {
    value: '320 元 × 12 期',
    sub: '年度订阅复购池 · 长期留存复利',
    tone: 'red' as ScaleTone,
  },
  tipDirection: 'right' as 'left' | 'right',
  maxAngleDeg: 11.5,
  verdictText: '总产出相差 137 倍',
  tipFrame: 30,
  verdictFrame: 81,
  palette: {
    bgTop: '#F7F9FC',
    bgBottom: '#E3EAF3',
    ink: '#18181B',
    muted: '#64748B',
    tail: '#475569',
    red: '#D9481E',
    blue: '#2563EB',
    paper: '#FFFFFF',
  },
  fontFamily:
    '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif',

  muted: false,
  sfxVolume: 0.64,
  sfxOverrides: {} as Record<string, string>,
};

export type BalanceScaleLeverProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);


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
  { name: 'gear_ratchet', frame: 32, vol: 0.48 }, // 天平支点受复购总量驱动开始倾斜
  { name: 'stamp_thud', frame: 82, vol: 0.7 }, // 底层拍板杠杆结论重砸定音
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

export default function BalanceScaleLever(props?: BalanceScaleLeverProps) {
  const cfg = {
    ...CONFIG,
    ...props,
    leftSide: { ...CONFIG.leftSide, ...(props?.leftSide ?? {}) },
    rightSide: { ...CONFIG.rightSide, ...(props?.rightSide ?? {}) },
    palette: { ...CONFIG.palette, ...(props?.palette ?? {}) },
  };

  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enterSpring = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 170, mass: 0.85 },
  });

  const tipSpring = spring({
    frame: Math.max(0, frame - cfg.tipFrame),
    fps,
    config: { damping: 11, stiffness: 125, mass: 0.9 },
  });

  const verdictPop = spring({
    frame: Math.max(0, frame - cfg.verdictFrame),
    fps,
    config: { damping: 14, stiffness: 195, mass: 0.85 },
  });

  const idleSway = Math.sin(frame * 0.085) * 1.4;
  const targetAngle = cfg.tipDirection === 'left' ? -cfg.maxAngleDeg : cfg.maxAngleDeg;
  const angleDeg = idleSway + targetAngle * tipSpring;
  const rad = (angleDeg * Math.PI) / 180;

  const pivotX = 480;
  const pivotY = 200;
  const armLen = 215;
  const leftTipX = pivotX - Math.cos(rad) * armLen;
  const leftTipY = pivotY - Math.sin(rad) * armLen;
  const rightTipX = pivotX + Math.cos(rad) * armLen;
  const rightTipY = pivotY + Math.sin(rad) * armLen;

  const sideColor = (t?: ScaleTone): string => {
    if (t === 'red') return cfg.palette.red;
    if (t === 'blue') return cfg.palette.blue;
    if (t === 'muted') return cfg.palette.muted;
    return cfg.palette.ink;
  };

  return (
    <div
      style={{
        position: 'relative',
        width: 960,
        height: 540,
        overflow: 'hidden',
        background: `linear-gradient(165deg, ${cfg.palette.bgTop} 0%, ${cfg.palette.bgBottom} 100%)`,
        fontFamily: cfg.fontFamily,
      }}
    >
      {/* 浅十字点阵背景 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(rgba(37, 99, 235, 0.09) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          pointerEvents: 'none',
        }}
      />

      {cfg.headline ? (
        <div
          style={{
            position: 'absolute',
            left: 60,
            right: 60,
            top: 46,
            textAlign: 'center',
            fontSize: 25,
            fontWeight: 900,
            color: cfg.palette.ink,
            opacity: clamp01(enterSpring * 1.4),
            transform: `translate3d(0, ${((1 - enterSpring) * 10).toFixed(1)}px, 0)`,
          }}
        >
          {cfg.headline}
        </div>
      ) : null}

      {/* 物理天平支架与横梁 */}
      <svg
        width={960}
        height={540}
        viewBox="0 0 960 540"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          opacity: clamp01(enterSpring * 1.4),
        }}
      >
        <path d={`M ${pivotX} ${pivotY} L ${pivotX - 22} 348 H ${pivotX + 22} Z`} fill="#CBD5E1" />
        <rect x={pivotX - 70} y={348} width={140} height={8} rx={4} fill="#64748B" />
        <line
          x1={leftTipX}
          y1={leftTipY}
          x2={rightTipX}
          y2={rightTipY}
          stroke="#18181B"
          strokeWidth={6}
          strokeLinecap="round"
        />
        <circle cx={pivotX} cy={pivotY} r={11} fill={cfg.palette.red} />
        <circle cx={pivotX} cy={pivotY} r={4} fill="#FFFFFF" />
        <line x1={leftTipX} y1={leftTipY} x2={leftTipX} y2={leftTipY + 42} stroke="#64748B" strokeWidth={2.5} />
        <line x1={rightTipX} y1={rightTipY} x2={rightTipX} y2={rightTipY + 42} stroke="#64748B" strokeWidth={2.5} />
      </svg>

      {/* 左托盘（自稳水平） */}
      <div
        style={{
          position: 'absolute',
          left: leftTipX - 128,
          top: leftTipY + 42,
          width: 256,
          textAlign: 'center',
          backgroundColor: 'rgba(255, 255, 255, 0.92)',
          padding: '15px 16px',
          borderRadius: 12,
          borderTop: `4px solid ${sideColor(cfg.leftSide.tone)}`,
          boxShadow: '0 10px 24px rgba(15, 23, 42, 0.10)',
          opacity: clamp01(enterSpring * 1.4),
        }}
      >
        <div
          style={{
            fontSize: 30,
            fontWeight: 900,
            color: sideColor(cfg.leftSide.tone),
            lineHeight: 1.1,
            whiteSpace: 'nowrap',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {cfg.leftSide.value}
        </div>
        {cfg.leftSide.sub ? (
          <div
            style={{
              marginTop: 6,
              fontSize: 14.5,
              fontWeight: 700,
              color: cfg.palette.tail,
              whiteSpace: 'nowrap',
            }}
          >
            {cfg.leftSide.sub}
          </div>
        ) : null}
      </div>

      {/* 右托盘（自稳水平） */}
      <div
        style={{
          position: 'absolute',
          left: rightTipX - 128,
          top: rightTipY + 42,
          width: 256,
          textAlign: 'center',
          backgroundColor: 'rgba(255, 255, 255, 0.97)',
          padding: '15px 16px',
          borderRadius: 12,
          borderTop: `4px solid ${sideColor(cfg.rightSide.tone)}`,
          boxShadow: '0 14px 30px rgba(15, 23, 42, 0.14)',
          opacity: clamp01(enterSpring * 1.4),
        }}
      >
        <div
          style={{
            fontSize: 28,
            fontWeight: 900,
            color: sideColor(cfg.rightSide.tone),
            lineHeight: 1.1,
            whiteSpace: 'nowrap',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {cfg.rightSide.value}
        </div>
        {cfg.rightSide.sub ? (
          <div
            style={{
              marginTop: 6,
              fontSize: 14.5,
              fontWeight: 700,
              color: cfg.palette.ink,
              whiteSpace: 'nowrap',
            }}
          >
            {cfg.rightSide.sub}
          </div>
        ) : null}
      </div>

      {/* 底部高潮拍板结论 */}
      {frame >= cfg.verdictFrame - 2 ? (
        <div
          style={{
            position: 'absolute',
            left: 160,
            right: 160,
            top: 406,
            textAlign: 'center',
            opacity: clamp01(verdictPop * 1.25),
            transform: `scale(${(0.86 + 0.14 * verdictPop).toFixed(4)})`,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              fontSize: 34,
              fontWeight: 900,
              color: cfg.palette.red,
              letterSpacing: '1.2px',
              backgroundColor: 'rgba(255, 255, 255, 0.85)',
              padding: '6px 26px',
              borderRadius: 999,
              border: '1.5px solid rgba(217, 72, 30, 0.25)',
              boxShadow: '0 8px 20px rgba(217, 72, 30, 0.12)',
            }}
          >
            {cfg.verdictText}
          </div>
        </div>
      ) : null}
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
