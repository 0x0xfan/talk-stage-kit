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
  durationInFrames: 114,
};

export type WordChunk = {
  text: string;
  accent?: 'none' | 'yellow' | 'red';
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_ROW1: WordChunk[] = [
  { text: '别去', accent: 'none' },
  { text: '死磕', accent: 'none' },
  { text: '低价苦力，', accent: 'red' },
];

const DEFAULT_ROW2: WordChunk[] = [
  { text: '直接', accent: 'none' },
  { text: '卡住', accent: 'none' },
  { text: '自动复购！', accent: 'yellow' },
];

export const CONFIG = {
  eyebrow: '破局第一原则 · KEY INSIGHT',
  row1: DEFAULT_ROW1,
  row2: DEFAULT_ROW2,
  subline: '选对高频复利结构，比每天多干 4 小时有用十倍',
  background: '#090D16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.62,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  calc_press: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAGAAAEYgBNTU1NTU1NTU1NTU1NTU1NcHBwcHBwcHBwcHBwcHBwcHCUlJSUlJSUlJSUlJSUlJSUuLi4uLi4uLi4uLi4uLi4uLjc3Nzc3Nzc3Nzc3Nzc3Nzc3P////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJATwAAAAAAAABGLQi2gEAAAAAAD/+zDEAAAHXNs61DGACP6KrrcSYAAAOgAB/xABKEEFu7mgGBnELfc/T///nU65oESgAgqfCqInXd93PRE3AABP///347/u7wOeIzPH4CPwEbaFElF0GEEkAoBA1AAdTmuzgX62U3BY/VL83JcBB8lxstsSmn+dsvB8JHz1MgfNrFmnVhfMqezlz71Z714n+WX+UtlCUACDv8fSihz/+zLEBgAJGNtjGJMAAQCTq4MSYAGefotNiZFBI5dUhUQhfWtO7Op1yTvs+NLvbfpt3mtlpR///9fvdTlTh3v///c//mSjURUsS/gdEUiJrP5fpeXgRrQfY+TkWsQ7V5VCNFWW2HkyiKVZmz3b55BqlKpy6bmFSe6LFVbN0B3gmmHPmjaV4GfxgoT/3+ad/8hnyhZK61aZDYqzGayG//syxAWACPyRi7iWgBEDD+xTmGAABAAP7I+eX7a843pQMWfeBPjCH0F1Ij0LikaS7GiCC21I1NYwZE/3RW7Ly4ktA2NKLWS4wEGsZ+aC93/pJ6zUgACWjoJgbLhmdmVXNOmjZlKIo6TQCaiW1ttFwgXWV6uN8P3x/jo5uIt9M1IDAGelzAkF3uCVpJY1VU1f3T1dCmZoVCIw0E7wE//7MsQFAAikW1/gMGHBDobpMAYYKR2J4SrgOrCmYj0YjlkJwq1TS1IykCiAZRr+xw1YdwdJCq+FUV5E6SKj0kpZ49klW6AB9CAKZekNLpoOCNN4EkBFgoC4JFQ2JRuWjpUWGCUVYKkQJkUsIwa0XVKBS6LtG6rbxVASRGezqapmXfV+J0Hqtr3/LZv8v32TfGd/XlEW7qAAGDVQ+Ij/+zDEBIAH4EU9ICRhyScUpJQEjDlMNlAqVEooCxGEQ0TUKkSQsnGFUpwfKcuYlsFuOOhd/Elfvy6OSijXfr8fOxcy57Zx3/Rl2uUAkARLH2aeFWxSFQMqkpECQJMkIZSFVQoUCoUBKgKgNIwESq7KFASMmoC22TUS0DCqpeykzUmwxfKwFfC+aSWEcb8Kb/i5FE3fxaSlaTRTToH/+zLEA4PEwAMTQARgEAAANIAAAARRUyUMmQlF9EsSoY9ZEJQE2zr+FTLlEXC1rv/jLv/oTEFNRTMuMTAxIChiZXRhIDMpVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
  pen_scribble: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  calc_press: 0.115,
  pen_scribble: 0.26,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'calc_press', frame: 18, vol: 0.44, rate: 0.96 }, // 前半句重音短词弹跳起拍
  { name: 'calc_press', frame: 42, vol: 0.48, rate: 1.06 }, // 后半句重音短词加速跟进
  { name: 'pen_scribble', frame: 58, vol: 0.54 }, // 最终关键词铺上亮黄荧光色块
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

export default function KineticWordBounce(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const eyePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const subPop = spring({
    frame: Math.max(0, frame - 68),
    fps,
    config: { damping: 16, stiffness: 155 },
  });

  const camZoom = interpolate(frame, [0, 114], [1.0, 1.045], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const allWords = [
    ...cfg.row1.map((w, i) => ({ ...w, row: 1, idx: i })),
    ...cfg.row2.map((w, i) => ({ ...w, row: 2, idx: i + cfg.row1.length })),
  ];

  const renderRow = (rowIdx: 1 | 2) => (
    <div
      style={{
        display: 'flex',
        flexWrap: 'nowrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 28,
      }}
    >
      {allWords
        .filter((w) => w.row === rowIdx)
        .map((w) => {
          const delay = 10 + w.idx * 8;
          const pop = spring({
            frame: Math.max(0, frame - delay),
            fps,
            config: { damping: 12, stiffness: 205, mass: 0.78 },
          });
          const hlSweep = interpolate(frame, [delay + 8, delay + 20], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });
          const isY = w.accent === 'yellow';
          const isR = w.accent === 'red';

          return (
            <div
              key={`kw-${w.idx}`}
              style={{
                position: 'relative',
                padding: isY || isR ? '12px 32px' : '12px 6px',
                borderRadius: 20,
                opacity: pop,
                transform: `translateY(${(1 - pop) * 54}px) scale(${0.78 + 0.22 * pop})`,
              }}
            >
              {(isY || isR) && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 20,
                    background: isY ? '#FACC15' : '#DC2626',
                    transformOrigin: 'left center',
                    transform: `scaleX(${hlSweep})`,
                    boxShadow: isY
                      ? '0 16px 40px rgba(250, 204, 21, 0.32)'
                      : '0 16px 40px rgba(220, 38, 38, 0.35)',
                  }}
                />
              )}
              <span
                style={{
                  position: 'relative',
                  zIndex: 2,
                  fontSize: 112,
                  fontWeight: 900,
                  color: isY ? '#090D16' : '#F8FAFC',
                  letterSpacing: '-0.03em',
                  lineHeight: 1.1,
                }}
              >
                {w.text}
              </span>
            </div>
          );
        })}
    </div>
  );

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
          transform: `scale(${scale * camZoom})`,
          transformOrigin: 'center center',
          background:
            'radial-gradient(ellipse 80% 70% at 50% 48%, #18223A 0%, #090D16 78%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '8px 26px',
            borderRadius: 999,
            background: 'rgba(148, 163, 184, 0.14)',
            border: '1px solid rgba(148, 163, 184, 0.3)',
            color: '#94A3B8',
            fontFamily: cfg.monoFontFamily,
            fontSize: 22,
            fontWeight: 900,
            letterSpacing: '0.08em',
            marginBottom: 54,
            opacity: eyePop,
            transform: `translateY(${(1 - eyePop) * 14}px)`,
          }}
        >
          {cfg.eyebrow}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 38 }}>
          {renderRow(1)}
          {renderRow(2)}
        </div>

        <div
          style={{
            marginTop: 64,
            fontSize: 32,
            fontWeight: 700,
            color: '#94A3B8',
            opacity: subPop,
            transform: `translateY(${(1 - subPop) * 16}px)`,
          }}
        >
          {cfg.subline}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
