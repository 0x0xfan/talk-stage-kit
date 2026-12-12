import React, { useMemo } from 'react';
import {
  AbsoluteFill,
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
} as const;

export interface HazardRuleItem {
  num: string;
  main: string;
  tail: string;
}

export const CONFIG = {
  bannerText: '公开视频制作 · 三大合规红线',
  rules: [
    {
      num: '01',
      main: '严禁虚构未核实数据',
      tail: '口播数字须与原始凭证一致',
    },
    {
      num: '02',
      main: '严禁未授权品牌贴图',
      tail: '素材去壳脱敏后再入镜',
    },
    {
      num: '03',
      main: '画面与字幕保持纯净',
      tail: '零外链网址与零诱导话术',
    },
  ] as HazardRuleItem[],
  triggerFrames: [12, 34, 56],
  palette: {
    ink: '#18181B',
    yellow: '#FACC15',
    red: '#D9481E',
    tail: '#475569',
  },

  muted: false,
  sfxVolume: 0.8,
  sfxOverrides: {} as Record<string, string>,
};

export type HazardRedlineBoardProps = Partial<typeof CONFIG>;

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
  heavy_press: {"dur":0.28,"f0":120,"f1":36,"wave":"sine","toneVol":0.78,"toneDecay":12,"noiseF0":620,"noiseF1":140,"noiseQ":0.85,"noiseVol":0.44,"noiseDecay":18,"gain":0.9},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'alert_warn', frame: 4, vol: 0.72 }, // 黄黑斜纹警戒牌压阵告警
  { name: 'heavy_press', frame: 14, vol: 0.68, rate: 0.95 }, // 红线铁律 01 硬核弹出
  { name: 'heavy_press', frame: 36, vol: 0.68 }, // 红线铁律 02 硬核弹出
  { name: 'heavy_press', frame: 58, vol: 0.68, rate: 1.06 }, // 红线铁律 03 硬核弹出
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
}> = ({ volume = 0.8, overrides }) => {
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

export default function HazardRedlineBoard(props?: HazardRedlineBoardProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const bannerText = props?.bannerText ?? CONFIG.bannerText;
  const rules = props?.rules ?? CONFIG.rules;
  const triggerFrames = props?.triggerFrames ?? CONFIG.triggerFrames;
  const palette = props?.palette ?? CONFIG.palette;

  const hazardSpring = spring({
    frame,
    fps,
    config: { damping: 15, stiffness: 185, mass: 0.85 },
  });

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
          <pattern id="tsk-grid-hazard" width={24} height={24} patternUnits="userSpaceOnUse">
            <path
              d="M 10 12 H 14 M 12 10 V 14"
              stroke="rgba(37, 99, 235, 0.11)"
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect width={960} height={540} fill="url(#tsk-grid-hazard)" />
      </svg>

      {/* 黄黑斜纹警戒牌 */}
      <div
        style={{
          position: 'absolute',
          left: 210,
          top: 76,
          width: 540,
          height: 58,
          background:
            'repeating-linear-gradient(-45deg, #FACC15, #FACC15 11px, #18181B 11px, #18181B 22px)',
          padding: 6,
          borderRadius: 6,
          boxShadow: '0 10px 24px rgba(24, 24, 27, 0.16)',
          opacity: clamp01(hazardSpring * 1.3),
          transform: `scale(${(0.94 + 0.06 * hazardSpring).toFixed(4)})`,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            backgroundColor: palette.ink,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            fontSize: 21,
            fontWeight: 900,
            color: palette.yellow,
            letterSpacing: '1.5px',
          }}
        >
          <svg width={22} height={22} viewBox="0 0 24 24" fill="none">
            <path
              d="M 12 3 L 22 20 H 2 Z"
              fill={palette.yellow}
              stroke={palette.yellow}
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
            <path d="M 12 9 V 14" stroke={palette.ink} strokeWidth={2.2} strokeLinecap="round" />
            <circle cx={12} cy={17.2} r={1.2} fill={palette.ink} />
          </svg>
          <span>{bannerText}</span>
        </div>
      </div>

      {/* 无框三行高对比大字红线 */}
      <div
        style={{
          position: 'absolute',
          left: 165,
          top: 186,
          width: 680,
          display: 'flex',
          flexDirection: 'column',
          gap: 36,
        }}
      >
        {rules.slice(0, 3).map((rule, idx) => {
          const rStart = triggerFrames[idx] ?? 12 + idx * 22;
          const reached = frame >= rStart;
          const pop = reached
            ? spring({
                frame: frame - rStart,
                fps,
                config: { damping: 16, stiffness: 170, mass: 0.85 },
              })
            : 0;

          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 16,
                whiteSpace: 'nowrap',
                opacity: reached ? clamp01(pop * 1.25) : 0,
                transform: `translate3d(0, ${((1 - pop) * 10).toFixed(2)}px, 0)`,
              }}
            >
              <span
                style={{
                  fontSize: 26,
                  fontWeight: 900,
                  color: palette.red,
                  lineHeight: 1,
                }}
              >
                {rule.num}
              </span>
              <span
                style={{
                  fontSize: 22,
                  fontWeight: 900,
                  color: palette.ink,
                }}
              >
                {rule.main}
              </span>
              {rule.tail ? (
                <span
                  style={{
                    fontSize: 16,
                    fontWeight: 700,
                    color: palette.tail,
                  }}
                >
                  {rule.tail}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
