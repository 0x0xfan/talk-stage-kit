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
  title: '精力与预算分散在三条管道里，永远跑不出规模收益',
  inputLabel: '100% 每日精力',
  branches: [
    { name: '低价杂牌内卷管道', y: 310, active: false, status: '已拧死止损' },
    { name: '高复购自动主管道', y: 550, active: true, status: '全开 3× 增压' },
    { name: '纯人工接单耗损管', y: 790, active: false, status: '已拧死止损' },
  ],
  outputLabel: '净利产出',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.7,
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
  gear_ratchet: {"dur":0.068,"f0":1450,"f1":480,"wave":"triangle","toneVol":0.42,"toneDecay":44,"noiseF0":2600,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.36,"noiseDecay":55,"gain":0.72},
  data_flow: {"dur":0.24,"f0":420,"f1":880,"wave":"sine","toneVol":0.26,"toneDecay":11,"noiseF0":420,"noiseF1":1750,"noiseQ":2,"noiseVol":0.38,"noiseDecay":12,"gain":0.66},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'gear_ratchet', frame: 26, vol: 0.62, rate: 0.95 }, // 第 1 枚红色止回阀旋紧关死漏水支路
  { name: 'gear_ratchet', frame: 44, vol: 0.64, rate: 1.04 }, // 第 2 枚红色止回阀旋紧关死低效管道
  { name: 'data_flow', frame: 58, vol: 0.62 }, // 全量青绿水流瞬间汇聚高产主通道
  { name: 'check_ok', frame: 86, vol: 0.62 }, // 主通道效能提升结论定格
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

export default function PipeValveRouting(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const valveP = interpolate(frame, [26, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const surgeP = interpolate(frame, [56, 102], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const outVal = Math.round(interpolate(surgeP, [0, 1], [32, 100]));
  const flowOffset = (frame * 8) % 48;

  return (
    <AbsoluteFill style={{ background: '#0A1017', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 45%, #162334 0%, #090D14 100%)',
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

        {/* SVG Pipe Network */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Main left trunk */}
          <path d="M 320 550 L 520 550" fill="none" stroke="#334155" strokeWidth="44" strokeLinecap="round" />
          <path d="M 320 550 L 520 550" fill="none" stroke="#38BDF8" strokeWidth="14" strokeDasharray="24 24" strokeDashoffset={-flowOffset} />

          {/* Top & Bottom diverging branches */}
          <path d="M 520 550 C 610 550, 610 310, 720 310 L 1380 310" fill="none" stroke="#1E293B" strokeWidth="36" strokeLinecap="round" />
          <path d="M 520 550 C 610 550, 610 790, 720 790 L 1380 790" fill="none" stroke="#1E293B" strokeWidth="36" strokeLinecap="round" />

          {/* Blocked red flow indicators up to valve x=850 */}
          <path
            d="M 520 550 C 610 550, 610 310, 720 310 L 850 310"
            fill="none"
            stroke="#EF4444"
            strokeWidth="10"
            strokeOpacity={1 - valveP * 0.72}
          />
          <path
            d="M 520 550 C 610 550, 610 790, 720 790 L 850 790"
            fill="none"
            stroke="#EF4444"
            strokeWidth="10"
            strokeOpacity={1 - valveP * 0.72}
          />

          {/* Center High-Flow Pipe */}
          <path d="M 520 550 L 1480 550" fill="none" stroke="#064E3B" strokeWidth={38 + surgeP * 14} strokeLinecap="round" />
          <path
            d="M 520 550 L 1480 550"
            fill="none"
            stroke="#34D399"
            strokeWidth={12 + surgeP * 10}
            strokeDasharray="26 22"
            strokeDashoffset={-flowOffset * 1.4}
          />

          {/* 3 Valve Wheels at x = 850 */}
          {cfg.branches.map((br, idx) => {
            const rot = br.active ? valveP * 180 : -valveP * 90;
            const ringCol = br.active ? '#10B981' : '#EF4444';
            return (
              <g key={idx} transform={`translate(850, ${br.y})`}>
                <circle r="44" fill="#0F172A" stroke={ringCol} strokeWidth="7" />
                <g transform={`rotate(${rot})`}>
                  <line x1="-30" y1="0" x2="30" y2="0" stroke={ringCol} strokeWidth="8" strokeLinecap="round" />
                  <line x1="0" y1="-30" x2="0" y2="30" stroke={ringCol} strokeWidth="8" strokeLinecap="round" />
                </g>
                <circle r="11" fill="#F8FAFC" />
              </g>
            );
          })}
        </svg>

        {/* Left Tank */}
        <div
          style={{
            position: 'absolute',
            left: 100,
            top: 425,
            width: 240,
            height: 250,
            borderRadius: 24,
            background: '#0F172A',
            border: '3px solid #38BDF8',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: 20,
            boxSizing: 'border-box',
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 800, color: '#7DD3FC', marginBottom: 10 }}>总投入池</div>
          <div style={{ fontSize: 34, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.3 }}>
            {cfg.inputLabel}
          </div>
        </div>

        {/* Branch Status Labels (x = 930..1360) */}
        {cfg.branches.map((br, idx) => {
          const dim = br.active ? 1 : 1 - valveP * 0.45;
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: 935,
                top: br.y - 46,
                width: 470,
                height: 92,
                borderRadius: 16,
                background: br.active ? 'rgba(6, 78, 59, 0.9)' : 'rgba(30, 41, 59, 0.85)',
                border: `2px solid ${br.active ? '#34D399' : '#EF4444'}`,
                padding: '0 26px',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: dim,
              }}
            >
              <span style={{ fontSize: 27, fontWeight: 900, color: br.active ? '#ECFDF5' : '#CBD5E1' }}>
                {br.name}
              </span>
              <span
                style={{
                  padding: '6px 14px',
                  borderRadius: 8,
                  background: br.active ? '#10B981' : '#DC2626',
                  color: br.active ? '#022C22' : '#FFFFFF',
                  fontSize: 19,
                  fontWeight: 900,
                }}
              >
                {br.status}
              </span>
            </div>
          );
        })}

        {/* Right Output High-Yield Tank */}
        <div
          style={{
            position: 'absolute',
            right: 100,
            top: 390,
            width: 330,
            height: 320,
            borderRadius: 26,
            background: 'linear-gradient(160deg, #064E3B 0%, #022C22 100%)',
            border: '3px solid #34D399',
            boxShadow: '0 24px 60px rgba(16, 185, 129, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 28,
            boxSizing: 'border-box',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 24, fontWeight: 800, color: '#A7F3D0', marginBottom: 12 }}>
            {cfg.outputLabel}聚流效率
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 96,
              fontWeight: 900,
              color: '#34D399',
              lineHeight: 1,
            }}
          >
            {outVal}%
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: '#ECFDF5', marginTop: 14 }}>
            单管集中跑穿满载收益
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
