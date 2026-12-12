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
  durationInFrames: 126,
} as const;

export type ChecklistIconType = 'shield' | 'layers' | 'coins';

export interface ChecklistStampItem {
  title: string;
  subtitle: string;
  stamp: string;
  icon: ChecklistIconType;
}

export const CONFIG = {
  question: '轻量订阅模式：三大零门槛优势',
  items: [
    {
      title: '无需预存保证金',
      subtitle: '零资金占压，按需开通即用',
      stamp: '零预付',
      icon: 'shield' as ChecklistIconType,
    },
    {
      title: '无需自建服务器',
      subtitle: '全托管弹性扩容，免运维',
      stamp: '免部署',
      icon: 'layers' as ChecklistIconType,
    },
    {
      title: '按实际调用结算',
      subtitle: '用多少算多少，拒绝闲置浪费',
      stamp: '真透明',
      icon: 'coins' as ChecklistIconType,
    },
  ],
  triggerFrames: [10, 38, 66],
  stampDelayFrames: 6,
  palette: {
    ink: '#18181B',
    muted: '#64748B',
    red: '#D9481E',
    green: '#15803D',
    blue: '#2563EB',
  },

  muted: false,
  sfxVolume: 0.78,
  sfxOverrides: {} as Record<string, string>,
};

export type ChecklistStampsProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function renderIcon(
  icon: ChecklistIconType,
  active: boolean,
  palette: typeof CONFIG.palette,
): React.ReactNode {
  const stroke = palette.ink;
  const accent = active ? palette.red : '#94A3B8';

  if (icon === 'shield') {
    return (
      <svg width={62} height={62} viewBox="0 0 112 112" fill="none">
        <path
          d="M 56 16 L 88 28 V 54 C 88 74 73 90 56 97 C 39 90 24 74 24 54 V 28 Z"
          stroke={stroke}
          strokeWidth={4.5}
          fill="#FFFFFF"
          strokeLinejoin="round"
        />
        <path
          d="M 42 56 L 52 67 L 72 44"
          stroke={active ? palette.green : stroke}
          strokeWidth={5.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (icon === 'layers') {
    return (
      <svg width={62} height={62} viewBox="0 0 112 112" fill="none">
        <polygon
          points="56,18 92,36 56,54 20,36"
          stroke={stroke}
          strokeWidth={4.5}
          fill="#FFFFFF"
          strokeLinejoin="round"
        />
        <path
          d="M 20 56 L 56 74 L 92 56"
          stroke={active ? palette.blue : stroke}
          strokeWidth={4.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 20 76 L 56 94 L 92 76"
          stroke={accent}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg width={62} height={62} viewBox="0 0 112 112" fill="none">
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


// === TALK-STAGE-KIT SFX ENGINE ===
type _SfxSpec = {
  dur: number; f0: number; f1: number; wave: string; toneVol: number; toneDecay: number;
  f2?: number; f2End?: number; f2Vol?: number; f2Delay?: number; f2Decay?: number;
  f3?: number; f3Vol?: number; f3Delay?: number; f3Decay?: number;
  noiseF0?: number; noiseF1?: number; noiseQ?: number; noiseVol?: number; noiseDecay?: number;
  pulseHz?: number; gain?: number;
};

const CARD_SFX_PRESETS: Record<string, _SfxSpec> = {
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'stamp_thud', frame: 16, vol: 0.78, rate: 0.96 }, // 第一列优势绿色印章砸落
  { name: 'stamp_thud', frame: 44, vol: 0.8 }, // 第二列优势绿色印章砸落
  { name: 'stamp_thud', frame: 72, vol: 0.84, rate: 1.05 }, // 第三列优势绿色印章砸落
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
}> = ({ volume = 0.78, overrides }) => {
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

export default function ChecklistStamps(props?: ChecklistStampsProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const question = props?.question ?? CONFIG.question;
  const items = props?.items ?? CONFIG.items;
  const triggerFrames = props?.triggerFrames ?? CONFIG.triggerFrames;
  const stampDelayFrames = props?.stampDelayFrames ?? CONFIG.stampDelayFrames;
  const palette = props?.palette ?? CONFIG.palette;

  const titleP = interpolate(frame, [0, 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const colLefts = [74, 358, 642];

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
          <pattern id="tsk-grid-stamps" width={24} height={24} patternUnits="userSpaceOnUse">
            <path
              d="M 10 12 H 14 M 12 10 V 14"
              stroke="rgba(37, 99, 235, 0.11)"
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect width={960} height={540} fill="url(#tsk-grid-stamps)" />
      </svg>

      {/* 左对齐主标题 */}
      <div
        style={{
          position: 'absolute',
          left: 74,
          top: 50,
          fontSize: 24,
          fontWeight: 900,
          color: palette.ink,
          letterSpacing: '-0.3px',
          opacity: titleP,
          transform: `translate3d(0, ${((1 - titleP) * 10).toFixed(2)}px, 0)`,
        }}
      >
        {question}
      </div>

      {/* 三栏无箭头卡片 */}
      {items.slice(0, 3).map((item, idx) => {
        const triggerF = triggerFrames[idx] ?? 10 + idx * 28;
        const reached = frame >= triggerF;
        const pop = reached
          ? spring({
              frame: frame - triggerF,
              fps,
              config: { damping: 14, stiffness: 195, mass: 0.8 },
            })
          : 0;

        const stampFrame = triggerF + stampDelayFrames;
        const stampSpring =
          frame >= stampFrame
            ? spring({
                frame: frame - stampFrame,
                fps,
                config: { damping: 11, stiffness: 240, mass: 0.7 },
              })
            : 0;

        const opacity = reached ? 0.24 + 0.76 * clamp01(pop * 1.25) : 0.24;
        const scale = reached ? 0.94 + 0.06 * pop : 0.94;

        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: colLefts[idx] ?? 74 + idx * 284,
              top: 112,
              width: 244,
              height: 316,
              backgroundColor: reached ? '#FFFFFF' : 'rgba(255, 255, 255, 0.72)',
              border: `2px solid ${reached ? palette.ink : 'rgba(148, 163, 184, 0.4)'}`,
              borderRadius: 16,
              boxShadow: reached ? '0 14px 30px rgba(15, 23, 42, 0.11)' : 'none',
              padding: '20px 18px 22px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'space-between',
              textAlign: 'center',
              opacity,
              transform: `scale(${scale.toFixed(4)})`,
            }}
          >
            <div
              style={{
                alignSelf: 'flex-start',
                fontSize: 22,
                fontWeight: 900,
                color: reached ? 'rgba(217, 72, 30, 0.26)' : 'rgba(148, 163, 184, 0.28)',
                lineHeight: 1,
              }}
            >
              {`0${idx + 1}`}
            </div>

            <div>{renderIcon(item.icon, reached, palette)}</div>

            <div>
              <div style={{ fontSize: 19, fontWeight: 900, color: palette.ink, lineHeight: 1.25 }}>
                {item.title}
              </div>
              <div
                style={{
                  marginTop: 7,
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: palette.muted,
                  lineHeight: 1.4,
                }}
              >
                {item.subtitle}
              </div>
            </div>

            <div
              style={{
                padding: '5px 16px',
                borderRadius: 8,
                border: `2px solid ${reached ? palette.green : '#94A3B8'}`,
                backgroundColor: reached ? '#F0FDF4' : '#F8FAFC',
                color: reached ? palette.green : '#94A3B8',
                fontSize: 13.5,
                fontWeight: 900,
                transform: `rotate(-3deg) scale(${(0.8 + 0.2 * stampSpring).toFixed(4)})`,
              }}
            >
              {item.stamp}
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
