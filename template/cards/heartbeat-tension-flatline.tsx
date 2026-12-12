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
  title: '账号与现金流几乎快死掉时，换对这一个动作直接原地重启',
  leftCrisis: '旧打法濒临拉平 · 日单暴跌至谷底',
  reviveAction: '⚡ 注入重启动作：切换刚需复购结构',
  rightHealthy: '强劲脉搏恢复 · 月现金流重回峰值',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.74,
  sfxOverrides: {} as Record<string, string>,
};

const FLAT_PATH =
  'M 150 560 L 230 560 L 250 515 L 270 590 L 290 545 L 310 560 L 460 560 L 475 548 L 490 565 L 505 560 L 900 560';

const PULSE_PATH =
  'M 900 560 L 960 560 L 990 360 L 1030 710 L 1065 440 L 1100 560 L 1220 560 L 1250 320 L 1290 730 L 1325 420 L 1360 560 L 1480 560 L 1510 340 L 1550 710 L 1585 430 L 1620 560 L 1760 560';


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
  alert_warn: {"dur":0.26,"f0":620,"f1":520,"wave":"triangle","toneVol":0.44,"toneDecay":12,"f2":310,"f2Vol":0.22,"f2Delay":0,"f2Decay":14,"pulseHz":11,"gain":0.74},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'radar_ping', frame: 12, vol: 0.48, rate: 1.08 }, // 心电监护波形第 1 次脉动
  { name: 'radar_ping', frame: 24, vol: 0.46, rate: 1.02 }, // 心电监护波形第 2 次脉动
  { name: 'alert_warn', frame: 44, vol: 0.72 }, // 波形下滑拉平触发危险红警
  { name: 'coin_cash', frame: 62, vol: 0.7 }, // 注射破局动作重新蹦出强劲青绿脉搏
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
}> = ({ volume = 0.74, overrides }) => {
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

export default function HeartbeatTensionFlatline(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const leftP = interpolate(frame, [10, 52], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.linear,
  });

  const reviveP = spring({
    frame: Math.max(0, frame - 54),
    fps,
    config: { damping: 15, stiffness: 175 },
  });

  const rightP = interpolate(frame, [62, 108], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const isHealthy = frame >= 66;
  const bpm = isHealthy
    ? Math.round(interpolate(rightP, [0, 1], [14, 96]))
    : Math.round(interpolate(leftP, [0, 1], [54, 12]));

  return (
    <AbsoluteFill style={{ background: '#050B0A', overflow: 'hidden' }}>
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
          background: isHealthy
            ? 'radial-gradient(ellipse at 65% 50%, #092620 0%, #040908 100%)'
            : 'radial-gradient(ellipse at 35% 50%, #260B0E 0%, #050809 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Medical Oscilloscope Grid */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.14,
            backgroundImage:
              'linear-gradient(#34D399 1px, transparent 1px), linear-gradient(90deg, #34D399 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 54,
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

        {/* Top-Right Monitor HUD Readout */}
        <div
          style={{
            position: 'absolute',
            right: 115,
            top: 164,
            padding: '18px 34px',
            borderRadius: 18,
            background: 'rgba(15, 23, 42, 0.92)',
            border: `2.5px solid ${isHealthy ? '#34D399' : '#EF4444'}`,
            display: 'flex',
            alignItems: 'baseline',
            gap: 16,
          }}
        >
          <span style={{ fontSize: 22, fontWeight: 900, color: '#94A3B8' }}>
            现金流活力指数
          </span>
          <span
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 64,
              fontWeight: 900,
              color: isHealthy ? '#34D399' : '#EF4444',
              lineHeight: 1,
            }}
          >
            {bpm}
          </span>
        </div>

        {/* ECG Waveforms SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Center Revival Vertical Shock Marker */}
          <line
            x1="900"
            y1="250"
            x2="900"
            y2="820"
            stroke="#FBBF24"
            strokeWidth="4"
            strokeDasharray="10 10"
            opacity={reviveP}
          />

          {/* Left Flatline Red Wave */}
          <path
            d={FLAT_PATH}
            fill="none"
            stroke="#EF4444"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={950}
            strokeDashoffset={(1 - leftP) * 950}
          />

          {/* Right Revived Emerald Heartbeat */}
          <path
            d={PULSE_PATH}
            fill="none"
            stroke="#10B981"
            strokeWidth="18"
            strokeOpacity="0.22"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={2200}
            strokeDashoffset={(1 - rightP) * 2200}
          />
          <path
            d={PULSE_PATH}
            fill="none"
            stroke="#34D399"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={2200}
            strokeDashoffset={(1 - rightP) * 2200}
          />
        </svg>

        {/* Left Danger Alert Box */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            bottom: 135,
            padding: '18px 32px',
            borderRadius: 16,
            background: 'rgba(127, 29, 29, 0.78)',
            border: '2px solid #EF4444',
            fontSize: 27,
            fontWeight: 900,
            color: '#FECACA',
          }}
        >
          ⚠ {cfg.leftCrisis}
        </div>

        {/* Center Revive Shock Pill */}
        <div
          style={{
            position: 'absolute',
            left: 900,
            top: 220,
            transform: `translateX(-50%) scale(${0.86 + reviveP * 0.14})`,
            padding: '14px 32px',
            borderRadius: 999,
            background: '#F59E0B',
            color: '#111827',
            fontSize: 26,
            fontWeight: 900,
            boxShadow: '0 14px 36px rgba(245, 158, 11, 0.45)',
            opacity: reviveP,
            whiteSpace: 'nowrap',
          }}
        >
          {cfg.reviveAction}
        </div>

        {/* Right Healthy Revived Box */}
        <div
          style={{
            position: 'absolute',
            right: 120,
            bottom: 135,
            padding: '18px 32px',
            borderRadius: 16,
            background: 'rgba(6, 78, 59, 0.85)',
            border: '2.5px solid #34D399',
            fontSize: 27,
            fontWeight: 900,
            color: '#ECFDF5',
            opacity: rightP,
            transform: `translateY(${(1 - rightP) * 14}px)`,
          }}
        >
          ✓ {cfg.rightHealthy}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
