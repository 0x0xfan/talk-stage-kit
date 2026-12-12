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
const SYSTEM_SERIF =
  '"Noto Serif SC", "Songti SC", "SimSun", Georgia, serif';

export const CONFIG = {
  bookHeader: '商业运行底层笔记',
  leftChapter: '第 01 页 · 表层假象',
  leftTitle: '拼流量、打价格战，订单越多反而越累',
  leftBody: '单笔利润薄如纸，一遇退货或同行砸价，整月辛苦直接清零。',
  rightChapter: '第 02 页 · 破局关键',
  rightTitle: '卖「省事结果」，而不是卖低价本身',
  rightHighlight: '客户从来不是为了便宜下单，而是为了少踩坑、快拿到确定答案。',
  rightFoot: '边际成本越接近零，复利滚得越快',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  serifFamily: SYSTEM_SERIF,

  muted: false,
  sfxVolume: 0.62,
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
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 26, vol: 0.64 }, // 精装书右页沿书脊 3D 翻向左侧
  { name: 'pen_scribble', frame: 72, vol: 0.54 }, // 新对开页商业法则划出荧光重点条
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
}> = ({ volume = 0.62, overrides }) => {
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

export default function BookPageTurnReveal(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const bookEnter = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const turnP = interpolate(frame, [24, 68], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const hlP = interpolate(frame, [72, 98], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const angle = -turnP * 180;
  const pastMid = turnP > 0.5;
  const sheetOpacity = interpolate(turnP, [0.82, 1], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ background: '#1A130E', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 45%, #32241B 0%, #160F0B 100%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Hardcover Leather Shell */}
        <div
          style={{
            position: 'relative',
            width: 1540,
            height: 820,
            padding: 24,
            background: '#4A2511',
            borderRadius: 24,
            boxShadow: '0 40px 90px rgba(0, 0, 0, 0.72)',
            border: '3px solid #6D3B1F',
            display: 'flex',
            transform: `translateY(${(1 - bookEnter) * 60}px) scale(${0.92 + bookEnter * 0.08})`,
            opacity: bookEnter,
            boxSizing: 'border-box',
          }}
        >
          {/* Left Page */}
          <div
            style={{
              flex: 1,
              background: 'linear-gradient(90deg, #F5EFE2 86%, #E5DCCB 100%)',
              borderRadius: '12px 0 0 12px',
              padding: '64px 72px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              borderRight: '2px solid #C8BEA9',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  color: '#9A3412',
                  letterSpacing: '0.08em',
                  marginBottom: 24,
                }}
              >
                {cfg.leftChapter}
              </div>
              <div
                style={{
                  fontFamily: cfg.serifFamily,
                  fontSize: 44,
                  fontWeight: 900,
                  color: '#1C1917',
                  lineHeight: 1.35,
                  marginBottom: 32,
                }}
              >
                {cfg.leftTitle}
              </div>
              <div style={{ fontSize: 30, lineHeight: 1.7, color: '#57534E', fontWeight: 600 }}>
                {cfg.leftBody}
              </div>
            </div>

            <div
              style={{
                borderTop: '2px solid #D6CFC2',
                paddingTop: 22,
                fontSize: 22,
                fontWeight: 700,
                color: '#78716C',
              }}
            >
              {cfg.bookHeader} · 左页铺垫
            </div>
          </div>

          {/* Right Underlay Page (New Truth) */}
          <div
            style={{
              flex: 1,
              background: 'linear-gradient(90deg, #E8E0D0 0%, #FBF8F0 14%)',
              borderRadius: '0 12px 12px 0',
              padding: '64px 72px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              position: 'relative',
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-block',
                  padding: '6px 18px',
                  borderRadius: 6,
                  background: '#DC2626',
                  color: '#FFFFFF',
                  fontSize: 22,
                  fontWeight: 900,
                  marginBottom: 26,
                }}
              >
                {cfg.rightChapter}
              </div>
              <div
                style={{
                  fontFamily: cfg.serifFamily,
                  fontSize: 48,
                  fontWeight: 900,
                  color: '#0F172A',
                  lineHeight: 1.3,
                  marginBottom: 34,
                }}
              >
                {cfg.rightTitle}
              </div>

              <div style={{ position: 'relative', padding: '18px 22px', borderRadius: 10 }}>
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: `${hlP * 100}%`,
                    background: 'rgba(253, 224, 71, 0.72)',
                    borderRadius: 10,
                  }}
                />
                <div
                  style={{
                    position: 'relative',
                    fontSize: 32,
                    fontWeight: 800,
                    color: '#1E293B',
                    lineHeight: 1.55,
                  }}
                >
                  {cfg.rightHighlight}
                </div>
              </div>
            </div>

            <div
              style={{
                borderLeft: '6px solid #D97706',
                paddingLeft: 20,
                fontSize: 26,
                fontWeight: 800,
                color: '#92400E',
                opacity: hlP,
              }}
            >
              {cfg.rightFoot}
            </div>
          </div>

          {/* 3D Turning Leaf on Right Side */}
          {turnP < 0.99 && (
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: 24,
                width: 746,
                height: 772,
                transformOrigin: 'left center',
                transform: `perspective(2200px) rotateY(${angle}deg)`,
                background: pastMid
                  ? 'linear-gradient(90deg, #EFE8D8 0%, #E2D9C6 100%)'
                  : 'linear-gradient(90deg, #E5DCCB 0%, #F8F3E8 18%)',
                borderRadius: pastMid ? '12px 0 0 12px' : '0 12px 12px 0',
                boxShadow: pastMid
                  ? '14px 0 36px rgba(0,0,0,0.22)'
                  : '-14px 0 36px rgba(0,0,0,0.28)',
                opacity: sheetOpacity,
                padding: '64px 72px',
                boxSizing: 'border-box',
                pointerEvents: 'none',
                zIndex: 6,
              }}
            >
              {!pastMid && (
                <div
                  style={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#9A3412', marginBottom: 18 }}>
                    翻开下一页
                  </div>
                  <div
                    style={{
                      fontFamily: cfg.serifFamily,
                      fontSize: 52,
                      fontWeight: 900,
                      color: '#292524',
                    }}
                  >
                    揭晓核心规律 →
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
