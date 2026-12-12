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
};

export type DepthLayer = {
  depthLabel: string;
  title: string;
  metric: string;
  note: string;
  color: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_LAYERS: DepthLayer[] = [
  {
    depthLabel: '表层 · 表面门槛',
    title: '发几张截图就能挂链接',
    metric: '谁都会做',
    note: '90% 新手停在这一层打价格战，一天赚不到 20 块',
    color: '#94A3B8',
  },
  {
    depthLabel: '中层 · 履约效率',
    title: '接入 API 实现 1.8s 自动交付',
    metric: '省力 90%',
    note: '彻底甩掉人工盯盘与半夜发码，单人可同时管十店',
    color: '#38BDF8',
  },
  {
    depthLabel: '底层 · 真正护城河',
    title: '高频刚需 + 52% 老客自然复购',
    metric: '净利 4.8×',
    note: '不靠天天找新流量，靠老客每月回流滚出稳定现金流',
    color: '#F59E0B',
  },
];

export const CONFIG = {
  title: '推穿三层景深，看透一门生意的真护城河',
  layers: DEFAULT_LAYERS,
  background: '#070B14',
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
  curtain_whoosh: {"dur":0.26,"f0":140,"f1":72,"wave":"sine","toneVol":0.3,"toneDecay":12,"noiseF0":260,"noiseF1":1550,"noiseQ":1.1,"noiseVol":0.56,"noiseDecay":11,"gain":0.74},
  shutter_snap: {"dur":0.11,"f0":920,"f1":280,"wave":"triangle","toneVol":0.32,"toneDecay":45,"f2":1250,"f2End":420,"f2Vol":0.28,"f2Delay":0.042,"f2Decay":52,"noiseF0":2800,"noiseF1":950,"noiseQ":1.4,"noiseVol":0.48,"noiseDecay":48,"gain":0.76},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 26, vol: 0.48 }, // 镜头推穿第 1 层虚化表面卖点
  { name: 'shutter_snap', frame: 58, vol: 0.6 }, // 镜头定格中景锐利核心系统卡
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

export default function DepthBlurRackShelf(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const layers = (cfg.layers.length >= 3 ? cfg.layers : DEFAULT_LAYERS).slice(0, 3);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  // Rack focus depth: 0 (f0..28) -> 1 (f32..56) -> 2 (f62..88)
  const p1 = interpolate(frame, [26, 48], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const p2 = interpolate(frame, [58, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const focusPos = p1 + p2; // 0..2
  const activeIdx = Math.min(2, Math.round(focusPos));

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
          background:
            'radial-gradient(ellipse 80% 70% at 50% 48%, #15213A 0%, #070B14 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 120,
            right: 120,
            textAlign: 'center',
            fontSize: 54,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Depth focus gauge pills */}
        <div
          style={{
            position: 'absolute',
            top: 170,
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: 18,
            opacity: titlePop,
          }}
        >
          {layers.map((ly, li) => {
            const isAct = li === activeIdx;
            return (
              <span
                key={`dg-${li}`}
                style={{
                  padding: '6px 20px',
                  borderRadius: 999,
                  background: isAct ? ly.color : 'rgba(30,41,59,0.8)',
                  color: isAct ? '#0B1120' : '#94A3B8',
                  fontSize: 20,
                  fontWeight: 900,
                }}
              >
                {ly.depthLabel}
              </span>
            );
          })}
        </div>

        {/* 3 Z-depth rack shelf cards */}
        {layers.map((ly, idx) => {
          const rel = idx - focusPos; // 0 = sharp in front, >0 = behind, <0 = passed camera
          const isPassed = rel < -0.05;
          const passT = isPassed ? Math.min(1, -rel) : 0;

          const sc = isPassed ? 1 + passT * 0.22 : Math.max(0.76, 1 - rel * 0.11);
          const ty = isPassed ? passT * 240 : -rel * 62;
          const blurPx = isPassed
            ? passT * 10
            : Math.max(0, Math.abs(rel) * 6.5);
          const op = isPassed
            ? Math.max(0, 1 - passT * 1.45)
            : Math.max(0.32, 1 - rel * 0.3);
          const isSharp = Math.abs(rel) < 0.25;

          return (
            <div
              key={`dl-${idx}`}
              style={{
                position: 'absolute',
                left: 330,
                top: 330,
                width: 1260,
                height: 520,
                borderRadius: 30,
                background: isSharp
                  ? `linear-gradient(150deg, ${ly.color}24 0%, #0F172A 75%)`
                  : '#0F172A',
                border: isSharp
                  ? `3px solid ${ly.color}`
                  : '1.5px solid rgba(148,163,184,0.24)',
                boxShadow: isSharp
                  ? `0 34px 80px rgba(0,0,0,0.65), 0 0 36px ${ly.color}28`
                  : '0 18px 40px rgba(0,0,0,0.45)',
                padding: '52px 58px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                zIndex: isPassed ? 30 - idx : 20 - idx,
                opacity: op * titlePop,
                filter: `blur(${blurPx.toFixed(1)}px)`,
                transform: `translateY(${ty.toFixed(1)}px) scale(${sc.toFixed(4)})`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    padding: '6px 20px',
                    borderRadius: 999,
                    background: `${ly.color}22`,
                    border: `1px solid ${ly.color}66`,
                    color: ly.color,
                    fontSize: 22,
                    fontWeight: 900,
                  }}
                >
                  {ly.depthLabel}
                </span>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 54,
                    fontWeight: 900,
                    color: ly.color,
                  }}
                >
                  {ly.metric}
                </span>
              </div>

              <div>
                <div style={{ fontSize: 52, fontWeight: 900, color: '#F8FAFC' }}>
                  {ly.title}
                </div>
                <div
                  style={{
                    fontSize: 28,
                    fontWeight: 600,
                    color: '#CBD5E1',
                    marginTop: 18,
                    lineHeight: 1.48,
                  }}
                >
                  {ly.note}
                </div>
              </div>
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
