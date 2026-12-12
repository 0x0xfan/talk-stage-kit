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

export type StackedSeg = {
  label: string;
  pct: number;
  color: string;
  isProfit?: boolean;
};

export type StackedCol = {
  name: string;
  sub: string;
  hero?: boolean;
  segments: StackedSeg[];
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_COLS: StackedCol[] = [
  {
    name: '传统线下门店',
    sub: '房租人工重压',
    segments: [
      { label: '房租与水电', pct: 34, color: '#64748B' },
      { label: '员工与耗材', pct: 32, color: '#94A3B8' },
      { label: '货源采购成本', pct: 22, color: '#FB7185' },
      { label: '纯利润', pct: 12, color: '#10B981', isProfit: true },
    ],
  },
  {
    name: '常规铺货电商',
    sub: '投流退货内卷',
    segments: [
      { label: '投流获客费', pct: 38, color: '#F59E0B' },
      { label: '退货与客服', pct: 18, color: '#94A3B8' },
      { label: '货源采购成本', pct: 24, color: '#FB7185' },
      { label: '纯利润', pct: 20, color: '#10B981', isProfit: true },
    ],
  },
  {
    name: '轻量自动化标品',
    sub: '零房租零人工',
    hero: true,
    segments: [
      { label: '平台技术费', pct: 12, color: '#64748B' },
      { label: 'API 直采成本', pct: 34, color: '#38BDF8' },
      { label: '纯利润落袋', pct: 54, color: '#10B981', isProfit: true },
    ],
  },
];

export const CONFIG = {
  title: '同样卖 100 块，三种模式真正装进口袋剩多少？',
  columns: DEFAULT_COLS,
  verdictBadge: '净利空间拉出 4.5×',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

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
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 16, vol: 0.42, rate: 0.92 }, // 传统实体店成本堆叠柱生长
  { name: 'num_tick', frame: 28, vol: 0.44 }, // 常规铺货成本堆叠柱生长
  { name: 'num_tick', frame: 40, vol: 0.48, rate: 1.08 }, // 轻量自动化堆叠柱生长
  { name: 'coin_cash', frame: 72, vol: 0.66 }, // 顶部纯利色块高光封顶对比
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

export default function StackedBarCostSplit(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const cols = (cfg.columns.length >= 3 ? cfg.columns : DEFAULT_COLS).slice(0, 3);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const lockPhase = interpolate(frame, [66, 86], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 72),
    fps,
    config: { damping: 13, stiffness: 190 },
  });

  const barBottom = 860;
  const barMaxH = 610;
  const barW = 310;
  const colCenters = [390, 910, 1430];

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
          background: '#EEF2F7',
          backgroundImage:
            'linear-gradient(rgba(15,23,42,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.045) 1px, transparent 1px)',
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
            right: 480,
            fontSize: 52,
            fontWeight: 900,
            color: '#0F172A',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Verdict badge */}
        <div
          style={{
            position: 'absolute',
            top: 82,
            right: 110,
            padding: '12px 26px',
            borderRadius: 999,
            background: '#059669',
            color: '#FFFFFF',
            fontSize: 24,
            fontWeight: 900,
            boxShadow: '0 8px 24px rgba(5,150,105,0.32)',
            opacity: badgePop,
            transform: `scale(${badgePop})`,
          }}
        >
          {cfg.verdictBadge}
        </div>

        {/* Baseline */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            right: 160,
            top: barBottom,
            height: 3,
            background: '#94A3B8',
          }}
        />

        {/* 100% reference line */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            right: 160,
            top: barBottom - barMaxH,
            height: 1.5,
            borderTop: '2px dashed rgba(100,116,139,0.35)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: barBottom - barMaxH - 16,
            fontFamily: cfg.monoFontFamily,
            fontSize: 22,
            fontWeight: 800,
            color: '#64748B',
          }}
        >
          100%
        </div>

        {cols.map((col, ci) => {
          const cx = colCenters[ci];
          const isHero = Boolean(col.hero);
          const dim = isHero ? 1 : 1 - lockPhase * 0.25;
          const colGrow = interpolate(frame, [14 + ci * 12, 54 + ci * 12], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });

          let accY = 0;
          return (
            <React.Fragment key={`sb-${ci}`}>
              {/* Column segments stacked bottom to top */}
              {col.segments.map((seg, si) => {
                const segH = (seg.pct / 100) * barMaxH * colGrow;
                const bottomOffset = accY;
                accY += segH;
                const isLast = si === col.segments.length - 1;
                const isProfit = Boolean(seg.isProfit);

                return (
                  <div
                    key={`seg-${ci}-${si}`}
                    style={{
                      position: 'absolute',
                      left: cx - barW / 2,
                      top: barBottom - accY,
                      width: barW,
                      height: Math.max(0, segH - 3),
                      borderTopLeftRadius: isLast ? 18 : 6,
                      borderTopRightRadius: isLast ? 18 : 6,
                      borderBottomLeftRadius: si === 0 ? 12 : 6,
                      borderBottomRightRadius: si === 0 ? 12 : 6,
                      background: isProfit
                        ? isHero
                          ? 'linear-gradient(180deg, #10B981 0%, #047857 100%)'
                          : '#10B981'
                        : seg.color,
                      border:
                        isHero && isProfit && lockPhase > 0.1
                          ? `3.5px solid rgba(250, 204, 21, ${lockPhase})`
                          : 'none',
                      boxShadow:
                        isHero && isProfit
                          ? `0 12px 32px rgba(5,150,105,${0.25 * lockPhase})`
                          : 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0 14px',
                      boxSizing: 'border-box',
                      opacity: (colGrow > 0.05 ? 1 : 0) * dim,
                      overflow: 'hidden',
                    }}
                  >
                    {segH > 46 && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          width: '100%',
                          color: '#FFFFFF',
                          fontSize: isProfit && isHero ? 26 : 21,
                          fontWeight: 900,
                        }}
                      >
                        <span>{seg.label}</span>
                        <span style={{ fontFamily: cfg.monoFontFamily }}>
                          {seg.pct}%
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Column footer label */}
              <div
                style={{
                  position: 'absolute',
                  left: cx - 210,
                  top: barBottom + 24,
                  width: 420,
                  textAlign: 'center',
                  opacity: dim,
                }}
              >
                <div
                  style={{
                    fontSize: 32,
                    fontWeight: 900,
                    color: isHero ? '#047857' : '#0F172A',
                  }}
                >
                  {col.name}
                </div>
                <div
                  style={{
                    fontSize: 22,
                    fontWeight: 700,
                    color: '#64748B',
                    marginTop: 6,
                  }}
                >
                  {col.sub}
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
