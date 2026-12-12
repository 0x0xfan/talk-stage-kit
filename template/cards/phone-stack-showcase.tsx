import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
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

export type ProDemoTheme = 'paper' | 'darkroom';

export type PhoneStackItem = {
  src?: string;
  role: string;
  caption: string;
  fallbackPrice?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const DEFAULT_PHONES: PhoneStackItem[] = [
  { role: '买家端', caption: '前台标价 ¥19.9', fallbackPrice: '¥19.9' },
  { role: '卖家端', caption: '零售挂单 ¥2.9', fallbackPrice: '¥2.9' },
  { role: '货源端', caption: '渠道拿货 ¥0.42', fallbackPrice: '¥0.42' },
];

function resolveMediaSrc(src: string): string {
  if (!src) return '';
  if (
    src.startsWith('data:') ||
    src.startsWith('blob:') ||
    src.startsWith('/') ||
    src.indexOf('://') !== -1
  ) {
    return src;
  }
  return staticFile(src);
}

export const CONFIG = {
  phones: DEFAULT_PHONES,
  headline: '三端同屏对照，一眼看透中间价差',
  theme: 'paper' as ProDemoTheme,
  accentColor: '#C83E2B',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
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
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
  curtain_whoosh: {"dur":0.26,"f0":140,"f1":72,"wave":"sine","toneVol":0.3,"toneDecay":12,"noiseF0":260,"noiseF1":1550,"noiseQ":1.1,"noiseVol":0.56,"noiseDecay":11,"gain":0.74},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'toast_notify', frame: 6, vol: 0.48 }, // 买家端手机推至前景聚焦
  { name: 'curtain_whoosh', frame: 50, vol: 0.54 }, // 3D 轮切至卖家端手机聚焦
  { name: 'coin_cash', frame: 100, vol: 0.68 }, // 轮切至货源端手机亮出底价差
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

export default function PhoneStackShowcase(props?: Partial<typeof CONFIG>) {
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
        ink: '#F8FAFC',
        accent: cfg.accentColor || '#FACC15',
        shadow: '0 26px 72px rgba(0, 0, 0, 0.54)',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 86% 76% at 50% 38%, #FAF9F4 0%, #EAE6DC 84%)',
        surface: '#FFFFFF',
        ink: '#18181B',
        accent: cfg.accentColor || '#C83E2B',
        shadow: '0 22px 60px rgba(24, 24, 27, 0.14)',
      };

  const safePhones = (cfg.phones.length ? cfg.phones : DEFAULT_PHONES).slice(0, 3);
  const count = Math.max(1, safePhones.length);
  const stepDur = total / count;

  const activeIdx = Math.min(count - 1, Math.floor(t / Math.max(1, stepDur)));
  const localInStep = t - activeIdx * stepDur;
  const focusEase = spring({
    frame: localInStep,
    fps,
    config: { damping: 17, stiffness: 140, mass: 0.9 },
  });

  const exitDur = Math.min(10, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  const phoneW = 340;
  const phoneH = 610;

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
          overflow: 'hidden',
        }}
      >
        {cfg.headline ? (
          <div
            style={{
              position: 'absolute',
              top: 40,
              left: 110,
              right: 110,
              textAlign: 'center',
              fontSize: 56,
              fontWeight: 900,
              color: palette.ink,
              letterSpacing: '-0.02em',
            }}
          >
            {cfg.headline}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: 52,
            paddingBottom: 112,
            perspective: 1600,
          }}
        >
          <div
            style={{
              position: 'relative',
              width: 1480,
              height: phoneH + 92,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {safePhones.map((phone, i) => {
              const rel = ((i - activeIdx + count + 1) % count) - 1;
              const isCenter = i === activeIdx;

              const slotX = rel * 470;
              const slotScale = isCenter ? 1.0 + 0.06 * focusEase : 0.86;
              const slotRotY = rel * -16;
              const slotY = isCenter ? -16 * focusEase : 22;
              const brightness = isCenter ? 1 : 0.68;
              const resolvedUrl = phone.src ? resolveMediaSrc(phone.src) : '';

              return (
                <div
                  key={`${phone.role}-${i}`}
                  style={{
                    position: 'absolute',
                    width: phoneW,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 16,
                    zIndex: isCenter ? 20 : 10,
                    filter: `brightness(${brightness.toFixed(3)})`,
                    transform: `translate3d(${slotX.toFixed(1)}px, ${slotY.toFixed(
                      1,
                    )}px, 0) rotateY(${slotRotY.toFixed(1)}deg) scale(${slotScale.toFixed(
                      4,
                    )})`,
                    backfaceVisibility: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: phoneW,
                      height: phoneH,
                      borderRadius: 42,
                      padding: 12,
                      boxSizing: 'border-box',
                      backgroundColor: '#171920',
                      border: isCenter
                        ? `3px solid ${palette.accent}`
                        : '2px solid rgba(255,255,255,0.16)',
                      boxShadow: isCenter
                        ? `0 30px 76px rgba(0, 0, 0, ${isDark ? '0.62' : '0.26'})`
                        : palette.shadow,
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <div
                      style={{
                        height: 44,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <div
                        style={{
                          padding: '4px 18px',
                          borderRadius: 999,
                          backgroundColor: isCenter
                            ? palette.accent
                            : 'rgba(255,255,255,0.12)',
                          color: isCenter
                            ? isDark
                              ? '#111827'
                              : '#FFFFFF'
                            : '#E4E4E7',
                          fontSize: 22,
                          fontWeight: 800,
                        }}
                      >
                        {phone.role}
                      </div>
                    </div>

                    <div
                      style={{
                        flex: 1,
                        minHeight: 0,
                        borderRadius: 28,
                        overflow: 'hidden',
                        backgroundColor: '#0E1015',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: 6,
                        boxSizing: 'border-box',
                      }}
                    >
                      {resolvedUrl ? (
                        <Img
                          src={resolvedUrl}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'contain',
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 18,
                            padding: 24,
                            boxSizing: 'border-box',
                            background:
                              'linear-gradient(160deg, #1E2432 0%, #11141C 100%)',
                          }}
                        >
                          <div
                            style={{
                              fontSize: 32,
                              fontWeight: 700,
                              color: '#CBD5E1',
                            }}
                          >
                            {phone.role}实测
                          </div>
                          <div
                            style={{
                              fontFamily: cfg.monoFontFamily,
                              fontSize: 64,
                              fontWeight: 900,
                              color: isCenter ? palette.accent : '#F8FAFC',
                            }}
                          >
                            {phone.fallbackPrice ?? '¥0.42'}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '10px 24px',
                      borderRadius: 12,
                      backgroundColor: isCenter ? palette.surface : 'transparent',
                      border: isCenter
                        ? `1.5px solid ${palette.accent}`
                        : '1px solid transparent',
                      color: palette.ink,
                      fontSize: 32,
                      fontWeight: 800,
                      whiteSpace: 'nowrap',
                      boxShadow: isCenter ? '0 10px 28px rgba(0,0,0,0.14)' : undefined,
                    }}
                  >
                    {phone.caption}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
