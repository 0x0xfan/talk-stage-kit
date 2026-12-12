import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  Audio,
  Sequence,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 150,
};

export type TactileTheme = 'paper' | 'darkroom';

export type RolodexCardItem = {
  text: string;
  subtext?: string;
  accent?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const DEFAULT_ITEMS: RolodexCardItem[] = [
  { text: '别一上来就拼最低价', subtext: '没有复购承接的纯低价只会把利润卷干' },
  { text: '先看真实履约周转率', subtext: '跑通单客闭环，比盲目冲曝光更重要' },
  { text: '绝不碰无授权灰产账密', subtext: '守住平台合规底线，才能长期复利滚雪球', accent: true },
];

export const CONFIG = {
  items: DEFAULT_ITEMS,
  headline: '实操必须守住的三条核心底线',
  theme: 'paper' as TactileTheme,
  accentColor: '#C83E2B',
  fontFamily: SYSTEM_SANS,
  startFrame: 0,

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
  paper_rustle: {"dur":0.16,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1500,"noiseF1":3100,"noiseQ":0.9,"noiseVol":0.52,"noiseDecay":18,"gain":0.66},
  gear_ratchet: {"dur":0.068,"f0":1450,"f1":480,"wave":"triangle","toneVol":0.42,"toneDecay":44,"noiseF0":2600,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.36,"noiseDecay":55,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 8, vol: 0.54 }, // 名片滚轮第 1 页翻起
  { name: 'gear_ratchet', frame: 44, vol: 0.58, rate: 0.98 }, // 滚轮轴卡扣翻入第 2 条红线
  { name: 'paper_rustle', frame: 48, vol: 0.48 }, // 第 2 张名片翻平落位
  { name: 'gear_ratchet', frame: 86, vol: 0.62, rate: 1.04 }, // 滚轮轴卡扣翻入第 3 条核心结论
  { name: 'paper_rustle', frame: 90, vol: 0.5 }, // 终页卡片定格落位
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

export default function RolodexFlipCards(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);

  const isDark = cfg.theme === 'darkroom';
  const palette = isDark
    ? {
        bg: '#0D0F14',
        bgGradient:
          'radial-gradient(ellipse 82% 70% at 50% 42%, #1C202A 0%, #0A0C10 80%)',
        surface: '#171A22',
        surfaceBorder: 'rgba(255, 255, 255, 0.12)',
        ink: '#F5F5F7',
        muted: 'rgba(245, 245, 247, 0.66)',
        accent: cfg.accentColor || '#FACC15',
        shadow: '0 26px 70px rgba(0, 0, 0, 0.52)',
      }
    : {
        bg: '#F3F1EB',
        bgGradient:
          'radial-gradient(ellipse 85% 75% at 50% 38%, #FAF9F4 0%, #E9E5DB 84%)',
        surface: '#FFFFFF',
        surfaceBorder: 'rgba(24, 24, 27, 0.10)',
        ink: '#18181B',
        muted: '#52525B',
        accent: cfg.accentColor || '#C83E2B',
        shadow: '0 22px 60px rgba(24, 24, 27, 0.14)',
      };

  const safeItems = (cfg.items.length ? cfg.items : DEFAULT_ITEMS).slice(0, 5);
  const count = Math.max(1, safeItems.length);
  const flipDur = Math.max(10, Math.round(fps * 0.36));
  const exitDur = Math.min(12, Math.round(total * 0.08));
  const usable = Math.max(1, total - exitDur);
  const interval = usable / count;

  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  const cardW = 1280;
  const cardH = 420;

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
          gap: 44,
          paddingBottom: 96,
          boxSizing: 'border-box',
        }}
      >
        {cfg.headline ? (
          <div
            style={{
              fontSize: 42,
              fontWeight: 800,
              color: palette.muted,
              letterSpacing: '-0.01em',
            }}
          >
            {cfg.headline}
          </div>
        ) : null}

        <div
          style={{
            position: 'relative',
            width: cardW,
            height: cardH,
            perspective: 1400,
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 22,
              right: 22,
              top: -14,
              bottom: 14,
              borderRadius: 24,
              backgroundColor: palette.surface,
              border: `1px solid ${palette.surfaceBorder}`,
              opacity: 0.48,
            }}
          />

          {safeItems.map((item, i) => {
            const flipInStart = i * interval;
            const flipOutStart = (i + 1) * interval;

            let rotX = 0;
            let y = 0;
            let opacity = 1;

            if (i > 0) {
              const pIn = interpolate(t, [flipInStart, flipInStart + flipDur], [0, 1], {
                ...CLAMP,
                easing: Easing.out(Easing.cubic),
              });
              rotX = (1 - pIn) * -86;
              y = (1 - pIn) * 34;
              opacity = pIn;
            }
            if (i < count - 1) {
              const pOut = interpolate(
                t,
                [flipOutStart - flipDur * 0.45, flipOutStart + flipDur * 0.55],
                [0, 1],
                { ...CLAMP, easing: Easing.in(Easing.cubic) },
              );
              rotX += pOut * 86;
              y -= pOut * 34;
              opacity *= 1 - pOut;
            }

            if (opacity <= 0.005) return null;

            return (
              <div
                key={`${i}-${item.text}`}
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 24,
                  backgroundColor: palette.surface,
                  border: item.accent
                    ? `2.5px solid ${palette.accent}`
                    : `1.5px solid ${palette.surfaceBorder}`,
                  boxShadow: palette.shadow,
                  padding: '48px 76px',
                  boxSizing: 'border-box',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  gap: 20,
                  opacity,
                  transform: `translateY(${y.toFixed(2)}px) rotateX(${rotX.toFixed(2)}deg)`,
                  transformOrigin: '50% 50%',
                  backfaceVisibility: 'hidden',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: '50%',
                    height: 1,
                    backgroundColor: palette.surfaceBorder,
                    opacity: 0.7,
                    pointerEvents: 'none',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: -10,
                    top: '50%',
                    width: 20,
                    height: 36,
                    marginTop: -18,
                    borderRadius: 10,
                    backgroundColor: palette.bg,
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    right: -10,
                    top: '50%',
                    width: 20,
                    height: 36,
                    marginTop: -18,
                    borderRadius: 10,
                    backgroundColor: palette.bg,
                  }}
                />

                <div
                  style={{
                    fontSize: 58,
                    fontWeight: 900,
                    lineHeight: 1.24,
                    color: item.accent ? palette.accent : palette.ink,
                  }}
                >
                  {item.text}
                </div>
                {item.subtext ? (
                  <div
                    style={{
                      fontSize: 30,
                      fontWeight: 500,
                      color: palette.muted,
                      lineHeight: 1.45,
                    }}
                  >
                    {item.subtext}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
