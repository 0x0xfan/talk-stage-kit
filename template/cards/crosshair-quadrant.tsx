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
  durationInFrames: 144,
} as const;

export interface QuadrantSpec {
  indexLabel: string;
  problem: string;
  solution: string;
  badge: string;
}

export const CONFIG = {
  quadrants: [
    {
      indexLabel: '01',
      problem: '开头 3 秒流失',
      solution: '首帧亮出强反差钩子',
      badge: '黄金前3秒',
    },
    {
      indexLabel: '02',
      problem: '中段节奏拖沓',
      solution: '每 4 秒切镜推拉不冷场',
      badge: '呼吸节拍',
    },
    {
      indexLabel: '03',
      problem: '论据无实图',
      solution: '紧裁数据截图配红框标注',
      badge: '核心卡点 · 重点排查',
    },
    {
      indexLabel: '04',
      problem: '结尾无转化',
      solution: '收口留清单一键收藏',
      badge: '互动收口',
    },
  ] as QuadrantSpec[],
  activeQuadrant: 2,
  tourFrames: [16, 40, 64],
  inactiveOpacity: 0.22,
  palette: {
    ink: '#18181B',
    muted: '#64748B',
    red: '#D9481E',
    yellow: 'rgba(250, 204, 21, 0.88)',
  },

  muted: false,
  sfxVolume: 0.56,
  sfxOverrides: {} as Record<string, string>,
};

