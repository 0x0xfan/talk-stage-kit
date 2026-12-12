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
  durationInFrames: 120,
};

export type DumbbellRow = {
  label: string;
  beforePos: number; // 0..100 visual track position
  afterPos: number;
  beforeText: string;
  afterText: string;
  deltaTag: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_ROWS: DumbbellRow[] = [
  {
    label: '首单转化率',
    beforePos: 18,
    afterPos: 74,
    beforeText: '1.4%',
    afterText: '5.6%',
    deltaTag: '4.0×',
  },
  {
    label: '单均耗时',
    beforePos: 22,
    afterPos: 88,
    beforeText: '42 分',
    afterText: '3 分',
    deltaTag: '-93%',
  },
  {
    label: '30 日复购率',
    beforePos: 24,
    afterPos: 68,
    beforeText: '16%',
    afterText: '44%',
    deltaTag: '+28pp',
  },
  {
    label: '单人日承载量',
    beforePos: 14,
    afterPos: 92,
    beforeText: '20 单',
    afterText: '160 单',
    deltaTag: '8.0×',
  },
];

export const CONFIG = {
  title: '流程标准化前后，四项核心指标的跨度',
  beforeLegend: '优化前（纯人工）',
  afterLegend: '优化后（自动化）',
  rows: DEFAULT_ROWS,
  accentColor: '#10B981',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.64,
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
  meter_rise: {"dur":0.26,"f0":280,"f1":920,"wave":"triangle","toneVol":0.34,"toneDecay":10,"noiseF0":700,"noiseF1":2100,"noiseQ":1.8,"noiseVol":0.22,"noiseDecay":13,"gain":0.64},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'calc_press', frame: 14, vol: 0.42 }, // 左侧旧状态圆点落位
  { name: 'meter_rise', frame: 28, vol: 0.48 }, // 哑铃连杆向右拉长扩张
  { name: 'check_ok', frame: 48, vol: 0.52, rate: 0.96 }, // 第 1 行差值量化徽章弹出
  { name: 'check_ok', frame: 56, vol: 0.52, rate: 1.02 }, // 第 2 行差值量化徽章弹出
  { name: 'check_ok', frame: 64, vol: 0.52, rate: 1.08 }, // 第 3 行差值量化徽章弹出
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
}> = ({ volume = 0.64, overrides }) => {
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

export default function DumbbellBeforeAfter(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const rows = (cfg.rows.length >= 3 ? cfg.rows : DEFAULT_ROWS).slice(0, 4);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const trackLeft = 460;
  const trackW = 920;
  const rowTop = 270;
  const rowPitch = 162;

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
          background: 'linear-gradient(155deg, #F7F9FC 0%, #EEF2F7 55%, #E3EAF3 100%)',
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
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          <span style={{ fontSize: 56, fontWeight: 900, color: '#18181B' }}>{cfg.title}</span>
          <div style={{ display: 'flex', gap: 28 }}>
            <span style={{ fontSize: 26, fontWeight: 700, color: '#64748B' }}>
              ● {cfg.beforeLegend}
            </span>
            <span style={{ fontSize: 26, fontWeight: 800, color: '#059669' }}>
              ● {cfg.afterLegend}
            </span>
          </div>
        </div>

        {rows.map((r, idx) => {
          const y = rowTop + idx * rowPitch;
          const bPop = spring({
            frame: Math.max(0, frame - (10 + idx * 5)),
            fps,
            config: { damping: 16, stiffness: 170 },
          });
          const pull = interpolate(frame, [20 + idx * 8, 46 + idx * 8], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });
          const badgePop = spring({
            frame: Math.max(0, frame - (48 + idx * 8)),
            fps,
            config: { damping: 13, stiffness: 190 },
          });

          const x1 = trackLeft + (r.beforePos / 100) * trackW;
          const x2 = trackLeft + (r.afterPos / 100) * trackW;
          const curX2 = x1 + (x2 - x1) * pull;

          return (
            <React.Fragment key={`db-${idx}`}>
              {/* Row label */}
              <div
                style={{
                  position: 'absolute',
                  left: 130,
                  top: y - 22,
                  width: 290,
                  textAlign: 'right',
                  fontSize: 34,
                  fontWeight: 900,
                  color: '#1E293B',
                  opacity: bPop,
                }}
              >
                {r.label}
              </div>

              {/* Background Track */}
              <div
                style={{
                  position: 'absolute',
                  left: trackLeft,
                  top: y - 3,
                  width: trackW,
                  height: 6,
                  borderRadius: 999,
                  background: 'rgba(100, 116, 139, 0.16)',
                  opacity: bPop,
                }}
              />

              {/* Active Barbell Segment */}
              <div
                style={{
                  position: 'absolute',
                  left: x1,
                  top: y - 7,
                  width: Math.max(0, curX2 - x1),
                  height: 14,
                  borderRadius: 999,
                  background: `linear-gradient(90deg, #94A3B8 0%, ${cfg.accentColor} 100%)`,
                }}
              />

              {/* Before Dot + Label */}
              <div
                style={{
                  position: 'absolute',
                  left: x1 - 18,
                  top: y - 18,
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: '#FFFFFF',
                  border: '6px solid #64748B',
                  transform: `scale(${bPop})`,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: x1 - 70,
                  top: y - 64,
                  width: 140,
                  textAlign: 'center',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 28,
                  fontWeight: 800,
                  color: '#64748B',
                  opacity: bPop,
                }}
              >
                {r.beforeText}
              </div>

              {/* After Dot + Label */}
              <div
                style={{
                  position: 'absolute',
                  left: curX2 - 22,
                  top: y - 22,
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  background: cfg.accentColor,
                  border: '6px solid #FFFFFF',
                  boxShadow: '0 10px 26px rgba(16, 185, 129, 0.36)',
                  opacity: pull > 0.05 ? 1 : 0,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: curX2 - 80,
                  top: y - 72,
                  width: 160,
                  textAlign: 'center',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 34,
                  fontWeight: 900,
                  color: '#065F46',
                  opacity: pull,
                }}
              >
                {r.afterText}
              </div>

              {/* Delta Badge */}
              <div
                style={{
                  position: 'absolute',
                  left: trackLeft + trackW + 48,
                  top: y - 30,
                  width: 220,
                  height: 60,
                  borderRadius: 16,
                  background: '#18181B',
                  color: '#FACC15',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 34,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 12px 28px rgba(24, 24, 27, 0.2)',
                  opacity: badgePop,
                  transform: `scale(${0.75 + 0.25 * badgePop})`,
                }}
              >
                {r.deltaTag}
              </div>
            </React.Fragment>
          );
        })}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
