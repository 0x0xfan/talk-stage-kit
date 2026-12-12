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

export type ProDemoTheme = 'paper' | 'darkroom';

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

export const CONFIG = {
  headline: '换一种说法，咨询率直接翻三倍',
  beforeLabel: '外行自嗨写法',
  beforeText: '专业代充各种平台会员，欢迎私信咨询，诚信经营绝对靠谱',
  afterLabel: '内行爆款话术',
  afterText: '官方直充秒到账，七天只要九毛九，拍下直接发手机号',
  verdictNote: '删掉空洞自夸，只留结果、低价与下一步动作',
  strikeAtFrame: undefined as number | undefined,
  typeStartFrame: undefined as number | undefined,
  theme: 'paper' as ProDemoTheme,
  accentColor: '#C83E2B',
  fontFamily: SYSTEM_SANS,
  startFrame: 0,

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
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
  key_mech: {"dur":0.048,"f0":620,"f1":190,"wave":"triangle","toneVol":0.34,"toneDecay":58,"noiseF0":2800,"noiseF1":1400,"noiseQ":1.5,"noiseVol":0.48,"noiseDecay":72,"gain":0.72},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'pen_scribble', frame: 32, vol: 0.58 }, // 外行自嗨文案被红线斜划否定
  { name: 'key_mech', frame: 58, vol: 0.34, rate: 0.95 }, // 内行爆款话术逐字打出 #1
  { name: 'key_mech', frame: 63, vol: 0.34, rate: 1.03 }, // 内行爆款话术逐字打出 #2
  { name: 'key_mech', frame: 68, vol: 0.34, rate: 0.98 }, // 内行爆款话术逐字打出 #3
  { name: 'key_mech', frame: 73, vol: 0.34, rate: 1.06 }, // 内行爆款话术逐字打出 #4
  { name: 'key_mech', frame: 78, vol: 0.34, rate: 0.94 }, // 内行爆款话术逐字打出 #5
  { name: 'key_mech', frame: 83, vol: 0.34, rate: 1.02 }, // 内行爆款话术逐字打出 #6
  { name: 'key_mech', frame: 88, vol: 0.34, rate: 1.08 }, // 内行爆款话术逐字打出 #7
  { name: 'check_ok', frame: 105, vol: 0.64 }, // 重写点睛结论高亮定格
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

