import React, { useMemo } from 'react';
import {
  Easing,
  interpolate,
  useCurrentFrame,
  Audio,
  Sequence,
  useVideoConfig,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 150,
};

export const CONFIG = {
  bg: '#EEF2F7',
  ink: '#18181B',
  red: '#FF5338',
  amber: '#F59E0B',
  blue: '#2563EB',
  crimson: '#DC2626',
  green: '#15803D',
  headerTitle: '手绘圈选与下划线标注（pathLength=100 真运笔）',
  timings: {
    circleStart: 12,
    circleDur: 27,
    underlineStart: 42,
    underlineDur: 24,
    crossStart: 69,
    crossDur: 21,
    arrowStart: 93,
    arrowDur: 27,
  },

  muted: false as boolean,
  sfxVolume: 0.66 as number,
  sfxOverrides: {} as Record<string, string>,
} as const;

type MarkerType = 'circle' | 'underline' | 'arrow' | 'cross';

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const sub = (progress: number, from: number, to: number): number => {
  if (to <= from) return progress >= to ? 1 : 0;
  return clamp01((progress - from) / (to - from));
};

function markerPaths(
  type: MarkerType,
  w: number,
  h: number,
): Array<{ d: string; from: number; to: number; weight: number }> {
  switch (type) {
    case 'circle': {
      const px = Math.max(12, w * 0.08);
      const py = Math.max(8, h * 0.16);
      return [
        {
          d: `M 0,${(-py * 0.65).toFixed(1)}
              C ${(w * 0.32).toFixed(1)},${(-py * 1.25).toFixed(1)} ${(w * 0.72).toFixed(1)},${(-py * 1.15).toFixed(1)} ${w},${(-py * 0.6).toFixed(1)}
              C ${(w + px * 1.25).toFixed(1)},${(-py * 0.15).toFixed(1)} ${(w + px * 1.25).toFixed(1)},${(h + py * 0.15).toFixed(1)} ${w},${(h + py * 0.65).toFixed(1)}
              C ${(w * 0.68).toFixed(1)},${(h + py * 1.25).toFixed(1)} ${(w * 0.28).toFixed(1)},${(h + py * 1.2).toFixed(1)} 0,${(h + py * 0.6).toFixed(1)}
              C ${(-px * 1.25).toFixed(1)},${(h + py * 0.15).toFixed(1)} ${(-px * 1.25).toFixed(1)},${(-py * 0.15).toFixed(1)} ${(w * 0.08).toFixed(1)},${(-py * 0.85).toFixed(1)}`,
          from: 0,
          to: 1,
          weight: 0.75,
        },
      ];
    }
    case 'underline':
      return [
        {
          d: `M ${(w * 0.02).toFixed(1)},${(h * 0.56).toFixed(1)}
              C ${(w * 0.18).toFixed(1)},${(h * 0.34).toFixed(1)} ${(w * 0.34).toFixed(1)},${(h * 0.76).toFixed(1)} ${(w * 0.5).toFixed(1)},${(h * 0.54).toFixed(1)}
              C ${(w * 0.66).toFixed(1)},${(h * 0.34).toFixed(1)} ${(w * 0.82).toFixed(1)},${(h * 0.7).toFixed(1)} ${(w * 0.98).toFixed(1)},${(h * 0.48).toFixed(1)}`,
          from: 0,
          to: 0.8,
          weight: 1,
        },
        {
          d: `M ${(w * 0.1).toFixed(1)},${(h * 0.84).toFixed(1)}
              C ${(w * 0.34).toFixed(1)},${(h * 0.68).toFixed(1)} ${(w * 0.62).toFixed(1)},${(h * 0.94).toFixed(1)} ${(w * 0.92).toFixed(1)},${(h * 0.74).toFixed(1)}`,
          from: 0.7,
          to: 1,
          weight: 0.62,
        },
      ];
    case 'arrow':
      return [
        {
          d: `M ${(w * 0.06).toFixed(1)},${(h * 0.86).toFixed(1)}
              C ${(w * 0.24).toFixed(1)},${(h * 0.36).toFixed(1)} ${(w * 0.58).toFixed(1)},${(h * 0.2).toFixed(1)} ${(w * 0.91).toFixed(1)},${(h * 0.24).toFixed(1)}`,
          from: 0,
          to: 0.7,
          weight: 1,
        },
        {
          d: `M ${(w * 0.68).toFixed(1)},${(h * 0.08).toFixed(1)} L ${(w * 0.92).toFixed(1)},${(h * 0.24).toFixed(1)}`,
          from: 0.62,
          to: 0.9,
          weight: 0.9,
        },
        {
          d: `M ${(w * 0.76).toFixed(1)},${(h * 0.52).toFixed(1)} L ${(w * 0.92).toFixed(1)},${(h * 0.24).toFixed(1)}`,
          from: 0.75,
          to: 1,
          weight: 0.9,
        },
      ];
    case 'cross':
    default:
      return [
        {
          d: `M ${(w * 0.06).toFixed(1)},${(h * 0.14).toFixed(1)} C ${(w * 0.34).toFixed(1)},${(h * 0.36).toFixed(1)} ${(w * 0.66).toFixed(1)},${(h * 0.66).toFixed(1)} ${(w * 0.94).toFixed(1)},${(h * 0.88).toFixed(1)}`,
          from: 0,
          to: 0.6,
          weight: 1,
        },
        {
          d: `M ${(w * 0.92).toFixed(1)},${(h * 0.12).toFixed(1)} C ${(w * 0.66).toFixed(1)},${(h * 0.36).toFixed(1)} ${(w * 0.34).toFixed(1)},${(h * 0.64).toFixed(1)} ${(w * 0.08).toFixed(1)},${(h * 0.88).toFixed(1)}`,
          from: 0.45,
          to: 1,
          weight: 1,
        },
      ];
  }
}

