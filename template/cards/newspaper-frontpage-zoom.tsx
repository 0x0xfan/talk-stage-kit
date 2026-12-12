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
const SYSTEM_SERIF =
  '"Noto Serif SC", "Songti SC", "SimSun", Georgia, serif';

export const CONFIG = {
  paperName: '产业观察日报 · 头版深度',
  issueDate: '第 1084 期 · 特刊归档',
  headline: '公域投流见顶后：真正留住利润的只有深度复购',
  leadLine: '针对 320 家一线实体与线上服务团队的连续十二个月账本追踪显示：',
  highlightSentence: '老客复购三次以上的账号，单客净留存达到新客首单的 3.4 倍。',
  tailLine: '其余盲目追逐一次性低价爆款的店铺，正被越来越高的退货与客服人力成本吞噬现金流。',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  serifFamily: SYSTEM_SERIF,

  muted: false,
  sfxVolume: 0.64,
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
  { name: 'paper_rustle', frame: 18, vol: 0.52 }, // 复古三栏报纸头版推近铺开
  { name: 'pen_scribble', frame: 56, vol: 0.54 }, // 主稿段落扫出荧光黄高亮
  { name: 'pen_scribble', frame: 82, vol: 0.58, rate: 1.06 }, // 手绘红笔椭圆圈定头版核心证据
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
}> = ({ volume = 0.64, overrides }) => {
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

export default function NewspaperFrontpageZoom(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const enterP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const zoomP = interpolate(frame, [20, 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const hlP = interpolate(frame, [56, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const circleP = interpolate(frame, [80, 106], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const paperScale = interpolate(zoomP, [0, 1], [0.92, 1.15]);
  const paperRot = interpolate(zoomP, [0, 1], [-2.5, 0]);
  const paperY = interpolate(zoomP, [0, 1], [18, -36]);

  return (
    <AbsoluteFill style={{ background: '#171412', overflow: 'hidden' }}>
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
          background: 'radial-gradient(circle at 50% 45%, #2D2622 0%, #14110F 100%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: 1460,
            padding: '54px 72px 64px',
            background: '#F4EFE4',
            color: '#1C1917',
            borderRadius: 6,
            boxShadow: '0 36px 90px rgba(0, 0, 0, 0.68)',
            border: '2px solid #D6CFC2',
            transform: `translateY(${paperY + (1 - enterP) * 90}px) scale(${paperScale}) rotate(${paperRot}deg)`,
            opacity: enterP,
            position: 'relative',
          }}
        >
          {/* Newspaper masthead */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              borderBottom: '6px double #1C1917',
              paddingBottom: 16,
              marginBottom: 28,
            }}
          >
            <div style={{ fontSize: 28, fontWeight: 900, fontFamily: cfg.serifFamily }}>
              {cfg.paperName}
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#57534E' }}>
              {cfg.issueDate}
            </div>
          </div>

          {/* Big headline */}
          <div
            style={{
              fontFamily: cfg.serifFamily,
              fontSize: 54,
              fontWeight: 900,
              lineHeight: 1.24,
              color: '#111827',
              marginBottom: 34,
              letterSpacing: '-0.02em',
            }}
          >
            {cfg.headline}
          </div>

          {/* 3-column body with left-center focus block */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.9fr 0.9fr', gap: 46 }}>
            <div
              style={{
                borderRight: '2px solid #D6CFC2',
                paddingRight: 42,
                position: 'relative',
              }}
            >
              <p
                style={{
                  fontSize: 28,
                  lineHeight: 1.68,
                  color: '#44403C',
                  margin: '0 0 22px 0',
                  fontWeight: 600,
                }}
              >
                {cfg.leadLine}
              </p>

              {/* Highlighted key sentence */}
              <div
                style={{
                  position: 'relative',
                  padding: '18px 22px',
                  margin: '0 0 22px 0',
                  borderRadius: 6,
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: `${hlP * 100}%`,
                    background: 'rgba(250, 204, 21, 0.72)',
                    borderRadius: 6,
                  }}
                />
                <span
                  style={{
                    position: 'relative',
                    fontSize: 34,
                    fontWeight: 900,
                    lineHeight: 1.55,
                    color: '#111827',
                  }}
                >
                  {cfg.highlightSentence}
                </span>

                {/* Hand-drawn red oval around highlight */}
                <svg
                  width="860"
                  height="156"
                  viewBox="0 0 860 156"
                  style={{
                    position: 'absolute',
                    left: -18,
                    top: -12,
                    width: 'calc(100% + 36px)',
                    height: 'calc(100% + 24px)',
                    pointerEvents: 'none',
                  }}
                >
                  <path
                    d="M 28 78 C 28 16, 828 12, 832 76 C 836 142, 34 146, 26 82"
                    fill="none"
                    stroke="#DC2626"
                    strokeWidth={6}
                    strokeLinecap="round"
                    strokeDasharray={1850}
                    strokeDashoffset={(1 - circleP) * 1850}
                  />
                </svg>
              </div>

              <p
                style={{
                  fontSize: 26,
                  lineHeight: 1.65,
                  color: '#78716C',
                  margin: 0,
                }}
              >
                {cfg.tailLine}
              </p>
            </div>

            {/* Secondary side column texture */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18, opacity: 0.7 }}>
              <div style={{ fontSize: 24, fontWeight: 900, color: '#292524', borderBottom: '2px solid #292524', paddingBottom: 8 }}>
                旁证简讯 · 行业对照
              </div>
              {[92, 100, 84, 96, 78, 88].map((w, i) => (
                <div
                  key={i}
                  style={{
                    height: 18,
                    width: `${w}%`,
                    background: '#D6CFC2',
                    borderRadius: 3,
                  }}
                />
              ))}
              <div
                style={{
                  marginTop: 12,
                  padding: '20px 18px',
                  border: '2px solid #A8A29E',
                  borderRadius: 4,
                  fontSize: 24,
                  fontWeight: 800,
                  color: '#44403C',
                  lineHeight: 1.45,
                }}
              >
                数据口径：剔除刷单及售后退款后净成交额对比
              </div>
            </div>
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
