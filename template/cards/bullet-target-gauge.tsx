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

export type BulletItem = {
  label: string;
  sub: string;
  actual: number;
  target: number;
  max: number;
  display: string;
  delta: string;
  beat: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_ITEMS: BulletItem[] = [
  {
    label: '单笔综合毛利率',
    sub: '目标 35%',
    actual: 48,
    target: 35,
    max: 60,
    display: '48.0%',
    delta: '+13.0pp 超标',
    beat: true,
  },
  {
    label: '日均自动成交单',
    sub: '目标 40 单',
    actual: 62,
    target: 40,
    max: 80,
    display: '62 单',
    delta: '+55% 超标',
    beat: true,
  },
  {
    label: '30 天老客复购',
    sub: '目标 30%',
    actual: 44,
    target: 30,
    max: 60,
    display: '44.0%',
    delta: '+14.0pp 超标',
    beat: true,
  },
  {
    label: '售后退款率',
    sub: '红线 < 3.0%',
    actual: 1.4,
    target: 3.0,
    max: 6.0,
    display: '1.4%',
    delta: '远低于警戒线',
    beat: true,
  },
];

export const CONFIG = {
  title: '实测第 30 天：四项经营指标对比行业基准线',
  items: DEFAULT_ITEMS,
  background: '#F4F6FA',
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
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 22, vol: 0.44, rate: 0.95 }, // 第 1 项指标实绩条冲刺
  { name: 'num_tick', frame: 34, vol: 0.44 }, // 第 2 项指标实绩条冲刺
  { name: 'num_tick', frame: 46, vol: 0.44, rate: 1.05 }, // 第 3 项指标实绩条冲刺
  { name: 'num_tick', frame: 58, vol: 0.44, rate: 1.1 }, // 第 4 项指标实绩条冲刺
  { name: 'check_ok', frame: 68, vol: 0.64 }, // 四项指标全部冲破红色目标线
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

export default function BulletTargetGauge(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const items = (cfg.items.length >= 3 ? cfg.items : DEFAULT_ITEMS).slice(0, 4);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const barLeft = 510;
  const barW = 940;
  const rowStart = 250;
  const rowH = 182;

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
            'linear-gradient(rgba(15,23,42,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.04) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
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
            fontSize: 54,
            fontWeight: 900,
            color: '#0F172A',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Legend */}
        <div
          style={{
            position: 'absolute',
            top: 170,
            left: barLeft,
            display: 'flex',
            alignItems: 'center',
            gap: 36,
            fontSize: 21,
            fontWeight: 700,
            color: '#475569',
            opacity: titlePop,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 28, height: 14, borderRadius: 4, background: '#CBD5E1' }} />
            灰阶 = 行业区间（差/良/优）
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 6, height: 22, borderRadius: 2, background: '#EF4444' }} />
            红线 = 及格目标线
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 28, height: 14, borderRadius: 4, background: '#0F172A' }} />
            深条 = 实测表现
          </span>
        </div>

        {items.map((item, idx) => {
          const y = rowStart + idx * rowH;
          const rowPop = spring({
            frame: Math.max(0, frame - (8 + idx * 7)),
            fps,
            config: { damping: 16, stiffness: 160 },
          });
          const grow = interpolate(frame, [18 + idx * 12, 48 + idx * 12], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });
          const badgePop = spring({
            frame: Math.max(0, frame - (48 + idx * 10)),
            fps,
            config: { damping: 14, stiffness: 190 },
          });

          const actualPct = Math.min(1, (item.actual / item.max) * grow);
          const targetPct = Math.min(1, item.target / item.max);

          return (
            <div
              key={`bl-${idx}`}
              style={{
                position: 'absolute',
                left: 110,
                top: y,
                width: 1700,
                height: 152,
                borderRadius: 22,
                background: '#FFFFFF',
                border: '1.5px solid #DCE3EE',
                boxShadow: '0 8px 24px rgba(15,23,42,0.04)',
                opacity: rowPop,
                transform: `translateY(${(1 - rowPop) * 16}px)`,
              }}
            >
              {/* Left label */}
              <div
                style={{
                  position: 'absolute',
                  left: 34,
                  top: 0,
                  bottom: 0,
                  width: 340,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                }}
              >
                <div style={{ fontSize: 30, fontWeight: 900, color: '#0F172A' }}>
                  {item.label}
                </div>
                <div
                  style={{
                    fontSize: 21,
                    fontWeight: 700,
                    color: '#64748B',
                    marginTop: 6,
                  }}
                >
                  {item.sub}
                </div>
              </div>

              {/* Bullet gauge track */}
              <div
                style={{
                  position: 'absolute',
                  left: barLeft - 110,
                  top: 44,
                  width: barW,
                  height: 64,
                  borderRadius: 12,
                  overflow: 'hidden',
                  background: '#E2E8F0',
                }}
              >
                {/* Qualitative bands: poor / ok / good */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: '45%',
                    background: '#CBD5E1',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: '45%',
                    top: 0,
                    bottom: 0,
                    width: '30%',
                    background: '#DDE4EE',
                  }}
                />

                {/* Actual measure bar */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 17,
                    height: 30,
                    width: `${(actualPct * 100).toFixed(2)}%`,
                    borderRadius: 6,
                    background:
                      grow > 0.7 && item.beat
                        ? 'linear-gradient(90deg, #0F172A 0%, #059669 100%)'
                        : '#0F172A',
                  }}
                />

                {/* Target vertical marker */}
                <div
                  style={{
                    position: 'absolute',
                    left: `${(targetPct * 100).toFixed(2)}%`,
                    top: 4,
                    bottom: 4,
                    width: 6,
                    marginLeft: -3,
                    borderRadius: 3,
                    background: '#EF4444',
                    boxShadow: '0 0 8px rgba(239,68,68,0.45)',
                  }}
                />
              </div>

              {/* Right readout & delta */}
              <div
                style={{
                  position: 'absolute',
                  right: 36,
                  top: 0,
                  bottom: 0,
                  width: 310,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 40,
                    fontWeight: 900,
                    color: '#0F172A',
                  }}
                >
                  {item.display}
                </div>
                <div
                  style={{
                    marginTop: 6,
                    padding: '4px 14px',
                    borderRadius: 999,
                    background: 'rgba(16,185,129,0.14)',
                    color: '#047857',
                    fontSize: 20,
                    fontWeight: 900,
                    opacity: badgePop,
                    transform: `scale(${0.82 + 0.18 * badgePop})`,
                  }}
                >
                  {item.delta}
                </div>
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