export type CrosshairQuadrantProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function renderProofMiniCard(accentColor: string): React.ReactNode {
  return (
    <div
      style={{
        width: 118,
        height: 112,
        borderRadius: 10,
        backgroundColor: '#FFFFFF',
        border: '1.5px solid rgba(24, 24, 27, 0.16)',
        boxShadow: '0 12px 26px rgba(24, 24, 27, 0.18)',
        transform: 'rotate(2.2deg)',
        padding: 10,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        flexShrink: 0,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 9.5, fontWeight: 900, color: '#64748B' }}>实证截图</span>
        <span
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            backgroundColor: '#15803D',
          }}
        />
      </div>
      <svg width={96} height={54} viewBox="0 0 96 54" fill="none">
        <rect x={2} y={36} width={16} height={14} rx={2} fill="#CBD5E1" />
        <rect x={24} y={26} width={16} height={24} rx={2} fill="#94A3B8" />
        <rect x={46} y={16} width={16} height={34} rx={2} fill="#2563EB" />
        <rect x={68} y={6} width={16} height={44} rx={2} fill={accentColor} />
        <rect
          x={65}
          y={3}
          width={22}
          height={49}
          rx={3}
          stroke={accentColor}
          strokeWidth={2}
          strokeDasharray="3 2"
        />
      </svg>
      <div style={{ fontSize: 9.5, fontWeight: 900, color: accentColor, textAlign: 'right' }}>
        ROI +38.4%
      </div>
    </div>
  );
}


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  pen_scribble: 'data:audio/mpeg;base64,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',
  stamp_thud: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAIAAAFnAA8PDw8PDw8PDw8PDxYWFhYWFhYWFhYWFh0dHR0dHR0dHR0dHR0kJCQkJCQkJCQkJCQrKysrKysrKysrKysrMjIyMjIyMjIyMjIyOTk5OTk5OTk5OTk5OT///////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAZoAAAAAAAABZxNhg3wAAAAAAD/+zDEAAAHMQFClBKAAReTcP8MgAIAADVof/5AUn6X853EADD7kIomLoHxd//yN+QhJCejf/9TugfPSpzoJnknD4ugfF3zh8XiZ6wfLn64iIiIiHeGZjQLa5ZAgGAAJt8SyB/E9yBMiRpNRIynSYSG2sd1mELZWy/4fDreJjXq4/rx1t42u/JoAOcBDsRM7FTX/LGTSt///5GkgEL/+zLEA4AH8GdtnMGAMRwPKfqSYADG1R228wTCZCVFQ2uVyusNHaIhh3PsYoatDz2yZmBiBS8eRGKRuUgen6QlGMAFdNRiw6PRapBQ9oR4mWg1IQgSAiXVVJQqFSQgFJCSiVCXVQqkwtFOqkubyZ990a15x//0Xv1/87+TQ0K1KIlQkHQqTPX9XYBpZ+FWihuoGsViKg6BbbarTYLA//syxAQACFxza7ijABEElS1DBNAA2JEIQEANpOPPYBhTbCgnaVQiA+UfLtoWY6BALh2bNMQIT3at/dDowknjQPKoK1FxAIFO9KWeTf/+fAinrsLK2Mt8eqqKpeMiOYuylIjADoFyByElPDirdhPSWROnHRrW7cxJFMyNjJkPV9FJmUdNIUe60AiDWx/4bERj7FmYiZYxAhGNzCfdoP/7MsQGAAiog138kYABCw+ssMMNzpFhEPaFh9MlETaOAoAhJBmkOXJjRtfpAwgcYSKAoq2665ecIMQdUlRh4zuadKqeUY8UDJ+OR7v9hO73bVNJKhBzX2RIeSxG6oyHIrCEcP6HUo7gSSoxkaEPdxAnvSNcGGCCVRjP1KwKRWRIj1xdGWfqJlntSdUlWbt/25s3qXemIQAITcAQrJf/+zDEBgAI6FtR9MMAAREY8jcKIAKLAEiqTSkiPCucD15VODM3Cf85OZrfZa1Zn9kUBCZEFHqbc8UBsWFRQLmmvuXXYSMLfYL5IVR1FUe1pUfD4eizx6IR+MWCoZADdCh/Zg+AOdAcZvHEVLFnRhfd4QQRh/wM+piPB7c8jHOgoFYT/F8iuPHQGJ/hj2hZ3zRcP6jBCsy7qpVUKKH/+zLEA4AIQDdv/JGAARgK6nqSMABIBgRAGAoTLgiBkKjKIEiZchCqqFCzqpbBmcsFVHgaPFQVAoKw6DJUFQVBV4KuLPOqPeVd//iVvwa8GUeomJYmFUQMjs7BlCIhUIRUjGjALmiVwpEj8d3SgsBxMlpdGBCqRLCJyB5SsIkjQwEnNMkPeQPVGyTBMkUQizEpFtB7J5eMWi0OhSJx//syxAOACFiRUbglgADyHh7DgjAAsGApggAAA5aYCxlwwlw2SskrfcDpkwGTXXRSxn3HLaQPOYSa45/9t05LNYNzXU4sBFMKuA3FVh2sjf+khCE5hDmEOIS8ZmoUBahRK7BgImZv4xcY+hQE1Vdm/+qWzFs36rqvG1U6qrxm2Y/2ZeMx0KAmoCdEXljyakxBTUUzLjEwMSAoYmV0Yf/7MsQHg8AAAaQAAAAgAAA0gAAABCAzKaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  pen_scribble: 0.26,
  stamp_thud: 0.159,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'pen_scribble', frame: 42, vol: 0.48 }, // 目标诊断象限荧光刷重点
  { name: 'stamp_thud', frame: 64, vol: 0.62 }, // 象限核心结论锁死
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

