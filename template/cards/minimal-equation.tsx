import React, { useMemo } from 'react';
import {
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
};

export type EquationTone = 'ink' | 'red' | 'muted';

export type EquationPart = {
  value: string;
  label?: string;
  tone?: EquationTone;
  strikethrough?: boolean;
  underline?: boolean;
};

export const CONFIG = {
  kicker: '单杯现磨咖啡真实利润拆解',
  left: {
    value: '¥18.0',
    label: '门店售价',
    tone: 'ink' as EquationTone,
    strikethrough: false,
    underline: false,
  },
  operator: '−',
  right: {
    value: '¥4.6',
    label: '豆奶与杯套耗材',
    tone: 'muted' as EquationTone,
    strikethrough: false,
    underline: false,
  },
  result: {
    value: '¥13.4',
    label: '单杯毛利',
    tone: 'red' as EquationTone,
    strikethrough: false,
    underline: true,
  },
  complianceNote: '* 演示示例口径：不含房租人工分摊',
  stepFrames: [0, 27, 60] as [number, number, number],
  palette: {
    bgTop: '#FAF7F0',
    bgBottom: '#F1ECE1',
    ink: '#18181B',
    muted: '#64748B',
    red: '#D9481E',
    yellow: 'rgba(250, 204, 21, 0.88)',
  },
  fontFamily:
    '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif',

  muted: false,
  sfxVolume: 0.48,
  sfxOverrides: {} as Record<string, string>,
};

export type MinimalEquationProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function toneColor(tone: EquationTone | undefined, pal: typeof CONFIG.palette): string {
  if (tone === 'red') return pal.red;
  if (tone === 'muted') return pal.muted;
  return pal.ink;
}


// === TALK-STAGE-KIT SFX ENGINE ===
type _SfxSpec = {
  dur: number; f0: number; f1: number; wave: string; toneVol: number; toneDecay: number;
  f2?: number; f2End?: number; f2Vol?: number; f2Delay?: number; f2Decay?: number;
  f3?: number; f3Vol?: number; f3Delay?: number; f3Decay?: number;
  noiseF0?: number; noiseF1?: number; noiseQ?: number; noiseVol?: number; noiseDecay?: number;
  pulseHz?: number; gain?: number;
};

