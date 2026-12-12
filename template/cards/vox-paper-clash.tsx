import React, { useMemo } from 'react';
import {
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
  durationInFrames: 165,
};

export type PaperHighlight = {
  atFrame: number;
  x: number;
  y: number;
  w: number;
  h: number;
  tiltDeg: number;
};

export const CONFIG = {
  bgTop: '#F7F9FC',
  bgMid: '#EEF2F7',
  bgBot: '#E3EAF3',
  paper: '#FFFFFF',
  ink: '#18181B',
  muted: '#64748B',
  red: '#D9481E',
  yellow: '#FACC15',
  paperTiltDeg: -1.5,
  strikeOriginal: '原年均成本 ¥4,800',
  heroPrice: '¥399',
  subNote: '总成本直降 91.7%',
  heroStartFrame: 65,
  highlights: [
    { atFrame: 14, x: 20, y: 174, w: 420, h: 28, tiltDeg: -0.7 },
    { atFrame: 44, x: 20, y: 242, w: 420, h: 28, tiltDeg: 0.5 },
  ] as PaperHighlight[],

  sfxVolume: 0.72,
  sfxOverrides: {} as Record<string, string>,
};

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);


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
  heavy_press: {"dur":0.28,"f0":120,"f1":36,"wave":"sine","toneVol":0.78,"toneDecay":12,"noiseF0":620,"noiseF1":140,"noiseQ":0.85,"noiseVol":0.44,"noiseDecay":18,"gain":0.9},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'pen_scribble', frame: 16, vol: 0.54 }, // 第 1 道荧光黄水彩扫过报告摘要
  { name: 'pen_scribble', frame: 44, vol: 0.58, rate: 1.06 }, // 第 2 道荧光黄水彩扫过核心数据
  { name: 'heavy_press', frame: 68, vol: 0.74 }, // 碳素弯箭头直指右侧巨大对比数字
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
}> = ({ volume = 0.72, overrides }) => {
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

export default function VoxPaperClash(props?: Omit<Partial<typeof CONFIG>, 'muted'> & { muted?: boolean; sfxVolume?: number; sfxOverrides?: Record<string, string> }) {
  const { muted: _sfxMuted, ..._restProps } = props ?? {};
  const cfg = { ...CONFIG, ..._restProps };
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const paperSpring = spring({ frame, fps, config: { damping: 16, stiffness: 150, mass: 0.9 } });
  const arrowProgress = interpolate(frame, [56, 78], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const heroSpring = spring({
    frame: Math.max(0, frame - cfg.heroStartFrame),
    fps,
    config: { damping: 15, stiffness: 165, mass: 0.85 },
  });
  const subLineGrow = interpolate(frame, [cfg.heroStartFrame + 10, cfg.heroStartFrame + 28], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const sheetW = 474;
  const sheetH = 342;

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        overflow: 'hidden',
        background: `radial-gradient(circle at 30% 40%, ${cfg.bgTop} 0%, ${cfg.bgMid} 58%, ${cfg.bgBot} 100%)`,
        fontFamily: '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", sans-serif',
      }}
    >
      {/* 微十字准星网格 */}
      <svg width={meta.width} height={meta.height} style={{ position: 'absolute', inset: 0, opacity: 0.36, pointerEvents: 'none' }}>
        <defs>
          <pattern id="tsk-grid-vpc" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(100,116,139,0.16)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#tsk-grid-vpc)" />
      </svg>

      {/* 左侧微倾白边相纸报告摘要 */}
      <div
        style={{
          position: 'absolute',
          left: 48,
          top: 86,
          width: sheetW + 20,
          backgroundColor: cfg.paper,
          padding: 10,
          border: '1px solid rgba(24, 24, 27, 0.16)',
          boxShadow: '0 18px 40px rgba(24, 24, 27, 0.17), 4px 5px 0 rgba(24, 24, 27, 0.06)',
          transform: `translate3d(0, ${((1 - paperSpring) * 18).toFixed(2)}px, 0) rotate(${cfg.paperTiltDeg}deg) scale(${(0.96 + 0.04 * paperSpring).toFixed(4)})`,
          opacity: clamp01(paperSpring * 1.3),
          zIndex: 10,
        }}
      >
        <div
          style={{
            position: 'relative',
            width: sheetW,
            height: sheetH,
            backgroundColor: '#FAF9F5',
            padding: '18px 22px',
            boxSizing: 'border-box',
            overflow: 'hidden',
            border: '1px solid rgba(24, 24, 27, 0.08)',
          }}
        >
          {/* 报告眉标 */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #18181B', paddingBottom: 8 }}>
            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: 1.5, color: '#64748B' }}>RESEARCH BRIEF · #REP-2025-09</span>
            <span style={{ fontSize: 10, fontWeight: 800, color: '#18181B', backgroundColor: '#E2E8F0', padding: '2px 6px', borderRadius: 3 }}>实测摘要</span>
          </div>

          <div style={{ fontSize: 17, fontWeight: 900, color: cfg.ink, marginTop: 10, lineHeight: 1.3 }}>
            2025 企业软件采购与隐性维护成本基准报告
          </div>
          <div style={{ fontSize: 11, color: '#475569', marginTop: 6, lineHeight: 1.55 }}>
            样本覆盖 340 家中小团队全年度运维工单统计，对比传统人工部署与云端自动化托管方案的真实支出差异：
          </div>

          {/* 小表格 */}
          <div style={{ marginTop: 14, borderTop: '1px solid #CBD5E1', borderBottom: '1px solid #CBD5E1', padding: '6px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, fontWeight: 800, color: '#64748B', padding: '0 4px 4px' }}>
              <span>核算口径</span>
              <span>人力与服务器耗时</span>
              <span>年度实付支出</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 900, color: cfg.ink, padding: '8px 4px', borderTop: '1px dashed #E2E8F0' }}>
              <span>1. 传统自建人工运维均值</span>
              <span style={{ color: '#475569', fontWeight: 700 }}>38.5 工时/年</span>
              <span>¥4,800 / 年</span>
            </div>
            <div style={{ height: 34 }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 900, color: cfg.ink, padding: '8px 4px', borderTop: '1px dashed #E2E8F0' }}>
              <span>2. 自动化云端托管实测</span>
              <span style={{ color: '#475569', fontWeight: 700 }}>0.5 工时/年</span>
              <span style={{ color: cfg.red }}>¥399 / 年</span>
            </div>
          </div>

          <div style={{ marginTop: 14, fontSize: 10.5, color: '#64748B', lineHeight: 1.5 }}>
            注：以上含补丁升级、故障排错与数据备份人工折算，未计入宕机损失。
          </div>

          {/* 荧光黄水彩正片叠底涂抹层 */}
          {cfg.highlights.map((hl, idx) => {
            const drawP = interpolate(frame, [hl.atFrame, hl.atFrame + 16], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            if (drawP <= 0.01) return null;
            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left: hl.x,
                  top: hl.y,
                  width: Math.max(2, hl.w * drawP),
                  height: hl.h,
                  backgroundColor: cfg.yellow,
                  mixBlendMode: 'multiply',
                  opacity: 0.86,
                  transform: `rotate(${hl.tiltDeg}deg)`,
                  pointerEvents: 'none',
                }}
              />
            );
          })}
        </div>
      </div>

      {/* 手绘碳素墨水弯箭头 */}
      <svg
        width={116}
        height={84}
        viewBox="0 0 116 84"
        fill="none"
        style={{ position: 'absolute', left: 548, top: 206, overflow: 'visible', zIndex: 15, pointerEvents: 'none' }}
      >
        <path
          d="M 4 52 C 36 16, 72 16, 108 40"
          pathLength={100}
          stroke={cfg.ink}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeDasharray="100"
          strokeDashoffset={100 * (1 - arrowProgress)}
        />
        <path
          d="M 94 26 L 110 41 L 91 49"
          pathLength={100}
          stroke={cfg.ink}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="100"
          strokeDashoffset={100 * (1 - clamp01((arrowProgress - 0.62) / 0.38))}
        />
      </svg>

      {/* 右侧纯裸字巨数对比 */}
      <div
        style={{
          position: 'absolute',
          left: 680,
          top: 162,
          zIndex: 12,
          opacity: clamp01(heroSpring * 1.3),
          transform: `translate3d(0, ${((1 - heroSpring) * 14).toFixed(2)}px, 0)`,
        }}
      >
        <div
          style={{
            fontSize: 17,
            fontWeight: 800,
            color: cfg.muted,
            textDecoration: 'line-through',
            textDecorationThickness: '2px',
          }}
        >
          {cfg.strikeOriginal}
        </div>
        <div
          style={{
            marginTop: 8,
            fontSize: 78,
            fontWeight: 900,
            color: cfg.red,
            lineHeight: 0.94,
            letterSpacing: '-3px',
            whiteSpace: 'nowrap',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {cfg.heroPrice}
        </div>
        <div style={{ position: 'relative', marginTop: 18, display: 'inline-block' }}>
          <span style={{ position: 'relative', zIndex: 2, fontSize: 18, fontWeight: 900, color: cfg.ink, whiteSpace: 'nowrap' }}>
            {cfg.subNote}
          </span>
          <div
            style={{
              position: 'absolute',
              left: -3,
              bottom: 0,
              height: 8,
              width: `calc(${(subLineGrow * 100).toFixed(1)}% + 6px)`,
              backgroundColor: 'rgba(250, 204, 21, 0.85)',
              mixBlendMode: 'multiply',
              transform: 'rotate(-0.5deg)',
              zIndex: 1,
            }}
          />
        </div>
      </div>
      {!(props?.muted ?? false) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
