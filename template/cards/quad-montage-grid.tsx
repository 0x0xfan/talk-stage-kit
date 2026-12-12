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
  durationInFrames: 105,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  tlTitle: '词根自动捕获',
  tlChips: ['高转化长尾', '低竞争蓝海', '刚需搜索词'],
  trLabel: '今日自动交付订单',
  trTarget: 3214,
  blWords: ['零囤货', '秒交付', '高复购'],
  brTitle: '全自动履约节点',
  brBtnBefore: '等待指令',
  brBtnAfter: '✓ 全部闭环',
  brSub: '平均响应 0.3 秒',
  background: '#090B10',
  startFrame: 0,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.7,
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
  key_mech: {"dur":0.048,"f0":620,"f1":190,"wave":"triangle","toneVol":0.34,"toneDecay":58,"noiseF0":2800,"noiseF1":1400,"noiseQ":1.5,"noiseVol":0.48,"noiseDecay":72,"gain":0.72},
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  mouse_click: {"dur":0.038,"f0":1100,"f1":340,"wave":"triangle","toneVol":0.32,"toneDecay":74,"noiseF0":2500,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.44,"noiseDecay":86,"gain":0.68},
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'key_mech', frame: 10, vol: 0.42 }, // 左上格微搜索启动
  { name: 'num_tick', frame: 22, vol: 0.42 }, // 右上格数据条递增
  { name: 'mouse_click', frame: 34, vol: 0.5 }, // 左下格状态点击亮灯
  { name: 'stamp_thud', frame: 46, vol: 0.72 }, // 右下格核心按钮弹压定音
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
}> = ({ volume = 0.7, overrides }) => {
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

export default function QuadMontageGrid(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const gridPop = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 170 },
  });

  // TR counter (starts f12 -> f64)
  const countP = interpolate(frame, [12, 64], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const countVal = Math.round(cfg.trTarget * countP);

  // BR click state at f46
  const brDone = frame >= 46;
  const brBtnPop = spring({
    frame: Math.max(0, frame - 46),
    fps,
    config: { damping: 12, stiffness: 210 },
  });

  const pad = 44;
  const gap = 20;
  const cellW = (1920 - pad * 2 - gap) / 2;
  const cellH = (1080 - pad * 2 - gap - 64) / 2;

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
          background: '#0D1017',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
          padding: `${pad}px ${pad}px ${pad + 64}px`,
          boxSizing: 'border-box',
          display: 'grid',
          gridTemplateColumns: `${cellW}px ${cellW}px`,
          gridTemplateRows: `${cellH}px ${cellH}px`,
          gap,
          opacity: gridPop,
        }}
      >
        {/* TL: Warm Paper + Staggered Chips */}
        <div
          style={{
            borderRadius: 26,
            background: '#FAF6EE',
            padding: '44px 52px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            overflow: 'hidden',
          }}
        >
          <div style={{ fontSize: 42, fontWeight: 900, color: '#18181B' }}>{cfg.tlTitle}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
            {cfg.tlChips.map((chip, idx) => {
              const cp = spring({
                frame: Math.max(0, frame - (8 + idx * 8)),
                fps,
                config: { damping: 14, stiffness: 185 },
              });
              return (
                <div
                  key={`tlc-${idx}`}
                  style={{
                    padding: '16px 30px',
                    borderRadius: 999,
                    background: idx === 2 ? '#D9481E' : '#18181B',
                    color: idx === 2 ? '#FFFFFF' : '#FACC15',
                    fontSize: 30,
                    fontWeight: 900,
                    opacity: cp,
                    transform: `scale(${0.75 + 0.25 * cp})`,
                  }}
                >
                  {chip}
                </div>
              );
            })}
          </div>
        </div>

        {/* TR: Deep Dark + Big Live Counter */}
        <div
          style={{
            borderRadius: 26,
            background: '#131A29',
            border: '1.5px solid rgba(56, 189, 248, 0.28)',
            padding: '44px 52px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ fontSize: 32, fontWeight: 800, color: '#38BDF8' }}>{cfg.trLabel}</div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 136,
              fontWeight: 900,
              lineHeight: 0.95,
              color: '#FACC15',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {countVal.toLocaleString('zh-CN')}
          </div>
        </div>

        {/* BL: Vivid Vermilion + 3 Slam Words */}
        <div
          style={{
            borderRadius: 26,
            background: 'linear-gradient(135deg, #D9481E 0%, #B91C1C 100%)',
            padding: '38px 52px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 14,
          }}
        >
          {cfg.blWords.map((w, idx) => {
            const wp = spring({
              frame: Math.max(0, frame - (18 + idx * 14)),
              fps,
              config: { damping: 13, stiffness: 200 },
            });
            return (
              <div
                key={`blw-${idx}`}
                style={{
                  fontSize: 78,
                  fontWeight: 900,
                  lineHeight: 1.05,
                  color: idx === 2 ? '#FEF08A' : '#FFFFFF',
                  opacity: wp,
                  transform: `translateY(${(1 - wp) * -28}px)`,
                }}
              >
                {w}
              </div>
            );
          })}
        </div>

        {/* BR: Cool Mist + Interactive Action Confirmation */}
        <div
          style={{
            borderRadius: 26,
            background: '#E8EEF5',
            padding: '44px 52px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 38, fontWeight: 900, color: '#18181B' }}>{cfg.brTitle}</span>
            <span style={{ fontSize: 26, fontWeight: 800, color: '#475569' }}>{cfg.brSub}</span>
          </div>

          <div
            style={{
              height: 112,
              borderRadius: 20,
              background: brDone ? '#15803D' : '#18181B',
              color: '#FFFFFF',
              fontSize: 44,
              fontWeight: 900,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: brDone
                ? '0 18px 44px rgba(21, 128, 61, 0.35)'
                : '0 12px 28px rgba(24, 24, 27, 0.24)',
              transform: `scale(${brDone ? 0.96 + 0.04 * brBtnPop : 1})`,
            }}
          >
            {brDone ? cfg.brBtnAfter : cfg.brBtnBefore}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
