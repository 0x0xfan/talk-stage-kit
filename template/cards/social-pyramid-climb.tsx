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
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '同一条行业生态链，四层玩家挣着完全不同的钱',
  tiers: [
    { name: '第 4 层 · 规则制定', pct: '2%', desc: '掌握复购池与自动化系统', w: 390, color: '#F59E0B', top: true },
    { name: '第 3 层 · 流程复制者', pct: '8%', desc: '标准化交付，脱离单人耗时', w: 530, color: '#38BDF8' },
    { name: '第 2 层 · 勤奋接单者', pct: '20%', desc: '靠熬夜堆数量换微薄流水', w: 680, color: '#64748B' },
    { name: '第 1 层 · 跟风价格战', pct: '70%', desc: '低价内卷耗尽精力后出局', w: 860, color: '#334155' },
  ],
  calloutTitle: '跃迁唯一动作：脱离纯体力计件',
  calloutBody: '只要把“自己动手做”改成“系统自动跑 + 老客自动回头”，就能跨过底盘红海，直接进入前 10% 利润区。',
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
  calc_press: {"dur":0.055,"f0":760,"f1":240,"wave":"sine","toneVol":0.46,"toneDecay":52,"noiseF0":1500,"noiseF1":850,"noiseQ":1.4,"noiseVol":0.26,"noiseDecay":68,"gain":0.7},
  meter_rise: {"dur":0.26,"f0":280,"f1":920,"wave":"triangle","toneVol":0.34,"toneDecay":10,"noiseF0":700,"noiseF1":2100,"noiseQ":1.8,"noiseVol":0.22,"noiseDecay":13,"gain":0.64},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'calc_press', frame: 14, vol: 0.44 }, // 四层行业金字塔自底向上铺开
  { name: 'meter_rise', frame: 36, vol: 0.58 }, // 底层金色光点冲破三层封锁向上跃升
  { name: 'coin_cash', frame: 78, vol: 0.68 }, // 跃升塔尖点亮破局法则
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

export default function SocialPyramidClimb(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const climbP = interpolate(frame, [34, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const calloutP = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 16, stiffness: 165 },
  });

  const cx = 560;

  return (
    <AbsoluteFill style={{ background: '#0B1018', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 32% 45%, #1A2334 0%, #090D14 100%)',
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
            fontSize: 46,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Pyramid Layers bottom-up */}
        {cfg.tiers.map((tier, idx) => {
          const reverseIdx = 3 - idx;
          const p = spring({
            frame: Math.max(0, frame - (10 + reverseIdx * 6)),
            fps,
            config: { damping: 16, stiffness: 165 },
          });
          const y = 214 + idx * 188;
          const isTop = Boolean(tier.top);
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: cx - tier.w / 2,
                top: y,
                width: tier.w,
                height: 158,
                borderRadius: 20,
                background: isTop
                  ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.32) 0%, rgba(217, 119, 6, 0.2) 100%)'
                  : 'rgba(30, 41, 59, 0.85)',
                border: isTop ? '3px solid #FBBF24' : `2px solid ${tier.color}`,
                boxShadow: isTop
                  ? '0 18px 46px rgba(245, 158, 11, 0.35)'
                  : '0 12px 28px rgba(0,0,0,0.35)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 24px',
                boxSizing: 'border-box',
                opacity: p,
                transform: `translateY(${(1 - p) * 28}px)`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 28,
                    fontWeight: 900,
                    color: tier.color,
                  }}
                >
                  {tier.pct}
                </span>
                <span style={{ fontSize: 28, fontWeight: 900, color: '#F8FAFC' }}>
                  {tier.name}
                </span>
              </div>
              <div style={{ fontSize: 21, fontWeight: 700, color: '#CBD5E1', textAlign: 'center' }}>
                {tier.desc}
              </div>
            </div>
          );
        })}

        {/* Climbing leap arc & golden dots */}
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <path
            d="M 1010 855 C 1150 670, 1080 410, 745 292"
            fill="none"
            stroke="#FBBF24"
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray={920}
            strokeDashoffset={(1 - climbP) * 920}
          />
          <polygon
            points="742,276 765,302 732,312"
            fill="#FBBF24"
            opacity={climbP > 0.85 ? 1 : 0}
          />
          {[0, 0.14, 0.28].map((lag, di) => {
            const t = Math.max(0, Math.min(1, climbP - lag));
            const px =
              (1 - t) * (1 - t) * (1 - t) * 1010 +
              3 * (1 - t) * (1 - t) * t * 1150 +
              3 * (1 - t) * t * t * 1080 +
              t * t * t * 745;
            const py =
              (1 - t) * (1 - t) * (1 - t) * 855 +
              3 * (1 - t) * (1 - t) * t * 670 +
              3 * (1 - t) * t * t * 410 +
              t * t * t * 292;
            return (
              <circle
                key={di}
                cx={px}
                cy={py}
                r={14 - di * 2}
                fill="#FDE047"
                opacity={climbP > 0.05 ? 1 - di * 0.2 : 0}
              />
            );
          })}
        </svg>

        {/* Right Callout Card */}
        <div
          style={{
            position: 'absolute',
            left: 1120,
            top: 290,
            right: 110,
            padding: '44px 42px',
            borderRadius: 26,
            background: 'linear-gradient(155deg, rgba(245, 158, 11, 0.14) 0%, rgba(15, 23, 42, 0.92) 100%)',
            border: '2.5px solid rgba(251, 191, 36, 0.55)',
            boxShadow: '0 26px 60px rgba(0,0,0,0.48)',
            opacity: calloutP,
            transform: `translateX(${(1 - calloutP) * 34}px)`,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '8px 20px',
              borderRadius: 999,
              background: '#F59E0B',
              color: '#111827',
              fontSize: 22,
              fontWeight: 900,
              marginBottom: 24,
            }}
          >
            破局跃迁点 · BREAKOUT
          </div>
          <div style={{ fontSize: 42, fontWeight: 900, color: '#FEFCE8', lineHeight: 1.3, marginBottom: 22 }}>
            {cfg.calloutTitle}
          </div>
          <div style={{ fontSize: 28, fontWeight: 600, color: '#CBD5E1', lineHeight: 1.65 }}>
            {cfg.calloutBody}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
