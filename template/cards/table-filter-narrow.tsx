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

export type FilterRowItem = {
  name: string;
  margin: string;
  comp: string;
  volume: string;
  pass1: boolean;
  pass2: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_ROWS: FilterRowItem[] = [
  { name: '通用办公年卡套餐', margin: '18%', comp: '420 家', volume: '980', pass1: false, pass2: false },
  { name: '细分行业效率脚本包', margin: '76%', comp: '14 家', volume: '620', pass1: true, pass2: true },
  { name: '大众影音月度会员', margin: '12%', comp: '880 家', volume: '2,100', pass1: false, pass2: false },
  { name: '高频专业排版模板库', margin: '64%', comp: '160 家', volume: '540', pass1: true, pass2: false },
  { name: '垂直场景自动查价工具', margin: '82%', comp: '9 家', volume: '490', pass1: true, pass2: true },
  { name: '常规百货代下链接', margin: '24%', comp: '310 家', volume: '760', pass1: false, pass2: false },
];

export const CONFIG = {
  title: '两条过滤条件，直接筛出高毛利蓝海品',
  filter1: '毛利率 >= 50%',
  filter2: '竞品店铺 < 30 家',
  rows: DEFAULT_ROWS,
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
  mouse_click: {"dur":0.038,"f0":1100,"f1":340,"wave":"triangle","toneVol":0.32,"toneDecay":74,"noiseF0":2500,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.44,"noiseDecay":86,"gain":0.68},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'mouse_click', frame: 26, vol: 0.54, rate: 0.96 }, // 第 1 个筛选胶囊点亮淘汰杂音行
  { name: 'mouse_click', frame: 58, vol: 0.58, rate: 1.04 }, // 第 2 个筛选胶囊收敛至高毛利行
  { name: 'check_ok', frame: 76, vol: 0.64 }, // 唯一蓝海目标行顶格高亮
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

export default function TableFilterNarrow(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const rows = (cfg.rows.length >= 4 ? cfg.rows : DEFAULT_ROWS).slice(0, 6);

  const enterPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const f1On = frame >= 24;
  const f2On = frame >= 56;

  const collapse1 = interpolate(frame, [28, 44], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const collapse2 = interpolate(frame, [60, 76], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const matchCount = f2On
    ? rows.filter((r) => r.pass1 && r.pass2).length
    : f1On
      ? rows.filter((r) => r.pass1).length
      : rows.length;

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
          background: 'linear-gradient(155deg, #F7F9FC 0%, #EEF2F7 55%, #E3EAF3 100%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 150,
            right: 150,
            fontSize: 56,
            fontWeight: 900,
            color: '#18181B',
            opacity: enterPop,
            transform: `translateY(${(1 - enterPop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Filter Bar */}
        <div
          style={{
            position: 'absolute',
            left: 150,
            right: 150,
            top: 190,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            opacity: enterPop,
          }}
        >
          <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
            <span style={{ fontSize: 28, fontWeight: 800, color: '#64748B' }}>筛选条件：</span>
            <div
              style={{
                padding: '12px 26px',
                borderRadius: 999,
                background: f1On ? '#2563EB' : '#FFFFFF',
                border: f1On ? '2px solid #2563EB' : '1.5px solid #CBD5E1',
                color: f1On ? '#FFFFFF' : '#475569',
                fontSize: 28,
                fontWeight: 800,
                boxShadow: f1On ? '0 10px 24px rgba(37, 99, 235, 0.25)' : 'none',
              }}
            >
              {f1On ? '✓ ' : '○ '}
              {cfg.filter1}
            </div>
            <div
              style={{
                padding: '12px 26px',
                borderRadius: 999,
                background: f2On ? '#15803D' : '#FFFFFF',
                border: f2On ? '2px solid #15803D' : '1.5px solid #CBD5E1',
                color: f2On ? '#FFFFFF' : '#475569',
                fontSize: 28,
                fontWeight: 800,
                boxShadow: f2On ? '0 10px 24px rgba(21, 128, 61, 0.25)' : 'none',
              }}
            >
              {f2On ? '✓ ' : '○ '}
              {cfg.filter2}
            </div>
          </div>

          <div
            style={{
              padding: '10px 24px',
              borderRadius: 14,
              background: '#18181B',
              color: f2On ? '#FACC15' : '#F8FAFC',
              fontFamily: cfg.monoFontFamily,
              fontSize: 28,
              fontWeight: 900,
            }}
          >
            命中 {matchCount} / {rows.length} 条
          </div>
        </div>

        {/* Table Shell */}
        <div
          style={{
            position: 'absolute',
            left: 150,
            right: 150,
            top: 282,
            borderRadius: 24,
            background: '#FFFFFF',
            border: '1.5px solid rgba(24, 24, 27, 0.1)',
            boxShadow: '0 22px 54px rgba(15, 23, 42, 0.08)',
            padding: '18px 32px',
            boxSizing: 'border-box',
            opacity: enterPop,
          }}
        >
          {/* Header */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '2.2fr 1fr 1fr 1fr',
              padding: '14px 20px',
              borderBottom: '2px solid #E2E8F0',
              fontSize: 24,
              fontWeight: 800,
              color: '#64748B',
            }}
          >
            <span>品类名称</span>
            <span>实测毛利率</span>
            <span>同类竞争店</span>
            <span>月参考成交</span>
          </div>

          {/* Rows */}
          {rows.map((r, idx) => {
            const elim1 = !r.pass1 ? collapse1 : 0;
            const elim2 = r.pass1 && !r.pass2 ? collapse2 : 0;
            const elim = Math.max(elim1, elim2);
            const keep = 1 - elim;
            const isHero = f2On && r.pass1 && r.pass2;
            const rowH = 92 * keep;

            if (rowH < 1) return null;

            return (
              <div
                key={`tfr-${idx}`}
                style={{
                  height: rowH,
                  opacity: keep,
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: 76,
                    borderRadius: 14,
                    padding: '0 20px',
                    boxSizing: 'border-box',
                    display: 'grid',
                    gridTemplateColumns: '2.2fr 1fr 1fr 1fr',
                    alignItems: 'center',
                    background: isHero ? 'rgba(21, 128, 61, 0.1)' : 'transparent',
                    border: isHero ? '2px solid #15803D' : '1px solid transparent',
                  }}
                >
                  <span
                    style={{
                      fontSize: isHero ? 32 : 28,
                      fontWeight: isHero ? 900 : 700,
                      color: '#18181B',
                    }}
                  >
                    {r.name}
                  </span>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 30,
                      fontWeight: 900,
                      color: r.pass1 ? '#15803D' : '#DC2626',
                    }}
                  >
                    {r.margin}
                  </span>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 28,
                      fontWeight: 800,
                      color: r.pass2 ? '#2563EB' : '#64748B',
                    }}
                  >
                    {r.comp}
                  </span>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 28,
                      fontWeight: 800,
                      color: '#334155',
                    }}
                  >
                    {r.volume}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