export default function TextRewriteDiff(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);

  const isDark = cfg.theme === 'darkroom';
  const palette = isDark
    ? {
        bgGradient:
          'radial-gradient(ellipse 84% 72% at 50% 40%, #1B202C 0%, #090B10 80%)',
        surface: '#151922',
        surfaceBorder: 'rgba(255, 255, 255, 0.13)',
        ink: '#F8FAFC',
        muted: 'rgba(248, 250, 252, 0.72)',
        success: '#22C55E',
        danger: '#EF4444',
        shadow: '0 26px 72px rgba(0, 0, 0, 0.54)',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 86% 76% at 50% 38%, #FAF9F4 0%, #EAE6DC 84%)',
        surface: '#FFFFFF',
        surfaceBorder: 'rgba(24, 24, 27, 0.11)',
        ink: '#18181B',
        muted: '#52525B',
        success: '#16A34A',
        danger: '#DC2626',
        shadow: '0 22px 60px rgba(24, 24, 27, 0.14)',
      };

  const strikeStart = cfg.strikeAtFrame ?? Math.round(total * 0.24);
  const strikeDur = Math.max(10, Math.round(fps * 0.42));
  const typeStart = cfg.typeStartFrame ?? Math.round(total * 0.42);
  const typeDur = Math.max(18, Math.round(total * 0.36));

  const strikeP = interpolate(t, [strikeStart, strikeStart + strikeDur], [0, 1], {
    ...CLAMP,
    easing: Easing.inOut(Easing.cubic),
  });
  const beforeDim = 1 - strikeP * 0.48;

  const afterCardPop = spring({
    frame: Math.max(0, t - (typeStart - 4)),
    fps,
    config: { damping: 18, stiffness: 155, mass: 0.85 },
  });

  const chars = Array.from(cfg.afterText);
  const typedCount = Math.floor(
    interpolate(t, [typeStart, typeStart + typeDur], [0, chars.length], CLAMP),
  );
  const visibleAfterText = chars.slice(0, typedCount).join('');
  const showCaret = t >= typeStart && typedCount < chars.length;

  const verdictPop = spring({
    frame: Math.max(0, t - (typeStart + typeDur)),
    fps,
    config: { damping: 18, stiffness: 150, mass: 0.85 },
  });

  const exitDur = Math.min(10, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  return (
    <AbsoluteFill style={{ background: palette.bgGradient, overflow: 'hidden' }}>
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
          fontFamily: cfg.fontFamily,
          opacity: exitOpacity,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 32,
          padding: '62px 150px 154px',
          boxSizing: 'border-box',
        }}
      >
        {cfg.headline ? (
          <div
            style={{
              fontSize: 56,
              fontWeight: 900,
              color: palette.ink,
              textAlign: 'center',
              letterSpacing: '-0.02em',
            }}
          >
            {cfg.headline}
          </div>
        ) : null}

        <div
          style={{
            width: '100%',
            maxWidth: 1520,
            backgroundColor: palette.surface,
            border: `1.5px solid ${palette.surfaceBorder}`,
            borderRadius: 22,
            padding: '34px 48px',
            boxSizing: 'border-box',
            boxShadow: palette.shadow,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            opacity: beforeDim,
          }}
        >
          <div
            style={{
              fontSize: 32,
              fontWeight: 700,
              color: palette.danger,
            }}
          >
            {cfg.beforeLabel}
          </div>
          <div
            style={{
              position: 'relative',
              fontSize: 48,
              fontWeight: 700,
              lineHeight: 1.42,
              color: palette.ink,
            }}
          >
            <span>{cfg.beforeText}</span>
            {strikeP > 0 ? (
              <div
                style={{
                  position: 'absolute',
                  left: -8,
                  right: -8,
                  top: '50%',
                  height: 8,
                  marginTop: -4,
                  borderRadius: 4,
                  backgroundColor: palette.danger,
                  transformOrigin: 'left center',
                  transform: `scaleX(${strikeP.toFixed(4)}) rotate(-1.2deg)`,
                }}
              />
            ) : null}
          </div>
        </div>

        <div
          style={{
            width: '100%',
            maxWidth: 1520,
            minHeight: 240,
            backgroundColor: isDark ? '#16231C' : '#F2FBF5',
            border: `2.5px solid ${palette.success}`,
            borderRadius: 22,
            padding: '36px 48px',
            boxSizing: 'border-box',
            boxShadow: palette.shadow,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            opacity: afterCardPop,
            transform: `translateY(${((1 - afterCardPop) * 24).toFixed(2)}px)`,
          }}
        >
          <div
            style={{
              fontSize: 32,
              fontWeight: 800,
              color: palette.success,
            }}
          >
            {cfg.afterLabel}
          </div>
          <div
            style={{
              fontSize: 56,
              fontWeight: 900,
              lineHeight: 1.38,
              color: palette.ink,
            }}
          >
            <span>{visibleAfterText}</span>
            {showCaret ? (
              <span
                style={{
                  display: 'inline-block',
                  width: 6,
                  height: 52,
                  marginLeft: 6,
                  verticalAlign: 'middle',
                  borderRadius: 3,
                  backgroundColor: palette.success,
                  opacity: Math.floor(t / 6) % 2 === 0 ? 1 : 0.25,
                }}
              />
            ) : null}
          </div>
        </div>

        {cfg.verdictNote ? (
          <div
            style={{
              fontSize: 34,
              fontWeight: 700,
              color: palette.muted,
              textAlign: 'center',
              opacity: verdictPop,
              transform: `translateY(${((1 - verdictPop) * 14).toFixed(2)}px)`,
            }}
          >
            {cfg.verdictNote}
          </div>
        ) : null}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
