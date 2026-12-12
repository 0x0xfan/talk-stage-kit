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
  durationInFrames: 180,
};

export type FormulaTerm = {
  word: string;
  role: string;
  hot: boolean;
  atFrame: number;
};

export type DropdownHighlight = {
  rowIndex: number;
  atFrame: number;
  tiltDeg: number;
};

export const CONFIG = {
  bgTop: '#F7F9FC',
  bgMid: '#EEF2F7',
  bgBot: '#E3EAF3',
  white: '#FFFFFF',
  ink: '#18181B',
  muted: '#64748B',
  red: '#D9481E',
  yellow: '#FACC15',
  searchQuery: '年度复盘',
  maximPrefix: '好标题不是靠猜，而是',
  maximHighlight: '下拉词重组',
  maximSuffix: '的固定公式',
  exampleText: '示例组合：年度复盘 + 自动生成 + Excel 看板',
  dropdownRows: [
    { text: '年度复盘 汇报PPT', heat: '98k' },
    { text: '年度复盘 个人总结 模板', heat: '86k' },
    { text: '年度复盘 数据看板 Excel', heat: '74k' },
    { text: '年度复盘 会议纪要 Word', heat: '61k' },
    { text: '年度复盘 述职演讲 自动生成', heat: '58k' },
    { text: '年度复盘 思维导图 清单', heat: '49k' },
  ],
  highlights: [
    { rowIndex: 1, atFrame: 15, tiltDeg: -0.5 },
    { rowIndex: 2, atFrame: 35, tiltDeg: 0.4 },
    { rowIndex: 4, atFrame: 55, tiltDeg: -0.4 },
  ] as DropdownHighlight[],
  terms: [
    { word: '核心场景词', role: '锁定精准人群', hot: false, atFrame: 42 },
    { word: '高频修饰词', role: '戳中痛点效率', hot: true, atFrame: 72 },
    { word: '交付格式词', role: '降低决策成本', hot: false, atFrame: 102 },
  ] as FormulaTerm[],

  sfxVolume: 0.64,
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
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'pen_scribble', frame: 16, vol: 0.48, rate: 0.96 }, // 第 1 组核心词条荧光黄涂抹
  { name: 'pen_scribble', frame: 36, vol: 0.5, rate: 1.02 }, // 第 2 组修饰词条荧光黄涂抹
  { name: 'pen_scribble', frame: 56, vol: 0.52, rate: 1.08 }, // 第 3 组格式词条荧光黄涂抹
  { name: 'check_ok', frame: 126, vol: 0.62 }, // 右侧三段式爆款公式提炼定格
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

