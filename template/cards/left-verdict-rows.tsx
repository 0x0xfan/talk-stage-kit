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

export type VerdictRowIconType = 'coins' | 'users' | 'rocket';

export interface VerdictRowItem {
  title: string;
  subtitle: string;
  icon: VerdictRowIconType;
}

export const CONFIG = {
  kicker: '核心要点拆解',
  verdict: '复购率决定商业模型的利润天花板',
  rows: [
    {
      title: '首单仅覆盖获客成本',
      subtitle: '一次性流量采买毛利极薄，难以支撑长期增长',
      icon: 'coins' as VerdictRowIconType,
    },
    {
      title: '二次留存几乎零获客费',
      subtitle: '老客户自然回访，边际履约成本趋近于零',
      icon: 'users' as VerdictRowIconType,
    },
    {
      title: '复利叠加推高 LTV 倍数',
      subtitle: '稳定续费池让年度利润率呈现指数级抬升',
      icon: 'rocket' as VerdictRowIconType,
    },
  ],
  triggerFrames: [18, 48, 78],
  palette: {
    ink: '#18181B',
    muted: '#64748B',
    red: '#D9481E',
    blue: '#2563EB',
  },

  muted: false,
  sfxVolume: 0.62,
  sfxOverrides: {} as Record<string, string>,
};

export type LeftVerdictRowsProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function renderRowIcon(
  icon: VerdictRowIconType,
  active: boolean,
  palette: typeof CONFIG.palette,
): React.ReactNode {
  const stroke = palette.ink;
  const accent = active ? palette.red : '#94A3B8';

  if (icon === 'coins') {
    return (
      <svg width={48} height={48} viewBox="0 0 112 112" fill="none">
        <circle cx={48} cy={52} r={26} stroke={stroke} strokeWidth={4.5} fill="#FFFFFF" />
        <path
          d="M 39 42 L 48 53 L 57 42 M 40 55 H 56 M 40 62 H 56 M 48 53 V 68"
          stroke={accent}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx={72} cy={68} r={20} stroke={accent} strokeWidth={4} fill="#FFF7ED" />
        <path
          d="M 65 62 L 72 70 L 79 62 M 72 70 V 79"
          stroke={accent}
          strokeWidth={3.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (icon === 'users') {
    return (
      <svg width={48} height={48} viewBox="0 0 112 112" fill="none">
        <circle cx={44} cy={40} r={14} stroke={stroke} strokeWidth={4.5} fill="#FFFFFF" />
        <path
          d="M 20 84 C 20 67 31 59 44 59 C 57 59 68 67 68 84"
          stroke={stroke}
          strokeWidth={4.5}
          strokeLinecap="round"
          fill="#FFFFFF"
        />
        <circle cx={76} cy={45} r={10} stroke={accent} strokeWidth={4} fill="#FFF7ED" />
        <path
          d="M 68 84 H 92 C 92 71 84 64 74 64"
          stroke={accent}
          strokeWidth={4}
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg width={48} height={48} viewBox="0 0 112 112" fill="none">
      <path
        d="M 56 16 C 72 30 78 52 72 74 L 40 74 C 34 52 40 30 56 16 Z"
        stroke={stroke}
        strokeWidth={4.5}
        fill="#FFFFFF"
        strokeLinejoin="round"
      />
      <circle cx={56} cy={46} r={8.5} fill={accent} />
      <path
        d="M 40 62 L 26 76 L 40 74 M 72 62 L 86 76 L 72 74 M 48 76 L 56 96 L 64 76"
        stroke={accent}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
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
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'toast_notify', frame: 18, vol: 0.46, rate: 0.95 }, // 第 1 条右侧实证卡片点亮
  { name: 'toast_notify', frame: 48, vol: 0.5 }, // 第 2 条右侧实证卡片点亮
  { name: 'check_ok', frame: 78, vol: 0.58 }, // 第 3 条实证点亮收束论断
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
}> = ({ volume = 0.62, overrides }) => {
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

export default function LeftVerdictRows(props?: LeftVerdictRowsProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const kicker = props?.kicker ?? CONFIG.kicker;
  const verdict = props?.verdict ?? CONFIG.verdict;
  const rows = props?.rows ?? CONFIG.rows;
  const triggerFrames = props?.triggerFrames ?? CONFIG.triggerFrames;
  const palette = props?.palette ?? CONFIG.palette;

  const barP = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const textP = interpolate(frame, [2, 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const rowTops = [92, 198, 304];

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
          <pattern id="tsk-grid-verdict" width={24} height={24} patternUnits="userSpaceOnUse">
            <path
              d="M 10 12 H 14 M 12 10 V 14"
              stroke="rgba(37, 99, 235, 0.11)"
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect width={960} height={540} fill="url(#tsk-grid-verdict)" />
      </svg>

      {/* 左侧红竖线 + 核心论断 */}
      <div
        style={{
          position: 'absolute',
          left: 70,
          top: 138,
          width: 262,
          paddingLeft: 18,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 4.5,
            height: `${(barP * 100).toFixed(1)}%`,
            backgroundColor: palette.red,
            borderRadius: 4,
          }}
        />
        <div
          style={{
            opacity: textP,
            transform: `translate3d(${((1 - textP) * -10).toFixed(2)}px, 0, 0)`,
          }}
        >
          <div
            style={{
              fontSize: 12,
              fontWeight: 900,
              color: palette.red,
              letterSpacing: '1.5px',
            }}
          >
            {kicker}
          </div>
          <div
            style={{
              marginTop: 10,
              fontSize: 25,
              fontWeight: 900,
              color: palette.ink,
              lineHeight: 1.35,
            }}
          >
            {verdict}
          </div>
        </div>
      </div>

      {/* 右侧三行实证逐条点亮 */}
      {rows.slice(0, 3).map((row, idx) => {
        const triggerF = triggerFrames[idx] ?? 18 + idx * 30;
        const reached = frame >= triggerF;
        const pop = reached
          ? spring({
              frame: frame - triggerF,
              fps,
              config: { damping: 16, stiffness: 180, mass: 0.85 },
            })
          : 0;

        const opacity = reached ? 0.24 + 0.76 * clamp01(pop * 1.2) : 0.24;
        const tx = reached ? (1 - pop) * 14 : 14;

        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: 360,
              top: rowTops[idx] ?? 92 + idx * 106,
              width: 530,
              height: 88,
              backgroundColor: reached ? '#FFFFFF' : 'rgba(255, 255, 255, 0.68)',
              border: `2px solid ${reached ? palette.ink : 'rgba(148, 163, 184, 0.36)'}`,
              borderRadius: 14,
              boxShadow: reached ? '0 10px 24px rgba(15, 23, 42, 0.09)' : 'none',
              padding: '0 20px',
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              opacity,
              transform: `translate3d(${tx.toFixed(2)}px, 0, 0)`,
            }}
          >
            <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>
              {renderRowIcon(row.icon, reached, palette)}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 18, fontWeight: 900, color: palette.ink, lineHeight: 1.25 }}>
                {row.title}
              </div>
              <div style={{ marginTop: 4, fontSize: 12.5, fontWeight: 600, color: palette.muted }}>
                {row.subtitle}
              </div>
            </div>
          </div>
        );
      })}
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
