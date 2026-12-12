import React from 'react';
import {
  Easing,
  interpolate,
  useCurrentFrame,
  Audio,
  Sequence,
  useVideoConfig,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 135,
};

export type CounterSide = {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  color: string;
};

export const CONFIG = {
  left: {
    label: '人工逐条整理',
    value: 180,
    prefix: '',
    suffix: ' 分钟',
    color: '#D9481E',
  } as CounterSide,
  right: {
    label: '自动化管线',
    value: 12,
    prefix: '',
    suffix: ' 分钟',
    color: '#2563EB',
  } as CounterSide,
  decimals: 0,
  verdict: '处理效率直接提升 15 倍',
  rollStartFrame: 10,
  rollDuration: 40,
  verdictFrame: 52,
  palette: {
    bgTop: '#F7F9FC',
    bgBottom: '#E6ECF5',
    ink: '#18181B',
    muted: '#64748B',
    accent: '#D9481E',
  },
  fontFamily:
    '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif',

  muted: false,
  sfxVolume: 0.62,
  sfxOverrides: {} as Record<string, string>,
};

export type CounterCompareBarsProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function formatNumber(val: number, dec: number): string {
  const s = val.toFixed(Math.max(0, dec));
  const [i, f] = s.split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (f ? '.' + f : '');
}


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  num_tick: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAEAAADKQBqampqampqampqampqampqampqampqamqcnJycnJycnJycnJycnJycnJycnJycnJyczs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv////////////////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAXcAAAAAAAAAylXgWbDAAAAAAD/+zDEAAAGkO9PlBEAAS6c7rMQgAB3VJoAAABg3JRuMfLMn0qQn8hPSpCN+RuepyNO9JwAQyvRpCf////nO5AMWBDgnLv4fwfW+0K22y1IJMYBAAABRHKn0uQypRCh7PMighiZVeSKcf/SGFzKwVMmy7vKyv8fTno8pM1///K9RNxRkdU3Yy4/enQYtyvChMoB9MIs9ap5qamZeGn/+zLEAwBIXMd7/MEAMPoLsLyQpk4kBKYXuqDpkUsUKwUlYSlxOOUrRk0w4ERzlNldm2iuyalrRfvyopP//cpSnOQUcr0mUEY9Ia0kgTYOZs8hE1VRERD3Wghkrg+eIBQQmEBYcaXUbd7JgiPCyJDsjmA2OHuFnRECp4KqQaOAzFj4mO//mtlYrWK1NQLJGpM1Z4iXiYdo9Y2wA/PN//syxAYACNDjdeSIcXEUnyRA8KAAtzdAkFQFEpYmtkKsrG0KwMT9DGMYy/5iCuZXmda5TJ/6rNf9l5k3DKykyzhS9I1DRywh4yKkTISq1qGEMZ6aTVa1r+Va1/a5b5QWdVZrVZFVAFD7lVGC1/K18ODV6uoKFh4qNHMtfPrTTDatyKm/IrNataqHIsUcohB9MXw3kmoAFgAIMBiCaP/7MsQEA8ZwKMpDBGhAAAA0gAAABC1VR9MoIFQzFRQWqFhUi7xUVFvwKKizYsLiN31C+Kios2LC4qRd4qKNgsJKTEFNRTMuMTAxIChiZXRhIDMpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=',
  stamp_thud: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAIAAAFnAA8PDw8PDw8PDw8PDxYWFhYWFhYWFhYWFh0dHR0dHR0dHR0dHR0kJCQkJCQkJCQkJCQrKysrKysrKysrKysrMjIyMjIyMjIyMjIyOTk5OTk5OTk5OTk5OT///////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAZoAAAAAAAABZxNhg3wAAAAAAD/+zDEAAAHMQFClBKAAReTcP8MgAIAADVof/5AUn6X853EADD7kIomLoHxd//yN+QhJCejf/9TugfPSpzoJnknD4ugfF3zh8XiZ6wfLn64iIiIiHeGZjQLa5ZAgGAAJt8SyB/E9yBMiRpNRIynSYSG2sd1mELZWy/4fDreJjXq4/rx1t42u/JoAOcBDsRM7FTX/LGTSt///5GkgEL/+zLEA4AH8GdtnMGAMRwPKfqSYADG1R228wTCZCVFQ2uVyusNHaIhh3PsYoatDz2yZmBiBS8eRGKRuUgen6QlGMAFdNRiw6PRapBQ9oR4mWg1IQgSAiXVVJQqFSQgFJCSiVCXVQqkwtFOqkubyZ990a15x//0Xv1/87+TQ0K1KIlQkHQqTPX9XYBpZ+FWihuoGsViKg6BbbarTYLA//syxAQACFxza7ijABEElS1DBNAA2JEIQEANpOPPYBhTbCgnaVQiA+UfLtoWY6BALh2bNMQIT3at/dDowknjQPKoK1FxAIFO9KWeTf/+fAinrsLK2Mt8eqqKpeMiOYuylIjADoFyByElPDirdhPSWROnHRrW7cxJFMyNjJkPV9FJmUdNIUe60AiDWx/4bERj7FmYiZYxAhGNzCfdoP/7MsQGAAiog138kYABCw+ssMMNzpFhEPaFh9MlETaOAoAhJBmkOXJjRtfpAwgcYSKAoq2665ecIMQdUlRh4zuadKqeUY8UDJ+OR7v9hO73bVNJKhBzX2RIeSxG6oyHIrCEcP6HUo7gSSoxkaEPdxAnvSNcGGCCVRjP1KwKRWRIj1xdGWfqJlntSdUlWbt/25s3qXemIQAITcAQrJf/+zDEBgAI6FtR9MMAAREY8jcKIAKLAEiqTSkiPCucD15VODM3Cf85OZrfZa1Zn9kUBCZEFHqbc8UBsWFRQLmmvuXXYSMLfYL5IVR1FUe1pUfD4eizx6IR+MWCoZADdCh/Zg+AOdAcZvHEVLFnRhfd4QQRh/wM+piPB7c8jHOgoFYT/F8iuPHQGJ/hj2hZ3zRcP6jBCsy7qpVUKKH/+zLEA4AIQDdv/JGAARgK6nqSMABIBgRAGAoTLgiBkKjKIEiZchCqqFCzqpbBmcsFVHgaPFQVAoKw6DJUFQVBV4KuLPOqPeVd//iVvwa8GUeomJYmFUQMjs7BlCIhUIRUjGjALmiVwpEj8d3SgsBxMlpdGBCqRLCJyB5SsIkjQwEnNMkPeQPVGyTBMkUQizEpFtB7J5eMWi0OhSJx//syxAOACFiRUbglgADyHh7DgjAAsGApggAAA5aYCxlwwlw2SskrfcDpkwGTXXRSxn3HLaQPOYSa45/9t05LNYNzXU4sBFMKuA3FVh2sjf+khCE5hDmEOIS8ZmoUBahRK7BgImZv4xcY+hQE1Vdm/+qWzFs36rqvG1U6qrxm2Y/2ZeMx0KAmoCdEXljyakxBTUUzLjEwMSAoYmV0Yf/7MsQHg8AAAaQAAAAgAAA0gAAABCAzKaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  num_tick: 0.057,
  stamp_thud: 0.159,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 24, vol: 0.4 }, // 双栏数字滚轮同步飙升
  { name: 'stamp_thud', frame: 54, vol: 0.68 }, // 柱高定格敲章定音差距倍数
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

