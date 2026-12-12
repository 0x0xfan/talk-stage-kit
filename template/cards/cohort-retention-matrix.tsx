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
  title: '一锤子买卖 vs 高频复购，5 个月后差距有多大？',
  months: ['第 1 月', '第 2 月', '第 3 月', '第 4 月', '第 5 月'],
  badName: '一次性低复购品',
  badNote: '客走茶凉 · 靠不停投流续命',
  badRows: [
    [100, 14, 7, 5, 4],
    [100, 12, 6, 4],
    [100, 15, 8],
  ],
  goodName: '高频刚需复购品',
  goodNote: '越卖越省 · 老客自动续费',
  goodRows: [
    [100, 74, 68, 64, 61],
    [100, 76, 70, 66],
    [100, 78, 72],
  ],
  verdictBadge: '第 5 月留存差距 15.2×',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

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
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 12, vol: 0.34, rate: 0.94 }, // 第 1 月同期群留存热力对比
  { name: 'num_tick', frame: 23, vol: 0.34, rate: 0.98 }, // 第 2 月同期群留存热力对比
  { name: 'num_tick', frame: 34, vol: 0.34, rate: 1.02 }, // 第 3 月同期群留存热力对比
  { name: 'num_tick', frame: 45, vol: 0.34, rate: 1.06 }, // 第 4 月同期群留存热力对比
  { name: 'check_ok', frame: 70, vol: 0.6 }, // 高频复购 15 倍差对比徽章亮起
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

export default function CohortRetentionMatrix(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const lockPhase = interpolate(frame, [62, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 70),
    fps,
    config: { damping: 13, stiffness: 185 },
  });

  const leftColX = 580;
  const cellW = 228;
  const cellH = 82;
  const gap = 14;

  const cohorts = ['1 月新客', '2 月新客', '3 月新客'];

  const renderBlock = (
    name: string,
    note: string,
    rows: number[][],
    topY: number,
    isGood: boolean,
  ) => {
    return (
      <div
        style={{
          position: 'absolute',
          left: 110,
          top: topY,
          width: 1700,
          height: 332,
          borderRadius: 24,
          background: '#FFFFFF',
          border: isGood
            ? `2.5px solid rgba(5, 150, 105, ${0.25 + lockPhase * 0.75})`
            : '1.5px solid #DCE3EE',
          boxShadow: isGood
            ? `0 18px 44px rgba(5, 150, 105, ${0.06 + lockPhase * 0.14})`
            : '0 10px 28px rgba(15, 23, 42, 0.05)',
          padding: '28px 34px',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span
              style={{
                padding: '6px 16px',
                borderRadius: 999,
                background: isGood ? 'rgba(16,185,129,0.14)' : 'rgba(239,68,68,0.1)',
                color: isGood ? '#047857' : '#DC2626',
                fontSize: 22,
                fontWeight: 900,
              }}
            >
              {isGood ? '高留存复利' : '低留存衰减'}
            </span>
            <span style={{ fontSize: 32, fontWeight: 900, color: '#0F172A' }}>
              {name}
            </span>
            <span style={{ fontSize: 22, fontWeight: 600, color: '#64748B' }}>
              {note}
            </span>
          </div>
        </div>

        {/* Rows */}
        {rows.map((row, ri) => (
          <React.Fragment key={`cr-${ri}`}>
            <div
              style={{
                position: 'absolute',
                left: 36,
                top: 94 + ri * (cellH + 10),
                height: cellH,
                display: 'flex',
                alignItems: 'center',
                fontSize: 22,
                fontWeight: 800,
                color: '#475569',
              }}
            >
              {cohorts[ri]}
            </div>

            {row.map((val, ci) => {
              const delay = 12 + ri * 5 + ci * 6 + (isGood ? 8 : 0);
              const pop = spring({
                frame: Math.max(0, frame - delay),
                fps,
                config: { damping: 15, stiffness: 185 },
              });
              const x = leftColX - 110 + ci * (cellW + gap);
              const y = 94 + ri * (cellH + 10);

              let bg = '#F1F5F9';
              let fg = '#475569';
              if (ci === 0) {
                bg = '#1E293B';
                fg = '#FFFFFF';
              } else if (isGood) {
                const alpha = 0.16 + (val / 100) * 0.78;
                bg = `rgba(5, 150, 105, ${alpha.toFixed(2)})`;
                fg = val >= 55 ? '#FFFFFF' : '#065F46';
              } else {
                const alpha = 0.08 + (val / 100) * 0.65;
                bg = `rgba(220, 38, 38, ${alpha.toFixed(2)})`;
                fg = val >= 30 ? '#FFFFFF' : '#991B1B';
              }

              const isM5 = ci === 4;

              return (
                <div
                  key={`cell-${ri}-${ci}`}
                  style={{
                    position: 'absolute',
                    left: x,
                    top: y,
                    width: cellW,
                    height: cellH,
                    borderRadius: 12,
                    background: bg,
                    border:
                      isM5 && lockPhase > 0.2
                        ? isGood
                          ? '3px solid #FACC15'
                          : '3px solid #EF4444'
                        : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: cfg.monoFontFamily,
                    fontSize: isM5 ? 32 : 28,
                    fontWeight: 900,
                    color: fg,
                    opacity: pop,
                    transform: `scale(${0.8 + 0.2 * pop})`,
                  }}
                >
                  {val}%
                </div>
              );
            })}
          </React.Fragment>
        ))}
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
            top: 66,
            left: 110,
            right: 540,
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
            top: 74,
            right: 110,
            padding: '12px 26px',
            borderRadius: 999,
            background: '#059669',
            color: '#FFFFFF',
            fontSize: 24,
            fontWeight: 900,
            boxShadow: '0 8px 22px rgba(5,150,105,0.32)',
            opacity: badgePop,
            transform: `scale(${badgePop})`,
          }}
        >
          {cfg.verdictBadge}
        </div>

        {/* Column headers */}
        {cfg.months.map((m, mi) => (
          <div
            key={`mh-${mi}`}
            style={{
              position: 'absolute',
              left: leftColX + mi * (cellW + gap),
              top: 174,
              width: cellW,
              textAlign: 'center',
              fontSize: 22,
              fontWeight: 900,
              color: mi === 4 ? '#059669' : '#64748B',
            }}
          >
            {m}
          </div>
        ))}

        {renderBlock(cfg.badName, cfg.badNote, cfg.badRows, 224, false)}
        {renderBlock(cfg.goodName, cfg.goodNote, cfg.goodRows, 600, true)}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
