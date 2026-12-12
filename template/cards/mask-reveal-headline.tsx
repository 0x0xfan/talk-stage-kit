import React, { useMemo } from 'react';
import {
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

export const CONFIG = {
  bg: '#110F0E',
  paper: '#F5F2EB',
  muted: '#A8A29E',
  accent: '#F59E0B',
  kicker: 'EDITORIAL STATEMENT · 核心判断',
  risePx: 64,
  lines: [
    { prefix: '真正拉开内容差距的', accentWord: '', enterFrame: 10 },
    { prefix: '从来不是素材堆多满', accentWord: '', enterFrame: 22 },
    { prefix: '而是 ', accentWord: '前三秒的视觉定调', enterFrame: 34 },
  ],
  footnote: '少即是多 · 用行高遮罩与留白让观点自然破土',

  sfxVolume: 0.6 as number,
  sfxOverrides: {} as Record<string, string>,
} as const;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const MaskLine: React.FC<{
  enterFrame: number;
  risePx: number;
  children: React.ReactNode;
}> = ({ enterFrame, risePx, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enterP =
    frame < enterFrame
      ? 0
      : spring({
          frame: frame - enterFrame,
          fps,
          config: { damping: 18, stiffness: 152, mass: 0.9 },
        });

  const yOffset = (1 - enterP) * risePx;

  return (
    <div style={{ overflow: 'hidden', paddingTop: 4, paddingBottom: 10 }}>
      <div
        style={{
          transform: `translate3d(0, ${yOffset.toFixed(2)}px, 0)`,
          opacity: clamp01(enterP),
        }}
      >
        {children}
      </div>
    </div>
  );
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
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'pen_scribble', frame: 42, vol: 0.46 }, // 核心词琥珀金下划线轻扫点题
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
}> = ({ volume = 0.6, overrides }) => {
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

export default function MaskRevealHeadline(props?: Omit<Partial<typeof CONFIG>, 'muted'> & { muted?: boolean; sfxVolume?: number; sfxOverrides?: Record<string, string> }) {
  const frame = useCurrentFrame();

  const ruleW = interpolate(frame, [2, 20], [0, 56], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const kickerP = interpolate(frame, [4, 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const footP = interpolate(frame, [54, 74], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const underlineP = interpolate(frame, [42, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const breath = 0.88 + 0.12 * Math.sin(frame * 0.045);

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        backgroundColor: CONFIG.bg,
        overflow: 'hidden',
        fontFamily: '"HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '0 88px',
        boxSizing: 'border-box',
      }}
    >
      {/* 暗房环境光 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 52% 44%, rgba(245, 158, 11, 0.12) 0%, rgba(17, 15, 14, 0) 68%)',
          pointerEvents: 'none',
        }}
      />

      {/* 顶部引导线与 Kicker */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          marginBottom: 24,
          opacity: kickerP,
        }}
      >
        <div
          style={{
            width: ruleW,
            height: 3,
            borderRadius: 2,
            backgroundColor: CONFIG.accent,
          }}
        />
        <span
          style={{
            fontSize: 13,
            fontWeight: 800,
            letterSpacing: 2.2,
            color: CONFIG.accent,
          }}
        >
          {CONFIG.kicker}
        </span>
      </div>

      {/* 三行遮罩破土标题 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, zIndex: 10 }}>
        {CONFIG.lines.map((line, idx) => (
          <MaskLine key={idx} enterFrame={line.enterFrame} risePx={CONFIG.risePx}>
            <div
              style={{
                fontSize: idx === 2 ? 50 : 46,
                fontWeight: 900,
                lineHeight: 1.2,
                letterSpacing: 1,
                color: CONFIG.paper,
              }}
            >
              <span>{line.prefix}</span>
              {line.accentWord && (
                <span
                  style={{
                    position: 'relative',
                    display: 'inline-block',
                    color: CONFIG.accent,
                  }}
                >
                  {line.accentWord}
                  <span
                    style={{
                      position: 'absolute',
                      left: 0,
                      bottom: -4,
                      width: `${(underlineP * 100).toFixed(1)}%`,
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: CONFIG.accent,
                      opacity: 0.72,
                    }}
                  />
                </span>
              )}
            </div>
          </MaskLine>
        ))}
      </div>

      {/* 底部极简脚注 */}
      <div
        style={{
          marginTop: 30,
          paddingTop: 18,
          borderTop: '1px solid rgba(245, 242, 235, 0.14)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: footP,
          transform: `translate3d(0, ${((1 - footP) * 10).toFixed(2)}px, 0)`,
          zIndex: 10,
        }}
      >
        <span style={{ fontSize: 17, fontWeight: 600, color: CONFIG.muted }}>
          {CONFIG.footnote}
        </span>
        <span
          style={{
            fontSize: 12,
            fontWeight: 800,
            letterSpacing: 1.6,
            color: 'rgba(245, 242, 235, 0.48)',
          }}
        >
          MASK REVEAL · 30FPS
        </span>
      </div>

      {/* 呼吸暗角 + 确定性 SVG 微颗粒 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: breath,
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 54%, rgba(10,8,7,0.44) 100%)',
          zIndex: 80,
        }}
      />
      <svg
        width="100%"
        height="100%"
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.04,
          mixBlendMode: 'overlay',
          pointerEvents: 'none',
          zIndex: 85,
        }}
      >
        <defs>
          <filter id="mrh-grain" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.75"
              numOctaves={3}
              seed={19}
              stitchTiles="stitch"
            />
          </filter>
        </defs>
        <rect width="100%" height="100%" filter="url(#mrh-grain)" />
      </svg>
      {!(props?.muted ?? false) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
