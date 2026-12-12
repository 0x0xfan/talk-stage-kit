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

export type BentoCell = {
  title: string;
  metric: string;
  note: string;
  highlight?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_CELLS: BentoCell[] = [
  {
    title: '自动化履约中枢',
    metric: '99.4%',
    note: '订单 3 秒内自动回调交付，零人工盯盘',
    highlight: true,
  },
  {
    title: '高频刚需入口',
    metric: '12 万+',
    note: '月搜索基数稳定刚需',
  },
  {
    title: '阶梯复购设计',
    metric: '3.4×',
    note: '首单引流后转高毛利订阅',
  },
  {
    title: '零边际交付成本',
    metric: '¥0.08',
    note: '标准化数字凭证单次开销',
  },
  {
    title: '异常风控拦截',
    metric: '0 漏单',
    note: '自动校验账号与额度状态',
  },
];

export const CONFIG = {
  title: '高复利产品底座的五个拼图',
  cells: DEFAULT_CELLS,
  accentColor: '#F59E0B',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.64,
  sfxOverrides: {} as Record<string, string>,
};

const CELL_RECTS = [
  { left: 120, top: 224, width: 760, height: 420 },
  { left: 912, top: 224, width: 428, height: 200 },
  { left: 1372, top: 224, width: 428, height: 200 },
  { left: 912, top: 444, width: 888, height: 200 },
  { left: 120, top: 676, width: 1680, height: 230 },
];


// === TALK-STAGE-KIT SFX ENGINE ===
type _SfxSpec = {
  dur: number; f0: number; f1: number; wave: string; toneVol: number; toneDecay: number;
  f2?: number; f2End?: number; f2Vol?: number; f2Delay?: number; f2Decay?: number;
  f3?: number; f3Vol?: number; f3Delay?: number; f3Decay?: number;
  noiseF0?: number; noiseF1?: number; noiseQ?: number; noiseVol?: number; noiseDecay?: number;
  pulseHz?: number; gain?: number;
};

const CARD_SFX_PRESETS: Record<string, _SfxSpec> = {
  calc_press: {"dur":0.055,"f0":760,"f1":240,"wave":"sine","toneVol":0.46,"toneDecay":52,"noiseF0":1500,"noiseF1":850,"noiseQ":1.4,"noiseVol":0.26,"noiseDecay":68,"gain":0.7},
  scan_laser: {"dur":0.28,"f0":540,"f1":1280,"wave":"sine","toneVol":0.28,"toneDecay":8,"noiseF0":520,"noiseF1":2600,"noiseQ":3.2,"noiseVol":0.42,"noiseDecay":9,"gain":0.66},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'calc_press', frame: 12, vol: 0.36, rate: 0.95 }, // Bento 模块 #1 拼装入位
  { name: 'calc_press', frame: 18, vol: 0.36 }, // Bento 模块 #2 拼装入位
  { name: 'calc_press', frame: 24, vol: 0.36, rate: 1.04 }, // Bento 模块 #3 拼装入位
  { name: 'calc_press', frame: 30, vol: 0.36, rate: 0.98 }, // Bento 模块 #4 拼装入位
  { name: 'calc_press', frame: 36, vol: 0.36, rate: 1.06 }, // Bento 模块 #5 拼装入位
  { name: 'scan_laser', frame: 58, vol: 0.45 }, // 外框流光扫描框定核心模块
  { name: 'check_ok', frame: 74, vol: 0.6 }, // 唯一核心利润模块高亮锁定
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

export default function BentoGridBuild(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const cells = (cfg.cells.length >= 5 ? cfg.cells : DEFAULT_CELLS).slice(0, 5);

  const titleEnter = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const focusPhase = interpolate(frame, [50, 72], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const beamSweep = interpolate(frame, [56, 110], [-220, 980], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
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
            'radial-gradient(ellipse 85% 70% at 50% 35%, #162038 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'linear-gradient(rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.06) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 120,
            right: 120,
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titleEnter,
            transform: `translateY(${(1 - titleEnter) * 20}px)`,
          }}
        >
          {cfg.title}
        </div>

        {cells.map((cell, idx) => {
          const rect = CELL_RECTS[idx];
          const delay = cfg.startFrame + 8 + idx * 7;
          const pop = spring({
            frame: Math.max(0, frame - delay),
            fps,
            config: { damping: 14, stiffness: 165, mass: 0.85 },
          });
          const isHero = Boolean(cell.highlight);
          const dimFactor = isHero ? 1 : 1 - focusPhase * 0.24;
          const cardScale = (0.88 + 0.12 * pop) * (isHero ? 1 + focusPhase * 0.018 : 1);
          const isBottomWide = idx === 4;

          return (
            <div
              key={`bento-${idx}`}
              style={{
                position: 'absolute',
                left: rect.left,
                top: rect.top,
                width: rect.width,
                height: rect.height,
                borderRadius: 24,
                background: isHero
                  ? 'linear-gradient(145deg, rgba(245, 158, 11, 0.18) 0%, rgba(21, 30, 50, 0.96) 65%)'
                  : 'rgba(21, 30, 50, 0.88)',
                border: isHero
                  ? `2.5px solid rgba(245, 158, 11, ${0.35 + focusPhase * 0.65})`
                  : '1.5px solid rgba(148, 163, 184, 0.18)',
                boxShadow: isHero
                  ? `0 20px 60px rgba(245, 158, 11, ${0.12 + focusPhase * 0.22})`
                  : '0 14px 36px rgba(0, 0, 0, 0.35)',
                padding: isHero ? '42px 44px' : '28px 36px',
                boxSizing: 'border-box',
                opacity: pop * dimFactor,
                transform: `translateY(${(1 - pop) * 28}px) scale(${cardScale})`,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: isBottomWide ? 'row' : 'column',
                alignItems: isBottomWide ? 'center' : 'flex-start',
                justifyContent: 'space-between',
                gap: isBottomWide ? 48 : 10,
              }}
            >
              {isHero && (
                <div
                  style={{
                    position: 'absolute',
                    top: -60,
                    left: beamSweep,
                    width: 140,
                    height: 540,
                    background:
                      'linear-gradient(90deg, transparent, rgba(250, 204, 21, 0.2), transparent)',
                    transform: 'rotate(18deg)',
                    pointerEvents: 'none',
                  }}
                />
              )}

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: isHero ? 14 : 6,
                }}
              >
                <div
                  style={{
                    fontSize: isHero ? 36 : 30,
                    fontWeight: 800,
                    color: isHero ? '#FEF3C7' : '#E2E8F0',
                  }}
                >
                  {cell.title}
                </div>
                <div
                  style={{
                    fontSize: isHero ? 28 : 24,
                    fontWeight: 600,
                    color: isHero ? '#FDE68A' : '#94A3B8',
                    lineHeight: 1.35,
                  }}
                >
                  {cell.note}
                </div>
              </div>

              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: isHero ? 112 : isBottomWide ? 76 : 56,
                  fontWeight: 900,
                  lineHeight: 1,
                  color: isHero ? cfg.accentColor : '#38BDF8',
                  fontVariantNumeric: 'tabular-nums',
                  flexShrink: 0,
                }}
              >
                {cell.metric}
              </div>
            </div>
          );
        })}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
