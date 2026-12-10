import React from 'react';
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
  durationInFrames: 135,
};

export type TactileTheme = 'paper' | 'darkroom';

export type RedactLineItem = {
  prefix?: string;
  secret: string;
  suffix?: string;
  revealAtFrame?: number;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const DEFAULT_LINES: RedactLineItem[] = [
  { prefix: '第一步：真实采购底价只有', secret: '每天 ¥0.58', suffix: '而不是包月 ¥38' },
  { prefix: '第二步：靠前端低价引流，锁住', secret: '34.2% 复购钩子' },
  { prefix: '第三步：长周期升级单净毛利', secret: '高达 44%', suffix: '才是核心利润池' },
];

export const CONFIG = {
  lines: DEFAULT_LINES,
  headline: '撕开行业隐瞒的三条真实成本线',
  theme: 'paper' as TactileTheme,
  accentColor: '#C83E2B',
  fontFamily: SYSTEM_SANS,
  startFrame: 0,
};

export default function RedactRevealBars(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);

  const isDark = cfg.theme === 'darkroom';
  const palette = isDark
    ? {
        bgGradient:
          'radial-gradient(ellipse 82% 70% at 50% 42%, #1C202A 0%, #0A0C10 80%)',
        surface: '#171A22',
        surfaceBorder: 'rgba(255, 255, 255, 0.12)',
        ink: '#F5F5F7',
        muted: 'rgba(245, 245, 247, 0.66)',
        accent: cfg.accentColor || '#FACC15',
        shadow: '0 26px 70px rgba(0, 0, 0, 0.52)',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 85% 75% at 50% 38%, #FAF9F4 0%, #E9E5DB 84%)',
        surface: '#FFFFFF',
        surfaceBorder: 'rgba(24, 24, 27, 0.10)',
        ink: '#18181B',
        muted: '#52525B',
        accent: cfg.accentColor || '#C83E2B',
        shadow: '0 22px 60px rgba(24, 24, 27, 0.14)',
      };

  const safeLines = (cfg.lines.length ? cfg.lines : DEFAULT_LINES).slice(0, 5);
  const count = Math.max(1, safeLines.length);
  const lead = Math.round(fps * 0.35);
  const revealDur = Math.max(10, Math.round(fps * 0.42));
  const usable = Math.max(1, total - lead - Math.round(fps * 0.8));
  const step = usable / count;

  const barColor = isDark ? '#F4F4F5' : '#141417';
  const secretBg = isDark ? 'rgba(250, 204, 21, 0.16)' : 'rgba(200, 62, 43, 0.11)';

  const cardEnter = spring({
    frame: t,
    fps,
    config: { damping: 20, stiffness: 150, mass: 0.9 },
  });
  const exitDur = Math.min(12, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  return (
    <AbsoluteFill style={{ background: palette.bgGradient, overflow: 'hidden' }}>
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
          fontFamily: cfg.fontFamily,
          opacity: exitOpacity,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '72px 160px 158px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 1460,
            backgroundColor: palette.surface,
            border: `1.5px solid ${palette.surfaceBorder}`,
            borderRadius: 24,
            boxShadow: palette.shadow,
            padding: '64px 80px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            gap: 38,
            opacity: cardEnter,
            transform: `translateY(${((1 - cardEnter) * 20).toFixed(2)}px)`,
          }}
        >
          {cfg.headline ? (
            <div
              style={{
                fontSize: 38,
                fontWeight: 800,
                color: palette.muted,
                paddingBottom: 22,
                borderBottom: `1.5px solid ${palette.surfaceBorder}`,
              }}
            >
              {cfg.headline}
            </div>
          ) : null}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
            {safeLines.map((line, i) => {
              const startAt = line.revealAtFrame ?? Math.round(lead + i * step);
              const revealed = interpolate(t, [startAt, startAt + revealDur], [0, 1], {
                ...CLAMP,
                easing: Easing.inOut(Easing.cubic),
              });

              return (
                <div
                  key={`${i}-${line.secret}`}
                  style={{
                    fontSize: 48,
                    fontWeight: 700,
                    lineHeight: 1.45,
                    color: palette.ink,
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'baseline',
                    gap: '0 10px',
                  }}
                >
                  {line.prefix ? <span>{line.prefix}</span> : null}
                  <span
                    style={{
                      position: 'relative',
                      display: 'inline-block',
                      padding: '2px 14px',
                      borderRadius: 8,
                      backgroundColor: revealed > 0.1 ? secretBg : 'transparent',
                    }}
                  >
                    <span
                      style={{
                        color: palette.accent,
                        fontWeight: 900,
                        visibility: revealed > 0 ? 'visible' : 'hidden',
                        clipPath:
                          revealed >= 1
                            ? undefined
                            : `inset(-20% ${((1 - revealed) * 100).toFixed(2)}% -20% -20%)`,
                      }}
                    >
                      {line.secret}
                    </span>
                    {revealed < 1 ? (
                      <span
                        style={{
                          position: 'absolute',
                          left: -4,
                          right: -4,
                          top: '8%',
                          bottom: '6%',
                          backgroundColor: barColor,
                          borderRadius: 6,
                          transformOrigin: 'right center',
                          transform: `scaleX(${(1 - revealed).toFixed(4)})`,
                        }}
                      />
                    ) : null}
                  </span>
                  {line.suffix ? <span>{line.suffix}</span> : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
