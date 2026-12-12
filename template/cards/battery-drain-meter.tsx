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
  title: '同样做副业，为什么有人三天累崩，有人稳跑一整年？',
  leftTitle: '纯人工苦力模式',
  leftSub: '手工发卡密 + 反复回客服 + 对账',
  leftTargetPct: 12,
  leftFooter: '⚠ 每天耗尽 4 小时 · 极易半途放弃',
  rightTitle: '全自动履约模式',
  rightSub: '自动接单 + 毫秒发码 + 自动记账',
  rightTargetPct: 92,
  rightFooter: '✓ 日均只花 10 分钟 · 精力稳稳留存',
  rightBadge: '省下 80% 精力做选品',
  background: '#090D16',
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
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  alert_warn: {"dur":0.26,"f0":620,"f1":520,"wave":"triangle","toneVol":0.44,"toneDecay":12,"f2":310,"f2Vol":0.22,"f2Delay":0,"f2Decay":14,"pulseHz":11,"gain":0.74},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 22, vol: 0.36 }, // 双电池动态充放电数值跳动
  { name: 'alert_warn', frame: 52, vol: 0.66 }, // 人工模式电量跌至 12% 泛红告急
  { name: 'check_ok', frame: 72, vol: 0.64 }, // 自动化模式稳留 92% 满格绿电结论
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

export default function BatteryDrainMeter(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const cardPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  // Drain animation f20..70
  const drainProg = interpolate(frame, [20, 70], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 72),
    fps,
    config: { damping: 13, stiffness: 190 },
  });

  const leftPct = Math.round(100 - (100 - cfg.leftTargetPct) * drainProg);
  const rightPct = Math.round(100 - (100 - cfg.rightTargetPct) * drainProg);

  const leftLow = leftPct <= 25;
  const segments = 10;

  const renderBatteryCard = (isRight: boolean) => {
    const pct = isRight ? rightPct : leftPct;
    const filledCount = Math.max(1, Math.round((pct / 100) * segments));
    const accent = isRight ? '#10B981' : leftLow ? '#EF4444' : '#F59E0B';
    const title = isRight ? cfg.rightTitle : cfg.leftTitle;
    const sub = isRight ? cfg.rightSub : cfg.leftSub;
    const footer = isRight ? cfg.rightFooter : cfg.leftFooter;

    return (
      <div
        style={{
          position: 'relative',
          width: 780,
          height: 676,
          borderRadius: 28,
          background: isRight
            ? 'linear-gradient(155deg, rgba(16,185,129,0.16) 0%, #0F172A 78%)'
            : '#0F172A',
          border: `2.5px solid ${accent}${isRight ? 'EE' : '88'}`,
          boxShadow: isRight
            ? '0 24px 64px rgba(16, 185, 129, 0.2)'
            : '0 22px 54px rgba(0, 0, 0, 0.45)',
          padding: '44px 48px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          opacity: cardPop * (isRight ? 1 : 1 - badgePop * 0.14),
          transform: `translateY(${(1 - cardPop) * 20}px)`,
        }}
      >
        {isRight && (
          <div
            style={{
              position: 'absolute',
              top: -22,
              right: 38,
              padding: '8px 24px',
              borderRadius: 999,
              background: '#10B981',
              color: '#062018',
              fontSize: 22,
              fontWeight: 900,
              boxShadow: '0 8px 24px rgba(16,185,129,0.42)',
              opacity: badgePop,
              transform: `scale(${badgePop})`,
            }}
          >
            {cfg.rightBadge}
          </div>
        )}

        <div>
          <div style={{ fontSize: 38, fontWeight: 900, color: '#F8FAFC' }}>
            {title}
          </div>
          <div style={{ fontSize: 23, fontWeight: 600, color: '#94A3B8', marginTop: 10 }}>
            {sub}
          </div>
        </div>

        {/* Horizontal 10-segment battery */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              flex: 1,
              height: 158,
              borderRadius: 24,
              border: `4px solid ${accent}`,
              padding: 14,
              boxSizing: 'border-box',
              display: 'flex',
              gap: 10,
              background: 'rgba(15, 23, 42, 0.9)',
            }}
          >
            {Array.from({ length: segments }).map((_, si) => {
              const active = si < filledCount;
              return (
                <div
                  key={`seg-${si}`}
                  style={{
                    flex: 1,
                    height: '100%',
                    borderRadius: 9,
                    background: active ? accent : 'rgba(148, 163, 184, 0.12)',
                    boxShadow: active ? `0 0 14px ${accent}55` : 'none',
                  }}
                />
              );
            })}
          </div>
          {/* Positive terminal cap */}
          <div
            style={{
              width: 18,
              height: 64,
              borderTopRightRadius: 8,
              borderBottomRightRadius: 8,
              background: accent,
            }}
          />
        </div>

        {/* Percentage readout */}
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 24, fontWeight: 700, color: '#94A3B8' }}>
            月底剩余精力值
          </span>
          <span
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 92,
              fontWeight: 900,
              color: accent,
              lineHeight: 1,
            }}
          >
            {pct}%
          </span>
        </div>

        <div
          style={{
            padding: '18px 24px',
            borderRadius: 16,
            background: isRight
              ? 'rgba(16, 185, 129, 0.14)'
              : 'rgba(239, 68, 68, 0.12)',
            color: isRight ? '#6EE7B7' : '#FCA5A5',
            fontSize: 24,
            fontWeight: 900,
            textAlign: 'center',
          }}
        >
          {footer}
        </div>
      </div>
    );
  };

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
          background:
            'radial-gradient(ellipse 85% 75% at 50% 45%, #162238 0%, #090D16 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 52,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        <div
          style={{
            position: 'absolute',
            left: 140,
            right: 140,
            top: 236,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          {renderBatteryCard(false)}
          {renderBatteryCard(true)}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
