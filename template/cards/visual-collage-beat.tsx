import React, { useMemo } from 'react';
import {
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
};

export type BeatIconKind = 'search-doc' | 'data-board' | 'auto-report';
export type BeatTone = 'blue' | 'teal' | 'red';

export type CollageBeatItem = {
  iconKind: BeatIconKind;
  spokenKeyword: string;
  subKeyword: string;
  tone: BeatTone;
  atFrame: number;
};

export const CONFIG = {
  beats: [
    {
      iconKind: 'search-doc' as BeatIconKind,
      spokenKeyword: '文档检索',
      subKeyword: '毫秒级全文索引定位',
      tone: 'blue' as BeatTone,
      atFrame: 0,
    },
    {
      iconKind: 'data-board' as BeatIconKind,
      spokenKeyword: '数据看板',
      subKeyword: '多维指标实时聚合',
      tone: 'teal' as BeatTone,
      atFrame: 48,
    },
    {
      iconKind: 'auto-report' as BeatIconKind,
      spokenKeyword: '自动报表',
      subKeyword: '定时生成一键归档',
      tone: 'red' as BeatTone,
      atFrame: 96,
    },
  ] as CollageBeatItem[],
  showBeatDots: true,
  cardSize: 176,
  palette: {
    bgTop: '#F7F9FC',
    bgBottom: '#E3EAF3',
    ink: '#18181B',
    tail: '#475569',
    blue: '#2563EB',
    teal: '#0F766E',
    red: '#D9481E',
  },
  fontFamily:
    '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif',

  muted: false,
  sfxVolume: 0.72,
  sfxOverrides: {} as Record<string, string>,
};

