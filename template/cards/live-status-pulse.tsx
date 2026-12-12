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
  durationInFrames: 114,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const GOOD_BARS = new Array(24).fill('ok');
const BAD_BARS = [
  'ok', 'ok', 'warn', 'fail', 'fail', 'ok', 'ok', 'warn',
  'fail', 'ok', 'ok', 'ok', 'fail', 'fail', 'warn', 'ok',
  'fail', 'ok', 'warn', 'fail', 'fail', 'ok', 'warn', 'fail',
];

export const CONFIG = {
  title: '稳定性决定复购：两种供货通道 24 小时心跳对比',
  goodTitle: '正规源头直连通道',
  goodTag: '0 漏单 · 秒级自动响应',
  goodRate: '99.98%',
  badTitle: '低价转手脆弱通道',
  badTag: '频繁超时掉单 · 售后爆炸',
  badRate: '61.50%',
  verdict: '贪便宜省下 2 块钱，一次大规模掉单就能赔光整周利润',
  background: '#090D16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.66,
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
  { name: 'num_tick', frame: 16, vol: 0.36 }, // 健康监控心跳竖条逐格巡检点亮
  { name: 'alert_warn', frame: 38, vol: 0.64 }, // 野路子通道频发红灯告警
  { name: 'check_ok', frame: 66, vol: 0.6 }, // 正常通道满绿稳态结论落定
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
}> = ({ volume = 0.66, overrides }) => {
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

export default function LiveStatusPulse(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const enterPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const sweepP = interpolate(frame, [14, 68], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const verdictPop = spring({
    frame: Math.max(0, frame - 66),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  const litBars = sweepP * 24;

  const renderPanel = (
    top: number,
    name: string,
    tag: string,
    rate: string,
    bars: string[],
    isGood: boolean,
  ) => (
    <div
      style={{
        position: 'absolute',
        left: 150,
        right: 150,
        top,
        height: 256,
        borderRadius: 24,
        background: isGood ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
        border: isGood
          ? '2px solid rgba(52, 211, 153, 0.48)'
          : '2px solid rgba(239, 68, 68, 0.42)',
        padding: '32px 44px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        opacity: enterPop,
        transform: `translateY(${(1 - enterPop) * 18}px)`,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <span
            style={{
              width: 18,
              height: 18,
              borderRadius: '50%',
              background: isGood ? '#10B981' : '#EF4444',
              boxShadow: isGood ? '0 0 16px #10B981' : '0 0 16px #EF4444',
            }}
          />
          <span style={{ fontSize: 36, fontWeight: 900, color: '#F8FAFC' }}>{name}</span>
          <span
            style={{
              padding: '5px 16px',
              borderRadius: 999,
              background: isGood ? 'rgba(16,185,129,0.18)' : 'rgba(239,68,68,0.18)',
              color: isGood ? '#34D399' : '#FCA5A5',
              fontSize: 22,
              fontWeight: 800,
            }}
          >
            {tag}
          </span>
        </div>

        <span
          style={{
            fontFamily: cfg.monoFontFamily,
            fontSize: 52,
            fontWeight: 900,
            color: isGood ? '#34D399' : '#F87171',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {rate}
        </span>
      </div>

      {/* 24 Heartbeat Uptime Bars */}
      <div style={{ display: 'flex', gap: 12, height: 92, alignItems: 'center' }}>
        {bars.map((st, idx) => {
          const active = litBars >= idx + 0.5;
          const barColor = !active
            ? 'rgba(148, 163, 184, 0.16)'
            : st === 'ok'
              ? '#10B981'
              : st === 'warn'
                ? '#F59E0B'
                : '#EF4444';
          const h = !active ? 44 : st === 'fail' ? 92 : st === 'warn' ? 68 : 88;
          return (
            <div
              key={`hb-${idx}`}
              style={{
                flex: 1,
                height: h,
                borderRadius: 8,
                background: barColor,
                boxShadow:
                  active && st === 'fail' ? '0 0 18px rgba(239,68,68,0.45)' : 'none',
              }}
            />
          );
        })}
      </div>
    </div>
  );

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
          background: 'radial-gradient(ellipse 85% 75% at 50% 45%, #162238 0%, #070A12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 80,
            left: 150,
            right: 150,
            fontSize: 54,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: enterPop,
            transform: `translateY(${(1 - enterPop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {renderPanel(205, cfg.goodTitle, cfg.goodTag, cfg.goodRate, GOOD_BARS, true)}
        {renderPanel(495, cfg.badTitle, cfg.badTag, cfg.badRate, BAD_BARS, false)}

        <div
          style={{
            position: 'absolute',
            left: 150,
            right: 150,
            top: 805,
            height: 98,
            borderRadius: 20,
            background: '#18181B',
            border: '2px solid #F59E0B',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 34,
            fontWeight: 900,
            color: '#FACC15',
            opacity: verdictPop,
            transform: `translateY(${(1 - verdictPop) * 16}px)`,
          }}
        >
          {cfg.verdict}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
