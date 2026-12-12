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
  title: '同在一条赛道里做生意，真正赚走大头利润的有多少人？',
  highlightCount: 8,
  heroNum: '8%',
  heroSub: '仅 8 个高频复购玩家',
  verdictTitle: '拿走了全行业 80% 的净利润',
  verdictDesc: '其余 92% 停留在一次性比价卖货阶段，\n每天忙着发单却几乎留不下现金流。',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.66,
  sfxOverrides: {} as Record<string, string>,
};

function PersonGlyph({ color, glow }: { color: string; glow?: boolean }) {
  return (
    <svg
      width="38"
      height="54"
      viewBox="0 0 38 54"
      style={{
        filter: glow ? 'drop-shadow(0 0 12px rgba(249, 115, 22, 0.72))' : 'none',
      }}
    >
      <circle cx="19" cy="11" r="7.5" fill={color} />
      <path d="M 6 48 C 6 30, 10 23, 19 23 C 28 23, 32 30, 32 48 Z" fill={color} />
    </svg>
  );
}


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
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 14, vol: 0.34, rate: 0.94 }, // 百人剪影矩阵逐行铺开 #1
  { name: 'num_tick', frame: 24, vol: 0.34, rate: 0.98 }, // 百人剪影矩阵逐行铺开 #2
  { name: 'num_tick', frame: 34, vol: 0.34, rate: 1.02 }, // 百人剪影矩阵逐行铺开 #3
  { name: 'num_tick', frame: 44, vol: 0.34, rate: 1.06 }, // 百人剪影矩阵逐行铺开 #4
  { name: 'coin_cash', frame: 52, vol: 0.68 }, // 尾部 8 枚暖橙玩家瞬间亮灯拿走 80% 利润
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

export default function IsotypeCrowdRatio(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const rightP = spring({
    frame: Math.max(0, frame - 66),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const lineP = interpolate(frame, [52, 74], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const total = 100;
  const hlStartIdx = total - Math.min(99, Math.max(1, cfg.highlightCount));

  return (
    <AbsoluteFill style={{ background: '#0B111B', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 28% 48%, #18263B 0%, #090E16 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 62,
            left: 110,
            right: 110,
            fontSize: 46,
            fontWeight: 900,
            color: '#F8FAFC',
            textAlign: 'center',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left: 10x10 Isotype Human Grid */}
        <div
          style={{
            position: 'absolute',
            left: 130,
            top: 196,
            width: 820,
            height: 760,
            background: 'rgba(15, 23, 42, 0.72)',
            border: '2px solid rgba(148, 163, 184, 0.2)',
            borderRadius: 28,
            padding: '44px 52px',
            boxSizing: 'border-box',
            display: 'grid',
            gridTemplateColumns: 'repeat(10, 1fr)',
            gridTemplateRows: 'repeat(10, 1fr)',
            alignItems: 'center',
            justifyItems: 'center',
          }}
        >
          {Array.from({ length: total }).map((_, idx) => {
            const row = Math.floor(idx / 10);
            const col = idx % 10;
            const enterDelay = 8 + row * 2 + col * 1.2;
            const pop = interpolate(frame, [enterDelay, enterDelay + 10], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const isHero = idx >= hlStartIdx;
            const hlOrder = idx - hlStartIdx;
            const hlP = isHero
              ? spring({
                  frame: Math.max(0, frame - (36 + hlOrder * 3)),
                  fps,
                  config: { damping: 14, stiffness: 200 },
                })
              : 0;
            const dimFactor = isHero
              ? 1
              : interpolate(frame, [38, 60], [0.85, 0.34], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                });

            return (
              <div
                key={idx}
                style={{
                  transform: `scale(${pop * (isHero ? 1 + hlP * 0.22 : 0.92)})`,
                  opacity: pop * (isHero ? 1 : dimFactor),
                }}
              >
                <PersonGlyph
                  color={isHero && hlP > 0.2 ? '#FB923C' : '#64748B'}
                  glow={isHero && hlP > 0.4}
                />
              </div>
            );
          })}
        </div>

        {/* Connector line from bottom-right hero cluster to right panel */}
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <path
            d="M 885 880 L 990 880 L 990 540 L 1065 540"
            fill="none"
            stroke="#F97316"
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={600}
            strokeDashoffset={(1 - lineP) * 600}
          />
          <circle cx="885" cy="880" r={9} fill="#F97316" opacity={lineP} />
        </svg>

        {/* Right: Insight readout */}
        <div
          style={{
            position: 'absolute',
            left: 1085,
            top: 230,
            right: 120,
            bottom: 130,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 26,
            opacity: rightP,
            transform: `translateX(${(1 - rightP) * 34}px)`,
          }}
        >
          <div
            style={{
              alignSelf: 'flex-start',
              padding: '10px 24px',
              borderRadius: 999,
              background: 'rgba(249, 115, 22, 0.16)',
              border: '2px solid rgba(251, 146, 60, 0.6)',
              color: '#FDBA74',
              fontSize: 26,
              fontWeight: 900,
            }}
          >
            {cfg.heroSub}
          </div>

          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 184,
              fontWeight: 900,
              lineHeight: 0.95,
              color: '#FB923C',
              letterSpacing: '-0.04em',
              textShadow: '0 14px 36px rgba(249, 115, 22, 0.3)',
            }}
          >
            {cfg.heroNum}
          </div>

          <div
            style={{
              fontSize: 48,
              fontWeight: 900,
              color: '#F8FAFC',
              lineHeight: 1.25,
            }}
          >
            {cfg.verdictTitle}
          </div>

          <div
            style={{
              padding: '26px 32px',
              borderRadius: 18,
              background: 'rgba(30, 41, 59, 0.75)',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              fontSize: 28,
              fontWeight: 600,
              color: '#CBD5E1',
              lineHeight: 1.6,
              whiteSpace: 'pre-line',
            }}
          >
            {cfg.verdictDesc}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