export default function CounterCompareBars(props?: CounterCompareBarsProps) {
  const cfg = {
    ...CONFIG,
    ...props,
    left: { ...CONFIG.left, ...(props?.left ?? {}) },
    right: { ...CONFIG.right, ...(props?.right ?? {}) },
    palette: { ...CONFIG.palette, ...(props?.palette ?? {}) },
  };

  const frame = useCurrentFrame();
  const maxVal = Math.max(1e-9, Math.abs(cfg.left.value), Math.abs(cfg.right.value));

  const rollP = interpolate(
    frame,
    [cfg.rollStartFrame, cfg.rollStartFrame + cfg.rollDuration],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    },
  );

  // 底部结论敲章动效（stamp-slam）
  const stampT = clamp01((frame - cfg.verdictFrame) / 18);
  let verdictOpacity = 0;
  let verdictTransform = 'scale(2.2)';
  if (frame >= cfg.verdictFrame) {
    if (stampT < 0.42) {
      const q = Easing.in(Easing.cubic)(stampT / 0.42);
      verdictOpacity = clamp01(q * 3);
      verdictTransform = `scale(${(2.2 - 1.2 * q).toFixed(3)}) rotate(${(-8 + 5 * q).toFixed(2)}deg)`;
    } else if (stampT < 1) {
      const after = (stampT - 0.42) / 0.58;
      const amp = 4.5 * Math.pow(1 - after, 2);
      const sx = Math.sin(after * 22) * amp;
      const sy = Math.cos(after * 19) * amp;
      const sc = 1 - 0.05 * Math.sin(after * Math.PI) * (1 - after);
      verdictOpacity = 1;
      verdictTransform = `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0) scale(${sc.toFixed(3)}) rotate(${(-3 * (1 - after)).toFixed(2)}deg)`;
    } else {
      verdictOpacity = 1;
      verdictTransform = 'scale(1) rotate(0deg)';
    }
  }

  const sides = [cfg.left, cfg.right];
  const barMaxHeight = 196;

  return (
    <div
      style={{
        position: 'relative',
        width: 960,
        height: 540,
        overflow: 'hidden',
        background: `linear-gradient(180deg, ${cfg.palette.bgTop} 0%, ${cfg.palette.bgBottom} 100%)`,
        fontFamily: cfg.fontFamily,
      }}
    >
      {/* 极简浅网格底 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(rgba(15, 23, 42, 0.05) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          pointerEvents: 'none',
        }}
      />

      {sides.map((side, idx) => {
        const colW = 360;
        const leftX = idx === 0 ? 76 : 524;
        const slideStart = idx * 4;
        const slideP = interpolate(frame, [slideStart, slideStart + 18], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.back(1.5)),
        });
        const dir = idx === 0 ? -1 : 1;
        const tx = dir * 90 * (1 - slideP);

        const curText = `${side.prefix ?? ''}${formatNumber(side.value * rollP, cfg.decimals)}${side.suffix ?? ''}`;
        const ratio = Math.abs(side.value) / maxVal;
        const barH = rollP > 0 ? Math.max(12, barMaxHeight * ratio * rollP) : 0;

        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: leftX,
              top: 44,
              width: colW,
              height: 382,
            }}
          >
            {/* 栏标题（过冲滑入） */}
            <div
              style={{
                height: 44,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 25,
                fontWeight: 800,
                color: cfg.palette.ink,
                opacity: clamp01(slideP * 2.4),
                transform: `translate3d(${tx.toFixed(2)}px, 0, 0)`,
                whiteSpace: 'nowrap',
              }}
            >
              {side.label}
            </div>

            {/* 滚动大数字 */}
            <div
              style={{
                height: 82,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 58,
                fontWeight: 900,
                color: side.color,
                fontVariantNumeric: 'tabular-nums',
                letterSpacing: '-1.5px',
                whiteSpace: 'nowrap',
              }}
            >
              {curText}
            </div>

            {/* 柱状槽与实心柱 */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 8,
                height: barMaxHeight,
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  width: 168,
                  height: barH,
                  backgroundColor: side.color,
                  borderRadius: '10px 10px 0 0',
                  boxShadow: '0 -6px 18px rgba(15, 23, 42, 0.08)',
                }}
              />
            </div>

            {/* 基准墨线 */}
            <div
              style={{
                position: 'absolute',
                left: 20,
                right: 20,
                bottom: 4,
                height: 3.5,
                backgroundColor: cfg.palette.ink,
                transform: `scaleX(${clamp01(slideP * 1.2).toFixed(4)})`,
                transformOrigin: idx === 0 ? 'left center' : 'right center',
              }}
            />
          </div>
        );
      })}

      {/* 底部敲章定音 */}
      {cfg.verdict ? (
        <div
          style={{
            position: 'absolute',
            left: 80,
            right: 80,
            top: 446,
            height: 62,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              fontSize: 32,
              fontWeight: 900,
              color: cfg.palette.accent,
              letterSpacing: '1px',
              opacity: verdictOpacity,
              transform: verdictTransform,
              whiteSpace: 'nowrap',
            }}
          >
            {cfg.verdict}
          </div>
        </div>
      ) : null}
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
