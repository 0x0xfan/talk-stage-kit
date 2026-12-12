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

export type HiddenCostItem = {
  title: string;
  metric: string;
  note: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_HIDDEN: HiddenCostItem[] = [
  {
    title: '人工客服与扯皮耗时',
    metric: '42%',
    note: '低价客户最爱反复退换，每天耗死 3 小时',
  },
  {
    title: '上游断货与封号赔付',
    metric: '26%',
    note: '非官方通道随时失效，一单赔穿十单利润',
  },
  {
    title: '无效流量试错沉没费',
    metric: '17%',
    note: '没有复购机制，停手投流当天直接归零',
  },
];

export const CONFIG = {
  title: '为什么看似便宜的方案，最后反而最烧钱？',
  surfaceTitle: '表面可见门槛（仅占 15%）',
  surfaceValue: '¥9.9 低价进货',
  hiddenBadge: '85% 隐性代价在水面下',
  hiddenCosts: DEFAULT_HIDDEN,
  background: '#071526',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.72,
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
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
  curtain_whoosh: {"dur":0.26,"f0":140,"f1":72,"wave":"sine","toneVol":0.3,"toneDecay":12,"noiseF0":260,"noiseF1":1550,"noiseQ":1.1,"noiseVol":0.56,"noiseDecay":11,"gain":0.74},
  heavy_press: {"dur":0.28,"f0":120,"f1":36,"wave":"sine","toneVol":0.78,"toneDecay":12,"noiseF0":620,"noiseF1":140,"noiseQ":0.85,"noiseVol":0.44,"noiseDecay":18,"gain":0.9},
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'toast_notify', frame: 10, vol: 0.45 }, // 水面 15% 诱饵报价亮出
  { name: 'curtain_whoosh', frame: 28, vol: 0.56 }, // 镜头下潜切入水下隐性区块
  { name: 'heavy_press', frame: 38, vol: 0.52, rate: 0.95 }, // 水下第 1 块隐性成本浮现
  { name: 'heavy_press', frame: 50, vol: 0.52 }, // 水下第 2 块隐性成本浮现
  { name: 'heavy_press', frame: 62, vol: 0.52, rate: 1.06 }, // 水下第 3 块隐性成本浮现
  { name: 'stamp_thud', frame: 78, vol: 0.78 }, // 85% 庞大隐性代价定论砸章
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

export default function IcebergHiddenCost(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const items = (cfg.hiddenCosts.length >= 3 ? cfg.hiddenCosts : DEFAULT_HIDDEN).slice(0, 3);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const surfacePop = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  const divePhase = interpolate(frame, [26, 54], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const stampPop = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 13, stiffness: 190 },
  });

  const waterY = 396;
  const waveShift = interpolate(frame, [0, 135], [0, 120]);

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
          background: '#E2EFF8',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Underwater ocean layer */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: waterY,
            bottom: 0,
            background:
              'linear-gradient(180deg, #0E4A73 0%, #092D4E 42%, #05162B 100%)',
          }}
        />

        {/* Title in sky */}
        <div
          style={{
            position: 'absolute',
            top: 66,
            left: 110,
            right: 110,
            fontSize: 54,
            fontWeight: 900,
            color: '#0F172A',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Iceberg SVG */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {/* Above water tip */}
          <g
            style={{
              opacity: surfacePop,
              transform: `translateY(${(1 - surfacePop) * 24}px)`,
            }}
          >
            <polygon
              points="490,224 585,295 645,396 340,396 410,305"
              fill="#FFFFFF"
              stroke="#BAE6FD"
              strokeWidth={3}
            />
            <polygon
              points="490,224 585,295 645,396 495,396"
              fill="#DCEEFB"
            />
          </g>

          {/* Underwater massive body */}
          <g style={{ opacity: divePhase }}>
            <polygon
              points="340,396 645,396 765,585 695,860 515,990 315,895 220,625"
              fill="url(#iceGrad)"
              stroke="rgba(125, 211, 252, 0.35)"
              strokeWidth={3}
            />
            <polygon
              points="495,396 645,396 765,585 695,860 515,990 480,680"
              fill="rgba(56, 189, 248, 0.16)"
            />
            {/* Leader lines to right cards */}
            {items.map((_, idx) => {
              const ly = 515 + idx * 175;
              const p = interpolate(frame, [38 + idx * 12, 54 + idx * 12], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              const x1 = idx === 0 ? 690 : idx === 1 ? 730 : 660;
              const x2 = 910;
              return (
                <line
                  key={`il-${idx}`}
                  x1={x1}
                  y1={ly}
                  x2={x1 + (x2 - x1) * p}
                  y2={ly}
                  stroke="#F87171"
                  strokeWidth={3}
                  strokeDasharray="8 6"
                  opacity={p}
                />
              );
            })}
          </g>

          <defs>
            <linearGradient id="iceGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#0284C7" stopOpacity="0.18" />
            </linearGradient>
          </defs>

          {/* Waterline wave */}
          <path
            d={`M ${-160 + (waveShift % 120)} ${waterY} Q ${-100 + (waveShift % 120)} ${waterY - 12}, ${-40 + (waveShift % 120)} ${waterY} T 80 ${waterY} T 200 ${waterY} T 320 ${waterY} T 440 ${waterY} T 560 ${waterY} T 680 ${waterY} T 800 ${waterY} T 920 ${waterY} T 1040 ${waterY} T 1160 ${waterY} T 1280 ${waterY} T 1400 ${waterY} T 1520 ${waterY} T 1640 ${waterY} T 1760 ${waterY} T 1880 ${waterY} T 2000 ${waterY}`}
            fill="none"
            stroke="#38BDF8"
            strokeWidth={5}
          />
        </svg>

        {/* Above water callout */}
        <div
          style={{
            position: 'absolute',
            left: 710,
            top: 230,
            padding: '18px 28px',
            borderRadius: 18,
            background: '#FFFFFF',
            border: '2px solid #7DD3FC',
            boxShadow: '0 10px 28px rgba(15,23,42,0.08)',
            opacity: surfacePop,
            transform: `translateX(${(1 - surfacePop) * 24}px)`,
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 800, color: '#0284C7' }}>
            {cfg.surfaceTitle}
          </div>
          <div style={{ fontSize: 38, fontWeight: 900, color: '#0F172A', marginTop: 4 }}>
            {cfg.surfaceValue}
          </div>
        </div>

        {/* Underwater 85% badge */}
        <div
          style={{
            position: 'absolute',
            left: 255,
            top: 635,
            width: 470,
            textAlign: 'center',
            opacity: stampPop,
            transform: `scale(${0.84 + 0.16 * stampPop})`,
          }}
        >
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 108,
              fontWeight: 900,
              color: '#F8FAFC',
              lineHeight: 1,
              textShadow: '0 8px 28px rgba(0,0,0,0.55)',
            }}
          >
            85%
          </div>
          <div
            style={{
              display: 'inline-block',
              marginTop: 12,
              padding: '8px 22px',
              borderRadius: 999,
              background: '#DC2626',
              color: '#FFFFFF',
              fontSize: 24,
              fontWeight: 900,
              boxShadow: '0 8px 24px rgba(220,38,38,0.4)',
            }}
          >
            {cfg.hiddenBadge}
          </div>
        </div>

        {/* 3 hidden cost cards on right */}
        {items.map((item, idx) => {
          const cardPop = spring({
            frame: Math.max(0, frame - (38 + idx * 12)),
            fps,
            config: { damping: 14, stiffness: 170 },
          });
          const top = 442 + idx * 175;
          return (
            <div
              key={`hc-${idx}`}
              style={{
                position: 'absolute',
                left: 910,
                top,
                width: 890,
                height: 146,
                borderRadius: 20,
                background: 'rgba(10, 25, 47, 0.88)',
                border: '1.5px solid rgba(248, 113, 113, 0.42)',
                boxShadow: '0 14px 36px rgba(0,0,0,0.35)',
                padding: '22px 32px',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 28,
                opacity: cardPop,
                transform: `translateX(${(1 - cardPop) * 32}px)`,
              }}
            >
              <div>
                <div style={{ fontSize: 32, fontWeight: 900, color: '#F8FAFC' }}>
                  {item.title}
                </div>
                <div
                  style={{
                    fontSize: 22,
                    fontWeight: 600,
                    color: '#94A3B8',
                    marginTop: 8,
                  }}
                >
                  {item.note}
                </div>
              </div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 52,
                  fontWeight: 900,
                  color: '#FB7185',
                  flexShrink: 0,
                }}
              >
                {item.metric}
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
