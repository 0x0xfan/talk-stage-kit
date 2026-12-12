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
  durationInFrames: 135,
} as const;

export const CONFIG = {
  question: '业务上线选型：为什么别从零造轮子？',
  premiseTitle: '同等并发指标',
  premiseSub: '交付时间与研发投入对比',
  left: {
    title: '自建重资产系统',
    subtitle: '高研发成本 · 半年交付周期',
    stamp: '成本过高 ❌',
  },
  right: {
    title: '接入成熟云 API',
    subtitle: '零压测运维 · 当天灰度上线',
    stamp: '当天上线 ✅',
  },
  triggerFrames: [0, 20, 66],
  palette: {
    ink: '#18181B',
    muted: '#64748B',
    red: '#D9481E',
    green: '#15803D',
  },

  muted: false,
  sfxVolume: 0.76,
  sfxOverrides: {} as Record<string, string>,
};

export type VsSplitVerdictProps = Partial<typeof CONFIG>;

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
  alert_warn: {"dur":0.26,"f0":620,"f1":520,"wave":"triangle","toneVol":0.44,"toneDecay":12,"f2":310,"f2Vol":0.22,"f2Delay":0,"f2Decay":14,"pulseHz":11,"gain":0.74},
  curtain_whoosh: {"dur":0.26,"f0":140,"f1":72,"wave":"sine","toneVol":0.3,"toneDecay":12,"noiseF0":260,"noiseF1":1550,"noiseQ":1.1,"noiseVol":0.56,"noiseDecay":11,"gain":0.74},
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'alert_warn', frame: 20, vol: 0.52 }, // 左侧踩坑红卡先入警示
  { name: 'curtain_whoosh', frame: 42, vol: 0.56 }, // 中线切分切出右侧对比阵营
  { name: 'stamp_thud', frame: 66, vol: 0.78 }, // 右侧稳妥方案敲定压暗左侧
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

