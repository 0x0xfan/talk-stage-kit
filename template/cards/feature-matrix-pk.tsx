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

export type MatrixCellVal = {
  kind: 'yes' | 'no' | 'mid';
  text: string;
};

export type MatrixColumn = {
  name: string;
  sub: string;
  winner?: boolean;
  cells: MatrixCellVal[];
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_CRITERIA = [
  '启动资金门槛',
  '24h 自动履约',
  '单客复购率',
  '零囤货风险',
  '单人可承载',
];

const DEFAULT_COLUMNS: MatrixColumn[] = [
  {
    name: '纯人工搬砖',
    sub: '低门槛苦力',
    cells: [
      { kind: 'yes', text: '极低' },
      { kind: 'no', text: '全人工' },
      { kind: 'no', text: '< 8%' },
      { kind: 'yes', text: '无囤货' },
      { kind: 'no', text: '极易崩' },
    ],
  },
  {
    name: '重资产压货',
    sub: '传统铺货模式',
    cells: [
      { kind: 'no', text: '3 万+' },
      { kind: 'mid', text: '半自动' },
      { kind: 'mid', text: '18%' },
      { kind: 'no', text: '压库存' },
      { kind: 'no', text: '需客服' },
    ],
  },
  {
    name: 'API 自动中枢',
    sub: '轻量化标准品',
    winner: true,
    cells: [
      { kind: 'yes', text: '百元级' },
      { kind: 'yes', text: '3 秒达' },
      { kind: 'yes', text: '46%+' },
      { kind: 'yes', text: '零库存' },
      { kind: 'yes', text: '可多开' },
    ],
  },
  {
    name: '定制外包团',
    sub: '高客单非标',
    cells: [
      { kind: 'mid', text: '中偏高' },
      { kind: 'no', text: '难标准' },
      { kind: 'mid', text: '22%' },
      { kind: 'yes', text: '按单接' },
      { kind: 'no', text: '上限低' },
    ],
  },
];

export const CONFIG = {
  title: '四套冷启动方案硬指标横评',
  criteria: DEFAULT_CRITERIA,
  columns: DEFAULT_COLUMNS,
  winnerBadge: '综合首选',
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
  { name: 'num_tick', frame: 14, vol: 0.34, rate: 0.94 }, // 第 1 行指标横评亮灯
  { name: 'num_tick', frame: 24, vol: 0.34, rate: 0.98 }, // 第 2 行指标横评亮灯
  { name: 'num_tick', frame: 34, vol: 0.34, rate: 1.02 }, // 第 3 行指标横评亮灯
  { name: 'num_tick', frame: 44, vol: 0.34, rate: 1.05 }, // 第 4 行指标横评亮灯
  { name: 'num_tick', frame: 54, vol: 0.34, rate: 1.08 }, // 第 5 行指标横评亮灯
  { name: 'coin_cash', frame: 78, vol: 0.66 }, // 金色高亮整列锁定满贯王牌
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

export default function FeatureMatrixPk(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const criteria = cfg.criteria.slice(0, 5);
  const columns = cfg.columns.slice(0, 4);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const lockPhase = interpolate(frame, [72, 92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 13, stiffness: 190 },
  });

  const tableLeft = 110;
  const labelW = 360;
  const colW = 335;
  const headerTop = 216;
  const rowStart = 342;
  const rowH = 122;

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
            top: 76,
            left: 110,
            right: 110,
            fontSize: 58,
            fontWeight: 900,
            color: '#0F172A',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Winner column highlight frame */}
        {columns.map((col, ci) => {
          if (!col.winner) return null;
          const x = tableLeft + labelW + ci * colW;
          return (
            <div
              key={`win-bg-${ci}`}
              style={{
                position: 'absolute',
                left: x - 6,
                top: headerTop - 16,
                width: colW + 12,
                height: 126 + criteria.length * rowH + 22,
                borderRadius: 22,
                background: `rgba(255, 255, 255, ${0.4 + lockPhase * 0.56})`,
                border: `3px solid rgba(217, 72, 30, ${lockPhase})`,
                boxShadow: `0 22px 54px rgba(217, 72, 30, ${lockPhase * 0.18})`,
                transform: `scale(${1 + lockPhase * 0.014})`,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: -22,
                  left: '50%',
                  transform: `translateX(-50%) scale(${badgePop})`,
                  opacity: badgePop,
                  background: '#D9481E',
                  color: '#FFFFFF',
                  fontSize: 22,
                  fontWeight: 900,
                  padding: '6px 22px',
                  borderRadius: 999,
                  whiteSpace: 'nowrap',
                  boxShadow: '0 6px 18px rgba(217,72,30,0.35)',
                }}
              >
                {cfg.winnerBadge}
              </div>
            </div>
          );
        })}

        {/* Column headers */}
        {columns.map((col, ci) => {
          const x = tableLeft + labelW + ci * colW;
          const colPop = spring({
            frame: Math.max(0, frame - (8 + ci * 4)),
            fps,
            config: { damping: 16, stiffness: 165 },
          });
          const dim = col.winner ? 1 : 1 - lockPhase * 0.36;
          return (
            <div
              key={`col-h-${ci}`}
              style={{
                position: 'absolute',
                left: x,
                top: headerTop,
                width: colW,
                height: 108,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: colPop * dim,
                transform: `translateY(${(1 - colPop) * 16}px)`,
              }}
            >
              <div
                style={{
                  fontSize: 32,
                  fontWeight: 900,
                  color: col.winner ? '#D9481E' : '#0F172A',
                }}
              >
                {col.name}
              </div>
              <div
                style={{
                  fontSize: 21,
                  fontWeight: 600,
                  color: '#64748B',
                  marginTop: 4,
                }}
              >
                {col.sub}
              </div>
            </div>
          );
        })}

        {/* Rows & cells */}
        {criteria.map((crit, ri) => {
          const y = rowStart + ri * rowH;
          const rowPop = spring({
            frame: Math.max(0, frame - (12 + ri * 7)),
            fps,
            config: { damping: 16, stiffness: 160 },
          });

          return (
            <React.Fragment key={`row-${ri}`}>
              <div
                style={{
                  position: 'absolute',
                  left: tableLeft,
                  top: y,
                  width: labelW + columns.length * colW,
                  height: 1.5,
                  background: 'rgba(15,23,42,0.09)',
                  opacity: rowPop,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: tableLeft,
                  top: y,
                  width: labelW,
                  height: rowH,
                  display: 'flex',
                  alignItems: 'center',
                  fontSize: 28,
                  fontWeight: 800,
                  color: '#1E293B',
                  opacity: rowPop,
                  transform: `translateX(${(1 - rowPop) * -18}px)`,
                }}
              >
                {crit}
              </div>

              {columns.map((col, ci) => {
                const cell = col.cells[ri] || { kind: 'mid', text: '—' };
                const cellDelay = 16 + ri * 7 + ci * 3;
                const cellPop = spring({
                  frame: Math.max(0, frame - cellDelay),
                  fps,
                  config: { damping: 14, stiffness: 185 },
                });
                const dim = col.winner ? 1 : 1 - lockPhase * 0.42;
                const x = tableLeft + labelW + ci * colW;
                const isYes = cell.kind === 'yes';
                const isNo = cell.kind === 'no';
                const badgeBg = isYes
                  ? 'rgba(16, 185, 129, 0.14)'
                  : isNo
                    ? 'rgba(239, 68, 68, 0.11)'
                    : 'rgba(100, 116, 139, 0.12)';
                const badgeColor = isYes
                  ? '#047857'
                  : isNo
                    ? '#DC2626'
                    : '#475569';
                const icon = isYes ? '✓' : isNo ? '✕' : '•';

                return (
                  <div
                    key={`cell-${ri}-${ci}`}
                    style={{
                      position: 'absolute',
                      left: x,
                      top: y,
                      width: colW,
                      height: rowH,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: cellPop * dim,
                      transform: `scale(${0.82 + 0.18 * cellPop})`,
                    }}
                  >
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '10px 22px',
                        borderRadius: 999,
                        background: badgeBg,
                        color: badgeColor,
                        fontSize: 25,
                        fontWeight: 800,
                      }}
                    >
                      <span style={{ fontWeight: 900 }}>{icon}</span>
                      <span>{cell.text}</span>
                    </div>
                  </div>
                );
              })}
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
