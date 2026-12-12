import React, { useMemo } from 'react';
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
  sfxVolume: 0.72,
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
type _SfxSpec = {
  dur: number; f0: number; f1: number; wave: string; toneVol: number; toneDecay: number;
  f2?: number; f2End?: number; f2Vol?: number; f2Delay?: number; f2Decay?: number;
  f3?: number; f3Vol?: number; f3Delay?: number; f3Decay?: number;
  noiseF0?: number; noiseF1?: number; noiseQ?: number; noiseVol?: number; noiseDecay?: number;
  pulseHz?: number; gain?: number;
};

const CARD_SFX_PRESETS: Record<string, _SfxSpec> = {
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 12, vol: 0.36, rate: 0.94 }, // 双栏数字滚轮跳涨计数 #1
  { name: 'num_tick', frame: 20, vol: 0.36, rate: 0.98 }, // 双栏数字滚轮跳涨计数 #2
  { name: 'num_tick', frame: 28, vol: 0.36, rate: 1.02 }, // 双栏数字滚轮跳涨计数 #3
  { name: 'num_tick', frame: 36, vol: 0.36, rate: 1.06 }, // 双栏数字滚轮跳涨计数 #4
  { name: 'num_tick', frame: 44, vol: 0.36, rate: 1.1 }, // 双栏数字滚轮跳涨计数 #5
  { name: 'stamp_thud', frame: 54, vol: 0.76 }, // 柱高定格敲章定音差距倍数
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