export default function VsSplitVerdict(props?: VsSplitVerdictProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const question = props?.question ?? CONFIG.question;
  const premiseTitle = props?.premiseTitle ?? CONFIG.premiseTitle;
  const premiseSub = props?.premiseSub ?? CONFIG.premiseSub;
  const left = props?.left ?? CONFIG.left;
  const right = props?.right ?? CONFIG.right;
  const triggerFrames = props?.triggerFrames ?? CONFIG.triggerFrames;
  const palette = props?.palette ?? CONFIG.palette;

  const f0 = triggerFrames[0] ?? 0;
  const fLeft = triggerFrames[1] ?? 20;
  const fRight = triggerFrames[2] ?? 66;

  const pop0 = spring({
    frame: Math.max(0, frame - f0),
    fps,
    config: { damping: 16, stiffness: 180, mass: 0.85 },
  });

  const dividerP = interpolate(frame, [42, 54], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const vsPop =
    frame >= 44
      ? spring({
          frame: frame - 44,
          fps,
          config: { damping: 12, stiffness: 220, mass: 0.75 },
        })
      : 0;

  const leftActive = frame >= fLeft;
  const popL = leftActive
    ? spring({
        frame: frame - fLeft,
        fps,
        config: { damping: 15, stiffness: 180, mass: 0.85 },
      })
    : 0;

  const rightActive = frame >= fRight;
  const popR = rightActive
    ? spring({
        frame: frame - fRight,
        fps,
        config: { damping: 14, stiffness: 185, mass: 0.85 },
      })
    : 0;

  const stampRightPop =
    frame >= fRight + 8
      ? spring({
          frame: frame - (fRight + 8),
          fps,
          config: { damping: 11, stiffness: 240, mass: 0.7 },
        })
      : 0;

  const leftOpacity = leftActive ? (rightActive ? 0.64 : 0.25 + 0.75 * popL) : 0.22;
  const leftScale = leftActive ? (rightActive ? 0.96 : 0.94 + 0.06 * popL) : 0.94;

  const rightOpacity = rightActive ? 0.25 + 0.75 * popR : 0.22;
  const rightScale = rightActive ? 0.95 + 0.07 * popR : 0.95;

  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(180deg, #F7F9FC 0%, #EEF2F7 65%, #E3EAF3 100%)',
        fontFamily:
          '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif',
        overflow: 'hidden',
      }}
    >
      {/* 网格底纹 */}
      <svg
        width={960}
        height={540}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <defs>
          <pattern id="tsk-grid-vs" width={24} height={24} patternUnits="userSpaceOnUse">
            <path
              d="M 10 12 H 14 M 12 10 V 14"
              stroke="rgba(37, 99, 235, 0.11)"
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect width={960} height={540} fill="url(#tsk-grid-vs)" />
      </svg>

      {/* 顶部标题 */}
      <div
        style={{
          position: 'absolute',
          left: 64,
          right: 64,
          top: 38,
          textAlign: 'center',
          fontSize: 23,
          fontWeight: 900,
          color: palette.ink,
          opacity: clamp01(pop0 * 1.25),
          transform: `translate3d(0, ${((1 - pop0) * 10).toFixed(2)}px, 0)`,
        }}
      >
        {question}
      </div>

      {/* 共同前提胶囊 */}
      <div
        style={{
          position: 'absolute',
          left: 180,
          top: 82,
          width: 600,
          height: 44,
          borderRadius: 999,
          backgroundColor: 'rgba(255, 255, 255, 0.94)',
          border: '1.5px solid rgba(24, 24, 27, 0.16)',
          boxShadow: '0 6px 16px rgba(15, 23, 42, 0.06)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          padding: '0 18px',
          opacity: clamp01(pop0 * 1.25),
          transform: `scale(${(0.95 + 0.05 * pop0).toFixed(4)})`,
        }}
      >
        <span style={{ fontSize: 15, fontWeight: 900, color: palette.ink, whiteSpace: 'nowrap' }}>
          {premiseTitle}
        </span>
        <span style={{ fontSize: 13, fontWeight: 700, color: palette.muted, whiteSpace: 'nowrap' }}>
          {`· ${premiseSub}`}
        </span>
      </div>

      {/* 中央虚线分割 + VS 圆标 */}
      <svg
        width={960}
        height={540}
        viewBox="0 0 960 540"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <line
          x1={480}
          y1={154}
          x2={480}
          y2={154 + 272 * dividerP}
          stroke="rgba(100, 116, 139, 0.38)"
          strokeWidth={2}
          strokeDasharray="6 6"
        />
      </svg>

      <div
        style={{
          position: 'absolute',
          left: 456,
          top: 266,
          width: 48,
          height: 48,
          borderRadius: '50%',
          backgroundColor: palette.ink,
          color: '#FFFFFF',
          fontSize: 16,
          fontWeight: 900,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 8px 18px rgba(15, 23, 42, 0.24)',
          zIndex: 14,
          opacity: clamp01(vsPop * 1.3),
          transform: `scale(${(0.4 + 0.6 * vsPop).toFixed(4)})`,
        }}
      >
        VS
      </div>

      {/* 左侧踩坑红卡 */}
      <div
        style={{
          position: 'absolute',
          left: 64,
          top: 152,
          width: 376,
          height: 274,
          backgroundColor: '#FEF2F2',
          border: `2.5px solid ${palette.red}`,
          borderRadius: 18,
          boxShadow: '0 12px 26px rgba(217, 72, 30, 0.12)',
          padding: '22px 24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 11,
          opacity: leftOpacity,
          transform: `scale(${leftScale.toFixed(4)})`,
        }}
      >
        <svg width={60} height={60} viewBox="0 0 112 112" fill="none">
          <circle cx={56} cy={56} r={42} stroke={palette.red} strokeWidth={5.5} fill="#FFFFFF" />
          <path
            d="M 40 40 L 72 72 M 72 40 L 40 72"
            stroke={palette.red}
            strokeWidth={6.5}
            strokeLinecap="round"
          />
        </svg>
        <div style={{ fontSize: 23, fontWeight: 900, color: palette.red, lineHeight: 1.2 }}>
          {left.title}
        </div>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#7F1D1D', lineHeight: 1.4 }}>
          {left.subtitle}
        </div>
        <div
          style={{
            marginTop: 4,
            padding: '5px 16px',
            borderRadius: 8,
            border: `2px solid ${palette.red}`,
            color: palette.red,
            fontSize: 14,
            fontWeight: 900,
            transform: 'rotate(-4deg)',
          }}
        >
          {left.stamp}
        </div>
      </div>

      {/* 右侧胜出绿卡 */}
      <div
        style={{
          position: 'absolute',
          left: 520,
          top: 152,
          width: 376,
          height: 274,
          backgroundColor: '#F0FDF4',
          border: `2.5px solid ${palette.green}`,
          borderRadius: 18,
          boxShadow: rightActive ? '0 16px 36px rgba(21, 128, 61, 0.18)' : 'none',
          padding: '22px 24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 11,
          zIndex: 11,
          opacity: rightOpacity,
          transform: `scale(${rightScale.toFixed(4)})`,
        }}
      >
        <svg width={60} height={60} viewBox="0 0 112 112" fill="none">
          <circle cx={56} cy={56} r={42} stroke={palette.green} strokeWidth={5.5} fill="#FFFFFF" />
          <path
            d="M 37 57 L 50 71 L 76 42"
            stroke={palette.green}
            strokeWidth={6.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <div style={{ fontSize: 23, fontWeight: 900, color: palette.green, lineHeight: 1.2 }}>
          {right.title}
        </div>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#14532D', lineHeight: 1.4 }}>
          {right.subtitle}
        </div>
        <div
          style={{
            marginTop: 4,
            padding: '5px 18px',
            borderRadius: 8,
            backgroundColor: palette.green,
            color: '#FFFFFF',
            fontSize: 14,
            fontWeight: 900,
            transform: `rotate(2deg) scale(${(0.84 + 0.16 * stampRightPop).toFixed(4)})`,
          }}
        >
          {right.stamp}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
