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
  durationInFrames: 126,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '同样的产品，改完首屏结构转化翻三倍',
  beforeLabel: '改造前：堆砌文字无焦点',
  afterLabel: '改造后：首屏大数字 + 行动钩子',
  heroHeadline: '极速自动交付引擎',
  heroMetric: '¥0.08 / 次',
  heroAction: '立即开通自动对接',
  liftBadge: '首屏点击转化率：1.2% → 4.6%',
  accentColor: '#38BDF8',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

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
  scan_laser: {"dur":0.28,"f0":540,"f1":1280,"wave":"sine","toneVol":0.28,"toneDecay":8,"noiseF0":520,"noiseF1":2600,"noiseQ":3.2,"noiseVol":0.42,"noiseDecay":9,"gain":0.66},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'scan_laser', frame: 20, vol: 0.62 }, // 竖直发光扫描光刃扫过蓝图线框
  { name: 'check_ok', frame: 78, vol: 0.66 }, // 高质感成品 UI 界面蜕变完成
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

export default function WireframeToLiveUi(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const enterPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const scanP = interpolate(frame, [20, 74], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const boxW = 1480;
  const boxH = 600;
  const scanX = scanP * boxW;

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
          background: 'radial-gradient(ellipse 85% 75% at 50% 45%, #162238 0%, #090E1A 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 80,
            left: 220,
            right: 220,
            fontSize: 56,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: enterPop,
            transform: `translateY(${(1 - enterPop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Stage Container */}
        <div
          style={{
            position: 'absolute',
            left: 220,
            top: 205,
            width: boxW,
            height: boxH,
            borderRadius: 26,
            overflow: 'hidden',
            boxShadow: '0 30px 80px rgba(0, 0, 0, 0.52)',
            opacity: enterPop,
            transform: `scale(${0.95 + 0.05 * enterPop})`,
          }}
        >
          {/* Layer 1: Blueprint Wireframe */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: '#0F1A2E',
              border: '2px dashed rgba(56, 189, 248, 0.45)',
              borderRadius: 26,
              padding: '48px 56px',
              boxSizing: 'border-box',
              display: 'flex',
              justifyContent: 'space-between',
              gap: 48,
            }}
          >
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 24,
                  fontWeight: 800,
                  color: '#38BDF8',
                }}
              >
                {cfg.beforeLabel}
              </div>
              <div
                style={{
                  width: '85%',
                  height: 76,
                  border: '2px dashed rgba(56, 189, 248, 0.45)',
                  borderRadius: 12,
                  display: 'flex',
                  alignItems: 'center',
                  paddingLeft: 24,
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 24,
                  color: 'rgba(56,189,248,0.7)',
                }}
              >
                [ 标题线框占位 · 640×76 ]
              </div>
              <div
                style={{
                  width: '62%',
                  height: 110,
                  border: '2px dashed rgba(56, 189, 248, 0.45)',
                  borderRadius: 12,
                  display: 'flex',
                  alignItems: 'center',
                  paddingLeft: 24,
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 24,
                  color: 'rgba(56,189,248,0.7)',
                }}
              >
                [ 价格数字占位 ]
              </div>
              <div
                style={{
                  width: 340,
                  height: 76,
                  border: '2px dashed rgba(56, 189, 248, 0.5)',
                  borderRadius: 16,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 22,
                  color: 'rgba(56,189,248,0.75)',
                }}
              >
                [ CTA 按钮 ]
              </div>
            </div>

            <div
              style={{
                width: 520,
                height: '100%',
                border: '2px dashed rgba(56, 189, 248, 0.45)',
                borderRadius: 20,
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg width={520} height={500} style={{ position: 'absolute', inset: 0 }}>
                <line x1={0} y1={0} x2={520} y2={500} stroke="rgba(56,189,248,0.2)" strokeWidth={2} />
                <line x1={520} y1={0} x2={0} y2={500} stroke="rgba(56,189,248,0.2)" strokeWidth={2} />
              </svg>
              <span style={{ fontFamily: cfg.monoFontFamily, fontSize: 26, color: '#38BDF8' }}>
                520 × 500 视图框
              </span>
            </div>
          </div>

          {/* Layer 2: Live Finished UI clipped to scanX */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              clipPath: `inset(0 ${(boxW - scanX).toFixed(1)}px 0 0)`,
              background: 'linear-gradient(135deg, #FAF9F4 0%, #EDE9DF 100%)',
              padding: '48px 56px',
              boxSizing: 'border-box',
              display: 'flex',
              justifyContent: 'space-between',
              gap: 48,
            }}
          >
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div
                style={{
                  display: 'inline-block',
                  alignSelf: 'flex-start',
                  padding: '8px 20px',
                  borderRadius: 999,
                  background: '#15803D',
                  color: '#FFFFFF',
                  fontSize: 24,
                  fontWeight: 900,
                }}
              >
                {cfg.afterLabel}
              </div>
              <div style={{ fontSize: 64, fontWeight: 900, color: '#18181B', lineHeight: 1.1 }}>
                {cfg.heroHeadline}
              </div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 108,
                  fontWeight: 900,
                  lineHeight: 1,
                  color: '#D9481E',
                }}
              >
                {cfg.heroMetric}
              </div>
              <div
                style={{
                  width: 380,
                  height: 76,
                  borderRadius: 16,
                  background: '#18181B',
                  color: '#FACC15',
                  fontSize: 30,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 14px 32px rgba(24,24,27,0.24)',
                }}
              >
                {cfg.heroAction}
              </div>
            </div>

            <div
              style={{
                width: 520,
                height: '100%',
                borderRadius: 20,
                background: '#18181B',
                padding: 36,
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: '0 22px 50px rgba(24, 24, 27, 0.28)',
              }}
            >
              <div style={{ fontSize: 26, fontWeight: 800, color: '#94A3B8' }}>
                近 30 天自动成交趋势
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 18, height: 220 }}>
                {[38, 52, 65, 84, 100, 128, 165].map((h, i) => (
                  <div
                    key={`bar-${i}`}
                    style={{
                      flex: 1,
                      height: h * 1.25,
                      borderRadius: 8,
                      background:
                        i >= 5
                          ? 'linear-gradient(180deg, #FACC15 0%, #D9481E 100%)'
                          : '#334155',
                    }}
                  />
                ))}
              </div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 32,
                  fontWeight: 900,
                  color: '#34D399',
                }}
              >
                稳定交付率 99.8%
              </div>
            </div>
          </div>

          {/* Scan Beam */}
          {scanP > 0.01 && scanP < 0.99 && (
            <div
              style={{
                position: 'absolute',
                left: scanX - 3,
                top: 0,
                bottom: 0,
                width: 6,
                background: '#FACC15',
                boxShadow: '0 0 28px 8px rgba(250, 204, 21, 0.55)',
                zIndex: 20,
              }}
            />
          )}
        </div>

        {/* Bottom Metric Lift Callout */}
        <div
          style={{
            position: 'absolute',
            left: 220,
            right: 220,
            top: 842,
            height: 92,
            borderRadius: 18,
            background: 'rgba(16, 185, 129, 0.16)',
            border: '2px solid #34D399',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 38,
            fontWeight: 900,
            color: '#FACC15',
            opacity: badgePop,
            transform: `translateY(${(1 - badgePop) * 14}px)`,
          }}
        >
          {cfg.liftBadge}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
