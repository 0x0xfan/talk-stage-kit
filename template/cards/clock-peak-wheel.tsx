import React, { useId } from 'react';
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
  sfxVolume: 0.56,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  radar_ping: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  radar_ping: 0.46,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'radar_ping', frame: 52, vol: 0.58 }, // 晚间黄金高峰扇区发光锁死
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.56, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (volume <= 0 || CARD_SFX_CUES.length === 0) return null;
  return (
    <>
      {CARD_SFX_CUES.map((c, idx) => {
        const src = overrides?.[c.name] ?? CARD_SFX_URIS[c.name];
        if (!src) return null;
        const durFrames = Math.min(
          Math.max(4, Math.ceil(((CARD_SFX_DURATIONS[c.name] ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        );
        return (
          <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={durFrames} layout="none">
            <Audio src={src} volume={Math.max(0, Math.min(1, c.vol * volume))} playbackRate={c.rate ?? 1} />
          </Sequence>
        );
      })}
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
