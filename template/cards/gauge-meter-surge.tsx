import React, { useId } from 'react';
import {
  AbsoluteFill,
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

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export const CONFIG = {
  title: '实测跑通整套复购链路后，真实净毛利率有多高',
  value: 82,
  minValue: 0,
  maxValue: 100,
  valuePrefix: '+',
  unit: '%',
  decimals: 0,
  metricLabel: '后台实测综合毛利率',
  zones: ['#16A34A', '#FACC15', '#DC2626'] as [string, string, string],
  startFrame: 8,
  background: '#0F172A',
  accentColor: '#D9481E',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.62,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  meter_rise: 'data:audio/mpeg;base64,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',
  reel_stop: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAGAAAEYgBNTU1NTU1NTU1NTU1NTU1NcHBwcHBwcHBwcHBwcHBwcHCUlJSUlJSUlJSUlJSUlJSUuLi4uLi4uLi4uLi4uLi4uLjc3Nzc3Nzc3Nzc3Nzc3Nzc3P////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAO+AAAAAAAABGIcIJXYAAAAAAD/+zDEAAAHBEE4VYSAASAQ7fcyoAIAYANI1vAhByweKGwSvHTa/FMX3Yeu9nb935QAcAYGwTFaPVEArFaNvRACAPnxACDogDGo50YIdDaAP2oGHwHA4GAAAAABgBGmI6IMulZK8EAVxYmqinUNtwxyBJ+MC206F6BN4RCsAt2MURYihFDP/BucYiKK/+PTiElkP6AmCKoBxTjAABf/+zLEAwIIMDM2/cMAKPkF446yIAC5I1LkKhQxyZjWMoPd8I5yujOpQMPBNCGCGvX4zDtmVAEJw4klsU6KTCjkw3FQNFUBXCmILsU4a3ftf8AAAJgLYvwkM+4hSAUZ6YkkAk+QgooKifmGpdGpdlMGAhQdEoNB0qCobeCoKxKCsRAziJlKaujMfosss+3/ov+MQaIwoxQF/3HpSIiM//syxAcACLyXTBm5AAEejKu3MvACxVv+efg8y2MoEcQYXwPNBvblwnEw/MTaLM9A0XFbk2RAg//lstFcvF3+/pF4xETfygjDBr/mStsiKAIllsttggAAAAAAByGkgSLbYZF8EiJ5KkyfP2IMYaPeoaOq8J8XMJKBowanMQw4EbBg4/ZT1iL6dfPn28byuaLuK8JeLrq1/K4YBmDEX//7MsQEAAgYu0oZuYABHY+ogzjQAP2XmRBBpEh/1OHZSRowBmjADgC1f3C94guL7/FKDKEaOP/ybKROGBj/+T51I0Uj//m4mCAD/5M4ZMOBsaBrO3ZaFswuKDGqkKoIcC4iCePgZhMNGh14JI8wIAWWAFEAPwDmE6MWBPRwiUki5jxjE4liayLJedLpkpKr/Owkn9qlVQBRww7jhKb/+zDEA4EGuD8WXZGAASCiH9jwjQEs+ru2dVqarS2dZv7O3cIxhgJxNE+4mg9USOkTsFeeOuMPDSlcZ3+v7rda3FavoBAAGBORyMyVYpZZWGiXWFhekdhwM2zqqxp+3GhsepSa0tSX61JjwoCrVVgrnV9m6vsx+TRyZmMmh7cZm+NyoKaplPcMN8FJKgDYS0BdQCLE1EhsMiECeFT/+zLECAAJJFDwDD0gSMsL1uTzDGF1EqoKsTJUtwifisGrSautW3FliqGUklpKopkqliUWlL5uMnXTHY+w8Z8LhXxuWuHWFRf6aK+KyblIQiRdYAK6USLUA8YtEkDFwtVLLY5GUoIFUMjstjkassBOJRA1cNVFVTKqSrttWqmyrFdMQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVV',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  meter_rise: 0.48,
  reel_stop: 0.122,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'meter_rise', frame: 10, vol: 0.52 }, // 低阻尼仪表盘指针猛然飙升
  { name: 'reel_stop', frame: 42, vol: 0.62 }, // 指针超调回落锁定实测分值
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.62, overrides }) => {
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

export default function GaugeMeterSurge(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);
  const uid = useId().replace(/:/g, '');

  const span = Math.max(0.0001, cfg.maxValue - cfg.minValue);
  const targetRatio = clamp01((cfg.value - cfg.minValue) / span);

  const needleSpring = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 9, stiffness: 115, mass: 0.95 },
  });

  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const rawRatio = targetRatio * needleSpring;
  const clampedRatio = clamp01(rawRatio);
  const startDeg = -125;
  const sweepDeg = 250;
  const needleDeg = startDeg + rawRatio * sweepDeg;

  const cx = 340;
  const cy = 320;
  const r = 240;

  const polarToCartesian = (deg: number, radiusPx: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return {
      x: cx + radiusPx * Math.cos(rad),
      y: cy + radiusPx * Math.sin(rad),
    };
  };

  const arcStart = polarToCartesian(startDeg, r);
  const arcEnd = polarToCartesian(startDeg + sweepDeg, r);
  const arcPath = `M ${arcStart.x.toFixed(2)} ${arcStart.y.toFixed(
    2,
  )} A ${r} ${r} 0 1 1 ${arcEnd.x.toFixed(2)} ${arcEnd.y.toFixed(2)}`;
  const arcTotalLen = (sweepDeg / 360) * 2 * Math.PI * r;

  const displayNum = (cfg.minValue + span * clampedRatio).toFixed(cfg.decimals);
  const ticks = [0, 0.25, 0.5, 0.75, 1];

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
              top: 82,
              left: 120,
              right: 120,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 54,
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
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: cfg.title ? 56 : 0,
            paddingBottom: 60,
            opacity: enterProgress,
            transform: `scale(${0.94 + enterProgress * 0.06})`,
          }}
        >
          <div style={{ position: 'relative', width: 680, height: 560 }}>
            <svg
              width={680}
              height={560}
              viewBox="0 0 680 560"
              style={{ overflow: 'visible' }}
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={`gauge-grad-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={cfg.zones[0]} />
                  <stop offset="50%" stopColor={cfg.zones[1]} />
                  <stop offset="100%" stopColor={cfg.zones[2]} />
                </linearGradient>
              </defs>

              <path
                d={arcPath}
                fill="none"
                stroke="rgba(248, 250, 252, 0.12)"
                strokeWidth={34}
                strokeLinecap="round"
              />

              <path
                d={arcPath}
                fill="none"
                stroke={`url(#gauge-grad-${uid})`}
                strokeWidth={34}
                strokeLinecap="round"
                strokeDasharray={`${(clampedRatio * arcTotalLen).toFixed(
                  1,
                )} ${arcTotalLen.toFixed(1)}`}
              />

              {ticks.map((tickFrac) => {
                const deg = startDeg + tickFrac * sweepDeg;
                const p1 = polarToCartesian(deg, r - 38);
                const p2 = polarToCartesian(deg, r - 22);
                const labelPos = polarToCartesian(deg, r - 64);
                const tickVal = Math.round(cfg.minValue + span * tickFrac);
                return (
                  <g key={`tick-${tickFrac}`}>
                    <line
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke="rgba(248, 250, 252, 0.45)"
                      strokeWidth={3}
                      strokeLinecap="round"
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y + 7}
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize={22}
                      fontWeight={700}
                      fontFamily={cfg.monoFontFamily}
                    >
                      {tickVal}
                    </text>
                  </g>
                );
              })}

              <g transform={`translate(${cx}, ${cy}) rotate(${needleDeg})`}>
                <polygon points="-8,24 8,24 3,-198 -3,-198" fill="#F8FAFC" />
                <circle cx={0} cy={0} r={22} fill="#F8FAFC" />
                <circle cx={0} cy={0} r={10} fill={cfg.accentColor} />
              </g>
            </svg>

            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 376,
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 108,
                  fontWeight: 900,
                  lineHeight: 1.05,
                  fontVariantNumeric: 'tabular-nums',
                  color: '#FACC15',
                  textShadow: '0 8px 32px rgba(250, 204, 21, 0.28)',
                }}
              >
                {cfg.valuePrefix}
                {displayNum}
                <span style={{ fontSize: 52, marginLeft: 6, color: '#F8FAFC' }}>
                  {cfg.unit}
                </span>
              </div>
              {cfg.metricLabel ? (
                <div
                  style={{
                    marginTop: 12,
                    fontFamily: cfg.fontFamily,
                    fontSize: 34,
                    fontWeight: 700,
                    color: '#94A3B8',
                    letterSpacing: '0.03em',
                  }}
                >
                  {cfg.metricLabel}
                </div>
              ) : null}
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
