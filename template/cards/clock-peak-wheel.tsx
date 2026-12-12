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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_HOURLY_WEIGHTS: number[] = [
  0.22, 0.14, 0.10, 0.08, 0.08, 0.12,
  0.20, 0.34, 0.48, 0.56, 0.60, 0.66,
  0.74, 0.62, 0.54, 0.58, 0.64, 0.72,
  0.80, 0.88, 0.96, 1.00, 0.94, 0.68,
];

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export const CONFIG = {
  title: '全天二十四小时咨单高峰分布轮盘',
  hourlyWeights: DEFAULT_HOURLY_WEIGHTS,
  peakRangeLabel: '20:00 - 23:00',
  peakHeadline: '晚间黄金出单窗',
  peakDetail: '全天六成成交集中爆发',
  startFrame: 6,
  sweepDurationFrames: 46,
  accentColor: '#D9481E',
  background: '#0F172A',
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
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  radar_ping: {"dur":0.34,"f0":1046.5,"f1":1040,"wave":"sine","toneVol":0.46,"toneDecay":8,"f2":2093,"f2Vol":0.14,"f2Delay":0,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 14, vol: 0.32, rate: 0.94 }, // 时钟轮盘扫过第 1 象限
  { name: 'num_tick', frame: 24, vol: 0.32, rate: 0.98 }, // 时钟轮盘扫过第 2 象限
  { name: 'num_tick', frame: 34, vol: 0.32, rate: 1.02 }, // 时钟轮盘扫过第 3 象限
  { name: 'num_tick', frame: 44, vol: 0.32, rate: 1.06 }, // 时钟轮盘扫过第 4 象限
  { name: 'radar_ping', frame: 52, vol: 0.62 }, // 晚间黄金高峰扇区发光锁死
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

export default function ClockPeakWheel(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);
  const uid = useId().replace(/:/g, '');

  const weights = Array.from({ length: 24 }, (_, i) =>
    clamp01(cfg.hourlyWeights[i] ?? DEFAULT_HOURLY_WEIGHTS[i]),
  );

  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const sweepProgress = interpolate(
    frame,
    [cfg.startFrame, cfg.startFrame + Math.max(12, cfg.sweepDurationFrames)],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
    },
  );

  const sweepDeg = sweepProgress * 360;
  const concludePop = spring({
    frame: Math.max(
      0,
      frame - (cfg.startFrame + cfg.sweepDurationFrames - 6),
    ),
    fps,
    config: { damping: 14, stiffness: 165 },
  });

  const cx = 360;
  const cy = 360;
  const innerR = 128;
  const maxBarLen = 148;
  const sectorStep = 360 / 24;

  const toXY = (deg: number, radiusPx: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return {
      x: cx + radiusPx * Math.cos(rad),
      y: cy + radiusPx * Math.sin(rad),
    };
  };

  const buildAnnularSector = (
    startDeg: number,
    endDeg: number,
    rIn: number,
    rOut: number,
  ): string => {
    const p1 = toXY(startDeg, rOut);
    const p2 = toXY(endDeg, rOut);
    const p3 = toXY(endDeg, rIn);
    const p4 = toXY(startDeg, rIn);
    return [
      `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`,
      `A ${rOut.toFixed(1)} ${rOut.toFixed(1)} 0 0 1 ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
      `L ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`,
      `A ${rIn.toFixed(1)} ${rIn.toFixed(1)} 0 0 0 ${p4.x.toFixed(1)} ${p4.y.toFixed(1)}`,
      'Z',
    ].join(' ');
  };

  const cardinalHours = [
    { deg: 0, text: '0点' },
    { deg: 90, text: '6点' },
    { deg: 180, text: '12点' },
    { deg: 270, text: '18点' },
  ];

  const pointerTip = toXY(sweepDeg, innerR + maxBarLen + 14);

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
              left: 110,
              right: 110,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 56,
              fontWeight: 900,
              color: '#F8FAFC',
              letterSpacing: '0.02em',
              opacity: enterProgress,
              transform: `translateY(${(1 - enterProgress) * 18}px)`,
            }}
          >
            {cfg.title}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '170px 100px 120px',
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 96,
          }}
        >
          <div
            style={{
              width: 720,
              height: 720,
              position: 'relative',
              opacity: enterProgress,
              transform: `scale(${0.92 + enterProgress * 0.08})`,
              flexShrink: 0,
            }}
          >
            <svg
              width={720}
              height={720}
              viewBox="0 0 720 720"
              style={{ overflow: 'visible' }}
              aria-hidden="true"
            >
              <defs>
                <filter
                  id={`wheel-glow-${uid}`}
                  x="-25%"
                  y="-25%"
                  width="150%"
                  height="150%"
                >
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <circle
                cx={cx}
                cy={cy}
                r={innerR}
                fill="none"
                stroke="rgba(248, 250, 252, 0.16)"
                strokeWidth={2.5}
              />
              <circle
                cx={cx}
                cy={cy}
                r={innerR + maxBarLen}
                fill="none"
                stroke="rgba(248, 250, 252, 0.10)"
                strokeWidth={2}
                strokeDasharray="6 8"
              />

              {weights.map((w, hour) => {
                const startDeg = hour * sectorStep + 1.4;
                const endDeg = (hour + 1) * sectorStep - 1.4;
                const hourTriggerDeg = hour * sectorStep;
                const revealed = sweepDeg >= hourTriggerDeg;
                const revealSpring = spring({
                  frame: revealed
                    ? Math.max(
                        0,
                        frame -
                          (cfg.startFrame +
                            Math.round(
                              (hourTriggerDeg / 360) * cfg.sweepDurationFrames,
                            )),
                      )
                    : 0,
                  fps,
                  config: { damping: 14, stiffness: 200 },
                });

                const isPeak = w >= 0.85;
                const isWarm = w >= 0.68 && !isPeak;
                const barLen =
                  Math.max(18, w * maxBarLen) * (revealed ? revealSpring : 0.08);
                const rOut = innerR + barLen;

                const fill = !revealed
                  ? 'rgba(148, 163, 184, 0.18)'
                  : isPeak
                    ? cfg.accentColor
                    : isWarm
                      ? '#FACC15'
                      : '#334155';

                return (
                  <path
                    key={`hour-${hour}`}
                    d={buildAnnularSector(startDeg, endDeg, innerR + 4, rOut)}
                    fill={fill}
                    stroke={isPeak && revealed ? '#FACC15' : 'none'}
                    strokeWidth={isPeak && revealed ? 2 : 0}
                    filter={isPeak && revealed ? `url(#wheel-glow-${uid})` : undefined}
                  />
                );
              })}

              <line
                x1={cx}
                y1={cy}
                x2={pointerTip.x}
                y2={pointerTip.y}
                stroke="#FACC15"
                strokeWidth={4}
                strokeLinecap="round"
                opacity={sweepProgress < 0.99 ? 0.9 : 0.4}
              />
              <circle cx={cx} cy={cy} r={14} fill="#F8FAFC" />
              <circle cx={cx} cy={cy} r={6} fill={cfg.accentColor} />

              {cardinalHours.map((item) => {
                const pos = toXY(item.deg, innerR + maxBarLen + 46);
                return (
                  <text
                    key={`clock-label-${item.deg}`}
                    x={pos.x}
                    y={pos.y + 11}
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize={32}
                    fontWeight={800}
                    fontFamily={cfg.fontFamily}
                  >
                    {item.text}
                  </text>
                );
              })}
            </svg>
          </div>

          <div
            style={{
              width: 620,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 22,
              opacity: concludePop,
              transform: `translateX(${(1 - concludePop) * 32}px)`,
            }}
          >
            <div
              style={{
                padding: '10px 26px',
                borderRadius: 999,
                background: cfg.accentColor,
                color: '#F8FAFC',
                fontFamily: cfg.fontFamily,
                fontSize: 32,
                fontWeight: 800,
              }}
            >
              {cfg.peakHeadline}
            </div>

            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 78,
                fontWeight: 900,
                lineHeight: 1.08,
                fontVariantNumeric: 'tabular-nums',
                color: '#FACC15',
                textShadow: `0 10px 36px ${cfg.accentColor}44`,
                whiteSpace: 'nowrap',
              }}
            >
              {cfg.peakRangeLabel}
            </div>

            <div
              style={{
                fontFamily: cfg.fontFamily,
                fontSize: 36,
                fontWeight: 700,
                color: '#F8FAFC',
                lineHeight: 1.4,
              }}
            >
              {cfg.peakDetail}
            </div>
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
