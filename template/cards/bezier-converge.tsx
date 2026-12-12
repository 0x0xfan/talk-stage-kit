import React, { useId, useMemo } from 'react';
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
  durationInFrames: 120,
};

export type BezierSourceNode = {
  label: string;
  detail?: string;
  color?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_BEZIER_SOURCES: BezierSourceNode[] = [
  { label: '源头卡券批发', detail: '低至三折拿货', color: '#38BDF8' },
  { label: '大促权益捡漏', detail: '满减叠加差价', color: '#34D399' },
  { label: '企业团购余量', detail: '稳定高频供应', color: '#FACC15' },
  { label: '自动代下接口', detail: '秒级履约发货', color: '#FB7185' },
];

const evalCubicBezier = (
  t: number,
  p0: number,
  p1: number,
  p2: number,
  p3: number,
): number => {
  const u = 1 - t;
  return (
    u * u * u * p0 +
    3 * u * u * t * p1 +
    3 * u * t * t * p2 +
    t * t * t * p3
  );
};

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export const CONFIG = {
  title: '多渠道低价货源汇聚成单品利润池',
  sources: DEFAULT_BEZIER_SOURCES,
  hubTitle: '爆单利润核心池',
  hubValue: '¥18,400',
  hubSubtext: '单店月均净利',
  startFrame: 4,
  accentColor: '#D9481E',
  background: '#0B1120',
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
  data_flow: {"dur":0.24,"f0":420,"f1":880,"wave":"sine","toneVol":0.26,"toneDecay":11,"noiseF0":420,"noiseF1":1750,"noiseQ":2,"noiseVol":0.38,"noiseDecay":12,"gain":0.66},
  heavy_press: {"dur":0.28,"f0":120,"f1":36,"wave":"sine","toneVol":0.78,"toneDecay":12,"noiseF0":620,"noiseF1":140,"noiseQ":0.85,"noiseVol":0.44,"noiseDecay":18,"gain":0.9},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'data_flow', frame: 16, vol: 0.48 }, // 多渠道流量光球沿贝塞尔曲线发射
  { name: 'heavy_press', frame: 48, vol: 0.7 }, // 光球汇聚撞击右侧核心利润池
  { name: 'coin_cash', frame: 54, vol: 0.72 }, // 点亮总收益大数与冲击波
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

export default function BezierConverge(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);
  const uid = useId().replace(/:/g, '');

  const safeSources = (
    cfg.sources.length > 0 ? cfg.sources : DEFAULT_BEZIER_SOURCES
  ).slice(0, 5);
  const count = safeSources.length;

  const titleEnter = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const leftCardX = 110;
  const leftCardW = 470;
  const leftCardH = count >= 5 ? 116 : 132;
  const leftAnchorX = leftCardX + leftCardW;

  const topY = 230;
  const bottomY = 890;
  const hubCx = 1460;
  const hubCy = 560;
  const hubW = 540;
  const hubH = 380;
  const hubLeftX = hubCx - hubW / 2;

  const absorbTrigger = cfg.startFrame + 44;
  const hubIgnite = spring({
    frame: Math.max(0, frame - absorbTrigger),
    fps,
    config: { damping: 12, stiffness: 180 },
  });

  const shockwaveT = interpolate(
    frame,
    [absorbTrigger, absorbTrigger + 26],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    },
  );

  const nodeColors = ['#38BDF8', '#34D399', '#FACC15', '#FB7185', '#A78BFA'];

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
          background: cfg.background,
          overflow: 'hidden',
          fontFamily: cfg.fontFamily,
        }}
      >
        {cfg.title ? (
          <div
            style={{
              position: 'absolute',
              top: 76,
              left: 100,
              right: 100,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 56,
              fontWeight: 900,
              color: '#F8FAFC',
              letterSpacing: '0.02em',
              opacity: titleEnter,
              transform: `translateY(${(1 - titleEnter) * 18}px)`,
              zIndex: 20,
            }}
          >
            {cfg.title}
          </div>
        ) : null}

        <svg
          width={1920}
          height={1080}
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 10 }}
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={`hub-aura-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={cfg.accentColor} stopOpacity="0.42" />
              <stop offset="55%" stopColor="#FACC15" stopOpacity="0.12" />
              <stop offset="100%" stopColor={cfg.accentColor} stopOpacity="0" />
            </radialGradient>
            <filter id={`glow-${uid}`} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <circle
            cx={hubCx}
            cy={hubCy}
            r={240 + hubIgnite * 120}
            fill={`url(#hub-aura-${uid})`}
            opacity={0.25 + hubIgnite * 0.75}
          />

          {shockwaveT > 0.01 && shockwaveT < 0.99 ? (
            <circle
              cx={hubCx}
              cy={hubCy}
              r={160 + shockwaveT * 260}
              fill="none"
              stroke="#FACC15"
              strokeWidth={6 * (1 - shockwaveT)}
              opacity={(1 - shockwaveT) * 0.85}
            />
          ) : null}

          {safeSources.map((src, idx) => {
            const ratio = count === 1 ? 0.5 : idx / (count - 1);
            const y0 = topY + leftCardH / 2 + ratio * (bottomY - topY - leftCardH);
            const x0 = leftAnchorX;
            const x1 = hubLeftX + 12;
            const y1 = hubCy;

            const c1x = x0 + (x1 - x0) * 0.48;
            const c2x = x0 + (x1 - x0) * 0.54;
            const pathD = `M ${x0} ${y0} C ${c1x} ${y0}, ${c2x} ${y1}, ${x1} ${y1}`;
            const color = src.color ?? nodeColors[idx % nodeColors.length];

            const drawStart = cfg.startFrame + 6 + idx * 4;
            const drawProgress = interpolate(
              frame,
              [drawStart, drawStart + 18],
              [0, 1],
              {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: Easing.out(Easing.cubic),
              },
            );

            const pulseStart = drawStart + 10;
            const pulseT = interpolate(
              frame,
              [pulseStart, pulseStart + 24],
              [0, 1],
              {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: Easing.in(Easing.quad),
              },
            );

            const px = evalCubicBezier(pulseT, x0, c1x, c2x, x1);
            const py = evalCubicBezier(pulseT, y0, y0, y1, y1);
            const tailT = Math.max(0, pulseT - 0.12);
            const tx = evalCubicBezier(tailT, x0, c1x, c2x, x1);
            const ty = evalCubicBezier(tailT, y0, y0, y1, y1);

            const showPulse = pulseT > 0.01 && pulseT < 0.99;
            const approxLen = 920;

            return (
              <g key={`bz-line-${idx}`}>
                <path
                  d={pathD}
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.16)"
                  strokeWidth={3}
                />
                <path
                  d={pathD}
                  fill="none"
                  stroke={color}
                  strokeWidth={4.5}
                  strokeLinecap="round"
                  strokeDasharray={approxLen}
                  strokeDashoffset={approxLen * (1 - drawProgress)}
                  opacity={0.85}
                  filter={`url(#glow-${uid})`}
                />
                {showPulse ? (
                  <>
                    <line
                      x1={tx}
                      y1={ty}
                      x2={px}
                      y2={py}
                      stroke="#FACC15"
                      strokeWidth={8}
                      strokeLinecap="round"
                      opacity={0.75}
                      filter={`url(#glow-${uid})`}
                    />
                    <circle
                      cx={px}
                      cy={py}
                      r={11}
                      fill="#F8FAFC"
                      stroke={color}
                      strokeWidth={4}
                      filter={`url(#glow-${uid})`}
                    />
                  </>
                ) : null}
              </g>
            );
          })}
        </svg>

        {safeSources.map((src, idx) => {
          const ratio = count === 1 ? 0.5 : idx / (count - 1);
          const cardTop = topY + ratio * (bottomY - topY - leftCardH);
          const color = src.color ?? nodeColors[idx % nodeColors.length];

          const nodeEnter = spring({
            frame: Math.max(0, frame - (cfg.startFrame + idx * 4)),
            fps,
            config: { damping: 16, stiffness: 155 },
          });

          const postAbsorbDim = interpolate(hubIgnite, [0, 1], [1, 0.72]);

          return (
            <div
              key={`bz-node-${idx}`}
              style={{
                position: 'absolute',
                left: leftCardX,
                top: cardTop,
                width: leftCardW,
                height: leftCardH,
                borderRadius: 22,
                background: '#172033',
                border: `2.5px solid ${color}88`,
                borderLeft: `10px solid ${color}`,
                padding: '0 28px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 6,
                opacity: nodeEnter * postAbsorbDim,
                transform: `translateX(${(1 - nodeEnter) * -42}px) scale(${
                  0.96 + nodeEnter * 0.04
                })`,
                boxShadow: '0 16px 36px rgba(0, 0, 0, 0.36)',
                zIndex: 15,
              }}
            >
              <div
                style={{
                  fontFamily: cfg.fontFamily,
                  fontSize: 38,
                  fontWeight: 900,
                  color: '#F8FAFC',
                  lineHeight: 1.15,
                }}
              >
                {src.label}
              </div>
              {src.detail ? (
                <div
                  style={{
                    fontFamily: cfg.fontFamily,
                    fontSize: 32,
                    fontWeight: 600,
                    color: '#94A3B8',
                    lineHeight: 1.2,
                  }}
                >
                  {src.detail}
                </div>
              ) : null}
            </div>
          );
        })}

        <div
          style={{
            position: 'absolute',
            left: hubLeftX,
            top: hubCy - hubH / 2,
            width: hubW,
            height: hubH,
            borderRadius: 34,
            background: '#131C2E',
            border: `4px solid ${
              hubIgnite > 0.2 ? cfg.accentColor : 'rgba(248, 250, 252, 0.18)'
            }`,
            boxShadow:
              hubIgnite > 0.2
                ? `0 32px 84px rgba(0, 0, 0, 0.56), 0 0 64px ${cfg.accentColor}55`
                : '0 24px 60px rgba(0, 0, 0, 0.42)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '32px 36px',
            boxSizing: 'border-box',
            textAlign: 'center',
            gap: 16,
            transform: `scale(${
              0.92 + titleEnter * 0.06 + Math.sin(clamp01(hubIgnite) * Math.PI) * 0.05
            })`,
            opacity: titleEnter,
            zIndex: 18,
          }}
        >
          <div
            style={{
              fontFamily: cfg.fontFamily,
              fontSize: 44,
              fontWeight: 900,
              color: '#F8FAFC',
              lineHeight: 1.15,
            }}
          >
            {cfg.hubTitle}
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 96,
              fontWeight: 900,
              lineHeight: 1.05,
              fontVariantNumeric: 'tabular-nums',
              color: '#FACC15',
              opacity: 0.35 + hubIgnite * 0.65,
              transform: `scale(${0.86 + hubIgnite * 0.14})`,
              textShadow: `0 10px 36px ${cfg.accentColor}55`,
            }}
          >
            {cfg.hubValue}
          </div>
          <div
            style={{
              fontFamily: cfg.fontFamily,
              fontSize: 34,
              fontWeight: 700,
              color: '#94A3B8',
              opacity: hubIgnite,
            }}
          >
            {cfg.hubSubtext}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
