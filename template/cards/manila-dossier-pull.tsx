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
  durationInFrames: 132,
};

export type DossierRow = {
  label: string;
  value: string;
  highlight?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  folderLabel: '内部核查档案 · 编号 XJ-204',
  docTitle: '真实履约成本结构拆解单',
  rows: [
    { label: '对外公开引流报价', value: '¥99.00 / 单' },
    { label: '实际源头拿货底价', value: '¥14.20 / 单' },
    { label: '隐性高毛利后端留存', value: '74.5% 净利', highlight: true },
  ] as DossierRow[],
  stampText: '实盘核实',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.64,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  paper_rustle: 'data:audio/mpeg;base64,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',
  pen_scribble: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAALAAAHcgAtLS0tLS0tLS1CQkJCQkJCQkJXV1dXV1dXV1dsbGxsbGxsbGyBgYGBgYGBgYGWlpaWlpaWlparq6urq6urq6vAwMDAwMDAwMDV1dXV1dXV1dXq6urq6urq6ur///////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAJ2AAAAAAAAB3JenBHdAAAAAAD/+zDEAAAHZHE+dJSAAQUPq8Me8AAAAxADLXbogChImCBJk6IAQDDkDGUoKAQBAUE7ckCBAwgCgAwNvUFDH1QExW3UIfwRzfiMPlNv+GP/y9z8bVRhErk0SZIzcYnxSMLpuSpYSXHUT9vQgUgUA8zsVpyqysYOQyB604rGKFK1vWCRgV+KR8q2BTLyFTPgSOhtCu204QAAFJIBqID/+zLEBQAIsH1fvJGAAQoP8HTEjO5DYHNgZiQlwqSGgaDQsqVDBmpCJUN3EkC2Z1WuEY9aRof5TIoIzmJRSVFTSaheJh8IFwvCDOLOdXvk4g+uu3tscsjYG6ZiweXzMdULbyrIKBVQDJDNabcETOsKNIyAj7sbZls5bcT7gzNx6cJl65ISixm+UGnDLimoN3fdmJnAdQAACAYPaELi//syxAUACJB7WUSYbUERDO2www2OQSAZE5wV6dcIzOgkqFLayCD9OD7vK08tZ/T+JcS578h3NxyBDEjCa0liai2csc4MfdnLB9dlKnrNrvjadcaUqoRsMAoAOEvjyB5wThoH2tShI2rBbIiWnnDevhVUr4m3PUaVGCjEucovODuHjsyUQIQG1cgF1rN1wN3dwqPLPs2A62yiiSTRK//7MsQEgAiYQV2mGAzBEwbrrBeYKE6DsYri+qJS1otsF0mqCbWClLPib1q5I4EDTmCaABYXBQOvCqXOlxdD2o0ykBBiIID0qZVFMTGXVvTeNmbljjH9WuBZEkdx4HKhUq4XC+iVQ4cgT5NrJi0rc4oODdwjE4sKgdy88pofHgU+wYGCzQ4YJjX1GXxNahgb7MPrvijY+v9r7dY42kT/+zDEA4AIWEF/o7zBcQuRa/AmDDihCrmFpLecpOFWdbtkRCcw6JIaTgQIhMcG9y+qvHxAJABE4Buh+w4gNIfQLqXhGRW/s9a31O2riVThOH6lFGiAyIAQ7hANZPCGV1acfwnQ1hUU/HZyGo1obr6CDNKQAXaB/q8J6tO8Pz+hqKuDoo8w9URDt3aBzEiQ2qKes1EF8qRQZBKQRpz/+zLEBAAISGFhhhhsQQITrLDBiiCIx+JBkcCaTmdacJ4lC7g+Avw0ShMOa5k+YYBAclgKjhNYfWMyNh2NvYh73HU0MlvFS3wsb7ioswNk/MrXITM0GYJ6odjEoEMRzIsgeMX8JhbKbV0ypp5ZlDh6kbf/a83cJ0zZE6dbMW7pd2EBhQAU1jEP+KPt9yP7WGmFUzJCQSpZAJFQyQiA//syxAaAB9SlZ8SEdMEIDvH89gx2SMk448VsPQkE23NyT+X9xH9pzQyWYDNMyacLzTHunNOrBHBR9CYQdhtNFKM8yiz8JUzLu7O8M1traQGcmeIt5CMBrFh0JNm7HXGrRW6A6MmKt0yp6ENnyWMbI1K8mGcJoYv4w0w5Y6RgcK/9O4KmQTKMYKoa3S2S5tokQcHgnJGSoDiCSRUkBf/7MsQKAAegR2ugMMCA5wltvJGZ0LgR9ym/q6R11IcgwjlAZUNJHB7CFYwgaFg7e1Wqs/upAZBn/1kGD60oh1VEIyM+ykCIOnERCvD5AzqU6R2icgQ8wCPgrdnCDgY01INmRg5Wva8kD/yKb9sfKDYjeET9P/22KoZmZmZVVxsEhDGDgyHlywkBMgWDR9EgDYYUGhPhGW0kR09r7DD/+zDEEoAHlFOH5JhuMOkOsbzBid7hhrUVwftcwv/qfNuHOe2xIVCwqlav/0TDszs6s0biRKFvOh9NVqGwfqUItHRpYvB7u8SigZo0ru0lc3IRrvf0kUFaoQ0aPVI1p2+AkbW+vrtTm3dWQyEEaUjaIEWhmKM8snSMl1hkNKyGSI7k+ZtKsDhiyBEeCRE6eix3fJSJaKEv3eBs7Wv/+zLEGoAG7EdrxaRjgOMIazgUjDD//STTCSpAIDfwElQBGADjsSpMKzGkI0VZWDCmY5VWNtQzwZMyMRgqIgM9IwKiKSeHXLbuXFjxENc99ioBDVJukByh0pPZa/9nCcw9CIkBohUbZkqi0vUofqVQUuCFKXSYKbPDzWQwqPCrjuCwjAQsVIAUid9UjqNwuEsoiYpI0xaiRY0FMXDq//syxCYAB3CHMSMkY8DTCZ/AYxnAJFzQKYlPwkJPREXJB0NFhgVcWFyIS86ekgqnIhKORArP0atLakxBTUUzLjEwMSAoYmV0YSAzKaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqg==',
  stamp_thud: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAIAAAFnAA8PDw8PDw8PDw8PDxYWFhYWFhYWFhYWFh0dHR0dHR0dHR0dHR0kJCQkJCQkJCQkJCQrKysrKysrKysrKysrMjIyMjIyMjIyMjIyOTk5OTk5OTk5OTk5OT///////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAZoAAAAAAAABZxNhg3wAAAAAAD/+zDEAAAHMQFClBKAAReTcP8MgAIAADVof/5AUn6X853EADD7kIomLoHxd//yN+QhJCejf/9TugfPSpzoJnknD4ugfF3zh8XiZ6wfLn64iIiIiHeGZjQLa5ZAgGAAJt8SyB/E9yBMiRpNRIynSYSG2sd1mELZWy/4fDreJjXq4/rx1t42u/JoAOcBDsRM7FTX/LGTSt///5GkgEL/+zLEA4AH8GdtnMGAMRwPKfqSYADG1R228wTCZCVFQ2uVyusNHaIhh3PsYoatDz2yZmBiBS8eRGKRuUgen6QlGMAFdNRiw6PRapBQ9oR4mWg1IQgSAiXVVJQqFSQgFJCSiVCXVQqkwtFOqkubyZ990a15x//0Xv1/87+TQ0K1KIlQkHQqTPX9XYBpZ+FWihuoGsViKg6BbbarTYLA//syxAQACFxza7ijABEElS1DBNAA2JEIQEANpOPPYBhTbCgnaVQiA+UfLtoWY6BALh2bNMQIT3at/dDowknjQPKoK1FxAIFO9KWeTf/+fAinrsLK2Mt8eqqKpeMiOYuylIjADoFyByElPDirdhPSWROnHRrW7cxJFMyNjJkPV9FJmUdNIUe60AiDWx/4bERj7FmYiZYxAhGNzCfdoP/7MsQGAAiog138kYABCw+ssMMNzpFhEPaFh9MlETaOAoAhJBmkOXJjRtfpAwgcYSKAoq2665ecIMQdUlRh4zuadKqeUY8UDJ+OR7v9hO73bVNJKhBzX2RIeSxG6oyHIrCEcP6HUo7gSSoxkaEPdxAnvSNcGGCCVRjP1KwKRWRIj1xdGWfqJlntSdUlWbt/25s3qXemIQAITcAQrJf/+zDEBgAI6FtR9MMAAREY8jcKIAKLAEiqTSkiPCucD15VODM3Cf85OZrfZa1Zn9kUBCZEFHqbc8UBsWFRQLmmvuXXYSMLfYL5IVR1FUe1pUfD4eizx6IR+MWCoZADdCh/Zg+AOdAcZvHEVLFnRhfd4QQRh/wM+piPB7c8jHOgoFYT/F8iuPHQGJ/hj2hZ3zRcP6jBCsy7qpVUKKH/+zLEA4AIQDdv/JGAARgK6nqSMABIBgRAGAoTLgiBkKjKIEiZchCqqFCzqpbBmcsFVHgaPFQVAoKw6DJUFQVBV4KuLPOqPeVd//iVvwa8GUeomJYmFUQMjs7BlCIhUIRUjGjALmiVwpEj8d3SgsBxMlpdGBCqRLCJyB5SsIkjQwEnNMkPeQPVGyTBMkUQizEpFtB7J5eMWi0OhSJx//syxAOACFiRUbglgADyHh7DgjAAsGApggAAA5aYCxlwwlw2SskrfcDpkwGTXXRSxn3HLaQPOYSa45/9t05LNYNzXU4sBFMKuA3FVh2sjf+khCE5hDmEOIS8ZmoUBahRK7BgImZv4xcY+hQE1Vdm/+qWzFs36rqvG1U6qrxm2Y/2ZeMx0KAmoCdEXljyakxBTUUzLjEwMSAoYmV0Yf/7MsQHg8AAAaQAAAAgAAA0gAAABCAzKaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  paper_rustle: 0.251,
  pen_scribble: 0.26,
  stamp_thud: 0.159,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 26, vol: 0.58 }, // 牛皮纸档案袋解扣平稳抽出打印报告
  { name: 'pen_scribble', frame: 66, vol: 0.48 }, // 高亮红框荧光扫出关键数据
  { name: 'stamp_thud', frame: 84, vol: 0.74 }, // 机密核实印章重砸报告定格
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

