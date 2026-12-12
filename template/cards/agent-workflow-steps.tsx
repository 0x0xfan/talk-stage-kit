import React from 'react';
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

  muted: false,
  sfxVolume: 0.56,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
  key_mech: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAFAAADxQBZWVlZWVlZWVlZWVlZWVlZWVlZg4ODg4ODg4ODg4ODg4ODg4ODg4OsrKysrKysrKysrKysrKysrKysrNbW1tbW1tbW1tbW1tbW1tbW1tbW//////////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAPiAAAAAAAAA8UJ3W9VAAAAAAD/+zDEAAAG5Lk/FBKAASKVbPMSMAAg1CwAApmN3m5AUhGzn85/kb85CVO//+hG853U5zuh3IRhMBw+gDh8+sHwO+J3g/ky74nHA+/L2CUlz/W0ptAAApASPDaAVttr6Uj6ySE0UC5jinjDMD1MM7717QS2PPTmZ3jl5oT+WbbRYxssAhIsFxLLB+811tZvQs2FG/+Nva5pdnpdbpL/+zLEA4AIbKmXuMKAEQ0XLTeeMABG0IhQKAADBrY2IXG1tfi/QpPs8CCjlVCC8yFfdRgo0SpZRN2nRDWcvsfSrspP2FHqLoP1cuaBAEGf8GFW3zTXapogrg4yRnuZBc0NQw85Fa4rtU21LIzLHQCFL7r+vgi/6qqa1Yf/+q1abQ/PXP+M2pS51aGFQLJp57+sGg7/agmpJZD2AwDV//syxAQACDSvT4ewYcEcFGh1hgw4DiHVWBUxKxROhJD10tH13T1t5dfhSpq35lavxuZl9azaL/P+kgo9V3LWSch4IUwMiYl6FZH2rds8eCXY9bY40iwACwRBCFEO5SEojiSZmRaqiTD2WeVRQPhaoGwshWwZn3bNRP+7PtDtyWn+mGHKdX81+DrGlUl6KgVv/qS0avyVAbkcbV9bAP/7MsQDgAhYVTmMJGWBAQvkAYYMUabJDNDuUzixHgqdUGyUUqC7BEhx1ptsskjKVmFLMqMZ0o06CR6tEOpWTGQ0PMKaw4E4wAtcRLK/mUlXrOATR1XDfhDGUrpkIHATlNmwwEGwzkzKarHJuqjsdDHCy37xRPoUNGmus2Kytz/k7x+9+NhNNiuXv9r5f/3/jaI0eD3YWOy0bWAwCAL/+zDEBgEH+FUIDJhjCL8EVBj0pFBEiYSpjX8KTNV4zqvVqqTCv5jlC8Lcx8+TbJIFBTTTsTYWUJ435/xNhQn4u/9f/+b02E+bFBIQElHMVZPA2EB4lRIioeXUXUXCAkNP4LBIXFWapoVFBYW/6xUWEgef7f/xYXFVTEFNRTMuMTAxIChiZXRhIDMpVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  check_ok: 0.28,
  key_mech: 0.095,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'check_ok', frame: 16, vol: 0.44, rate: 0.96 }, // 第 1 步排查完成打勾亮灯
  { name: 'check_ok', frame: 38, vol: 0.46 }, // 第 2 步核验完成打勾亮灯
  { name: 'check_ok', frame: 59, vol: 0.48, rate: 1.04 }, // 第 3 步入库完成打勾亮灯
  { name: 'check_ok', frame: 81, vol: 0.52, rate: 1.08 }, // 第 4 步汇总完成打勾亮灯
  { name: 'key_mech', frame: 96, vol: 0.28, rate: 0.96 }, // 底部结论流式打字节拍 #1
  { name: 'key_mech', frame: 106, vol: 0.28, rate: 1.02 }, // 底部结论流式打字节拍 #2
  { name: 'key_mech', frame: 116, vol: 0.28, rate: 0.99 }, // 底部结论流式打字节拍 #3
  { name: 'key_mech', frame: 126, vol: 0.28, rate: 1.05 }, // 底部结论流式打字节拍 #4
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
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