export default function DropdownFormulaSplit(props?: Omit<Partial<typeof CONFIG>, 'muted'> & { muted?: boolean; sfxVolume?: number; sfxOverrides?: Record<string, string> }) {
  const { muted: _sfxMuted, ..._restProps } = props ?? {};
  const cfg = { ...CONFIG, ..._restProps };
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const paperPop = spring({ frame, fps, config: { damping: 16, stiffness: 160, mass: 0.85 } });
  const examplePop = spring({ frame: Math.max(0, frame - 126), fps, config: { damping: 16, stiffness: 170, mass: 0.85 } });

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
      <svg width={meta.width} height={meta.height} style={{ position: 'absolute', inset: 0, opacity: 0.36, pointerEvents: 'none' }}>
        <defs>
          <pattern id="tsk-grid-dfs" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(100,116,139,0.16)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#tsk-grid-dfs)" />
      </svg>

      {/* 左侧紧裁浮起搜索下拉词相纸 */}
      <div
        style={{
          position: 'absolute',
          left: 62,
          top: 76,
          width: 266,
          backgroundColor: cfg.white,
          padding: '12px 14px',
          border: '1px solid rgba(24, 24, 27, 0.16)',
          boxShadow: '0 16px 36px rgba(24, 24, 27, 0.16), 4px 5px 0 rgba(24, 24, 27, 0.05)',
          transform: `translate3d(0, ${((1 - paperPop) * 16).toFixed(2)}px, 0) rotate(-1.2deg)`,
          opacity: clamp01(paperPop * 1.25),
          zIndex: 10,
          boxSizing: 'border-box',
        }}
      >
        {/* 模拟搜索框 */}
        <div
          style={{
            height: 32,
            borderRadius: 6,
            border: '1.5px solid #18181B',
            padding: '0 10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#F8FAFC',
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 900, color: cfg.ink }}>{cfg.searchQuery}</span>
          <svg width={13} height={13} viewBox="0 0 16 16" fill="none">
            <circle cx={7} cy={7} r={5} stroke="#64748B" strokeWidth={1.8} />
            <path d="M11 11L14.5 14.5" stroke="#64748B" strokeWidth={1.8} strokeLinecap="round" />
          </svg>
        </div>

        {/* 下拉联想词列表 */}
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {cfg.dropdownRows.map((row, idx) => {
            const hl = cfg.highlights.find((h) => h.rowIndex === idx);
            const drawP = hl
              ? interpolate(frame, [hl.atFrame, hl.atFrame + 14], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                  easing: Easing.out(Easing.cubic),
                })
              : 0;

            return (
              <div
                key={row.text}
                style={{
                  position: 'relative',
                  height: 44,
                  padding: '0 8px',
                  borderBottom: idx < cfg.dropdownRows.length - 1 ? '1px solid #F1F5F9' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, position: 'relative', zIndex: 2 }}>
                  <svg width={11} height={11} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0, opacity: 0.45 }}>
                    <circle cx={7} cy={7} r={5} stroke="#475569" strokeWidth={1.8} />
                    <path d="M11 11L14 14" stroke="#475569" strokeWidth={1.8} strokeLinecap="round" />
                  </svg>
                  <span style={{ fontSize: 12.5, fontWeight: hl ? 900 : 700, color: cfg.ink, whiteSpace: 'nowrap' }}>{row.text}</span>
                </div>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#94A3B8', position: 'relative', zIndex: 2 }}>{row.heat}</span>

                {drawP > 0.01 && hl ? (
                  <div
                    style={{
                      position: 'absolute',
                      left: 2,
                      top: 9,
                      width: Math.max(2, 232 * drawP),
                      height: 26,
                      backgroundColor: cfg.yellow,
                      mixBlendMode: 'multiply',
                      opacity: 0.86,
                      transform: `rotate(${hl.tiltDeg}deg)`,
                      pointerEvents: 'none',
                      zIndex: 1,
                    }}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {/* 右侧裸字大字口诀 + 三段加号公式 */}
      <div style={{ position: 'absolute', left: 372, top: 136, width: 536, zIndex: 10 }}>
        <div style={{ fontSize: 28, fontWeight: 900, color: cfg.ink, letterSpacing: '-0.4px', lineHeight: 1.3 }}>
          {cfg.maximPrefix}
          <span style={{ color: cfg.red }}>{cfg.maximHighlight}</span>
          {cfg.maximSuffix}
        </div>

        {/* 三段加号公式 */}
        <div style={{ marginTop: 42, display: 'flex', alignItems: 'flex-start', gap: 14 }}>
          {cfg.terms.map((term, idx) => {
            const pop = spring({
              frame: Math.max(0, frame - term.atFrame),
              fps,
              config: { damping: 15, stiffness: 175, mass: 0.8 },
            });
            const bracketW = Math.max(94, term.word.length * 24);
            const bracketColor = term.hot ? cfg.red : cfg.muted;

            return (
              <React.Fragment key={term.word}>
                {idx > 0 ? (
                  <div
                    style={{
                      fontSize: 24,
                      fontWeight: 800,
                      color: cfg.muted,
                      lineHeight: 1.2,
                      opacity: clamp01(pop * 1.3),
                    }}
                  >
                    +
                  </div>
                ) : null}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    opacity: clamp01(pop * 1.25),
                    transform: `translate3d(0, ${((1 - pop) * 12).toFixed(2)}px, 0)`,
                  }}
                >
                  <div style={{ fontSize: 24, fontWeight: 900, color: term.hot ? cfg.red : cfg.ink, lineHeight: 1.2, whiteSpace: 'nowrap' }}>
                    {term.word}
                  </div>
                  <svg width={bracketW} height={10} viewBox={`0 0 ${bracketW} 10`} fill="none" style={{ marginTop: 6 }}>
                    <path
                      d={`M 3 1 L 3 6 L ${bracketW - 3} 6 L ${bracketW - 3} 1`}
                      pathLength={100}
                      stroke={bracketColor}
                      strokeWidth={term.hot ? 2 : 1.5}
                      strokeLinecap="round"
                      strokeDasharray="100"
                      strokeDashoffset={100 * (1 - clamp01(pop * 1.15))}
                    />
                  </svg>
                  <div style={{ marginTop: 4, fontSize: 12.5, fontWeight: 800, color: bracketColor, whiteSpace: 'nowrap' }}>{term.role}</div>
                </div>
              </React.Fragment>
            );
          })}
        </div>

        {/* 组合示例胶囊 */}
        <div
          style={{
            marginTop: 46,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 16px',
            borderRadius: 999,
            backgroundColor: 'rgba(255, 255, 255, 0.88)',
            border: '1px solid rgba(24, 24, 27, 0.12)',
            boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
            opacity: clamp01(examplePop * 1.25),
            transform: `translate3d(0, ${((1 - examplePop) * 10).toFixed(2)}px, 0)`,
          }}
        >
          <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: cfg.red }} />
          <span style={{ fontSize: 13.5, fontWeight: 800, color: cfg.ink }}>{cfg.exampleText}</span>
        </div>
      </div>
      {!(props?.muted ?? false) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