export default function ManilaDossierPull(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const envIn = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const pullP = interpolate(frame, [26, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const hlP = interpolate(frame, [66, 86], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const stampPop = spring({
    frame: Math.max(0, frame - 84),
    fps,
    config: { damping: 12, stiffness: 260 },
  });

  const envY = interpolate(pullP, [0, 1], [320, 600]) + (1 - envIn) * 180;
  const docY = interpolate(pullP, [0, 1], [420, 92]) + (1 - envIn) * 180;

  return (
    <AbsoluteFill style={{ background: '#16241E', overflow: 'hidden' }}>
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
            'radial-gradient(ellipse at 50% 35%, #23382F 0%, #13201A 72%, #0C1511 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Subtle cutting-mat grid */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.09,
            backgroundImage:
              'linear-gradient(#A7F3D0 1px, transparent 1px), linear-gradient(90deg, #A7F3D0 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        {/* Back flap of manila folder */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: envY - 90,
            width: 1060,
            height: 220,
            marginLeft: -530,
            background: '#C49558',
            borderRadius: '20px 20px 0 0',
            boxShadow: '0 -6px 24px rgba(0,0,0,0.35)',
            opacity: envIn,
          }}
        />

        {/* Extracted classified document */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: docY,
            width: 960,
            height: 620,
            marginLeft: -480,
            background: '#FBFBF7',
            borderRadius: 10,
            border: '2px solid #D6D3CD',
            boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
            padding: '54px 68px',
            boxSizing: 'border-box',
            opacity: envIn,
          }}
        >
          {/* Paper ruled lines */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: 0.25,
              backgroundImage: 'linear-gradient(transparent 39px, #93C5FD 40px)',
              backgroundSize: '100% 40px',
              pointerEvents: 'none',
            }}
          />

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '4px solid #1E293B',
              paddingBottom: 20,
              marginBottom: 34,
              position: 'relative',
            }}
          >
            <div style={{ fontSize: 42, fontWeight: 900, color: '#0F172A' }}>
              {cfg.docTitle}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 24, position: 'relative' }}>
            {cfg.rows.slice(0, 3).map((row, idx) => (
              <div
                key={idx}
                style={{
                  position: 'relative',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '22px 26px',
                  borderRadius: 10,
                  background: row.highlight ? 'transparent' : 'rgba(241, 245, 249, 0.85)',
                  border: row.highlight ? '3px solid #DC2626' : '1px solid #CBD5E1',
                  overflow: 'hidden',
                }}
              >
                {row.highlight && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: `${hlP * 100}%`,
                      background: 'rgba(254, 240, 138, 0.85)',
                      zIndex: 0,
                    }}
                  />
                )}
                <span
                  style={{
                    fontSize: 30,
                    fontWeight: 800,
                    color: '#1E293B',
                    position: 'relative',
                    zIndex: 1,
                  }}
                >
                  {row.label}
                </span>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 38,
                    fontWeight: 900,
                    color: row.highlight ? '#B91C1C' : '#0F172A',
                    position: 'relative',
                    zIndex: 1,
                  }}
                >
                  {row.value}
                </span>
              </div>
            ))}
          </div>

          {/* Red verification stamp */}
          <div
            style={{
              position: 'absolute',
              right: 66,
              top: 38,
              padding: '8px 26px',
              border: '5px solid #DC2626',
              borderRadius: 10,
              color: '#DC2626',
              fontSize: 32,
              fontWeight: 900,
              letterSpacing: '0.08em',
              background: 'rgba(254, 226, 226, 0.25)',
              transform: `rotate(-8deg) scale(${1.4 - stampPop * 0.4})`,
              opacity: stampPop,
              zIndex: 4,
            }}
          >
            {cfg.stampText}
          </div>
        </div>

        {/* Front pocket of manila folder */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: envY,
            width: 1060,
            height: 540,
            marginLeft: -530,
            background: 'linear-gradient(180deg, #E2B679 0%, #CFA05E 100%)',
            borderTop: '4px solid #F1CF9B',
            borderRadius: '0 0 20px 20px',
            boxShadow: '0 -14px 38px rgba(0,0,0,0.42)',
            padding: '54px 64px',
            boxSizing: 'border-box',
            opacity: envIn,
            zIndex: 5,
          }}
        >
          {/* Red string & clasp button */}
          <div
            style={{
              position: 'absolute',
              top: 26,
              left: '50%',
              marginLeft: -22,
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: 'radial-gradient(circle at 35% 35%, #FCA5A5 0%, #B91C1C 80%)',
              border: '4px solid #FDE68A',
              boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
            }}
          />
          <div
            style={{
              marginTop: 58,
              padding: '20px 30px',
              border: '3px dashed rgba(92, 57, 22, 0.45)',
              borderRadius: 10,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span
              style={{
                fontSize: 32,
                fontWeight: 900,
                color: '#432810',
                letterSpacing: '0.04em',
              }}
            >
              {cfg.folderLabel}
            </span>
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 22,
                fontWeight: 800,
                color: '#7C4D1E',
              }}
            >
              CONFIDENTIAL
            </span>
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