const HandDrawnMarker: React.FC<{
  type: MarkerType;
  width: number;
  height: number;
  progress: number;
  color: string;
  strokeWidth?: number;
  label?: string;
  style?: React.CSSProperties;
}> = ({ type, width, height, progress, color, strokeWidth = 5.5, label, style }) => {
  const p = clamp01(progress);
  const paths = markerPaths(type, width, height);
  const labelT = sub(p, 0.35, 0.64);
  const labelPop = Easing.out(Easing.back(2))(labelT);

  return (
    <div
      style={{
        position: 'absolute',
        width,
        height,
        pointerEvents: 'none',
        ...style,
      }}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        style={{ overflow: 'visible', display: 'block' }}
      >
        {paths.map((path, idx) => {
          const local = sub(p, path.from, path.to);
          return (
            <path
              key={idx}
              d={path.d}
              pathLength={100}
              fill="none"
              stroke={color}
              strokeWidth={strokeWidth * path.weight}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="100"
              strokeDashoffset={100 * (1 - local)}
              style={{
                filter: `drop-shadow(0 3px 8px ${color}55)`,
                opacity: local > 0 ? 1 : 0,
              }}
            />
          );
        })}
      </svg>

      {label && p > 0.35 && (
        <div
          style={{
            position: 'absolute',
            top: -38,
            left: '50%',
            transform: `translateX(-50%) scale(${labelPop.toFixed(3)}) rotate(-2.5deg)`,
            backgroundColor: color,
            color: '#FFFFFF',
            fontSize: 15,
            fontWeight: 900,
            padding: '5px 14px',
            borderRadius: 999,
            whiteSpace: 'nowrap',
            boxShadow: `0 8px 18px ${color}66`,
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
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
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'pen_scribble', frame: 12, vol: 0.56, rate: 0.96 }, // 手绘荧光红圈运笔圈选
  { name: 'pen_scribble', frame: 42, vol: 0.56, rate: 1.04 }, // 双层波浪下划线手绘扫出
  { name: 'pen_scribble', frame: 70, vol: 0.54, rate: 0.92 }, // 斜劈否定叉号快速落笔
  { name: 'pen_scribble', frame: 94, vol: 0.56, rate: 1.08 }, // 手绘弯箭头连向结果
  { name: 'check_ok', frame: 110, vol: 0.6 }, // 手绘标注总结结论弹出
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

export default function HandDrawnMarkers(props?: Partial<typeof CONFIG>) {
  const frame = useCurrentFrame();

  const cardP = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const drawProg = (start: number, dur: number): number =>
    interpolate(frame, [start, start + dur], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });

  const circleP = drawProg(CONFIG.timings.circleStart, CONFIG.timings.circleDur);
  const underlineP = drawProg(CONFIG.timings.underlineStart, CONFIG.timings.underlineDur);
  const crossP = drawProg(CONFIG.timings.crossStart, CONFIG.timings.crossDur);
  const arrowP = drawProg(CONFIG.timings.arrowStart, CONFIG.timings.arrowDur);
  const resultPop = interpolate(frame, [110, 126], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.back(1.5)),
  });

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        background: 'linear-gradient(155deg, #F8FAFC 0%, #EEF2F7 54%, #E3EAF3 100%)',
        overflow: 'hidden',
        fontFamily: '"HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
      }}
    >
      {/* 顶部轻量说明 */}
      <div
        style={{
          position: 'absolute',
          top: 22,
          left: 56,
          right: 56,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: cardP,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: 1.5,
              color: CONFIG.red,
              padding: '4px 10px',
              borderRadius: 6,
              backgroundColor: 'rgba(255, 83, 56, 0.1)',
            }}
          >
            VECTOR DRAW · 4 MARKERS
          </span>
          <span style={{ fontSize: 18, fontWeight: 900, color: CONFIG.ink }}>
            {CONFIG.headerTitle}
          </span>
        </div>
        <span style={{ fontSize: 13, fontWeight: 700, color: '#64748B' }}>
          零淡入 · 纯笔画生长
        </span>
      </div>

      {/* 居中干净白底报告摘要卡 */}
      <div
        style={{
          position: 'absolute',
          left: 84,
          top: 76,
          width: 792,
          height: 416,
          backgroundColor: '#FFFFFF',
          borderRadius: 18,
          border: '1px solid #CBD5E1',
          boxShadow: '0 24px 54px rgba(15, 23, 42, 0.1), 0 4px 14px rgba(15, 23, 42, 0.05)',
          padding: '28px 36px',
          boxSizing: 'border-box',
          opacity: cardP,
          transform: `translate3d(0, ${((1 - cardP) * 18).toFixed(2)}px, 0)`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* 摘要卡抬头 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #E2E8F0',
            paddingBottom: 14,
          }}
        >
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#64748B', letterSpacing: 1.2 }}>
              Q4 EFFICIENCY AUDIT REPORT
            </div>
            <div style={{ fontSize: 22, fontWeight: 900, color: CONFIG.ink, marginTop: 2 }}>
              渠道投放效率复盘摘要
            </div>
          </div>
          <span
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: '#475569',
              backgroundColor: '#F1F5F9',
              padding: '6px 12px',
              borderRadius: 8,
            }}
          >
            样本周期：90 天
          </span>
        </div>

        {/* Row 1: 荧光红圈目标 */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 16px',
            backgroundColor: '#F8FAFC',
            borderRadius: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#64748B' }}>
              01 · 搜索长尾词自然留资率
            </div>
            <div style={{ fontSize: 17, fontWeight: 800, color: '#334155', marginTop: 4 }}>
              精准词进店后直接达成有效沟通占比
            </div>
          </div>
          <div style={{ position: 'relative', padding: '4px 14px' }}>
            <span
              style={{
                fontSize: 38,
                fontWeight: 900,
                color: CONFIG.ink,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              24.8%
            </span>
            <HandDrawnMarker
              type="circle"
              width={136}
              height={50}
              progress={circleP}
              color={CONFIG.red}
              strokeWidth={5.5}
              label="核心拐点"
              style={{ left: 2, top: 2 }}
            />
          </div>
        </div>

        {/* Row 2: 波浪双层下划线目标 */}
        <div style={{ padding: '4px 16px' }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#64748B', marginBottom: 6 }}>
            02 · 核心归因结论
          </div>
          <div style={{ position: 'relative', display: 'inline-block', paddingBottom: 14 }}>
            <span style={{ fontSize: 25, fontWeight: 900, color: CONFIG.ink }}>
              长尾精准词贡献了全盘{' '}
              <span style={{ color: CONFIG.amber }}>72% 净增量</span>
            </span>
            <HandDrawnMarker
              type="underline"
              width={446}
              height={22}
              progress={underlineP}
              color={CONFIG.amber}
              strokeWidth={5}
              style={{ left: 0, bottom: -2 }}
            />
          </div>
        </div>

        {/* Row 3: 左侧斜劈叉号 + 弯箭头 + 右侧优化结论 */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: 8,
            borderTop: '1px dashed #E2E8F0',
          }}
        >
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 16, fontWeight: 700, color: '#64748B' }}>
              旧泛投单次成本：
            </span>
            <div style={{ position: 'relative', padding: '4px 10px' }}>
              <span
                style={{
                  fontSize: 26,
                  fontWeight: 900,
                  color: '#475569',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                ¥ 148 / 次
              </span>
              <HandDrawnMarker
                type="cross"
                width={136}
                height={42}
                progress={crossP}
                color={CONFIG.crimson}
                strokeWidth={5.5}
                style={{ left: 0, top: 0 }}
              />
            </div>
          </div>

          {/* 弯曲牵引箭头 */}
          <HandDrawnMarker
            type="arrow"
            width={118}
            height={54}
            progress={arrowP}
            color={CONFIG.blue}
            strokeWidth={5}
            style={{ left: 298, top: 2 }}
          />

          <div
            style={{
              backgroundColor: '#ECFDF5',
              border: '1.5px solid #86EFAC',
              borderRadius: 12,
              padding: '10px 18px',
              transform: `scale(${(0.86 + 0.14 * resultPop).toFixed(3)})`,
              opacity: clamp01(0.35 + 0.65 * resultPop),
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 800, color: CONFIG.green }}>
              结构精简后成本
            </div>
            <div
              style={{
                fontSize: 28,
                fontWeight: 900,
                color: CONFIG.green,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              ¥ 42 / 次
            </div>
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
