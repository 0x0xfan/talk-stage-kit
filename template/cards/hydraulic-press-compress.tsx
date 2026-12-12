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
  title: '高手做生意，都是先把臃肿低效的环节狠狠压扁',
  rawTags: ['冗长沟通', '重复手填', '低价值杂活', '无效等待'],
  pureTitle: '高纯度核心交付：一步直达结果',
  pureSub: '冗余耗时压掉 88% · 单客净利反向拉满',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.82,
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
  meter_rise: {"dur":0.26,"f0":280,"f1":920,"wave":"triangle","toneVol":0.34,"toneDecay":10,"noiseF0":700,"noiseF1":2100,"noiseQ":1.8,"noiseVol":0.22,"noiseDecay":13,"gain":0.64},
  heavy_press: {"dur":0.28,"f0":120,"f1":36,"wave":"sine","toneVol":0.78,"toneDecay":12,"noiseF0":620,"noiseF1":140,"noiseQ":0.85,"noiseVol":0.44,"noiseDecay":18,"gain":0.9},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'meter_rise', frame: 22, vol: 0.56 }, // 重型液压头下压压力表飙红
  { name: 'heavy_press', frame: 62, vol: 0.88 }, // 轰然压扁泡沫提纯为高密度黄金块
  { name: 'coin_cash', frame: 78, vol: 0.72 }, // 高密度黄金核心块出炉定格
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
}> = ({ volume = 0.82, overrides }) => {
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

export default function HydraulicPressCompress(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  // Downstroke [22..64], slight lift [70..92]
  const pressDown = interpolate(frame, [22, 64], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const liftUp = interpolate(frame, [70, 92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const blockH = interpolate(pressDown, [0, 1], [370, 130]);
  const headBottomY = interpolate(pressDown, [0, 1], [390, 680]) - liftUp * 110;
  const gaugeDeg = interpolate(pressDown, [0, 1], [-115, 70]) - liftUp * 80;
  const tons = Math.round(interpolate(pressDown, [0, 1], [0, 1200]) * (1 - liftUp * 0.65));

  const isPure = frame >= 64;

  const badgeP = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  return (
    <AbsoluteFill style={{ background: '#0E131B', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 45%, #1F2937 0%, #090D14 100%)',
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

        {/* Left Hydraulic Gauge */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            top: 340,
            width: 280,
            padding: '32px 26px',
            borderRadius: 24,
            background: '#0F172A',
            border: '2.5px solid #334155',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 800, color: '#94A3B8' }}>液压提纯压强</div>
          <svg width="180" height="110" viewBox="0 0 180 110">
            <path d="M 20 95 A 70 70 0 0 1 160 95" fill="none" stroke="#334155" strokeWidth="14" strokeLinecap="round" />
            <path d="M 115 30 A 70 70 0 0 1 160 95" fill="none" stroke="#EF4444" strokeWidth="14" strokeLinecap="round" />
            <g transform={`translate(90, 95) rotate(${gaugeDeg})`}>
              <line x1="0" y1="0" x2="0" y2="-56" stroke="#FACC15" strokeWidth="6" strokeLinecap="round" />
            </g>
            <circle cx="90" cy="95" r="10" fill="#F8FAFC" />
          </svg>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 42,
              fontWeight: 900,
              color: pressDown > 0.7 ? '#F87171' : '#FACC15',
            }}
          >
            {tons} T
          </div>
        </div>

        {/* Center Steel Press Frame */}
        <div
          style={{
            position: 'absolute',
            left: 500,
            top: 170,
            width: 920,
            height: 750,
          }}
        >
          {/* Steel pillars */}
          <div style={{ position: 'absolute', left: 30, top: 0, width: 42, height: 690, background: '#475569', borderRadius: 8 }} />
          <div style={{ position: 'absolute', right: 30, top: 0, width: 42, height: 690, background: '#475569', borderRadius: 8 }} />
          {/* Top Beam */}
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 52, background: '#334155', borderRadius: 12, border: '2px solid #64748B' }} />
          {/* Bottom Heavy Anvil Bed */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 110,
              background: '#1E293B',
              borderRadius: 14,
              borderTop: '8px solid #64748B',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 24,
              fontWeight: 900,
              color: '#94A3B8',
              letterSpacing: '0.16em',
            }}
          >
            HYDRAULIC ANVIL · 降维锻造台
          </div>

          {/* Moving Hydraulic Piston + Hazard Plate */}
          <div
            style={{
              position: 'absolute',
              left: 400,
              top: 50,
              width: 120,
              height: Math.max(40, headBottomY - 170 - 50 - 54),
              background: 'linear-gradient(90deg, #94A3B8, #E2E8F0, #64748B)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 110,
              right: 110,
              top: headBottomY - 170 - 56,
              height: 56,
              borderRadius: 10,
              background:
                'repeating-linear-gradient(-45deg, #FACC15 0px, #FACC15 24px, #1E293B 24px, #1E293B 48px)',
              border: '3px solid #FDE047',
              boxShadow: '0 14px 32px rgba(0,0,0,0.45)',
              zIndex: 5,
            }}
          />

          {/* Workpiece sitting on Anvil (top of anvil = 750 - 110 = 640) */}
          <div
            style={{
              position: 'absolute',
              left: 128,
              right: 128,
              bottom: 110,
              height: blockH,
              borderRadius: isPure ? 20 : 14,
              background: isPure
                ? 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)'
                : 'linear-gradient(180deg, #475569 0%, #334155 100%)',
              border: isPure ? '4px solid #FEF08A' : '3px solid #64748B',
              boxShadow: isPure ? '0 0 56px rgba(245, 158, 11, 0.55)' : 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 36px',
              boxSizing: 'border-box',
              overflow: 'hidden',
            }}
          >
            {!isPure ? (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 18,
                  justifyContent: 'center',
                  opacity: 1 - pressDown * 0.7,
                }}
              >
                {cfg.rawTags.map((tg, ti) => (
                  <span
                    key={ti}
                    style={{
                      padding: '12px 24px',
                      borderRadius: 10,
                      background: 'rgba(15, 23, 42, 0.65)',
                      color: '#CBD5E1',
                      fontSize: 28,
                      fontWeight: 800,
                    }}
                  >
                    {tg}
                  </span>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 38, fontWeight: 900, color: '#111827' }}>
                  ★ {cfg.pureTitle}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Summary Badge after compression */}
        <div
          style={{
            position: 'absolute',
            right: 90,
            top: 390,
            width: 360,
            padding: '34px 30px',
            borderRadius: 24,
            background: 'rgba(245, 158, 11, 0.14)',
            border: '2.5px solid #FBBF24',
            opacity: badgeP,
            transform: `translateX(${(1 - badgeP) * 24}px)`,
          }}
        >
          <div style={{ fontSize: 24, fontWeight: 900, color: '#FDE047', marginBottom: 14 }}>
            压榨提纯结果
          </div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#FEFCE8', lineHeight: 1.45 }}>
            {cfg.pureSub}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