const CARD_SFX_PRESETS: Record<string, _SfxSpec> = {
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 28, vol: 0.34 }, // 扣除项算式弹入
  { name: 'pen_scribble', frame: 64, vol: 0.44 }, // 荧光笔刷涂抹锁死净利差值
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
}> = ({ volume = 0.48, overrides }) => {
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

export default function MinimalEquation(props?: MinimalEquationProps) {
  const cfg = {
    ...CONFIG,
    ...props,
    left: { ...CONFIG.left, ...(props?.left ?? {}) },
    right: { ...CONFIG.right, ...(props?.right ?? {}) },
    result: { ...CONFIG.result, ...(props?.result ?? {}) },
    palette: { ...CONFIG.palette, ...(props?.palette ?? {}) },
  };

  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const resolveMotion = (startF: number) => {
    const rawPop = spring({
      frame: Math.max(0, frame - startF),
      fps,
      config: { damping: 15, stiffness: 170, mass: 0.85 },
    });
    const activePop = frame < startF ? 0 : rawPop;
    const brushGrow = interpolate(frame, [startF + 4, startF + 18], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    return { activePop, brushGrow };
  };

  const [fLeft, fRight, fResult] = cfg.stepFrames;
  const leftM = resolveMotion(fLeft);
  const rightM = resolveMotion(fRight);
  const resultM = resolveMotion(fResult);

  // 未全部出现前动态右移补偿，保证当前视觉重心始终居中
  const rowShiftX = (1 - rightM.activePop) * 95 + (1 - resultM.activePop) * 95;

  const kickerOpacity = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const noteOpacity = interpolate(frame, [fResult + 18, fResult + 32], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const parts: Array<
    | { kind: 'part'; part: EquationPart; motion: { activePop: number; brushGrow: number }; idx: number }
    | { kind: 'op'; op: string; pop: number; idx: number }
  > = [
    { kind: 'part', part: cfg.left, motion: leftM, idx: 0 },
    { kind: 'op', op: cfg.operator, pop: rightM.activePop, idx: 1 },
    { kind: 'part', part: cfg.right, motion: rightM, idx: 2 },
    { kind: 'op', op: '=', pop: resultM.activePop, idx: 3 },
    { kind: 'part', part: cfg.result, motion: resultM, idx: 4 },
  ];

  return (
    <div
      style={{
        position: 'relative',
        width: 960,
        height: 540,
        overflow: 'hidden',
        background: `linear-gradient(180deg, ${cfg.palette.bgTop} 0%, ${cfg.palette.bgBottom} 100%)`,
        fontFamily: cfg.fontFamily,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        paddingBottom: 24,
      }}
    >
      {/* 暖纸微网格点阵 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(rgba(24, 24, 27, 0.065) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
          pointerEvents: 'none',
        }}
      />

      {cfg.kicker ? (
        <div
          style={{
            position: 'relative',
            fontSize: 17,
            fontWeight: 800,
            color: cfg.palette.muted,
            letterSpacing: '1.2px',
            marginBottom: 26,
            opacity: kickerOpacity,
          }}
        >
          {cfg.kicker}
        </div>
      ) : null}

      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 24,
          transform: `translate3d(${rowShiftX.toFixed(1)}px, 0, 0)`,
        }}
      >
        {parts.map((item) => {
          if (item.kind === 'op') {
            return (
              <div
                key={item.idx}
                style={{
                  fontSize: 32,
                  fontWeight: 900,
                  color: cfg.palette.muted,
                  lineHeight: 1,
                  marginBottom: 20,
                  opacity: clamp01(item.pop * 1.25),
                  transform: `translate3d(0, ${((1 - item.pop) * 10).toFixed(2)}px, 0)`,
                }}
              >
                {item.op}
              </div>
            );
          }

          const { part, motion } = item;
          return (
            <div
              key={item.idx}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                opacity: clamp01(motion.activePop * 1.25),
                transform: `translate3d(0, ${((1 - motion.activePop) * 12).toFixed(2)}px, 0)`,
              }}
            >
              <div style={{ position: 'relative', display: 'inline-block' }}>
                <div
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    fontSize: 56,
                    fontWeight: 900,
                    color: toneColor(part.tone, cfg.palette),
                    lineHeight: 1,
                    letterSpacing: '-1.8px',
                    textDecoration: part.strikethrough ? 'line-through' : 'none',
                    textDecorationThickness: part.strikethrough ? '3px' : undefined,
                    whiteSpace: 'nowrap',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {part.value}
                </div>
                {part.underline ? (
                  <div
                    style={{
                      position: 'absolute',
                      left: -4,
                      bottom: -3,
                      height: 8,
                      width: `calc(${(motion.brushGrow * 100).toFixed(1)}% + 8px)`,
                      backgroundColor: cfg.palette.yellow,
                      mixBlendMode: 'multiply',
                      borderRadius: 2,
                      zIndex: 1,
                    }}
                  />
                ) : null}
              </div>

              {part.label ? (
                <div
                  style={{
                    marginTop: 14,
                    fontSize: 15,
                    fontWeight: 800,
                    color: cfg.palette.ink,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {part.label}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {cfg.complianceNote ? (
        <div
          style={{
            position: 'relative',
            marginTop: 34,
            fontSize: 12.5,
            fontWeight: 700,
            color: cfg.palette.muted,
            letterSpacing: '0.4px',
            opacity: noteOpacity,
          }}
        >
          {cfg.complianceNote}
        </div>
      ) : null}
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
