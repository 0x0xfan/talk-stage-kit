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
  durationInFrames: 132,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const MONTHS = ['01 月', '03 月', '05 月', '07 月', '09 月', '12 月'];
const DAYS = ['04', '11', '19', '08', '23', '18'];
const SUBS = ['起步试水', '打磨模型', '验证复购', '放大投放', '结构优化', '利润跨线爆发'];

export const CONFIG = {
  yearText: '实操跟踪日历 · 全年周期',
  badge: '拐点日期锁定',
  verdictTitle: '熬过前 9 个月平缓期\n第 12 个月复利才开始爆发',
  verdictPoints: [
    '前 3 个月：持续积累真实老客档案与标签',
    '第 6 个月：老带新占比首次突破 35%',
    '第 12 个月：净现金流达成单月翻倍收官',
  ],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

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
  paper_rustle: {"dur":0.16,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1500,"noiseF1":3100,"noiseQ":0.9,"noiseVol":0.52,"noiseDecay":18,"gain":0.66},
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 18, vol: 0.5, rate: 1.14 }, // 金属活页台历高速翻页 #1
  { name: 'paper_rustle', frame: 28, vol: 0.5, rate: 1.1 }, // 金属活页台历高速翻页 #2
  { name: 'paper_rustle', frame: 38, vol: 0.5, rate: 1.05 }, // 金属活页台历高速翻页 #3
  { name: 'paper_rustle', frame: 49, vol: 0.5 }, // 金属活页台历高速翻页 #4
  { name: 'paper_rustle', frame: 61, vol: 0.5, rate: 0.96 }, // 金属活页台历高速翻页 #5
  { name: 'paper_rustle', frame: 73, vol: 0.5, rate: 0.92 }, // 金属活页台历高速翻页 #6
  { name: 'pen_scribble', frame: 82, vol: 0.58 }, // 红笔圈定关键复利拐点日期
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

