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

export type PricingTier = {
  name: string;
  desc: string;
  price: string;
  origPrice?: string;
  unit: string;
  badge?: string;
  recommended?: boolean;
  features: string[];
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_TIERS: PricingTier[] = [
  {
    name: '单次体验档',
    desc: '用来衬托中档很划算',
    price: '¥39',
    unit: '/ 次',
    features: ['仅限单次基础履约', '无批量自动化额度', '无历史数据留存'],
  },
  {
    name: '高复利年卡档',
    desc: '80% 客户最终都会选这档',
    price: '¥168',
    origPrice: '¥299',
    unit: '/ 年',
    badge: '锚点主推 · 转化最高',
    recommended: true,
    features: ['全年 24h 自动发码', '专属异常兜底赔付', '送 3 套高转化模板'],
  },
  {
    name: '高价尊享档',
    desc: '拉高价格心理天花板',
    price: '¥880',
    unit: '/ 年',
    features: ['包含全部年卡权益', '1v1 定制化接口对接', '独立高并发专属通道'],
  },
];

export const CONFIG = {
  title: '为什么聪明商家都会设这三档报价？',
  tiers: DEFAULT_TIERS,
  background: '#F4F6FA',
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
  paper_rustle: {"dur":0.16,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1500,"noiseF1":3100,"noiseQ":0.9,"noiseVol":0.52,"noiseDecay":18,"gain":0.66},
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 11, vol: 0.4, rate: 0.96 }, // 第 1 档报价卡列阵展开
  { name: 'paper_rustle', frame: 19, vol: 0.4 }, // 第 2 档报价卡列阵展开
  { name: 'paper_rustle', frame: 27, vol: 0.4, rate: 1.05 }, // 第 3 档报价卡列阵展开
  { name: 'pen_scribble', frame: 56, vol: 0.54 }, // 红线划除高价锚点
  { name: 'check_ok', frame: 68, vol: 0.66 }, // 中间旗舰推荐档位光环打勾锁定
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

export default function PricingTierAnchor(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const tiers = (cfg.tiers.length >= 3 ? cfg.tiers : DEFAULT_TIERS).slice(0, 3);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const focusPhase = interpolate(frame, [46, 68], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 52),
    fps,
    config: { damping: 13, stiffness: 195 },
  });

  const strikeDraw = interpolate(frame, [56, 72], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const cardW = 500;
  const gap = 56;
  const startX = (1920 - (cardW * 3 + gap * 2)) / 2;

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
          background: '#F4F6FA',
          backgroundImage:
            'radial-gradient(rgba(15,23,42,0.06) 1.5px, transparent 1.5px)',
          backgroundSize: '36px 36px',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 74,
            left: 120,
            right: 120,
            textAlign: 'center',
            fontSize: 58,
            fontWeight: 900,
            color: '#0F172A',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {tiers.map((tier, idx) => {
          const isRec = Boolean(tier.recommended);
          const pop = spring({
            frame: Math.max(0, frame - (11 + idx * 8)),
            fps,
            config: { damping: 15, stiffness: 165 },
          });
          const dim = isRec ? 1 : 1 - focusPhase * 0.24;
          const lift = isRec ? focusPhase * -22 : 0;
          const sc = (0.9 + 0.1 * pop) * (isRec ? 1 + focusPhase * 0.045 : 1);
          const left = startX + idx * (cardW + gap);

          return (
            <div
              key={`tier-${idx}`}
              style={{
                position: 'absolute',
                left,
                top: 254,
                width: cardW,
                height: 706,
                borderRadius: 28,
                background: isRec
                  ? 'linear-gradient(165deg, #0F172A 0%, #1E293B 100%)'
                  : '#FFFFFF',
                border: isRec
                  ? `3px solid rgba(217, 72, 30, ${0.4 + focusPhase * 0.6})`
                  : '1.5px solid #DCE3EE',
                boxShadow: isRec
                  ? `0 28px 64px rgba(217, 72, 30, ${0.14 + focusPhase * 0.2})`
                  : '0 14px 36px rgba(15, 23, 42, 0.06)',
                padding: '44px 40px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: pop * dim,
                transform: `translateY(${(1 - pop) * 28 + lift}px) scale(${sc})`,
              }}
            >
              {isRec && tier.badge && (
                <div
                  style={{
                    position: 'absolute',
                    top: -22,
                    left: '50%',
                    transform: `translateX(-50%) scale(${badgePop})`,
                    opacity: badgePop,
                    background: '#D9481E',
                    color: '#FFFFFF',
                    fontSize: 21,
                    fontWeight: 900,
                    padding: '7px 24px',
                    borderRadius: 999,
                    whiteSpace: 'nowrap',
                    boxShadow: '0 8px 22px rgba(217,72,30,0.35)',
                  }}
                >
                  {tier.badge}
                </div>
              )}

              <div>
                <div
                  style={{
                    fontSize: 34,
                    fontWeight: 900,
                    color: isRec ? '#F8FAFC' : '#0F172A',
                  }}
                >
                  {tier.name}
                </div>
                <div
                  style={{
                    fontSize: 22,
                    fontWeight: 600,
                    color: isRec ? '#94A3B8' : '#64748B',
                    marginTop: 8,
                  }}
                >
                  {tier.desc}
                </div>

                <div
                  style={{
                    marginTop: 34,
                    paddingBottom: 28,
                    borderBottom: isRec
                      ? '1.5px solid rgba(148,163,184,0.22)'
                      : '1.5px solid #E2E8F0',
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: 14,
                  }}
                >
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: isRec ? 82 : 70,
                      fontWeight: 900,
                      color: isRec ? '#FBBF24' : '#0F172A',
                      lineHeight: 1,
                    }}
                  >
                    {tier.price}
                  </span>
                  <span
                    style={{
                      fontSize: 24,
                      fontWeight: 700,
                      color: isRec ? '#CBD5E1' : '#64748B',
                    }}
                  >
                    {tier.unit}
                  </span>

                  {tier.origPrice && (
                    <span
                      style={{
                        position: 'relative',
                        fontFamily: cfg.monoFontFamily,
                        fontSize: 30,
                        fontWeight: 800,
                        color: '#94A3B8',
                        marginLeft: 8,
                      }}
                    >
                      {tier.origPrice}
                      <span
                        style={{
                          position: 'absolute',
                          left: -4,
                          top: '50%',
                          height: 4,
                          width: `${strikeDraw * 108}%`,
                          background: '#EF4444',
                          transform: 'rotate(-8deg)',
                          borderRadius: 2,
                        }}
                      />
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
                {tier.features.map((feat, fi) => (
                  <div
                    key={`f-${fi}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      fontSize: 25,
                      fontWeight: 700,
                      color: isRec ? '#E2E8F0' : '#334155',
                    }}
                  >
                    <span
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: '50%',
                        background: isRec
                          ? 'rgba(52, 211, 153, 0.2)'
                          : 'rgba(15, 23, 42, 0.08)',
                        color: isRec ? '#34D399' : '#475569',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 18,
                        fontWeight: 900,
                        flexShrink: 0,
                      }}
                    >
                      ✓
                    </span>
                    <span>{feat}</span>
                  </div>
                ))}
              </div>

              <div
                style={{
                  height: 68,
                  borderRadius: 16,
                  background: isRec ? '#D9481E' : '#F1F5F9',
                  color: isRec ? '#FFFFFF' : '#475569',
                  fontSize: 24,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {isRec ? '主力收割成交档' : idx === 0 ? '低价引流垫脚石' : '高价锚定参照物'}
              </div>
            </div>
          );
        })}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
