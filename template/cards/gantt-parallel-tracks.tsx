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

export type GanttTrack = {
  label: string;
  barText: string;
  startCol: number; // 0..4
  spanCols: number; // e.g. 1.5
  color: string;
  note: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_TRACKS: GanttTrack[] = [
  {
    label: '01 选品与测算',
    barText: '跑通单品利润模型',
    startCol: 0,
    spanCols: 1.4,
    color: '#38BDF8',
    note: '锁 2~3 个高频刚需标品',
  },
  {
    label: '02 接口与自动化',
    barText: '配置毫秒自动回调',
    startCol: 0.6,
    spanCols: 1.9,
    color: '#34D399',
    note: '实测 24h 无人值守交付',
  },
  {
    label: '03 首轮实操内容',
    barText: '日更实证拆解与挂车',
    startCol: 1.3,
    spanCols: 2.2,
    color: '#FBBF24',
    note: '用真后台录屏吃自然流量',
  },
  {
    label: '04 复购与矩阵复制',
    barText: '老客续费 + 多店放大',
    startCol: 2.2,
    spanCols: 1.8,
    color: '#F472B6',
    note: '跑通复利飞轮放量',
  },
];

export const CONFIG = {
  title: '30 天冷启动不是排队干，而是四条线并行跑',
  weeks: ['第 1 周', '第 2 周', '第 3 周', '第 4 周'],
  tracks: DEFAULT_TRACKS,
  milestoneLabel: '四线交汇 · 放量临界点',
  background: '#0B1120',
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
  scan_laser: {"dur":0.28,"f0":540,"f1":1280,"wave":"sine","toneVol":0.28,"toneDecay":8,"noiseF0":520,"noiseF1":2600,"noiseQ":3.2,"noiseVol":0.42,"noiseDecay":9,"gain":0.66},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 16, vol: 0.34, rate: 0.94 }, // 第 1 条并行轨道进度生长
  { name: 'num_tick', frame: 26, vol: 0.34, rate: 0.98 }, // 第 2 条并行轨道进度生长
  { name: 'num_tick', frame: 36, vol: 0.34, rate: 1.03 }, // 第 3 条并行轨道进度生长
  { name: 'num_tick', frame: 46, vol: 0.34, rate: 1.08 }, // 第 4 条并行轨道进度生长
  { name: 'scan_laser', frame: 60, vol: 0.46 }, // 竖向今日扫描线扫过 30 天网格
  { name: 'check_ok', frame: 80, vol: 0.6 }, // 四线交汇跑通节点亮起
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

export default function GanttParallelTracks(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const gridLeft = 480;
  const gridRight = 1790;
  const gridW = gridRight - gridLeft;
  const colW = gridW / 4;
  const headerTop = 216;
  const rowStart = 286;
  const rowH = 162;

  const scanProg = interpolate(frame, [58, 92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const scanX = gridLeft + scanProg * (colW * 2.55);

  const badgePop = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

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
            'radial-gradient(ellipse 85% 75% at 50% 40%, #162238 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 120,
            right: 120,
            fontSize: 54,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Week column headers & vertical grid lines */}
        {cfg.weeks.slice(0, 4).map((wk, wi) => {
          const x = gridLeft + wi * colW;
          return (
            <React.Fragment key={`wk-${wi}`}>
              <div
                style={{
                  position: 'absolute',
                  left: x,
                  top: headerTop,
                  width: colW,
                  textAlign: 'center',
                  fontSize: 25,
                  fontWeight: 800,
                  color: '#94A3B8',
                  fontFamily: cfg.monoFontFamily,
                }}
              >
                {wk}
              </div>
              <div
                style={{
                  position: 'absolute',
                  left: x,
                  top: rowStart - 16,
                  width: 1.5,
                  height: cfg.tracks.length * rowH,
                  background: 'rgba(148,163,184,0.16)',
                }}
              />
            </React.Fragment>
          );
        })}
        <div
          style={{
            position: 'absolute',
            left: gridRight,
            top: rowStart - 16,
            width: 1.5,
            height: cfg.tracks.length * rowH,
            background: 'rgba(148,163,184,0.16)',
          }}
        />

        {/* 4 Gantt rows */}
        {cfg.tracks.slice(0, 4).map((tr, idx) => {
          const y = rowStart + idx * rowH;
          const rowPop = spring({
            frame: Math.max(0, frame - (8 + idx * 7)),
            fps,
            config: { damping: 16, stiffness: 160 },
          });
          const barGrow = interpolate(
            frame,
            [14 + idx * 10, 44 + idx * 10],
            [0, 1],
            {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            },
          );

          const bx = gridLeft + tr.startCol * colW + 10;
          const fullBw = tr.spanCols * colW - 20;
          const bw = Math.max(24, fullBw * barGrow);

          return (
            <React.Fragment key={`gt-${idx}`}>
              <div
                style={{
                  position: 'absolute',
                  left: 120,
                  top: y,
                  width: gridRight - 120,
                  height: 1.5,
                  background: 'rgba(148,163,184,0.12)',
                }}
              />

              {/* Left label */}
              <div
                style={{
                  position: 'absolute',
                  left: 120,
                  top: y + 26,
                  width: 340,
                  opacity: rowPop,
                  transform: `translateX(${(1 - rowPop) * -18}px)`,
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 900, color: '#F1F5F9' }}>
                  {tr.label}
                </div>
                <div
                  style={{
                    fontSize: 20,
                    fontWeight: 600,
                    color: '#94A3B8',
                    marginTop: 6,
                  }}
                >
                  {tr.note}
                </div>
              </div>

              {/* Track bar */}
              <div
                style={{
                  position: 'absolute',
                  left: bx,
                  top: y + 34,
                  width: bw,
                  height: 78,
                  borderRadius: 16,
                  background: `linear-gradient(90deg, ${tr.color}CC, ${tr.color})`,
                  boxShadow: `0 10px 26px ${tr.color}38`,
                  display: 'flex',
                  alignItems: 'center',
                  paddingLeft: 24,
                  paddingRight: 20,
                  boxSizing: 'border-box',
                  overflow: 'hidden',
                  opacity: rowPop,
                }}
              >
                <span
                  style={{
                    fontSize: 24,
                    fontWeight: 900,
                    color: '#0B1120',
                    whiteSpace: 'nowrap',
                    opacity: barGrow > 0.35 ? 1 : 0,
                  }}
                >
                  {tr.barText}
                </span>
              </div>
            </React.Fragment>
          );
        })}

        {/* Vertical milestone scan line */}
        {scanProg > 0.02 && (
          <div
            style={{
              position: 'absolute',
              left: scanX,
              top: rowStart - 22,
              width: 3,
              height: cfg.tracks.length * rowH + 20,
              background: '#FACC15',
              boxShadow: '0 0 18px rgba(250, 204, 21, 0.7)',
              opacity: scanProg,
            }}
          >
            <div
              style={{
                position: 'absolute',
                bottom: -54,
                left: '50%',
                transform: `translateX(-50%) scale(${badgePop})`,
                opacity: badgePop,
                padding: '8px 22px',
                borderRadius: 999,
                background: '#FACC15',
                color: '#0B1120',
                fontSize: 22,
                fontWeight: 900,
                whiteSpace: 'nowrap',
                boxShadow: '0 8px 24px rgba(250,204,21,0.4)',
              }}
            >
              {cfg.milestoneLabel}
            </div>
          </div>
        )}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
