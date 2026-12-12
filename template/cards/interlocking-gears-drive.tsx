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
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '单点努力只是内耗，三枚齿轮咬合才是商业倍增引擎',
  gears: [
    { label: '01 · 钩子引流', sub: '小输入轮', color: '#F59E0B' },
    { label: '02 · 自动交付', sub: '传动中枢', color: '#38BDF8' },
    { label: '03 · 复购放大', sub: '产出巨轮', color: '#10B981' },
  ],
  outputTag: '系统咬合后净收益放大',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.7,
  sfxOverrides: {} as Record<string, string>,
};

function buildGearPath(teeth: number, outerR: number, rootR: number): string {
  const step = (Math.PI * 2) / teeth;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.66;
    const a4 = a0 + step * 0.78;
    const coords = [
      [Math.cos(a0) * rootR, Math.sin(a0) * rootR],
      [Math.cos(a1) * rootR, Math.sin(a1) * rootR],
      [Math.cos(a2) * outerR, Math.sin(a2) * outerR],
      [Math.cos(a3) * outerR, Math.sin(a3) * outerR],
      [Math.cos(a4) * rootR, Math.sin(a4) * rootR],
    ];
    for (const [x, y] of coords) {
      pts.push(`${pts.length === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
    }
  }
  return pts.join(' ') + ' Z';
}

const GEAR_1_PATH = buildGearPath(10, 132, 102);
const GEAR_2_PATH = buildGearPath(14, 178, 148);
const GEAR_3_PATH = buildGearPath(18, 224, 194);


// === TALK-STAGE-KIT SFX ENGINE ===
type _SfxSpec = {
  dur: number; f0: number; f1: number; wave: string; toneVol: number; toneDecay: number;
  f2?: number; f2End?: number; f2Vol?: number; f2Delay?: number; f2Decay?: number;
  f3?: number; f3Vol?: number; f3Delay?: number; f3Decay?: number;
  noiseF0?: number; noiseF1?: number; noiseQ?: number; noiseVol?: number; noiseDecay?: number;
  pulseHz?: number; gain?: number;
};

const CARD_SFX_PRESETS: Record<string, _SfxSpec> = {
  gear_ratchet: {"dur":0.068,"f0":1450,"f1":480,"wave":"triangle","toneVol":0.42,"toneDecay":44,"noiseF0":2600,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.36,"noiseDecay":55,"gain":0.72},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'gear_ratchet', frame: 18, vol: 0.46, rate: 0.92 }, // 三联金属齿轮咬合转动节拍 #1
  { name: 'gear_ratchet', frame: 28, vol: 0.46, rate: 0.97 }, // 三联金属齿轮咬合转动节拍 #2
  { name: 'gear_ratchet', frame: 38, vol: 0.46, rate: 1.02 }, // 三联金属齿轮咬合转动节拍 #3
  { name: 'gear_ratchet', frame: 48, vol: 0.46, rate: 0.95 }, // 三联金属齿轮咬合转动节拍 #4
  { name: 'gear_ratchet', frame: 58, vol: 0.46 }, // 三联金属齿轮咬合转动节拍 #5
  { name: 'gear_ratchet', frame: 68, vol: 0.46, rate: 1.06 }, // 三联金属齿轮咬合转动节拍 #6
  { name: 'coin_cash', frame: 82, vol: 0.7 }, // 小输入轮撬动巨型输出轮倍增收口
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
}> = ({ volume = 0.7, overrides }) => {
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

export default function InterlockingGearsDrive(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const driveAngle = interpolate(frame, [16, 135], [0, 320], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const rot1 = driveAngle;
  const rot2 = -driveAngle * (10 / 14) + 12.8;
  const rot3 = driveAngle * (10 / 18) + 2;

  const multP = interpolate(frame, [28, 100], [1.0, 5.4], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const footP = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  return (
    <AbsoluteFill style={{ background: '#0B111A', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 45%, #19263C 0%, #090D15 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 56,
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

        {/* Interlocking Gears Mechanical Stage */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Guide rails */}
          <line x1="200" y1="535" x2="1720" y2="535" stroke="rgba(148,163,184,0.16)" strokeWidth="3" strokeDasharray="12 10" />

          {/* Gear 1 (10 teeth) center (470, 540) */}
          <g transform={`translate(470, 540)`}>
            <g transform={`rotate(${rot1})`}>
              <path d={GEAR_1_PATH} fill="#1E293B" stroke="#F59E0B" strokeWidth="6" />
              <circle r="76" fill="#0F172A" stroke="#FBBF24" strokeWidth="4" />
            </g>
            <text y="-8" textAnchor="middle" fill="#FDE047" fontSize="24" fontWeight="900">{cfg.gears[0].label}</text>
            <text y="26" textAnchor="middle" fill="#CBD5E1" fontSize="19" fontWeight="700">{cfg.gears[0].sub}</text>
          </g>

          {/* Gear 2 (14 teeth) center (748, 540) — pitch ~117 + 161 = 278 */}
          <g transform={`translate(748, 540)`}>
            <g transform={`rotate(${rot2})`}>
              <path d={GEAR_2_PATH} fill="#1E293B" stroke="#38BDF8" strokeWidth="6" />
              <circle r="114" fill="#0F172A" stroke="#7DD3FC" strokeWidth="4" />
            </g>
            <text y="-10" textAnchor="middle" fill="#7DD3FC" fontSize="28" fontWeight="900">{cfg.gears[1].label}</text>
            <text y="28" textAnchor="middle" fill="#CBD5E1" fontSize="20" fontWeight="700">{cfg.gears[1].sub}</text>
          </g>

          {/* Gear 3 (18 teeth) center (1118, 540) — pitch ~161 + 209 = 370 */}
          <g transform={`translate(1118, 540)`}>
            <g transform={`rotate(${rot3})`}>
              <path d={GEAR_3_PATH} fill="#064E3B" stroke="#34D399" strokeWidth="7" />
              <circle r="154" fill="#022C22" stroke="#6EE7B7" strokeWidth="4" />
            </g>
            <text y="-12" textAnchor="middle" fill="#ECFDF5" fontSize="32" fontWeight="900">{cfg.gears[2].label}</text>
            <text y="32" textAnchor="middle" fill="#A7F3D0" fontSize="22" fontWeight="800">{cfg.gears[2].sub}</text>
          </g>
        </svg>

        {/* Right Multiplier Gauge Box */}
        <div
          style={{
            position: 'absolute',
            right: 110,
            top: 340,
            width: 390,
            padding: '44px 36px',
            borderRadius: 26,
            background: 'rgba(15, 23, 42, 0.9)',
            border: '2.5px solid #34D399',
            boxShadow: '0 24px 60px rgba(16, 185, 129, 0.25)',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 25, fontWeight: 800, color: '#A7F3D0', marginBottom: 14 }}>
            {cfg.outputTag}
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 116,
              fontWeight: 900,
              color: '#34D399',
              lineHeight: 1,
            }}
          >
            {multP.toFixed(1)}×
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#94A3B8', marginTop: 18 }}>
            任一环卡死，收益瞬间停转
          </div>
        </div>

        {/* Bottom Verdict */}
        <div
          style={{
            position: 'absolute',
            left: 260,
            right: 260,
            bottom: 64,
            padding: '20px 44px',
            borderRadius: 18,
            background: 'rgba(56, 189, 248, 0.14)',
            border: '2px solid #38BDF8',
            textAlign: 'center',
            fontSize: 30,
            fontWeight: 900,
            color: '#E0F2FE',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 18}px)`,
          }}
        >
          前端轻拨 1 下，通过自动交付齿轮传导，末端复购轮放大 5 倍输出
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
