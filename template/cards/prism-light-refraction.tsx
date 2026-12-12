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
  title: '同一波原始流量射进来，经过产品分层结构就能折射出四道利润带',
  inputLabel: '同源初始泛流量\n（看似一样）',
  prismLabel: '分众产品结构',
  bands: [
    { name: '免费 / ¥9.9 诱饵层', desc: '过滤筛掉白嫖党', color: '#F87171', y: 240 },
    { name: '¥39 高频消耗刚需', desc: '贡献稳定日现金流', color: '#FBBF24', y: 430 },
    { name: '¥299 自动年卡包', desc: '核心 75% 高毛利柱', color: '#34D399', y: 620, hero: true },
    { name: '¥1,980 深度交付服务', desc: '接住极少部分高净值客', color: '#60A5FA', y: 810 },
  ],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.66,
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
  scan_laser: {"dur":0.28,"f0":540,"f1":1280,"wave":"sine","toneVol":0.28,"toneDecay":8,"noiseF0":520,"noiseF1":2600,"noiseQ":3.2,"noiseVol":0.42,"noiseDecay":9,"gain":0.66},
  data_flow: {"dur":0.24,"f0":420,"f1":880,"wave":"sine","toneVol":0.26,"toneDecay":11,"noiseF0":420,"noiseF1":1750,"noiseQ":2,"noiseVol":0.38,"noiseDecay":12,"gain":0.66},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'scan_laser', frame: 14, vol: 0.46 }, // 纯白宽光束射入光学三棱镜
  { name: 'data_flow', frame: 42, vol: 0.58 }, // 经三棱镜折射色散为四道独立光谱
  { name: 'check_ok', frame: 78, vol: 0.6 }, // 四道变现产品层匹配落定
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
}> = ({ volume = 0.66, overrides }) => {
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

export default function PrismLightRefraction(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const inBeamP = interpolate(frame, [14, 42], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const refractP = interpolate(frame, [42, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill style={{ background: '#04060B', overflow: 'hidden' }}>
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
          background: 'radial-gradient(circle at 42% 52%, #131B2E 0%, #030509 100%)',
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
            fontSize: 44,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Optical SVG Stage */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <linearGradient id="prismGlass" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(224, 242, 254, 0.32)" />
              <stop offset="50%" stopColor="rgba(148, 163, 184, 0.12)" />
              <stop offset="100%" stopColor="rgba(56, 189, 248, 0.25)" />
            </linearGradient>
          </defs>

          {/* Incident White Beam */}
          <line
            x1="130"
            y1="570"
            x2={interpolate(inBeamP, [0, 1], [130, 650])}
            y2="570"
            stroke="#FFFFFF"
            strokeWidth="20"
            strokeLinecap="round"
            opacity={inBeamP > 0 ? 0.95 : 0}
          />
          <line
            x1="130"
            y1="570"
            x2={interpolate(inBeamP, [0, 1], [130, 650])}
            y2="570"
            stroke="#BAE6FD"
            strokeWidth="42"
            strokeOpacity="0.22"
            opacity={inBeamP > 0 ? 1 : 0}
          />

          {/* Refracted Spectrum Rays exiting Prism right edge (x ~ 820) to Cards (x = 1230) */}
          {cfg.bands.map((b, idx) => {
            const exitY = 505 + idx * 36;
            const len = 560;
            return (
              <g key={idx}>
                <path
                  d={`M 650 570 L 820 ${exitY} L 1220 ${b.y + 62}`}
                  fill="none"
                  stroke={b.color}
                  strokeWidth={b.hero ? 16 : 11}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeOpacity={b.hero ? 0.95 : 0.78}
                  strokeDasharray={len * 1.4}
                  strokeDashoffset={(1 - refractP) * len * 1.4}
                />
              </g>
            );
          })}

          {/* Glass Equilateral Prism */}
          <polygon
            points="740,340 530,720 950,720"
            fill="url(#prismGlass)"
            stroke="#E0F2FE"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          {/* Inner highlight facet */}
          <line x1="740" y1="358" x2="565" y2="700" stroke="rgba(255,255,255,0.4)" strokeWidth="5" strokeLinecap="round" />
        </svg>

        {/* Left Input Beam Badge */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 410,
            padding: '20px 30px',
            borderRadius: 18,
            background: 'rgba(255, 255, 255, 0.1)',
            border: '2px solid rgba(255, 255, 255, 0.4)',
            fontSize: 29,
            fontWeight: 900,
            color: '#FFFFFF',
            lineHeight: 1.4,
            whiteSpace: 'pre-line',
            opacity: hdrP,
          }}
        >
          {cfg.inputLabel}
        </div>

        {/* Label under Prism */}
        <div
          style={{
            position: 'absolute',
            left: 550,
            top: 752,
            width: 380,
            textAlign: 'center',
            fontSize: 28,
            fontWeight: 900,
            color: '#BAE6FD',
          }}
        >
          ▲ {cfg.prismLabel}
        </div>

        {/* 4 Refracted Output Tier Cards */}
        {cfg.bands.map((b, idx) => {
          const p = spring({
            frame: Math.max(0, frame - (54 + idx * 8)),
            fps,
            config: { damping: 16, stiffness: 170 },
          });
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: 1220,
                right: 110,
                top: b.y,
                height: 124,
                borderRadius: 20,
                background: b.hero
                  ? `linear-gradient(135deg, rgba(16, 185, 129, 0.24), rgba(15, 23, 42, 0.94))`
                  : 'rgba(15, 23, 42, 0.88)',
                border: `${b.hero ? 3 : 2}px solid ${b.color}`,
                boxShadow: b.hero ? `0 18px 46px ${b.color}38` : 'none',
                padding: '0 34px',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: p,
                transform: `translateX(${(1 - p) * 28}px)`,
              }}
            >
              <div>
                <div style={{ fontSize: 32, fontWeight: 900, color: b.color, marginBottom: 4 }}>
                  {b.name}
                </div>
                <div style={{ fontSize: 22, fontWeight: 700, color: '#CBD5E1' }}>
                  {b.desc}
                </div>
              </div>
              {b.hero && (
                <span
                  style={{
                    padding: '8px 18px',
                    borderRadius: 999,
                    background: '#10B981',
                    color: '#022C22',
                    fontSize: 20,
                    fontWeight: 900,
                  }}
                >
                  核心利润池
                </span>
              )}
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
