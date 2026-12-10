import React, { useId } from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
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
};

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
    </AbsoluteFill>
  );
}
