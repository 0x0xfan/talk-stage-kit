import React, { useMemo } from 'react';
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
  sfxVolume: 0.72,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
type _SfxSpec = {
  dur: number; f0: number; f1: number; wave: string; toneVol: number; toneDecay: number;
  f2?: number; f2End?: number; f2Vol?: number; f2Delay?: number; f2Decay?: number;
  f3?: number; f3Vol?: number; f3Delay?: number; f3Decay?: number;
  noiseF0?: number; noiseF1?: number; noiseQ?: number; noiseVol?: number; noiseDecay?: number;
  pulseHz?: number; gain?: number;
};

const CARD_SFX_PRESETS: Record<string, _SfxSpec> = {
  calc_press: {"dur":0.055,"f0":760,"f1":240,"wave":"sine","toneVol":0.46,"toneDecay":52,"noiseF0":1500,"noiseF1":850,"noiseQ":1.4,"noiseVol":0.26,"noiseDecay":68,"gain":0.7},
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'calc_press', frame: 10, vol: 0.44, rate: 0.92 }, // 重音短词 #1 破底弹跳
  { name: 'calc_press', frame: 18, vol: 0.44, rate: 0.96 }, // 重音短词 #2 破底弹跳
  { name: 'calc_press', frame: 26, vol: 0.44 }, // 重音短词 #3 破底弹跳
  { name: 'calc_press', frame: 34, vol: 0.44, rate: 1.04 }, // 重音短词 #4 破底弹跳
  { name: 'calc_press', frame: 42, vol: 0.44, rate: 1.08 }, // 重音短词 #5 破底弹跳
  { name: 'calc_press', frame: 50, vol: 0.44, rate: 1.12 }, // 重音短词 #6 破底弹跳
  { name: 'pen_scribble', frame: 58, vol: 0.58 }, // 最终关键词铺上亮黄荧光色块
];

const _CARD_SFX_URI_CACHE: Record<string, string> = {};

function _buildCardSfxUri(name: string): string {
  if (_CARD_SFX_URI_CACHE[name]) return _CARD_SFX_URI_CACHE[name];
  const spec = CARD_SFX_PRESETS[name];
  if (!spec) return '';
  const sr = 22050;
  const n = Math.max(1, Math.floor(sr * spec.dur));
  const pcm = new Float32Array(n);
  let seed = 1337, x1 = 0, x2 = 0, y1 = 0, y2 = 0, p1 = 0, p2 = 0, p3 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, prog = t / spec.dur;
    const attack = Math.min(1, t / 0.003), tail = Math.min(1, (spec.dur - t) / 0.008);
    const gate = spec.pulseHz ? 0.45 + 0.55 * Math.max(0, Math.sin(2 * Math.PI * spec.pulseHz * t)) : 1;
    let s = 0;
    if (spec.f0 > 0 && spec.toneVol > 0) {
      const freq = spec.f1 && spec.f1 !== spec.f0 ? spec.f0 * Math.pow(spec.f1 / spec.f0, Math.min(1, prog * 1.35)) : spec.f0;
      p1 += (2 * Math.PI * freq) / sr;
      const osc = spec.wave === 'triangle' ? (2 / Math.PI) * Math.asin(Math.sin(p1)) : spec.wave === 'sawtooth' ? ((p1 / Math.PI) % 2) - 1 : Math.sin(p1);
      s += osc * spec.toneVol * Math.exp(-t * (spec.toneDecay || 18)) * gate;
    }
    if (spec.f2 && t >= (spec.f2Delay ?? 0)) {
      const dt2 = t - (spec.f2Delay ?? 0);
      const f2Now = spec.f2End ? spec.f2 * Math.pow(spec.f2End / spec.f2, dt2 / Math.max(0.01, spec.dur - (spec.f2Delay ?? 0))) : spec.f2;
      p2 += (2 * Math.PI * f2Now) / sr;
      s += Math.sin(p2) * (spec.f2Vol ?? 0.2) * Math.exp(-dt2 * (spec.f2Decay ?? 16));
    }
    if (spec.f3 && t >= (spec.f3Delay ?? 0)) {
      const dt3 = t - (spec.f3Delay ?? 0);
      p3 += (2 * Math.PI * spec.f3) / sr;
      s += Math.sin(p3) * (spec.f3Vol ?? 0.12) * Math.exp(-dt3 * (spec.f3Decay ?? 20));
    }
    if (spec.noiseVol && spec.noiseVol > 0 && spec.noiseF0 && spec.noiseF1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const white = (seed / 4294967296) * 2 - 1;
      const nf = spec.noiseF0 * Math.pow(spec.noiseF1 / spec.noiseF0, prog);
      const w0 = (2 * Math.PI * Math.min(nf, sr * 0.42)) / sr;
      const alpha = Math.sin(w0) / (2 * (spec.noiseQ ?? 1.4));
      const yn = (alpha * white - alpha * x2 + 2 * Math.cos(w0) * y1 - (1 - alpha) * y2) / (1 + alpha);
      x2 = x1; x1 = white; y2 = y1; y1 = yn;
      s += yn * spec.noiseVol * Math.exp(-t * (spec.noiseDecay ?? 20)) * gate;
    }
    pcm[i] = Math.tanh(s * 1.15) * attack * tail * (spec.gain ?? 0.72);
  }
  let peak = 0;
  for (let i = 0; i < n; i++) { const a = Math.abs(pcm[i]); if (a > peak) peak = a; }
  const targetPeak = 0.707 * (spec.gain ?? 0.75);
  if (peak > 0.001) { const sc = Math.min(2.2, targetPeak / peak); for (let i = 0; i < n; i++) pcm[i] *= sc; }
  const bytes = new Uint8Array(44 + n * 2);
  const view = new DataView(bytes.buffer);
  const ws = (o: number, str: string) => { for (let i = 0; i < str.length; i++) bytes[o + i] = str.charCodeAt(i); };
  ws(0, 'RIFF'); view.setUint32(4, 36 + n * 2, true); ws(8, 'WAVE'); ws(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sr, true); view.setUint32(28, sr * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  ws(36, 'data'); view.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) view.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, pcm[i])) * 32767), true);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const uri = 'data:audio/wav;base64,' + btoa(bin);
  _CARD_SFX_URI_CACHE[name] = uri;
  return uri;
}

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.72, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const items = useMemo(
    () =>
      CARD_SFX_CUES.map((c) => ({
        ...c,
        src: overrides?.[c.name] ?? _buildCardSfxUri(c.name),
        durFrames: Math.min(
          Math.max(4, Math.ceil(((CARD_SFX_PRESETS[c.name]?.dur ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        ),
      })),
    [fps, durationInFrames, overrides],
  );
  if (volume <= 0 || items.length === 0) return null;
  return (
    <>
      {items.map((c, idx) => (
        <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={c.durFrames} layout="none">
          <Audio src={c.src} volume={Math.max(0, Math.min(1, c.vol * volume))} playbackRate={c.rate ?? 1} />
        </Sequence>
      ))}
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
