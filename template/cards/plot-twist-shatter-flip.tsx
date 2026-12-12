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

export const CONFIG = {
  mythBadge: '大多数人深信不疑的「常识」',
  mythHeadline: '把货铺得越全、价格压得越低\n流量进来自然就能越做越大',
  crackPrompt: '⚡ 认知反转！',
  truthBadge: '截然相反的实战真相',
  truthHeadline: '砍掉 90% 无效低毛利杂货\n只打穿一个高复购刚需点才能滚起雪球',
  truthFoot: '少就是多 · 单点打透才产生溢价与回头客',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,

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
  glass_shatter: {"dur":0.26,"f0":3100,"f1":1800,"wave":"sine","toneVol":0.22,"toneDecay":18,"f2":4700,"f2Vol":0.18,"f2Delay":0.012,"f2Decay":20,"noiseF0":4800,"noiseF1":1700,"noiseQ":1.2,"noiseVol":0.58,"noiseDecay":16,"gain":0.78},
  curtain_whoosh: {"dur":0.26,"f0":140,"f1":72,"wave":"sine","toneVol":0.3,"toneDecay":12,"noiseF0":260,"noiseF1":1550,"noiseQ":1.1,"noiseVol":0.56,"noiseDecay":11,"gain":0.74},
  heavy_press: {"dur":0.28,"f0":120,"f1":36,"wave":"sine","toneVol":0.78,"toneDecay":12,"noiseF0":620,"noiseF1":140,"noiseQ":0.85,"noiseVol":0.44,"noiseDecay":18,"gain":0.9},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'glass_shatter', frame: 40, vol: 0.8 }, // 亮白闪电裂纹劈过旧认知卡面
  { name: 'curtain_whoosh', frame: 58, vol: 0.64 }, // 卡牌 180° 翻转切换真相面
  { name: 'heavy_press', frame: 84, vol: 0.82 }, // 红金高反差颠覆真相砸落定调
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

export default function PlotTwistShatterFlip(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const inP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  // Crack line shoots across front card during [40..54]
  const crackP = interpolate(frame, [40, 54], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // 3D card flip across [58..84] -> normalized [0..1]
  // Keep front readable from 0..90 deg (flipP 0..0.5), then back readable from -90..0 deg (flipP 0.5..1)
  // This guarantees ZERO mirrored text on every single frame!
  const flipP = interpolate(frame, [58, 86], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const isBack = flipP >= 0.5;
  const rotDeg = isBack
    ? interpolate(flipP, [0.5, 1], [-90, 0])
    : interpolate(flipP, [0, 0.5], [0, 90]);

  const cardScale = isBack
    ? interpolate(flipP, [0.5, 1], [0.95, 1.04])
    : 0.92 + inP * 0.08;

  const footP = spring({
    frame: Math.max(0, frame - 86),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  return (
    <AbsoluteFill style={{ background: '#07090F', overflow: 'hidden' }}>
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
          background: isBack
            ? 'radial-gradient(ellipse at 50% 48%, rgba(220, 38, 38, 0.24) 0%, #07080D 72%)'
            : 'radial-gradient(ellipse at 50% 48%, #182338 0%, #070A12 75%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Main Flippable Stage Card */}
        <div
          style={{
            position: 'relative',
            width: 1320,
            height: 580,
            borderRadius: 32,
            background: isBack
              ? 'linear-gradient(155deg, #270C10 0%, #11131A 100%)'
              : 'linear-gradient(155deg, #1E293B 0%, #0F172A 100%)',
            border: isBack ? '4px solid #F59E0B' : '2.5px solid #475569',
            boxShadow: isBack
              ? '0 36px 96px rgba(245, 158, 11, 0.34)'
              : '0 28px 72px rgba(0, 0, 0, 0.55)',
            transform: `perspective(1800px) rotateY(${rotDeg}deg) scale(${cardScale})`,
            opacity: inP,
            padding: '64px 82px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            overflow: 'hidden',
          }}
        >
          {!isBack ? (
            <>
              <div
                style={{
                  padding: '10px 26px',
                  borderRadius: 999,
                  background: 'rgba(148, 163, 184, 0.16)',
                  border: '1.5px solid #64748B',
                  color: '#CBD5E1',
                  fontSize: 25,
                  fontWeight: 900,
                  marginBottom: 34,
                }}
              >
                {cfg.mythBadge}
              </div>
              <div
                style={{
                  fontSize: 58,
                  fontWeight: 900,
                  color: '#F1F5F9',
                  lineHeight: 1.38,
                  whiteSpace: 'pre-line',
                }}
              >
                {cfg.mythHeadline}
              </div>

              {/* Lightning Fracture Crack Overlay before flip */}
              {crackP > 0 && (
                <>
                  <svg
                    width="1320"
                    height="580"
                    viewBox="0 0 1320 580"
                    style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
                  >
                    <polyline
                      points="680,0 610,145 710,265 595,415 675,580"
                      fill="none"
                      stroke="#FDE047"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={900}
                      strokeDashoffset={(1 - crackP) * 900}
                    />
                  </svg>
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%) rotate(-4deg)',
                      padding: '14px 36px',
                      borderRadius: 14,
                      background: '#EF4444',
                      border: '3px solid #FEF08A',
                      color: '#FFFFFF',
                      fontSize: 36,
                      fontWeight: 900,
                      boxShadow: '0 14px 36px rgba(239, 68, 68, 0.55)',
                      opacity: crackP,
                    }}
                  >
                    {cfg.crackPrompt}
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <div
                style={{
                  padding: '10px 28px',
                  borderRadius: 999,
                  background: '#F59E0B',
                  color: '#111827',
                  fontSize: 25,
                  fontWeight: 900,
                  marginBottom: 34,
                }}
              >
                ★ {cfg.truthBadge}
              </div>
              <div
                style={{
                  fontSize: 60,
                  fontWeight: 900,
                  color: '#FEFCE8',
                  lineHeight: 1.36,
                  whiteSpace: 'pre-line',
                }}
              >
                {cfg.truthHeadline}
              </div>
            </>
          )}
        </div>

        {/* Bottom Footnote Pill */}
        <div
          style={{
            marginTop: 48,
            padding: '18px 44px',
            borderRadius: 999,
            background: 'rgba(245, 158, 11, 0.16)',
            border: '2px solid #FBBF24',
            fontSize: 30,
            fontWeight: 900,
            color: '#FDE68A',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 18}px)`,
          }}
        >
          {cfg.truthFoot}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
