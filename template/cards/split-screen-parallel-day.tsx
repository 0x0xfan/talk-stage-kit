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
  durationInFrames: 138,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '同一天 24 小时：为什么一边越干越累，另一边越睡越富？',
  leftHeader: '纯人工手动模式',
  rightHeader: '自动化系统杠杆',
  moments: [
    { time: '09:00', left: '手动翻几十条消息逐个回复', right: '系统自动筛选高意向直接成单', trig: 18 },
    { time: '15:00', left: '边处理售后扯皮边核对表格', right: '零干预自动履约并累计 68 笔订单', trig: 46 },
    { time: '23:00', left: '熬夜整理明天清单 · 利润 ¥280', right: '到期老客自动复购 · 净利 ¥2,450', trig: 74, final: true },
  ],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.62,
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
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 18, vol: 0.46, rate: 0.95 }, // 清晨时刻双屏对比展开
  { name: 'num_tick', frame: 46, vol: 0.5, rate: 1.02 }, // 午间时刻平行分化加大
  { name: 'check_ok', frame: 74, vol: 0.62 }, // 晚间复利收网平行结局定格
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

export default function SplitScreenParallelDay(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  return (
    <AbsoluteFill style={{ background: '#090D14', overflow: 'hidden' }}>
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
          fontFamily: cfg.fontFamily,
          display: 'flex',
        }}
      >
        {/* Left Cold Grey/Red Backdrop */}
        <div
          style={{
            flex: 1,
            height: '100%',
            background: 'linear-gradient(180deg, #171B24 0%, #1C1216 100%)',
          }}
        />
        {/* Right Warm Emerald Backdrop */}
        <div
          style={{
            flex: 1,
            height: '100%',
            background: 'linear-gradient(180deg, #0E1F1D 0%, #091513 100%)',
          }}
        />

        {/* Center vertical film splice line */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 155,
            bottom: 70,
            width: 4,
            background: 'rgba(148, 163, 184, 0.25)',
            transform: 'translateX(-50%)',
          }}
        />

        {/* Top Shared Headline */}
        <div
          style={{
            position: 'absolute',
            top: 52,
            left: 100,
            right: 100,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 14}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Column Headers */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            top: 164,
            width: 720,
            textAlign: 'center',
            padding: '16px 0',
            borderRadius: 14,
            background: 'rgba(239, 68, 68, 0.16)',
            border: '2px solid rgba(248, 113, 113, 0.45)',
            fontSize: 30,
            fontWeight: 900,
            color: '#FCA5A5',
          }}
        >
          {cfg.leftHeader}
        </div>
        <div
          style={{
            position: 'absolute',
            right: 120,
            top: 164,
            width: 720,
            textAlign: 'center',
            padding: '16px 0',
            borderRadius: 14,
            background: 'rgba(16, 185, 129, 0.18)',
            border: '2px solid rgba(52, 211, 153, 0.6)',
            fontSize: 30,
            fontWeight: 900,
            color: '#6EE7B7',
          }}
        >
          {cfg.rightHeader}
        </div>

        {/* 3 Synchronized Parallel Time Rows */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            right: 120,
            top: 292,
            display: 'flex',
            flexDirection: 'column',
            gap: 44,
          }}
        >
          {cfg.moments.map((m, mi) => {
            const p = spring({
              frame: Math.max(0, frame - m.trig),
              fps,
              config: { damping: 16, stiffness: 165 },
            });
            const isFinal = Boolean(m.final);
            return (
              <div
                key={mi}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 220px 1fr',
                  alignItems: 'center',
                  opacity: p,
                  transform: `translateY(${(1 - p) * 20}px)`,
                }}
              >
                {/* Left action card */}
                <div
                  style={{
                    padding: '34px 36px',
                    borderRadius: 20,
                    background: isFinal ? 'rgba(127, 29, 29, 0.5)' : 'rgba(30, 41, 59, 0.72)',
                    border: isFinal ? '2.5px solid #EF4444' : '1.5px solid rgba(148, 163, 184, 0.25)',
                    fontSize: 30,
                    fontWeight: isFinal ? 900 : 700,
                    color: isFinal ? '#FECACA' : '#CBD5E1',
                    textAlign: 'right',
                    lineHeight: 1.4,
                  }}
                >
                  {m.left}
                </div>

                {/* Center Clock Pill */}
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <div
                    style={{
                      padding: '14px 30px',
                      borderRadius: 999,
                      background: isFinal ? '#FACC15' : '#0F172A',
                      border: `3px solid ${isFinal ? '#FEF08A' : '#475569'}`,
                      color: isFinal ? '#111827' : '#F8FAFC',
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 30,
                      fontWeight: 900,
                      boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
                    }}
                  >
                    {m.time}
                  </div>
                </div>

                {/* Right action card */}
                <div
                  style={{
                    padding: '34px 36px',
                    borderRadius: 20,
                    background: isFinal
                      ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.32), rgba(6, 78, 59, 0.9))'
                      : 'rgba(6, 78, 59, 0.45)',
                    border: isFinal ? '3px solid #34D399' : '1.5px solid rgba(52, 211, 153, 0.4)',
                    fontSize: 30,
                    fontWeight: 900,
                    color: isFinal ? '#ECFDF5' : '#D1FAE5',
                    lineHeight: 1.4,
                    boxShadow: isFinal ? '0 18px 46px rgba(16, 185, 129, 0.28)' : 'none',
                  }}
                >
                  {m.right}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
