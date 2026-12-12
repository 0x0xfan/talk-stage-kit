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
  durationInFrames: 144,
} as const;

export interface QuadrantSpec {
  indexLabel: string;
  problem: string;
  solution: string;
  badge: string;
}

export const CONFIG = {
  quadrants: [
    {
      indexLabel: '01',
      problem: '开头 3 秒流失',
      solution: '首帧亮出强反差钩子',
      badge: '黄金前3秒',
    },
    {
      indexLabel: '02',
      problem: '中段节奏拖沓',
      solution: '每 4 秒切镜推拉不冷场',
      badge: '呼吸节拍',
    },
    {
      indexLabel: '03',
      problem: '论据无实图',
      solution: '紧裁数据截图配红框标注',
      badge: '核心卡点 · 重点排查',
    },
    {
      indexLabel: '04',
      problem: '结尾无转化',
      solution: '收口留清单一键收藏',
      badge: '互动收口',
    },
  ] as QuadrantSpec[],
  activeQuadrant: 2,
  tourFrames: [16, 40, 64],
  inactiveOpacity: 0.22,
  palette: {
    ink: '#18181B',
    muted: '#64748B',
    red: '#D9481E',
    yellow: 'rgba(250, 204, 21, 0.88)',
  },

  muted: false,
  sfxVolume: 0.62,
  sfxOverrides: {} as Record<string, string>,
};

export type CrosshairQuadrantProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function renderProofMiniCard(accentColor: string): React.ReactNode {
  return (
    <div
      style={{
        width: 118,
        height: 112,
        borderRadius: 10,
        backgroundColor: '#FFFFFF',
        border: '1.5px solid rgba(24, 24, 27, 0.16)',
        boxShadow: '0 12px 26px rgba(24, 24, 27, 0.18)',
        transform: 'rotate(2.2deg)',
        padding: 10,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        flexShrink: 0,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 9.5, fontWeight: 900, color: '#64748B' }}>实证截图</span>
        <span
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            backgroundColor: '#15803D',
          }}
        />
      </div>
      <svg width={96} height={54} viewBox="0 0 96 54" fill="none">
        <rect x={2} y={36} width={16} height={14} rx={2} fill="#CBD5E1" />
        <rect x={24} y={26} width={16} height={24} rx={2} fill="#94A3B8" />
        <rect x={46} y={16} width={16} height={34} rx={2} fill="#2563EB" />
        <rect x={68} y={6} width={16} height={44} rx={2} fill={accentColor} />
        <rect
          x={65}
          y={3}
          width={22}
          height={49}
          rx={3}
          stroke={accentColor}
          strokeWidth={2}
          strokeDasharray="3 2"
        />
      </svg>
      <div style={{ fontSize: 9.5, fontWeight: 900, color: accentColor, textAlign: 'right' }}>
        ROI +38.4%
      </div>
    </div>
  );
}


// === TALK-STAGE-KIT SFX ENGINE ===
type _SfxSpec = {
  dur: number; f0: number; f1: number; wave: string; toneVol: number; toneDecay: number;
  f2?: number; f2End?: number; f2Vol?: number; f2Delay?: number; f2Decay?: number;
  f3?: number; f3Vol?: number; f3Delay?: number; f3Decay?: number;
  noiseF0?: number; noiseF1?: number; noiseQ?: number; noiseVol?: number; noiseDecay?: number;
  pulseHz?: number; gain?: number;
};

const CARD_SFX_PRESETS: Record<string, _SfxSpec> = {
  scan_laser: {"dur":0.28,"f0":540,"f1":1280,"wave":"sine","toneVol":0.28,"toneDecay":8,"noiseF0":520,"noiseF1":2600,"noiseQ":3.2,"noiseVol":0.42,"noiseDecay":9,"gain":0.66},
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'scan_laser', frame: 4, vol: 0.4 }, // 十字象限坐标轴绘出
  { name: 'pen_scribble', frame: 42, vol: 0.52 }, // 目标诊断象限荧光刷重点
  { name: 'stamp_thud', frame: 64, vol: 0.68 }, // 象限核心结论锁死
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

