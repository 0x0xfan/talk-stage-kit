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
  durationInFrames: 138,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '人可以休息关灯，但自动化服务系统 24 小时跨时区接力运转',
  zones: [
    { name: '美洲活跃窗口', tz: 'UTC -5', hours: '00:00 ~ 08:00', task: '夜间自动接单 142 笔', x: 390, trig: 20, color: '#38BDF8' },
    { name: '欧洲黄金时段', tz: 'UTC +1', hours: '08:00 ~ 16:00', task: '日间自动校验 218 笔', x: 960, trig: 48, color: '#FBBF24' },
    { name: '亚太峰值爆发', tz: 'UTC +8', hours: '16:00 ~ 24:00', task: '晚高峰自动回款 365 笔', x: 1530, trig: 76, color: '#34D399' },
  ],
  footerBar: '三班时区无缝交棒 · 725 笔全自动结算 · 零值守人工盯盘成本',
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
  radar_ping: {"dur":0.34,"f0":1046.5,"f1":1040,"wave":"sine","toneVol":0.46,"toneDecay":8,"f2":2093,"f2Vol":0.14,"f2Delay":0,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'radar_ping', frame: 20, vol: 0.46, rate: 0.94 }, // 昼夜亮区激活美洲时段
  { name: 'radar_ping', frame: 48, vol: 0.5 }, // 昼夜弧带接力激活欧洲时段
  { name: 'radar_ping', frame: 76, vol: 0.54, rate: 1.06 }, // 接力激活亚太时段全天候闭环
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

export default function TimezoneGlobalRelay(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const beamX = interpolate(frame, [14, 102], [220, 1700], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const footP = spring({
    frame: Math.max(0, frame - 92),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  return (
    <AbsoluteFill style={{ background: '#070B14', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 45%, #121F3A 0%, #060A12 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 52,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* 24H Meridian Map Strip Container */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            right: 110,
            top: 170,
            height: 690,
            borderRadius: 28,
            background: '#0A1221',
            border: '2px solid rgba(56, 189, 248, 0.25)',
            overflow: 'hidden',
          }}
        >
          {/* Moving Daylight Sweeping Beam */}
          <div
            style={{
              position: 'absolute',
              left: beamX - 110 - 240,
              top: 0,
              width: 480,
              height: '100%',
              background:
                'linear-gradient(90deg, transparent 0%, rgba(251, 191, 36, 0.22) 50%, transparent 100%)',
              pointerEvents: 'none',
            }}
          />

          <svg width="1700" height="690" viewBox="0 0 1700 690" style={{ position: 'absolute', inset: 0 }}>
            {/* 12 Vertical Meridian Grid Lines */}
            {Array.from({ length: 13 }).map((_, i) => {
              const x = 100 + i * 125;
              return (
                <line
                  key={i}
                  x1={x}
                  y1="40"
                  x2={x}
                  y2="600"
                  stroke="rgba(148, 163, 184, 0.14)"
                  strokeWidth="2"
                  strokeDasharray="8 8"
                />
              );
            })}

            {/* Day/Night Sine Terminator Curve */}
            <path
              d="M 100 320 Q 460 120 850 320 T 1600 320"
              fill="none"
              stroke="rgba(251, 191, 36, 0.45)"
              strokeWidth="4"
              strokeDasharray="12 10"
            />

            {/* Relay Arcs between 3 Timezones */}
            <path
              d="M 280 280 Q 565 130 850 280"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="5"
              opacity={frame >= 46 ? 0.85 : 0.2}
            />
            <path
              d="M 850 280 Q 1135 130 1420 280"
              fill="none"
              stroke="#34D399"
              strokeWidth="5"
              opacity={frame >= 76 ? 0.85 : 0.2}
            />

            {/* Bottom 24-hour ruler */}
            <line x1="100" y1="615" x2="1600" y2="615" stroke="#475569" strokeWidth="3" />
            {['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '24:00'].map((hr, hi) => (
              <g key={hi}>
                <line x1={100 + hi * 250} y1="605" x2={100 + hi * 250} y2="625" stroke="#94A3B8" strokeWidth="3" />
                <text
                  x={100 + hi * 250}
                  y="658"
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize="21"
                  fontWeight="800"
                >
                  {hr}
                </text>
              </g>
            ))}
          </svg>

          {/* 3 Zone Cards inside Strip */}
          {cfg.zones.map((z, zi) => {
            const p = spring({
              frame: Math.max(0, frame - z.trig),
              fps,
              config: { damping: 16, stiffness: 170 },
            });
            const relX = z.x - 110;
            return (
              <div
                key={zi}
                style={{
                  position: 'absolute',
                  left: relX - 235,
                  top: 295,
                  width: 470,
                  padding: '30px 32px',
                  borderRadius: 22,
                  background: 'rgba(15, 23, 42, 0.94)',
                  border: `2.5px solid ${z.color}`,
                  boxShadow: `0 20px 48px rgba(0, 0, 0, 0.5)`,
                  boxSizing: 'border-box',
                  opacity: 0.35 + p * 0.65,
                  transform: `translateY(${(1 - p) * 18}px)`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span style={{ fontSize: 30, fontWeight: 900, color: '#F8FAFC' }}>{z.name}</span>
                  <span
                    style={{
                      padding: '5px 14px',
                      borderRadius: 8,
                      background: `${z.color}28`,
                      color: z.color,
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 20,
                      fontWeight: 900,
                    }}
                  >
                    {z.tz}
                  </span>
                </div>
                <div style={{ fontFamily: cfg.monoFontFamily, fontSize: 22, fontWeight: 700, color: '#94A3B8', marginBottom: 12 }}>
                  接力窗口：{z.hours}
                </div>
                <div style={{ fontSize: 28, fontWeight: 900, color: z.color }}>
                  ● {z.task}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom 24/7 Summary */}
        <div
          style={{
            position: 'absolute',
            left: 220,
            right: 220,
            bottom: 54,
            padding: '20px 44px',
            borderRadius: 18,
            background: 'rgba(251, 191, 36, 0.16)',
            border: '2px solid #FBBF24',
            textAlign: 'center',
            fontSize: 30,
            fontWeight: 900,
            color: '#FEFCE8',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 18}px)`,
          }}
        >
          {cfg.footerBar}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
