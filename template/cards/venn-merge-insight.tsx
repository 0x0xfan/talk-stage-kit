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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

export const CONFIG = {
  title: '真正赚钱的缝隙在交叉点',
  leftLabel: '高频刚需痛点',
  leftSub: '客户急着解决、愿付溢价',
  rightLabel: '零边际自动化',
  rightSub: '脚本批量交付、边际成本近零',
  centerLabel: '高毛利缝隙',
  bottomNote: '避开纯体力红海，只做两条曲线重合的交叉带',
  leftColor: '#2563EB',
  rightColor: '#D9481E',
  centerColor: '#F59E0B',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,

  muted: false,
  sfxVolume: 0.68,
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
  data_flow: {"dur":0.24,"f0":420,"f1":880,"wave":"sine","toneVol":0.26,"toneDecay":11,"noiseF0":420,"noiseF1":1750,"noiseQ":2,"noiseVol":0.38,"noiseDecay":12,"gain":0.66},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'data_flow', frame: 24, vol: 0.52 }, // 左右双圆环相向推入重合
  { name: 'coin_cash', frame: 46, vol: 0.68 }, // 中心交集爆亮弹出唯一破局定位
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
}> = ({ volume = 0.68, overrides }) => {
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

export default function VennMergeInsight(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titleEnter = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const ringsEnter = spring({
    frame: Math.max(0, frame - (cfg.startFrame + 6)),
    fps,
    config: { damping: 16, stiffness: 135 },
  });

  const mergeP = interpolate(frame, [24, 52], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const centerPop = spring({
    frame: Math.max(0, frame - 46),
    fps,
    config: { damping: 13, stiffness: 185 },
  });

  const notePop = spring({
    frame: Math.max(0, frame - 60),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const spreadX = 330 - mergeP * 145;
  const ringR = 250;
  const cx = 960;
  const cy = 530;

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
            inset: 0,
            backgroundImage:
              'radial-gradient(rgba(24,24,27,0.08) 1.5px, transparent 1.5px)',
            backgroundSize: '40px 40px',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 120,
            right: 120,
            textAlign: 'center',
            fontSize: 60,
            fontWeight: 900,
            color: '#18181B',
            opacity: titleEnter,
            transform: `translateY(${(1 - titleEnter) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <defs>
            <clipPath id="venn-left-clip">
              <circle cx={cx - spreadX} cy={cy} r={ringR} />
            </clipPath>
          </defs>

          <g opacity={ringsEnter} transform={`translate(0, ${(1 - ringsEnter) * 20})`}>
            <circle
              cx={cx - spreadX}
              cy={cy}
              r={ringR}
              fill="rgba(37, 99, 235, 0.14)"
              stroke={cfg.leftColor}
              strokeWidth={4}
            />
            <circle
              cx={cx + spreadX}
              cy={cy}
              r={ringR}
              fill="rgba(217, 72, 30, 0.14)"
              stroke={cfg.rightColor}
              strokeWidth={4}
            />
            <g clipPath="url(#venn-left-clip)" opacity={mergeP}>
              <circle
                cx={cx + spreadX}
                cy={cy}
                r={ringR}
                fill="rgba(245, 158, 11, 0.34)"
                stroke={cfg.centerColor}
                strokeWidth={5}
              />
            </g>
          </g>
        </svg>

        {/* Left label */}
        <div
          style={{
            position: 'absolute',
            left: cx - spreadX - 245,
            top: cy - 68,
            width: 280,
            textAlign: 'center',
            opacity: ringsEnter,
          }}
        >
          <div style={{ fontSize: 40, fontWeight: 900, color: cfg.leftColor }}>
            {cfg.leftLabel}
          </div>
          <div style={{ fontSize: 26, fontWeight: 600, color: '#475569', marginTop: 10 }}>
            {cfg.leftSub}
          </div>
        </div>

        {/* Right label */}
        <div
          style={{
            position: 'absolute',
            left: cx + spreadX - 35,
            top: cy - 68,
            width: 280,
            textAlign: 'center',
            opacity: ringsEnter,
          }}
        >
          <div style={{ fontSize: 40, fontWeight: 900, color: cfg.rightColor }}>
            {cfg.rightLabel}
          </div>
          <div style={{ fontSize: 26, fontWeight: 600, color: '#475569', marginTop: 10 }}>
            {cfg.rightSub}
          </div>
        </div>

        {/* Center intersection pill */}
        <div
          style={{
            position: 'absolute',
            left: cx - 150,
            top: cy - 42,
            width: 300,
            height: 84,
            borderRadius: 999,
            background: '#18181B',
            color: '#FACC15',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 38,
            fontWeight: 900,
            boxShadow: '0 18px 44px rgba(24, 24, 27, 0.28)',
            border: `3px solid ${cfg.centerColor}`,
            opacity: centerPop,
            transform: `scale(${0.65 + 0.35 * centerPop})`,
          }}
        >
          {cfg.centerLabel}
        </div>

        {/* Bottom summary */}
        <div
          style={{
            position: 'absolute',
            bottom: 130,
            left: 200,
            right: 200,
            textAlign: 'center',
            fontSize: 34,
            fontWeight: 800,
            color: '#1E293B',
            opacity: notePop,
            transform: `translateY(${(1 - notePop) * 16}px)`,
          }}
        >
          {cfg.bottomNote}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
