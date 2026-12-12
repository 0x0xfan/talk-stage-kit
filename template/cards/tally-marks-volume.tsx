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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '一单接着一单滚出的稳定基本盘',
  targetCount: 1240,
  unit: '单',
  subNote: '30 天累计自动交付 · 复购贡献 42%',
  accentColor: '#D9481E',
  background: '#FAF9F4',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.76,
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
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'pen_scribble', frame: 12, vol: 0.46, rate: 0.95 }, // 正字划道高速刻录波次 #1
  { name: 'pen_scribble', frame: 20, vol: 0.46, rate: 1.05 }, // 正字划道高速刻录波次 #2
  { name: 'pen_scribble', frame: 28, vol: 0.46, rate: 0.98 }, // 正字划道高速刻录波次 #3
  { name: 'pen_scribble', frame: 36, vol: 0.46, rate: 1.08 }, // 正字划道高速刻录波次 #4
  { name: 'pen_scribble', frame: 44, vol: 0.46, rate: 0.94 }, // 正字划道高速刻录波次 #5
  { name: 'pen_scribble', frame: 52, vol: 0.46, rate: 1.04 }, // 正字划道高速刻录波次 #6
  { name: 'pen_scribble', frame: 60, vol: 0.46, rate: 1.1 }, // 正字划道高速刻录波次 #7
  { name: 'stamp_thud', frame: 66, vol: 0.8 }, // 总成交量砸章锁死定格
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
}> = ({ volume = 0.76, overrides }) => {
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

export default function TallyMarksVolume(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const tallyP = interpolate(frame, [10, 66], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const stampPop = spring({
    frame: Math.max(0, frame - 66),
    fps,
    config: { damping: 12, stiffness: 200 },
  });

  const cols = 5;
  const rows = 4;
  const totalGroups = cols * rows; // 20 groups = 100 strokes
  const totalStrokes = totalGroups * 5;
  const drawnStrokes = tallyP * totalStrokes;
  const currentNum = Math.round(cfg.targetCount * tallyP);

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
          background: 'radial-gradient(ellipse 86% 76% at 50% 40%, #FAF9F4 0%, #EAE5D9 88%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 130,
            right: 130,
            fontSize: 58,
            fontWeight: 900,
            color: '#18181B',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left Tally Matrix */}
        <svg
          width={960}
          height={680}
          style={{ position: 'absolute', left: 130, top: 230, overflow: 'visible' }}
        >
          {Array.from({ length: totalGroups }).map((_, gIdx) => {
            const c = gIdx % cols;
            const r = Math.floor(gIdx / cols);
            const gx = c * 185;
            const gy = r * 162;
            const groupComplete = drawnStrokes >= gIdx * 5 + 5;

            return (
              <g key={`tg-${gIdx}`} transform={`translate(${gx}, ${gy})`}>
                {[0, 1, 2, 3].map((sIdx) => {
                  const strokeIdx = gIdx * 5 + sIdx;
                  const p = Math.max(0, Math.min(1, drawnStrokes - strokeIdx));
                  if (p <= 0) return null;
                  const sx = sIdx * 28 + 10;
                  return (
                    <line
                      key={`st-${sIdx}`}
                      x1={sx}
                      y1={14}
                      x2={sx}
                      y2={14 + 92 * p}
                      stroke="#18181B"
                      strokeWidth={9}
                      strokeLinecap="round"
                    />
                  );
                })}
                {(() => {
                  const slashIdx = gIdx * 5 + 4;
                  const p = Math.max(0, Math.min(1, drawnStrokes - slashIdx));
                  if (p <= 0) return null;
                  return (
                    <line
                      x1={-4}
                      y1={96}
                      x2={-4 + 114 * p}
                      y2={96 - 72 * p}
                      stroke={groupComplete ? cfg.accentColor : '#EA580C'}
                      strokeWidth={10}
                      strokeLinecap="round"
                    />
                  );
                })()}
              </g>
            );
          })}
        </svg>

        {/* Right Hero Counter */}
        <div
          style={{
            position: 'absolute',
            left: 1140,
            right: 130,
            top: 310,
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          <div style={{ fontSize: 30, fontWeight: 800, color: '#64748B', opacity: titlePop }}>
            累计真实交付量
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 168,
                fontWeight: 900,
                lineHeight: 0.95,
                color: frame >= 66 ? cfg.accentColor : '#18181B',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {currentNum.toLocaleString('zh-CN')}
            </span>
            <span style={{ fontSize: 46, fontWeight: 900, color: '#18181B' }}>{cfg.unit}</span>
          </div>

          <div
            style={{
              marginTop: 14,
              padding: '22px 28px',
              borderRadius: 18,
              background: '#18181B',
              color: '#FACC15',
              fontSize: 30,
              fontWeight: 800,
              opacity: stampPop,
              transform: `scale(${0.86 + 0.14 * stampPop})`,
              transformOrigin: 'left center',
            }}
          >
            {cfg.subNote}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