export type VisualCollageBeatProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function renderHeroIcon(kind: BeatIconKind): React.ReactNode {
  switch (kind) {
    case 'search-doc':
      return (
        <svg width={104} height={104} viewBox="0 0 120 120" fill="none">
          <rect x={10} y={10} width={100} height={100} rx={26} fill="#2563EB" />
          <rect x={30} y={24} width={44} height={58} rx={7} fill="#FFFFFF" />
          <path
            d="M40 40 H64 M40 52 H60 M40 64 H52"
            stroke="#93C5FD"
            strokeWidth={5.5}
            strokeLinecap="round"
          />
          <circle cx={74} cy={72} r={16} fill="#FACC15" stroke="#1E3A8A" strokeWidth={5} />
          <path d="M85 83 L96 94" stroke="#1E3A8A" strokeWidth={7} strokeLinecap="round" />
        </svg>
      );
    case 'data-board':
      return (
        <svg width={104} height={104} viewBox="0 0 120 120" fill="none">
          <rect x={10} y={10} width={100} height={100} rx={26} fill="#0F766E" />
          <rect x={28} y={64} width={14} height={26} rx={4} fill="#99F6E4" />
          <rect x={52} y={48} width={14} height={42} rx={4} fill="#FFFFFF" />
          <rect x={76} y={34} width={14} height={56} rx={4} fill="#FACC15" />
          <path
            d="M32 48 L56 34 L82 24"
            stroke="#FFFFFF"
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'auto-report':
    default:
      return (
        <svg width={104} height={104} viewBox="0 0 120 120" fill="none">
          <rect x={10} y={10} width={100} height={100} rx={26} fill="#D9481E" />
          <rect x={28} y={24} width={64} height={72} rx={10} fill="#FFFFFF" />
          <path
            d="M42 46 L52 56 L74 36"
            stroke="#15803D"
            strokeWidth={7.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M42 70 H78 M42 82 H66"
            stroke="#CBD5E1"
            strokeWidth={6}
            strokeLinecap="round"
          />
        </svg>
      );
  }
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
  heavy_press: {"dur":0.28,"f0":120,"f1":36,"wave":"sine","toneVol":0.78,"toneDecay":12,"noiseF0":620,"noiseF1":140,"noiseQ":0.85,"noiseVol":0.44,"noiseDecay":18,"gain":0.9},
  curtain_whoosh: {"dur":0.26,"f0":140,"f1":72,"wave":"sine","toneVol":0.3,"toneDecay":12,"noiseF0":260,"noiseF1":1550,"noiseQ":1.1,"noiseVol":0.56,"noiseDecay":11,"gain":0.74},
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'heavy_press', frame: 4, vol: 0.66 }, // 第 1 拍大主角图标登场
  { name: 'curtain_whoosh', frame: 48, vol: 0.62 }, // 切换至第 2 拍主角图标
  { name: 'stamp_thud', frame: 96, vol: 0.76 }, // 终拍压轴主角图标硬核砸出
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

export default function VisualCollageBeat(props?: VisualCollageBeatProps) {
  const cfg = {
    ...CONFIG,
    ...props,
    beats: props?.beats ?? CONFIG.beats,
    palette: { ...CONFIG.palette, ...(props?.palette ?? {}) },
  };

  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  let activeIdx = 0;
  for (let i = 0; i < cfg.beats.length; i += 1) {
    if (frame >= cfg.beats[i].atFrame) activeIdx = i;
  }
  const activeBeat = cfg.beats[activeIdx] || cfg.beats[0];

  const beatPop = spring({
    frame: Math.max(0, frame - activeBeat.atFrame),
    fps,
    config: { damping: 14, stiffness: 210, mass: 0.78 },
  });

  const toneColor = (t: BeatTone): string => {
    if (t === 'red') return cfg.palette.red;
    if (t === 'teal') return cfg.palette.teal;
    return cfg.palette.blue;
  };
  const col = toneColor(activeBeat.tone);

  return (
    <div
      style={{
        position: 'relative',
        width: 960,
        height: 540,
        overflow: 'hidden',
        background: `linear-gradient(160deg, ${cfg.palette.bgTop} 0%, ${cfg.palette.bgBottom} 100%)`,
        fontFamily: cfg.fontFamily,
      }}
    >
      {/* 浅十字网底 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(rgba(15, 23, 42, 0.055) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          pointerEvents: 'none',
        }}
      />

      {/* 顶部节拍指示点 */}
      {cfg.showBeatDots ? (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 44,
            transform: 'translateX(-50%)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          {cfg.beats.map((b, idx) => {
            const isCurrent = idx === activeIdx;
            const c = toneColor(b.tone);
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 12px',
                  borderRadius: 999,
                  backgroundColor: isCurrent ? '#FFFFFF' : 'rgba(255,255,255,0.45)',
                  border: `1.5px solid ${isCurrent ? c : 'rgba(148,163,184,0.35)'}`,
                  boxShadow: isCurrent ? '0 6px 14px rgba(15,23,42,0.08)' : 'none',
                }}
              >
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    backgroundColor: isCurrent ? c : '#94A3B8',
                  }}
                />
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 900,
                    color: isCurrent ? c : '#64748B',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* 正中唯一大主角 */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 112,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          opacity: clamp01(0.45 + 0.55 * beatPop),
          transform: `scale(${(0.86 + 0.14 * beatPop).toFixed(4)}) translate3d(0, ${((1 - beatPop) * 16).toFixed(1)}px, 0)`,
        }}
      >
        <div
          style={{
            width: cfg.cardSize,
            height: cfg.cardSize,
            borderRadius: 30,
            backgroundColor: '#FFFFFF',
            border: `2.5px solid ${col}22`,
            boxShadow: '0 20px 48px rgba(15, 23, 42, 0.14)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {renderHeroIcon(activeBeat.iconKind)}
        </div>

        <div
          style={{
            marginTop: 28,
            fontSize: 44,
            fontWeight: 900,
            color: col,
            textAlign: 'center',
            lineHeight: 1.12,
            letterSpacing: '-0.5px',
            whiteSpace: 'nowrap',
          }}
        >
          {activeBeat.spokenKeyword}
        </div>

        {activeBeat.subKeyword ? (
          <div
            style={{
              marginTop: 10,
              fontSize: 20,
              fontWeight: 700,
              color: cfg.palette.tail,
              textAlign: 'center',
              lineHeight: 1.25,
              whiteSpace: 'nowrap',
            }}
          >
            {activeBeat.subKeyword}
          </div>
        ) : null}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
