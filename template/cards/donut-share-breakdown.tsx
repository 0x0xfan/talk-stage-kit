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

export type DonutSegment = {
  label: string;
  pct: number;
  note: string;
  color: string;
  highlight?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_SEGMENTS: DonutSegment[] = [
  { label: '老客自动复购', pct: 54, note: '零投流纯利润基本盘', color: '#D9481E', highlight: true },
  { label: '搜索自然成交', pct: 24, note: '长尾蓝海词免费流量', color: '#2563EB' },
  { label: '老带新转介绍', pct: 14, note: '交付口碑自然裂变', color: '#15803D' },
  { label: '付费测试流量', pct: 8, note: '仅用于新品前期测款', color: '#64748B' },
];

export const CONFIG = {
  title: '高利润盘子的真实构成比例',
  centerValue: '78%',
  centerLabel: '零投流自然净利',
  segments: DEFAULT_SEGMENTS,
  background: '#EEF2F7',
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
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 16, vol: 0.36, rate: 0.95 }, // 第 1 扇区占比扫出
  { name: 'num_tick', frame: 28, vol: 0.36 }, // 第 2 扇区占比扫出
  { name: 'num_tick', frame: 40, vol: 0.36, rate: 1.06 }, // 第 3 扇区占比扫出
  { name: 'toast_notify', frame: 64, vol: 0.62 }, // 核心主扇区弹出点亮圆心大字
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

export default function DonutShareBreakdown(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const segments = (cfg.segments.length >= 2 ? cfg.segments : DEFAULT_SEGMENTS).slice(0, 4);
  const totalPct = segments.reduce((a, s) => a + Math.max(1, s.pct), 0);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const sweepP = interpolate(frame, [12, 60], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const popOut = spring({
    frame: Math.max(0, frame - 64),
    fps,
    config: { damping: 14, stiffness: 175 },
  });

  const cx = 560;
  const cy = 570;
  const r = 240;
  const circ = 2 * Math.PI * r;
  const gapPx = 10;

  let accFrac = 0;
  const arcs = segments.map((s) => {
    const frac = Math.max(1, s.pct) / totalPct;
    const startFrac = accFrac;
    accFrac += frac;
    return { seg: s, frac, startFrac };
  });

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
            fontSize: 58,
            fontWeight: 900,
            color: '#18181B',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {/* Base Ring */}
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="rgba(100, 116, 139, 0.14)"
            strokeWidth={78}
          />

          {arcs.map((a, idx) => {
            const visibleFrac = Math.max(0, Math.min(a.frac, sweepP - a.startFrac));
            const rawLen = Math.max(0, visibleFrac * circ - (visibleFrac > 0.01 ? gapPx : 0));
            const rotDeg = -90 + a.startFrac * 360;
            const midAngle = ((-90 + (a.startFrac + a.frac / 2) * 360) * Math.PI) / 180;
            const push = a.seg.highlight ? popOut * 22 : 0;
            const ox = Math.cos(midAngle) * push;
            const oy = Math.sin(midAngle) * push;

            return (
              <circle
                key={`arc-${idx}`}
                cx={cx + ox}
                cy={cy + oy}
                r={r}
                fill="none"
                stroke={a.seg.color}
                strokeWidth={a.seg.highlight ? 88 : 76}
                strokeDasharray={`${rawLen.toFixed(2)} ${circ.toFixed(2)}`}
                transform={`rotate(${rotDeg.toFixed(2)} ${(cx + ox).toFixed(1)} ${(cy + oy).toFixed(1)})`}
                strokeLinecap="butt"
              />
            );
          })}
        </svg>

        {/* Donut Center Readout */}
        <div
          style={{
            position: 'absolute',
            left: cx - 180,
            top: cy - 82,
            width: 360,
            textAlign: 'center',
            opacity: popOut > 0.05 ? 1 : sweepP,
          }}
        >
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 98,
              fontWeight: 900,
              lineHeight: 1,
              color: '#18181B',
            }}
          >
            {cfg.centerValue}
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#475569', marginTop: 10 }}>
            {cfg.centerLabel}
          </div>
        </div>

        {/* Right Side Legend Cards */}
        <div
          style={{
            position: 'absolute',
            left: 1000,
            top: 255,
            right: 130,
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
          }}
        >
          {segments.map((s, idx) => {
            const itemPop = spring({
              frame: Math.max(0, frame - (16 + idx * 10)),
              fps,
              config: { damping: 16, stiffness: 170 },
            });
            const isH = Boolean(s.highlight);

            return (
              <div
                key={`leg-${idx}`}
                style={{
                  borderRadius: 20,
                  background: isH ? '#18181B' : '#FFFFFF',
                  border: isH
                    ? `2.5px solid ${s.color}`
                    : '1.5px solid rgba(24, 24, 27, 0.08)',
                  boxShadow: isH
                    ? '0 20px 44px rgba(217, 72, 30, 0.22)'
                    : '0 8px 24px rgba(15, 23, 42, 0.06)',
                  padding: '24px 32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 24,
                  opacity: itemPop,
                  transform: `translateX(${(1 - itemPop) * 28}px)`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                  <span
                    style={{
                      width: 22,
                      height: 54,
                      borderRadius: 8,
                      background: s.color,
                      flexShrink: 0,
                    }}
                  />
                  <div>
                    <div
                      style={{
                        fontSize: 34,
                        fontWeight: 900,
                        color: isH ? '#FFFFFF' : '#18181B',
                      }}
                    >
                      {s.label}
                    </div>
                    <div
                      style={{
                        fontSize: 24,
                        fontWeight: 600,
                        color: isH ? '#CBD5E1' : '#64748B',
                        marginTop: 4,
                      }}
                    >
                      {s.note}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 48,
                    fontWeight: 900,
                    color: isH ? '#FACC15' : s.color,
                    fontVariantNumeric: 'tabular-nums',
                    flexShrink: 0,
                  }}
                >
                  {s.pct}%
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
