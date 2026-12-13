import React from 'react';
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
} as const;

export const CONFIG = {
  bg: '#1C1917',
  folderColor: '#C8A26A',
  paperColor: '#FAF7F0',
  stampColor: '#DC2626',
  folderLabel: '机密复盘卷宗 · 第 07 号',
  sheetTitle: '后端真实盈利明细表（抽档核验）',
  rows: [
    '• 首单净毛利：+¥12.40（基本打平投流成本）',
    '• 30 日二次复购：+¥68.00（零投流成本纯利）',
    '• 90 日口碑裂变加单：+¥114.60（净留存核心支柱）',
  ],
  stampText: '核实：真实利润率 38%',
  muted: false,
  sfxVolume: 0.6,
  sfxOverrides: {} as Record<string, string>,
};

export type DossierSlidePullProps = Partial<typeof CONFIG>;

const CARRY_SFX_URIS: Record<string, string> = {
  paper_rustle: 'data:audio/mpeg;base64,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',
  stamp_thud: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAIAAAFnAA8PDw8PDw8PDw8PDxYWFhYWFhYWFhYWFh0dHR0dHR0dHR0dHR0kJCQkJCQkJCQkJCQrKysrKysrKysrKysrMjIyMjIyMjIyMjIyOTk5OTk5OTk5OTk5OT///////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAZoAAAAAAAABZxNhg3wAAAAAAD/+zDEAAAHMQFClBKAAReTcP8MgAIAADVof/5AUn6X853EADD7kIomLoHxd//yN+QhJCejf/9TugfPSpzoJnknD4ugfF3zh8XiZ6wfLn64iIiIiHeGZjQLa5ZAgGAAJt8SyB/E9yBMiRpNRIynSYSG2sd1mELZWy/4fDreJjXq4/rx1t42u/JoAOcBDsRM7FTX/LGTSt///5GkgEL/+zLEA4AH8GdtnMGAMRwPKfqSYADG1R228wTCZCVFQ2uVyusNHaIhh3PsYoatDz2yZmBiBS8eRGKRuUgen6QlGMAFdNRiw6PRapBQ9oR4mWg1IQgSAiXVVJQqFSQgFJCSiVCXVQqkwtFOqkubyZ990a15x//0Xv1/87+TQ0K1KIlQkHQqTPX9XYBpZ+FWihuoGsViKg6BbbarTYLA//syxAQACFxza7ijABEElS1DBNAA2JEIQEANpOPPYBhTbCgnaVQiA+UfLtoWY6BALh2bNMQIT3at/dDowknjQPKoK1FxAIFO9KWeTf/+fAinrsLK2Mt8eqqKpeMiOYuylIjADoFyByElPDirdhPSWROnHRrW7cxJFMyNjJkPV9FJmUdNIUe60AiDWx/4bERj7FmYiZYxAhGNzCfdoP/7MsQGAAiog138kYABCw+ssMMNzpFhEPaFh9MlETaOAoAhJBmkOXJjRtfpAwgcYSKAoq2665ecIMQdUlRh4zuadKqeUY8UDJ+OR7v9hO73bVNJKhBzX2RIeSxG6oyHIrCEcP6HUo7gSSoxkaEPdxAnvSNcGGCCVRjP1KwKRWRIj1xdGWfqJlntSdUlWbt/25s3qXemIQAITcAQrJf/+zDEBgAI6FtR9MMAAREY8jcKIAKLAEiqTSkiPCucD15VODM3Cf85OZrfZa1Zn9kUBCZEFHqbc8UBsWFRQLmmvuXXYSMLfYL5IVR1FUe1pUfD4eizx6IR+MWCoZADdCh/Zg+AOdAcZvHEVLFnRhfd4QQRh/wM+piPB7c8jHOgoFYT/F8iuPHQGJ/hj2hZ3zRcP6jBCsy7qpVUKKH/+zLEA4AIQDdv/JGAARgK6nqSMABIBgRAGAoTLgiBkKjKIEiZchCqqFCzqpbBmcsFVHgaPFQVAoKw6DJUFQVBV4KuLPOqPeVd//iVvwa8GUeomJYmFUQMjs7BlCIhUIRUjGjALmiVwpEj8d3SgsBxMlpdGBCqRLCJyB5SsIkjQwEnNMkPeQPVGyTBMkUQizEpFtB7J5eMWi0OhSJx//syxAOACFiRUbglgADyHh7DgjAAsGApggAAA5aYCxlwwlw2SskrfcDpkwGTXXRSxn3HLaQPOYSa45/9t05LNYNzXU4sBFMKuA3FVh2sjf+khCE5hDmEOIS8ZmoUBahRK7BgImZv4xcY+hQE1Vdm/+qWzFs36rqvG1U6qrxm2Y/2ZeMx0KAmoCdEXljyakxBTUUzLjEwMSAoYmV0Yf/7MsQHg8AAAaQAAAAgAAA0gAAABCAzKaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=',
};

