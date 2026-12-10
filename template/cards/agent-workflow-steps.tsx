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
  durationInFrames: 150,
};

export type ProDemoTheme = 'darkroom' | 'paper';

export type AgentWorkflowStep = {
  label: string;
  resultTag?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const DEFAULT_AGENT_STEPS: AgentWorkflowStep[] = [
  { label: '检索同行高赞在售链接', resultTag: '提取 18 条样本' },
  { label: '比对源头卡券批发渠道价', resultTag: '底价 ¥0.42' },
  { label: '扣除平台费与退款损耗', resultTag: '综合费率 4.2%' },
  { label: '输出可复制单品利润模型', resultTag: '净利 82%' },
];

export const CONFIG = {
  headline: '四步自动拆出单品真实利润',
  steps: DEFAULT_AGENT_STEPS,
  conclusionLabel: '测算结论',
  conclusionText: '单笔进货 ¥0.42、售价 ¥2.90，扣费后纯利超过八成，可直接起号跑单。',
  theme: 'darkroom' as ProDemoTheme,
  accentColor: '#FACC15',
  fontFamily: SYSTEM_SANS,
  startFrame: 0,
};

export default function AgentWorkflowSteps(props?: Partial<typeof CONFIG>) {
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
          'radial-gradient(ellipse 84% 72% at 50% 40%, #1B202C 0%, #090B10 80%)',
        surface: '#151922',
        surfaceAlt: '#1D2230',
        surfaceBorder: 'rgba(255, 255, 255, 0.13)',
        ink: '#F8FAFC',
        muted: 'rgba(248, 250, 252, 0.72)',
        accent: cfg.accentColor || '#FACC15',
        success: '#22C55E',
        shadow: '0 26px 72px rgba(0, 0, 0, 0.54)',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 86% 76% at 50% 38%, #FAF9F4 0%, #EAE6DC 84%)',
        surface: '#FFFFFF',
        surfaceAlt: '#F7F5EF',
        surfaceBorder: 'rgba(24, 24, 27, 0.11)',
        ink: '#18181B',
        muted: '#52525B',
        accent: cfg.accentColor || '#C83E2B',
        success: '#16A34A',
        shadow: '0 22px 60px rgba(24, 24, 27, 0.14)',
      };

  const safeSteps = (cfg.steps.length ? cfg.steps : DEFAULT_AGENT_STEPS).slice(0, 4);
  const n = Math.max(1, safeSteps.length);
  const stepsEnd = Math.round(total * 0.58);
  const perStep = stepsEnd / n;
  const concludeStart = stepsEnd + 2;
  const streamDur = Math.max(16, Math.round(total * 0.28));

  const concludePop = spring({
    frame: Math.max(0, t - concludeStart),
    fps,
    config: { damping: 18, stiffness: 155, mass: 0.85 },
  });

  const chars = Array.from(cfg.conclusionText);
  const streamedCount = Math.floor(
    interpolate(t, [concludeStart + 3, concludeStart + 3 + streamDur], [0, chars.length], CLAMP),
  );
  const streamedText = chars.slice(0, streamedCount).join('');
  const isStreaming = t >= concludeStart + 3 && streamedCount < chars.length;

  const exitDur = Math.min(10, Math.round(total * 0.08));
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
          gap: 28,
          padding: '54px 160px 148px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            fontSize: 56,
            fontWeight: 900,
            color: palette.ink,
            textAlign: 'center',
            letterSpacing: '-0.02em',
          }}
        >
          {cfg.headline}
        </div>

        <div
          style={{
            width: '100%',
            maxWidth: 1460,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          {safeSteps.map((step, i) => {
            const startAt = Math.round(i * perStep);
            const doneAt = Math.round((i + 0.72) * perStep);
            const isStarted = t >= startAt;
            const isDone = t >= doneAt;
            const rowEnter = spring({
              frame: Math.max(0, t - startAt),
              fps,
              config: { damping: 20, stiffness: 170, mass: 0.8 },
            });
            const checkP = interpolate(t, [doneAt, doneAt + 8], [0, 1], {
              ...CLAMP,
              easing: Easing.out(Easing.cubic),
            });
            const spinDeg = (t - startAt) * 14;

            return (
              <div
                key={`${i}-${step.label}`}
                style={{
                  height: 92,
                  padding: '0 32px',
                  borderRadius: 18,
                  backgroundColor: isDone
                    ? isDark
                      ? 'rgba(34, 197, 94, 0.12)'
                      : 'rgba(22, 163, 74, 0.08)'
                    : palette.surface,
                  border: isDone
                    ? `1.5px solid ${palette.success}`
                    : isStarted
                      ? `1.5px solid ${palette.accent}`
                      : `1px solid ${palette.surfaceBorder}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 24,
                  opacity: isStarted ? 0.25 + 0.75 * rowEnter : 0.28,
                  transform: `translateY(${((1 - (isStarted ? rowEnter : 0)) * 16).toFixed(
                    2,
                  )}px)`,
                  boxSizing: 'border-box',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      backgroundColor: isDone ? palette.success : 'transparent',
                      border: isDone
                        ? 'none'
                        : isStarted
                          ? `3px solid ${palette.accent}33`
                          : `2px solid ${palette.surfaceBorder}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      position: 'relative',
                      flexShrink: 0,
                    }}
                  >
                    {isDone ? (
                      <svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                        <path
                          d="M5 12.5 L10 17.5 L19 7.5"
                          stroke="#FFFFFF"
                          strokeWidth={3.2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeDasharray={26}
                          strokeDashoffset={26 * (1 - checkP)}
                        />
                      </svg>
                    ) : isStarted ? (
                      <div
                        style={{
                          position: 'absolute',
                          inset: -3,
                          borderRadius: '50%',
                          border: '3px solid transparent',
                          borderTopColor: palette.accent,
                          transform: `rotate(${spinDeg}deg)`,
                        }}
                      />
                    ) : null}
                  </div>

                  <div
                    style={{
                      fontSize: 36,
                      fontWeight: 700,
                      color: palette.ink,
                    }}
                  >
                    {step.label}
                  </div>
                </div>

                {step.resultTag ? (
                  <div
                    style={{
                      fontSize: 32,
                      fontWeight: 800,
                      color: isDone ? palette.success : palette.muted,
                      opacity: isDone ? checkP : 0,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {step.resultTag}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        <div
          style={{
            width: '100%',
            maxWidth: 1460,
            minHeight: 164,
            padding: '28px 38px',
            borderRadius: 20,
            backgroundColor: palette.surfaceAlt,
            border: `2px solid ${palette.accent}`,
            boxShadow: palette.shadow,
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            opacity: concludePop,
            transform: `translateY(${((1 - concludePop) * 20).toFixed(2)}px)`,
          }}
        >
          <div
            style={{
              fontSize: 32,
              fontWeight: 800,
              color: palette.accent,
            }}
          >
            {cfg.conclusionLabel}
          </div>
          <div
            style={{
              fontSize: 38,
              fontWeight: 800,
              lineHeight: 1.42,
              color: palette.ink,
            }}
          >
            <span>{streamedText}</span>
            {isStreaming ? (
              <span
                style={{
                  display: 'inline-block',
                  width: 5,
                  height: 36,
                  marginLeft: 6,
                  verticalAlign: 'middle',
                  backgroundColor: palette.accent,
                  opacity: Math.floor(t / 5) % 2 === 0 ? 1 : 0.2,
                }}
              />
            ) : null}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