export default function CrosshairQuadrant(props?: CrosshairQuadrantProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const quadrants = props?.quadrants ?? CONFIG.quadrants;
  const activeQuadrant = props?.activeQuadrant ?? CONFIG.activeQuadrant;
  const tourFrames = props?.tourFrames ?? CONFIG.tourFrames;
  const inactiveOpacity = props?.inactiveOpacity ?? CONFIG.inactiveOpacity;
  const palette = props?.palette ?? CONFIG.palette;

  const axisDraw = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // 顺序预扫描 01 -> 02 后锁定到第3象限（idx = activeQuadrant）
  const stops = [
    { idx: 0, at: tourFrames[0] ?? 16 },
    { idx: 1, at: tourFrames[1] ?? 40 },
    { idx: activeQuadrant, at: tourFrames[2] ?? 64 },
  ];

  let resolvedActive = activeQuadrant;
  let activeStart = 0;
  for (const s of stops) {
    if (frame >= s.at) {
      resolvedActive = s.idx;
      activeStart = s.at;
    }
  }
  if (frame < stops[0].at) {
    resolvedActive = 0;
    activeStart = 0;
  }

  const spotSpring = spring({
    frame: Math.max(0, frame - activeStart),
    fps,
    config: { damping: 16, stiffness: 170, mass: 0.85 },
  });

  const brushGrow = interpolate(frame, [activeStart + 4, activeStart + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const cellRects = [
    { left: 54, top: 54, width: 416, height: 196 }, // Q1 左上
    { left: 470, top: 54, width: 436, height: 196 }, // Q2 右上
    { left: 54, top: 250, width: 416, height: 196 }, // Q3 左下（第3象限）
    { left: 470, top: 250, width: 436, height: 196 }, // Q4 右下
  ];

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
          <pattern id="tsk-grid-crosshair" width={24} height={24} patternUnits="userSpaceOnUse">
            <path
              d="M 10 12 H 14 M 12 10 V 14"
              stroke="rgba(37, 99, 235, 0.11)"
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect width={960} height={540} fill="url(#tsk-grid-crosshair)" />
      </svg>

      {/* 两条 1.5px 极细十字轴线 */}
      <div
        style={{
          position: 'absolute',
          left: 470,
          top: 54 + (1 - axisDraw) * 196,
          width: 1.5,
          height: 392 * axisDraw,
          backgroundColor: 'rgba(24, 24, 27, 0.36)',
          zIndex: 5,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 54 + (1 - axisDraw) * 416,
          top: 250,
          width: 852 * axisDraw,
          height: 1.5,
          backgroundColor: 'rgba(24, 24, 27, 0.36)',
          zIndex: 5,
        }}
      />

      {/* 十字中心定位点 */}
      <div
        style={{
          position: 'absolute',
          left: 466,
          top: 246,
          width: 9,
          height: 9,
          borderRadius: '50%',
          backgroundColor: palette.red,
          opacity: axisDraw,
          zIndex: 6,
        }}
      />

      {quadrants.slice(0, 4).map((q, idx) => {
        const rect = cellRects[idx];
        const isActive = idx === resolvedActive;

        if (!isActive) {
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: rect.left,
                top: rect.top,
                width: rect.width,
                height: rect.height,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 18px',
                opacity: inactiveOpacity,
                fontSize: 15.5,
                fontWeight: 800,
                color: palette.ink,
                letterSpacing: '0.3px',
                textAlign: 'center',
                zIndex: 10,
              }}
            >
              {`${q.indexLabel} ${q.problem} · ${q.solution}`}
            </div>
          );
        }

        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: rect.left + 20,
              top: rect.top + 18,
              width: rect.width - 38,
              height: rect.height - 36,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
              zIndex: 15,
              opacity: clamp01(spotSpring * 1.25),
              transform: `translate3d(0, ${((1 - spotSpring) * 9).toFixed(2)}px, 0)`,
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  display: 'inline-block',
                  padding: '2px 9px',
                  borderRadius: 999,
                  backgroundColor: 'rgba(217, 72, 30, 0.1)',
                  color: palette.red,
                  fontSize: 10.5,
                  fontWeight: 900,
                  marginBottom: 8,
                }}
              >
                {q.badge}
              </div>

              <div
                style={{
                  fontSize: 22,
                  fontWeight: 900,
                  color: palette.red,
                  lineHeight: 1.2,
                  whiteSpace: 'nowrap',
                }}
              >
                {`${q.indexLabel} ${q.problem}`}
              </div>

              <div
                style={{
                  position: 'relative',
                  marginTop: 12,
                  display: 'inline-block',
                }}
              >
                <span
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    fontSize: 17.5,
                    fontWeight: 900,
                    color: palette.ink,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {q.solution}
                </span>
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    bottom: -2,
                    height: 6,
                    width: `${(brushGrow * 100).toFixed(1)}%`,
                    backgroundColor: palette.yellow,
                    mixBlendMode: 'multiply',
                    zIndex: 1,
                  }}
                />
              </div>
            </div>

            {renderProofMiniCard(palette.red)}
          </div>
        );
      })}
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
