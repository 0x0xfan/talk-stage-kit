import React, { useMemo } from 'react';
import {
  AbsoluteFill,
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

export const CONFIG = {
  title: '明明产品很好却没人下单？因为中间隔着这道信任断崖',
  leftRole: '观望警惕的客户',
  leftSub: '怕被割 · 怕踩坑 · 不敢试错',
  rightRole: '靠谱的交付方',
  rightSub: '真有效 · 能长期 · 缺证明',
  gapAlert: '信任断层 · 95% 客户在这里流失',
  planks: [
    { num: '01', title: '实测可查样本' },
    { num: '02', title: '透明履约过程' },
    { num: '03', title: '结果兜底承诺' },
  ],
  successBanner: '三块基石合拢后：跨过顾虑鸿沟 · 转化直接翻 4 倍',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,

  muted: false,
  sfxVolume: 0.72,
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
  heavy_press: {"dur":0.28,"f0":120,"f1":36,"wave":"sine","toneVol":0.78,"toneDecay":12,"noiseF0":620,"noiseF1":140,"noiseQ":0.85,"noiseVol":0.44,"noiseDecay":18,"gain":0.9},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'heavy_press', frame: 28, vol: 0.58, rate: 0.94 }, // 第 1 块信任桥板嵌入深渊
  { name: 'heavy_press', frame: 46, vol: 0.62 }, // 第 2 块信任桥板嵌入深渊
  { name: 'heavy_press', frame: 64, vol: 0.66, rate: 1.06 }, // 第 3 块信任桥板搭通全桥
  { name: 'coin_cash', frame: 86, vol: 0.7 }, // 两侧光弧汇聚居中亮出高转化结论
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
}> = ({ volume = 0.72, overrides }) => {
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

export default function TrustBridgeHandshake(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const gapFade = interpolate(frame, [62, 82], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const bannerP = spring({
    frame: Math.max(0, frame - 86),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  return (
    <AbsoluteFill style={{ background: '#0A1019', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 42%, #17243A 0%, #080D15 100%)',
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

        {/* Left Cliff & Buyer */}
        <div
          style={{
            position: 'absolute',
            left: 90,
            top: 290,
            width: 390,
            height: 620,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <svg width="150" height="190" viewBox="0 0 150 190">
            <circle cx="75" cy="46" r="28" fill="#60A5FA" />
            <path d="M 26 184 C 26 108, 42 88, 75 88 C 108 88, 124 108, 124 184 Z" fill="#3B82F6" />
          </svg>
          <div
            style={{
              width: '100%',
              flex: 1,
              background: 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
              borderTop: '8px solid #38BDF8',
              borderRadius: '18px 18px 0 0',
              padding: '32px 26px',
              boxSizing: 'border-box',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC', marginBottom: 14 }}>
              {cfg.leftRole}
            </div>
            <div style={{ fontSize: 23, fontWeight: 700, color: '#94A3B8', lineHeight: 1.5 }}>
              {cfg.leftSub}
            </div>
          </div>
        </div>

        {/* Right Cliff & Seller */}
        <div
          style={{
            position: 'absolute',
            right: 90,
            top: 290,
            width: 390,
            height: 620,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <svg width="150" height="190" viewBox="0 0 150 190">
            <circle cx="75" cy="46" r="28" fill="#34D399" />
            <path d="M 26 184 C 26 108, 42 88, 75 88 C 108 88, 124 108, 124 184 Z" fill="#10B981" />
          </svg>
          <div
            style={{
              width: '100%',
              flex: 1,
              background: 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
              borderTop: '8px solid #10B981',
              borderRadius: '18px 18px 0 0',
              padding: '32px 26px',
              boxSizing: 'border-box',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC', marginBottom: 14 }}>
              {cfg.rightRole}
            </div>
            <div style={{ fontSize: 23, fontWeight: 700, color: '#A7F3D0', lineHeight: 1.5 }}>
              {cfg.rightSub}
            </div>
          </div>
        </div>

        {/* Center Chasm Alert before planks lock in */}
        <div
          style={{
            position: 'absolute',
            left: 510,
            right: 510,
            top: 560,
            textAlign: 'center',
            opacity: gapFade,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '16px 34px',
              borderRadius: 16,
              background: 'rgba(220, 38, 38, 0.2)',
              border: '2px dashed #EF4444',
              color: '#FCA5A5',
              fontSize: 30,
              fontWeight: 900,
            }}
          >
            ⚠ {cfg.gapAlert}
          </div>
        </div>

        {/* 3 Dropping Bridge Planks aligned at y = 472 */}
        <div
          style={{
            position: 'absolute',
            left: 492,
            right: 492,
            top: 472,
            height: 150,
            display: 'flex',
            gap: 16,
          }}
        >
          {cfg.planks.map((plank, idx) => {
            const p = spring({
              frame: Math.max(0, frame - (28 + idx * 18)),
              fps,
              config: { damping: 14, stiffness: 185 },
            });
            return (
              <div
                key={idx}
                style={{
                  flex: 1,
                  height: '100%',
                  borderRadius: 18,
                  background: 'linear-gradient(180deg, #059669 0%, #047857 100%)',
                  border: '3px solid #6EE7B7',
                  boxShadow: '0 20px 44px rgba(16, 185, 129, 0.36)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  opacity: p,
                  transform: `translateY(${(1 - p) * -170}px)`,
                }}
              >
                <span
                  style={{
                    fontSize: 22,
                    fontWeight: 900,
                    color: '#A7F3D0',
                    letterSpacing: '0.1em',
                  }}
                >
                  桥梁 {plank.num}
                </span>
                <span style={{ fontSize: 30, fontWeight: 900, color: '#FFFFFF' }}>
                  {plank.title}
                </span>
              </div>
            );
          })}
        </div>

        {/* Success Bridge Connected Callout */}
        <div
          style={{
            position: 'absolute',
            left: 240,
            right: 240,
            bottom: 66,
            padding: '22px 42px',
            borderRadius: 18,
            background: 'rgba(16, 185, 129, 0.16)',
            border: '2.5px solid #34D399',
            textAlign: 'center',
            fontSize: 32,
            fontWeight: 900,
            color: '#ECFDF5',
            opacity: bannerP,
            transform: `translateY(${(1 - bannerP) * 18}px)`,
          }}
        >
          {cfg.successBanner}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