export default function CrosshairQuadrant(props?: CrosshairQuadrantProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const quadrants = props?.quadrants ?? CONFIG.quadrants;
  const activeQuadrant = props?.activeQuadrant ?? CONFIG.activeQuadrant;
  const tourFrames = props?.tourFrames ?? CONFIG.tourFrames;
  const inactiveOpacity = props?.inactiveOpacity ?? CONFIG.inactiveOpacity;
  const palette = props?.palette ?? CONFIG.palette;

  const axisDraw = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // 顺序预扫描 01 -> 02 后锁定到第3象限（idx = activeQuadrant）
  const stops = [
    { idx: 0, at: tourFrames[0] ?? 16 },
    { idx: 1, at: tourFrames[1] ?? 40 },
    { idx: activeQuadrant, at: tourFrames[2] ?? 64 },
  ];

  let resolvedActive = activeQuadrant;
  let activeStart = 0;
  for (const s of stops) {
    if (frame >= s.at) {
      resolvedActive = s.idx;
      activeStart = s.at;
    }
  }
  if (frame < stops[0].at) {
    resolvedActive = 0;
    activeStart = 0;
  }

  const spotSpring = spring({
    frame: Math.max(0, frame - activeStart),
    fps,
    config: { damping: 16, stiffness: 170, mass: 0.85 },
  });

  const brushGrow = interpolate(frame, [activeStart + 4, activeStart + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const cellRects = [
    { left: 54, top: 54, width: 416, height: 196 }, // Q1 左上
    { left: 470, top: 54, width: 436, height: 196 }, // Q2 右上
    { left: 54, top: 250, width: 416, height: 196 }, // Q3 左下（第3象限）
    { left: 470, top: 250, width: 436, height: 196 }, // Q4 右下
  ];

  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(180deg, #F7F9FC 0%, #EEF2F7 65%, #E3EAF3 100%)',
        fontFamily:
          '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif',
        overflow: 'hidden',
      }}
    >
      <svg
        width={960}
        height={540}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <defs>
          <pattern id="tsk-grid-crosshair" width={24} height={24} patternUnits="userSpaceOnUse">
            <path
              d="M 10 12 H 14 M 12 10 V 14"
              stroke="rgba(37, 99, 235, 0.11)"
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect width={960} height={540} fill="url(#tsk-grid-crosshair)" />
      </svg>

      {/* 两条 1.5px 极细十字轴线 */}
      <div
        style={{
          position: 'absolute',
          left: 470,
          top: 54 + (1 - axisDraw) * 196,
          width: 1.5,
          height: 392 * axisDraw,
          backgroundColor: 'rgba(24, 24, 27, 0.36)',
          zIndex: 5,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 54 + (1 - axisDraw) * 416,
          top: 250,
          width: 852 * axisDraw,
          height: 1.5,
          backgroundColor: 'rgba(24, 24, 27, 0.36)',
          zIndex: 5,
        }}
      />

      {/* 十字中心定位点 */}
      <div
        style={{
          position: 'absolute',
          left: 466,
          top: 246,
          width: 9,
          height: 9,
          borderRadius: '50%',
          backgroundColor: palette.red,
          opacity: axisDraw,
          zIndex: 6,
        }}
      />

      {quadrants.slice(0, 4).map((q, idx) => {
        const rect = cellRects[idx];
        const isActive = idx === resolvedActive;

        if (!isActive) {
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: rect.left,
                top: rect.top,
                width: rect.width,
                height: rect.height,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 18px',
                opacity: inactiveOpacity,
                fontSize: 15.5,
                fontWeight: 800,
                color: palette.ink,
                letterSpacing: '0.3px',
                textAlign: 'center',
                zIndex: 10,
              }}
            >
              {`${q.indexLabel} ${q.problem} · ${q.solution}`}
            </div>
          );
        }

        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: rect.left + 20,
              top: rect.top + 18,
              width: rect.width - 38,
              height: rect.height - 36,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
              zIndex: 15,
              opacity: clamp01(spotSpring * 1.25),
              transform: `translate3d(0, ${((1 - spotSpring) * 9).toFixed(2)}px, 0)`,
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  display: 'inline-block',
                  padding: '2px 9px',
                  borderRadius: 999,
                  backgroundColor: 'rgba(217, 72, 30, 0.1)',
                  color: palette.red,
                  fontSize: 10.5,
                  fontWeight: 900,
                  marginBottom: 8,
                }}
              >
                {q.badge}
              </div>

              <div
                style={{
                  fontSize: 22,
                  fontWeight: 900,
                  color: palette.red,
                  lineHeight: 1.2,
                  whiteSpace: 'nowrap',
                }}
              >
                {`${q.indexLabel} ${q.problem}`}
              </div>

              <div
                style={{
                  position: 'relative',
                  marginTop: 12,
                  display: 'inline-block',
                }}
              >
                <span
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    fontSize: 17.5,
                    fontWeight: 900,
                    color: palette.ink,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {q.solution}
                </span>
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    bottom: -2,
                    height: 6,
                    width: `${(brushGrow * 100).toFixed(1)}%`,
                    backgroundColor: palette.yellow,
                    mixBlendMode: 'multiply',
                    zIndex: 1,
                  }}
                />
              </div>
            </div>

            {renderProofMiniCard(palette.red)}
          </div>
        );
      })}
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
