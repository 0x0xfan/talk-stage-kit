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
  durationInFrames: 144,
};

export type ExplodedLayer = {
  name: string;
  role: string;
  color: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_LAYERS: ExplodedLayer[] = [
  { name: '底层：低价稳定供应链', role: '决定毛利空间与抗风险上限', color: '#475569' },
  { name: '中层：自动化履约引擎', role: '3 秒交付，把人工边际压到近零', color: '#2563EB' },
  { name: '表层：高转化信任界面', role: '清晰账本与真实凭证打消顾虑', color: '#0EA5E9' },
  { name: '顶层：高频刚需流量入口', role: '精准词根承接每天自然搜索', color: '#F59E0B' },
];

export const CONFIG = {
  title: '拆开看，高复利系统的四层立体结构',
  layers: DEFAULT_LAYERS,
  background: '#0A0E17',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.74,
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
  curtain_whoosh: {"dur":0.26,"f0":140,"f1":72,"wave":"sine","toneVol":0.3,"toneDecay":12,"noiseF0":260,"noiseF1":1550,"noiseQ":1.1,"noiseVol":0.56,"noiseDecay":11,"gain":0.74},
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  heavy_press: {"dur":0.28,"f0":120,"f1":36,"wave":"sine","toneVol":0.78,"toneDecay":12,"noiseF0":620,"noiseF1":140,"noiseQ":0.85,"noiseVol":0.44,"noiseDecay":18,"gain":0.9},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 16, vol: 0.62 }, // 四层结构沿 Z 轴法线错峰炸开
  { name: 'num_tick', frame: 24, vol: 0.34, rate: 0.95 }, // 第 1 层解剖注解引出
  { name: 'num_tick', frame: 32, vol: 0.34 }, // 第 2 层解剖注解引出
  { name: 'num_tick', frame: 40, vol: 0.34, rate: 1.05 }, // 第 3 层解剖注解引出
  { name: 'num_tick', frame: 48, vol: 0.34, rate: 1.1 }, // 第 4 层解剖注解引出
  { name: 'heavy_press', frame: 108, vol: 0.74 }, // 四层逆序压紧合体扫光锁死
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
}> = ({ volume = 0.74, overrides }) => {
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

export default function ExplodedLayerStack(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const layers = (cfg.layers.length >= 3 ? cfg.layers : DEFAULT_LAYERS).slice(0, 4);

  const enterPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  // Explode out 16..58, hold 58..108, collapse back 108..130
  const explodeOut = interpolate(frame, [16, 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const collapseBack = interpolate(frame, [108, 128], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const spread = Math.max(0, explodeOut - collapseBack * 0.85);

  const orbitYaw = interpolate(frame, [16, 130], [-28, -18], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const sheenX = interpolate(frame, [126, 142], [-220, 740], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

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
          background: 'radial-gradient(ellipse 80% 70% at 35% 52%, #18233A 0%, #090D16 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 120,
            right: 120,
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: enterPop,
            transform: `translateY(${(1 - enterPop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left 3D Isometric Stack */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            top: 180,
            width: 720,
            height: 700,
            perspective: 1800,
            opacity: enterPop,
          }}
        >
          {layers.map((layer, idx) => {
            // idx 0 is bottom, idx 3 is top
            const baseOffset = (3 - idx) * 16;
            const explodedOffset = (3 - idx) * 112;
            const yPos = 90 + baseOffset + (explodedOffset - baseOffset) * spread;
            const isTop = idx === layers.length - 1;

            return (
              <div
                key={`el-${idx}`}
                style={{
                  position: 'absolute',
                  left: 90,
                  top: yPos,
                  width: 520,
                  height: 300,
                  borderRadius: 24,
                  background: isTop
                    ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.92) 0%, rgba(217, 72, 30, 0.94) 100%)'
                    : `linear-gradient(135deg, ${layer.color}dd 0%, #0F172Aee 100%)`,
                  border: isTop
                    ? '3px solid #FEF08A'
                    : '2px solid rgba(255, 255, 255, 0.28)',
                  boxShadow: `0 ${26 - idx * 4}px 54px rgba(0, 0, 0, 0.55)`,
                  transform: `rotateX(52deg) rotateZ(${orbitYaw}deg)`,
                  padding: '28px 36px',
                  boxSizing: 'border-box',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  overflow: 'hidden',
                  zIndex: idx + 1,
                }}
              >
                {isTop && frame >= 124 && (
                  <div
                    style={{
                      position: 'absolute',
                      top: -40,
                      left: sheenX,
                      width: 110,
                      height: 400,
                      background:
                        'linear-gradient(90deg, transparent, rgba(255,255,255,0.38), transparent)',
                      transform: 'rotate(20deg)',
                    }}
                  />
                )}
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 22,
                    fontWeight: 900,
                    color: isTop ? '#FEF08A' : 'rgba(255,255,255,0.72)',
                  }}
                >
                  LAYER 0{idx + 1}
                </div>
                <div style={{ fontSize: 34, fontWeight: 900, color: '#FFFFFF' }}>
                  {layer.name}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Side Flat Callouts (top to bottom matching top layer -> bottom layer) */}
        <div
          style={{
            position: 'absolute',
            left: 960,
            right: 120,
            top: 230,
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
          }}
        >
          {[...layers].reverse().map((layer, rIdx) => {
            const delay = 22 + rIdx * 8;
            const cPop = spring({
              frame: Math.max(0, frame - delay),
              fps,
              config: { damping: 16, stiffness: 165 },
            });
            const isHero = rIdx === 0;
            return (
              <div
                key={`el-c-${rIdx}`}
                style={{
                  borderRadius: 20,
                  background: isHero ? 'rgba(245, 158, 11, 0.14)' : 'rgba(30, 41, 59, 0.72)',
                  border: isHero
                    ? '2px solid #F59E0B'
                    : '1.5px solid rgba(148, 163, 184, 0.18)',
                  padding: '24px 32px',
                  opacity: cPop,
                  transform: `translateX(${(1 - cPop) * 28}px)`,
                }}
              >
                <div
                  style={{
                    fontSize: 32,
                    fontWeight: 900,
                    color: isHero ? '#FACC15' : '#F8FAFC',
                  }}
                >
                  {layer.name}
                </div>
                <div style={{ fontSize: 24, fontWeight: 600, color: '#94A3B8', marginTop: 6 }}>
                  {layer.role}
                </div>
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