const CARRY_SFX_DURATIONS: Record<string, number> = {
  paper_rustle: 0.251,
  stamp_thud: 0.159,
};

const CARRY_SFX_CUES: Array<{ name: string; frame: number; vol: number }> = [
  { name: 'paper_rustle', frame: 30, vol: 0.62 },
  { name: 'stamp_thud', frame: 84, vol: 0.65 },
];

const CarrySfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.6, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (volume <= 0 || CARRY_SFX_CUES.length === 0) return null;
  return (
    <>
      {CARRY_SFX_CUES.map((c, idx) => {
        const src = overrides?.[c.name] ?? CARRY_SFX_URIS[c.name] ?? staticFile('sfx/' + c.name + '.wav');
        if (!src) return null;
        const durFrames = Math.min(
          Math.max(4, Math.ceil(((CARRY_SFX_DURATIONS[c.name] ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        );
        return (
          <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={durFrames} layout="none">
            <Audio src={src} volume={Math.max(0, Math.min(1, c.vol * volume))} />
          </Sequence>
        );
      })}
    </>
  );
};

export default function DossierSlidePull(props: DossierSlidePullProps) {
  const frame = useCurrentFrame();
  const cfg = { ...CONFIG, ...props };

  const pull = interpolate(frame, [26, 66], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const stampP = interpolate(frame, [80, 90], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const sheetTop = interpolate(pull, [0, 1], [150, 56]);
  const sheetLeft = interpolate(pull, [0, 1], [230, 90]);
  const sheetW = interpolate(pull, [0, 1], [500, 780]);
  const sheetH = interpolate(pull, [0, 1], [270, 428]);

  const folderTop = interpolate(pull, [0, 1], [208, 430]);
  const folderOpacity = interpolate(pull, [0, 0.85], [1, 0.22], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: cfg.bg,
        fontFamily: '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
        overflow: 'hidden',
      }}
    >
      {!cfg.muted && <CarrySfxLayer volume={cfg.sfxVolume} overrides={cfg.sfxOverrides} />}

      {/* 卷宗抽出的白纸证据单（持续居中扩幅成正文） */}
      <div
        style={{
          position: 'absolute',
          left: sheetLeft,
          top: sheetTop,
          width: sheetW,
          height: sheetH,
          borderRadius: 12,
          backgroundColor: cfg.paperColor,
          color: '#1C1917',
          border: '2px solid #E7E0D3',
          boxShadow: '0 24px 52px rgba(0,0,0,0.42)',
          padding: '32px 40px',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 900, color: '#92400E', letterSpacing: 1 }}>
          CARRY 17 · 档案袋抽纸进详单
        </div>
        <div style={{ fontSize: 28, fontWeight: 900, marginTop: 8 }}>{cfg.sheetTitle}</div>
        <div style={{ marginTop: 22, display: 'flex', flexDirection: 'column', gap: 14, opacity: Math.max(0, (pull - 0.35) / 0.65) }}>
          {cfg.rows.map((r, i) => (
            <div
              key={i}
              style={{
                padding: '12px 16px',
                borderRadius: 8,
                backgroundColor: '#F3EEE3',
                fontSize: 17,
                fontWeight: 800,
              }}
            >
              {r}
            </div>
          ))}
        </div>

        {/* 右下角重砸红色核验印章 */}
        {stampP > 0.02 && (
          <div
            style={{
              position: 'absolute',
              right: 38,
              bottom: 26,
              padding: '8px 18px',
              borderRadius: 8,
              border: `3px solid ${cfg.stampColor}`,
              color: cfg.stampColor,
              fontSize: 20,
              fontWeight: 900,
              transform: `rotate(-6deg) scale(${(1.55 - stampP * 0.55).toFixed(3)})`,
              opacity: stampP,
              backgroundColor: 'rgba(255,255,255,0.85)',
            }}
          >
            {cfg.stampText}
          </div>
        )}
      </div>

      {/* 牛皮纸卷宗外壳（让位沉底） */}
      <div
        style={{
          position: 'absolute',
          left: 190,
          top: folderTop,
          width: 580,
          height: 240,
          borderRadius: 14,
          backgroundColor: cfg.folderColor,
          border: '2px solid #A47E46',
          boxShadow: '0 -10px 28px rgba(0,0,0,0.35)',
          opacity: folderOpacity,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div style={{ padding: '6px 16px', border: '2px solid #991B1B', color: '#991B1B', fontSize: 18, fontWeight: 900, borderRadius: 6 }}>
          {cfg.folderLabel}
        </div>
      </div>
    </AbsoluteFill>
  );
}