export default function DeskCalendarFlip(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const calEnter = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  // Flip progress across 5 page turns from frame 16 to 76
  const flipTotal = interpolate(frame, [16, 78], [0, 5], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const stepIdx = Math.min(5, Math.floor(flipTotal));
  const localFrac = flipTotal - Math.floor(flipTotal);
  const activeMonth = MONTHS[stepIdx];
  const activeDay = DAYS[stepIdx];
  const activeSub = SUBS[stepIdx];
  const isFinal = flipTotal >= 4.98;

  const circleP = interpolate(frame, [80, 100], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const rightP = spring({
    frame: Math.max(0, frame - 76),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const flippingAngle = flipTotal < 4.98 ? -localFrac * 86 : 0;
  const flippingOpacity = flipTotal < 4.98 ? 1 - localFrac * 0.85 : 0;

  return (
    <AbsoluteFill style={{ background: '#261C15', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 35% 45%, #3E2D22 0%, #1E1510 100%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 84,
          padding: '0 130px',
          boxSizing: 'border-box',
        }}
      >
        {/* Left: Desk Calendar */}
        <div
          style={{
            position: 'relative',
            width: 680,
            height: 700,
            transform: `translateY(${(1 - calEnter) * 70}px) scale(${0.92 + calEnter * 0.08})`,
            opacity: calEnter,
          }}
        >
          {/* Calendar stand shadow */}
          <div
            style={{
              position: 'absolute',
              left: 30,
              right: 30,
              bottom: -24,
              height: 44,
              background: 'rgba(0,0,0,0.48)',
              borderRadius: '50%',
              filter: 'blur(10px)',
            }}
          />

          {/* Main calendar body */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              background: '#FDFCF8',
              borderRadius: 24,
              border: '3px solid #E5DEC9',
              boxShadow: '0 28px 60px rgba(0,0,0,0.52)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Top spiral binding strip */}
            <div
              style={{
                height: 176,
                background: isFinal ? '#B91C1C' : '#1E293B',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                alignItems: 'center',
                paddingBottom: 18,
                position: 'relative',
              }}
            >
              {/* Wire rings */}
              <div
                style={{
                  position: 'absolute',
                  top: -12,
                  left: 72,
                  right: 72,
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                {[0, 1, 2, 3, 4, 5, 6].map((r) => (
                  <div
                    key={r}
                    style={{
                      width: 24,
                      height: 54,
                      borderRadius: 12,
                      border: '6px solid #CBD5E1',
                      background: '#334155',
                    }}
                  />
                ))}
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'rgba(255,255,255,0.8)', marginBottom: 4 }}>
                {cfg.yearText}
              </div>
              <div style={{ fontSize: 44, fontWeight: 900, color: '#FFFFFF', letterSpacing: '0.06em' }}>
                {activeMonth}
              </div>
            </div>

            {/* Day number area */}
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                backgroundImage:
                  'linear-gradient(#F1EFE9 1px, transparent 1px), linear-gradient(90deg, #F1EFE9 1px, transparent 1px)',
                backgroundSize: '68px 68px',
              }}
            >
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 220,
                  fontWeight: 900,
                  color: isFinal ? '#111827' : '#334155',
                  lineHeight: 1,
                  letterSpacing: '-0.04em',
                }}
              >
                {activeDay}
              </div>
              <div
                style={{
                  marginTop: 22,
                  padding: '10px 28px',
                  borderRadius: 999,
                  background: isFinal ? '#FEE2E2' : '#F1F5F9',
                  color: isFinal ? '#B91C1C' : '#475569',
                  fontSize: 28,
                  fontWeight: 800,
                }}
              >
                {activeSub}
              </div>

              {/* Hand-drawn red ring when final settles */}
              {isFinal && (
                <svg
                  width="360"
                  height="320"
                  viewBox="0 0 360 320"
                  style={{ position: 'absolute', top: 68, pointerEvents: 'none' }}
                >
                  <path
                    d="M 180 28 C 296 28, 336 100, 332 162 C 328 242, 272 292, 174 290 C 66 288, 26 226, 30 156 C 34 84, 96 34, 198 32"
                    fill="none"
                    stroke="#DC2626"
                    strokeWidth={9}
                    strokeLinecap="round"
                    strokeDasharray={1100}
                    strokeDashoffset={(1 - circleP) * 1100}
                  />
                </svg>
              )}

              {/* Animated lifting page overlay during fast flip */}
              {flipTotal < 4.98 && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'rgba(255,255,255,0.88)',
                    borderTop: '2px solid #CBD5E1',
                    transformOrigin: 'top center',
                    transform: `perspective(1200px) rotateX(${flippingAngle}deg)`,
                    opacity: flippingOpacity,
                  }}
                />
              )}
            </div>
          </div>
        </div>

        {/* Right: Verdict panel */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 28,
            opacity: rightP,
            transform: `translateX(${(1 - rightP) * 36}px)`,
          }}
        >
          <div
            style={{
              alignSelf: 'flex-start',
              padding: '8px 22px',
              borderRadius: 999,
              background: 'rgba(239, 68, 68, 0.22)',
              border: '2px solid #EF4444',
              color: '#FCA5A5',
              fontSize: 24,
              fontWeight: 900,
            }}
          >
            {cfg.badge}
          </div>

          <div
            style={{
              fontSize: 54,
              fontWeight: 900,
              color: '#FAF6F0',
              lineHeight: 1.28,
              whiteSpace: 'pre-line',
            }}
          >
            {cfg.verdictTitle}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 10 }}>
            {cfg.verdictPoints.map((pt, i) => {
              const p = spring({
                frame: Math.max(0, frame - (86 + i * 9)),
                fps,
                config: { damping: 18, stiffness: 165 },
              });
              return (
                <div
                  key={i}
                  style={{
                    padding: '22px 26px',
                    borderRadius: 14,
                    background: i === 2 ? 'rgba(220, 38, 38, 0.18)' : 'rgba(255,255,255,0.06)',
                    border: i === 2 ? '2px solid #EF4444' : '1px solid rgba(255,255,255,0.14)',
                    fontSize: 28,
                    fontWeight: 700,
                    color: i === 2 ? '#FEF2F2' : '#E7E5E4',
                    opacity: p,
                    transform: `translateY(${(1 - p) * 16}px)`,
                  }}
                >
                  {pt}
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
