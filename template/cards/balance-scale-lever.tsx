import React, { useMemo } from 'react';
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
  sfxVolume: 0.72,
  sfxOverrides: {} as Record<string, string>,
};

export type BalanceScaleLeverProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);


// === TALK-STAGE-KIT SFX ENGINE ===
type _SfxSpec = {
  dur: number; f0: number; f1: number; wave: string; toneVol: number; toneDecay: number;
  f2?: number; f2End?: number; f2Vol?: number; f2Delay?: number; f2Decay?: number;
  f3?: number; f3Vol?: number; f3Delay?: number; f3Decay?: number;
  noiseF0?: number; noiseF1?: number; noiseQ?: number; noiseVol?: number; noiseDecay?: number;
  pulseHz?: number; gain?: number;
};

const CARD_SFX_PRESETS: Record<string, _SfxSpec> = {
  gear_ratchet: {"dur":0.068,"f0":1450,"f1":480,"wave":"triangle","toneVol":0.42,"toneDecay":44,"noiseF0":2600,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.36,"noiseDecay":55,"gain":0.72},
  meter_rise: {"dur":0.26,"f0":280,"f1":920,"wave":"triangle","toneVol":0.34,"toneDecay":10,"noiseF0":700,"noiseF1":2100,"noiseQ":1.8,"noiseVol":0.22,"noiseDecay":13,"gain":0.64},
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'gear_ratchet', frame: 32, vol: 0.54 }, // 天平支点受复购总量驱动开始倾斜
  { name: 'meter_rise', frame: 56, vol: 0.46 }, // 右侧杠杆大幅下沉拉出悬殊落差
  { name: 'stamp_thud', frame: 82, vol: 0.78 }, // 底层拍板杠杆结论重砸定音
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
