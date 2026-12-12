import React, { useMemo } from 'react';
import {
  AbsoluteFill,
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

export type OrbitSatellite = {
  label: string;
  sub: string;
  color: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const DEFAULT_SATELLITES: OrbitSatellite[] = [
  { label: '自然搜索词', sub: '精准承接主动需求', color: '#38BDF8' },
  { label: '内容短切片', sub: '持续放大信任背书', color: '#34D399' },
  { label: '老客转介绍', sub: '零成本口碑裂变', color: '#FACC15' },
  { label: '后端复购包', sub: '拉升单客终生价值', color: '#FB7185' },
];

export const CONFIG = {
  title: '以核心交付引擎为轴心的增长飞轮',
  centerTitle: '核心交付引擎',
  centerSub: '标准化 · 低边际',
  satellites: DEFAULT_SATELLITES,
  background: '#090D16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,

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
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'radar_ping', frame: 8, vol: 0.5 }, // 中心主引擎发光脉冲锚定
  { name: 'toast_notify', frame: 18, vol: 0.4, rate: 0.95 }, // 第 1 颗业务卫星入轨点亮
  { name: 'toast_notify', frame: 26, vol: 0.4 }, // 第 2 颗业务卫星入轨点亮
  { name: 'toast_notify', frame: 34, vol: 0.4, rate: 1.05 }, // 第 3 颗业务卫星入轨点亮
  { name: 'toast_notify', frame: 42, vol: 0.4, rate: 1.1 }, // 第 4 颗业务卫星入轨点亮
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

export default function OrbitRingEcosystem(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const sats = (cfg.satellites.length >= 3 ? cfg.satellites : DEFAULT_SATELLITES).slice(0, 5);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const ringPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 145 },
  });

  const orbitDeg = interpolate(frame, [0, 126], [0, 38], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cx = 960;
  const cy = 575;
  const rx = 500;
  const ry = 255;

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
          background: 'radial-gradient(ellipse 75% 65% at 50% 52%, #18233A 0%, #070A12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 80,
            left: 140,
            right: 140,
            textAlign: 'center',
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <g opacity={ringPop}>
            <ellipse
              cx={cx}
              cy={cy}
              rx={rx * ringPop}
              ry={ry * ringPop}
              fill="none"
              stroke="rgba(56, 189, 248, 0.34)"
              strokeWidth={3}
              strokeDasharray="12 10"
            />
            <ellipse
              cx={cx}
              cy={cy}
              rx={rx * 0.62 * ringPop}
              ry={ry * 0.62 * ringPop}
              fill="none"
              stroke="rgba(250, 204, 21, 0.22)"
              strokeWidth={2}
            />
          </g>

          {/* Spoke lines from center to satellites */}
          {sats.map((s, idx) => {
            const ang = ((-45 + idx * (360 / sats.length) + orbitDeg) * Math.PI) / 180;
            const sx = cx + Math.cos(ang) * rx;
            const sy = cy + Math.sin(ang) * ry;
            const sp = spring({
              frame: Math.max(0, frame - (16 + idx * 7)),
              fps,
              config: { damping: 16, stiffness: 165 },
            });
            return (
              <line
                key={`sp-${idx}`}
                x1={cx}
                y1={cy}
                x2={sx}
                y2={sy}
                stroke={s.color}
                strokeWidth={2}
                strokeOpacity={0.35 * sp}
                strokeDasharray="6 6"
              />
            );
          })}
        </svg>

        {/* Center Core Hub */}
        <div
          style={{
            position: 'absolute',
            left: cx - 175,
            top: cy - 115,
            width: 350,
            height: 230,
            borderRadius: 36,
            background: 'linear-gradient(145deg, #F59E0B 0%, #D9481E 100%)',
            border: '3px solid #FEF08A',
            boxShadow: '0 24px 70px rgba(245, 158, 11, 0.38)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            transform: `scale(${ringPop})`,
            opacity: ringPop,
            zIndex: 10,
          }}
        >
          <div style={{ fontSize: 40, fontWeight: 900, color: '#FFFFFF' }}>{cfg.centerTitle}</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#FEF08A' }}>{cfg.centerSub}</div>
        </div>

        {/* Satellites */}
        {sats.map((s, idx) => {
          const ang = ((-45 + idx * (360 / sats.length) + orbitDeg) * Math.PI) / 180;
          const sx = cx + Math.cos(ang) * rx;
          const sy = cy + Math.sin(ang) * ry;
          const sp = spring({
            frame: Math.max(0, frame - (16 + idx * 7)),
            fps,
            config: { damping: 14, stiffness: 175 },
          });
          const cardW = 300;
          const cardH = 122;

          return (
            <div
              key={`sat-${idx}`}
              style={{
                position: 'absolute',
                left: sx - cardW / 2,
                top: sy - cardH / 2,
                width: cardW,
                height: cardH,
                borderRadius: 20,
                background: 'rgba(15, 23, 42, 0.94)',
                border: `2px solid ${s.color}`,
                boxShadow: `0 14px 36px rgba(0,0,0,0.45)`,
                padding: '18px 24px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 6,
                opacity: sp,
                transform: `scale(${0.75 + 0.25 * sp})`,
                zIndex: sy > cy ? 15 : 5,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    background: s.color,
                    flexShrink: 0,
                  }}
                />
                <span style={{ fontSize: 30, fontWeight: 900, color: '#F8FAFC' }}>{s.label}</span>
              </div>
              <div style={{ fontSize: 22, fontWeight: 600, color: '#94A3B8' }}>{s.sub}</div>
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
