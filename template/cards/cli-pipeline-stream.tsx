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
  durationInFrames: 135,
};

export type CliStage = {
  step: string;
  label: string;
  ms: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_STAGES: CliStage[] = [
  { step: '[1/4]', label: '拉取上游实时报价表', ms: '340ms' },
  { step: '[2/4]', label: '过滤低毛利与缺货 SKU', ms: '520ms' },
  { step: '[3/4]', label: '重算净利率并自动改价', ms: '680ms' },
  { step: '[4/4]', label: '推送至多端自动履约池', ms: '790ms' },
];

export const CONFIG = {
  title: '一条终端流水线命令，自动跑完四道苦力活',
  command: '$ auto-kit pipeline --sync --filter-margin=35',
  stages: DEFAULT_STAGES,
  jsonPairs: [
    ['scannedTotal', '1,420'],
    ['qualifiedItems', '68'],
    ['avgMarginPct', '"54.2%"'],
    ['syncStatus', '"ALL_LIVE"'],
  ],
  summaryLine: '✓ Pipeline finished in 2.33s (0 errors)',
  background: '#070B12',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.58,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  key_enter: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAGAAAEYgBNTU1NTU1NTU1NTU1NTU1NcHBwcHBwcHBwcHBwcHBwcHCUlJSUlJSUlJSUlJSUlJSUuLi4uLi4uLi4uLi4uLi4uLjc3Nzc3Nzc3Nzc3Nzc3Nzc3P////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAUvAAAAAAAABGKq9a4XAAAAAAD/+zDEAAAHVMszNBEACRMN8rcYYAIAUAoAAD4AYAf/+d/56NOc6AYt0JOdDnkZTnnO/oQDOeQIIJIQjav9TizkAwMsACP/wBkA74Bg74DIBtLWNdtttZJAgmJAKABWw5hplKOB2JLOTJaLDPXxJLn5lmiwinR3c6ZIsg/7a+72LOJJ2t0Egt7uJgK/v6xV7TP/lgRDiimbZgROciz/+zLEA4AIdEVRHYGAAQsLqPGGCHC4rssReT6F8b81YlUin7j9VQzKQoFd1UiJgZy8sKHhp0FQmeFQlDctBo65r2CUqdYIgKdsoJOcWf9L9HDQwKEjTqloBA0FVYA19kJRj8AERJqlJQfGyVxg5guEOWBzBc0piQpQ3BvJNDrEPHnFjyIVEThhm0AqLIXbJPauxmu5dQpCZmQl14CG//syxAQACHyHQYwkYcEPFGlw9I2eY8oJCwJBtdkVi4BlA6iPvOiGDKSohqPeHtkakdll8qVXyPuYm0j4wcNRR50JrLSuzNsvhVqkMrnSSffeHI3I2wakAsBHo275anP9Jnk3IhkMtKAeSFqQhtxPRO1UyDw/jkamjzyNLDR52bE+RH8nUmvZhWix4KB8YbcqFEXYTMIAKkAPwAwuwP/7MsQEAAh4cy81pIAI74vlmzBQAORP7a13HkIhrF4YlDUjnYZrrwBNAjiVMMfNRS9TxZOiqUaz/wrKyUfisWiqXwysY81EVUuvEU4s6///6AAlRkAAQAGDueJWft/sLkUoZRutTWK9NW6Jiw1bAKpToatBZG16MowLHnXBhkki51MkScrLmg/S1Hu/TSikGg2JBYNhEEQAAAABPQf/+zDECAAJlK09uLaAAK2A5GuYMAKGgzydUb5vw/zU3MuXDjF5fl8xSL+tHxCh+EgC6HsxPDiLx345CiNwLYJYHLVmSn/JAfh9KRLFhvEQv6TIAErElJNUABA1sDSQkRInkWrMuLEaMeIzIMsI7yvRsCrCJk9/T70pv72f6ABEhtOcAao+C1QkCuJAoOEscgVr9uypHNW/d/+K+L7/+zLED4PEXBb+54hiAAAANIAAAASW+z/STEFNRTMuMTAxIChiZXRhIDMpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq',
  key_mech: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAFAAADxQBZWVlZWVlZWVlZWVlZWVlZWVlZg4ODg4ODg4ODg4ODg4ODg4ODg4OsrKysrKysrKysrKysrKysrKysrNbW1tbW1tbW1tbW1tbW1tbW1tbW//////////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAPiAAAAAAAAA8UJ3W9VAAAAAAD/+zDEAAAG5Lk/FBKAASKVbPMSMAAg1CwAApmN3m5AUhGzn85/kb85CVO//+hG853U5zuh3IRhMBw+gDh8+sHwO+J3g/ky74nHA+/L2CUlz/W0ptAAApASPDaAVttr6Uj6ySE0UC5jinjDMD1MM7717QS2PPTmZ3jl5oT+WbbRYxssAhIsFxLLB+811tZvQs2FG/+Nva5pdnpdbpL/+zLEA4AIbKmXuMKAEQ0XLTeeMABG0IhQKAADBrY2IXG1tfi/QpPs8CCjlVCC8yFfdRgo0SpZRN2nRDWcvsfSrspP2FHqLoP1cuaBAEGf8GFW3zTXapogrg4yRnuZBc0NQw85Fa4rtU21LIzLHQCFL7r+vgi/6qqa1Yf/+q1abQ/PXP+M2pS51aGFQLJp57+sGg7/agmpJZD2AwDV//syxAQACDSvT4ewYcEcFGh1hgw4DiHVWBUxKxROhJD10tH13T1t5dfhSpq35lavxuZl9azaL/P+kgo9V3LWSch4IUwMiYl6FZH2rds8eCXY9bY40iwACwRBCFEO5SEojiSZmRaqiTD2WeVRQPhaoGwshWwZn3bNRP+7PtDtyWn+mGHKdX81+DrGlUl6KgVv/qS0avyVAbkcbV9bAP/7MsQDgAhYVTmMJGWBAQvkAYYMUabJDNDuUzixHgqdUGyUUqC7BEhx1ptsskjKVmFLMqMZ0o06CR6tEOpWTGQ0PMKaw4E4wAtcRLK/mUlXrOATR1XDfhDGUrpkIHATlNmwwEGwzkzKarHJuqjsdDHCy37xRPoUNGmus2Kytz/k7x+9+NhNNiuXv9r5f/3/jaI0eD3YWOy0bWAwCAL/+zDEBgEH+FUIDJhjCL8EVBj0pFBEiYSpjX8KTNV4zqvVqqTCv5jlC8Lcx8+TbJIFBTTTsTYWUJ435/xNhQn4u/9f/+b02E+bFBIQElHMVZPA2EB4lRIioeXUXUXCAkNP4LBIXFWapoVFBYW/6xUWEgef7f/xYXFVTEFNRTMuMTAxIChiZXRhIDMpVVVVVVVVVVVVVVVVVVVVVVU=',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  key_enter: 0.114,
  key_mech: 0.095,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'key_enter', frame: 14, vol: 0.46 }, // 启动 CLI 流水线任务
  { name: 'key_mech', frame: 32, vol: 0.28, rate: 0.96 }, // JSON 清洗结果行 #1 吐出
  { name: 'key_mech', frame: 48, vol: 0.28, rate: 1.02 }, // JSON 清洗结果行 #2 吐出
  { name: 'key_mech', frame: 64, vol: 0.28, rate: 1.07 }, // JSON 清洗结果行 #3 吐出
  { name: 'check_ok', frame: 82, vol: 0.56 }, // 全量入库完成汇总亮灯
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.58, overrides }) => {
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

export default function CliPipelineStream(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const termPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const donePop = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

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
          background:
            'radial-gradient(ellipse 85% 75% at 50% 45%, #121B2E 0%, #070B12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 110,
            right: 110,
            fontSize: 54,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Split-pane terminal window */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 204,
            width: 1700,
            height: 756,
            borderRadius: 24,
            background: '#0D131F',
            border: '1.5px solid rgba(148,163,184,0.26)',
            boxShadow: '0 30px 76px rgba(0,0,0,0.65)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            opacity: termPop,
            transform: `translateY(${(1 - termPop) * 20}px)`,
          }}
        >
          {/* Terminal top bar */}
          <div
            style={{
              height: 76,
              background: '#161F30',
              borderBottom: '1px solid rgba(148,163,184,0.18)',
              padding: '0 32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ width: 15, height: 15, borderRadius: '50%', background: '#EF4444' }} />
              <span style={{ width: 15, height: 15, borderRadius: '50%', background: '#F59E0B' }} />
              <span style={{ width: 15, height: 15, borderRadius: '50%', background: '#10B981' }} />
              <span
                style={{
                  marginLeft: 18,
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 23,
                  fontWeight: 800,
                  color: '#38BDF8',
                }}
              >
                {cfg.command}
              </span>
            </div>
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 19,
                fontWeight: 800,
                color: '#34D399',
              }}
            >
              zsh · worker-01
            </span>
          </div>

          {/* Two panes */}
          <div style={{ flex: 1, display: 'flex' }}>
            {/* Left pane: 4 pipeline stages */}
            <div
              style={{
                flex: 1.12,
                borderRight: '1.5px solid rgba(148,163,184,0.16)',
                padding: '34px 36px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                {cfg.stages.map((st, si) => {
                  const sStart = 14 + si * 15;
                  const sEnd = sStart + 16;
                  const prog = interpolate(frame, [sStart, sEnd], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                    easing: Easing.out(Easing.cubic),
                  });
                  const isDone = prog >= 0.99;
                  const isStarted = prog > 0.02;

                  return (
                    <div
                      key={`cli-s-${si}`}
                      style={{
                        opacity: isStarted ? 1 : 0.28,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: 12,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span
                            style={{
                              fontFamily: cfg.monoFontFamily,
                              fontSize: 23,
                              fontWeight: 900,
                              color: isDone ? '#34D399' : '#38BDF8',
                            }}
                          >
                            {st.step}
                          </span>
                          <span
                            style={{
                              fontSize: 27,
                              fontWeight: 800,
                              color: '#F1F5F9',
                            }}
                          >
                            {st.label}
                          </span>
                        </div>
                        <span
                          style={{
                            fontFamily: cfg.monoFontFamily,
                            fontSize: 21,
                            fontWeight: 800,
                            color: isDone ? '#34D399' : '#64748B',
                          }}
                        >
                          {isDone ? `✓ ${st.ms}` : `${Math.round(prog * 100)}%`}
                        </span>
                      </div>

                      <div
                        style={{
                          height: 16,
                          borderRadius: 8,
                          background: 'rgba(148,163,184,0.14)',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            width: `${(prog * 100).toFixed(1)}%`,
                            borderRadius: 8,
                            background: isDone
                              ? 'linear-gradient(90deg, #10B981, #34D399)'
                              : 'linear-gradient(90deg, #2563EB, #38BDF8)',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div
                style={{
                  padding: '16px 24px',
                  borderRadius: 14,
                  background: 'rgba(16,185,129,0.14)',
                  border: '1.5px solid rgba(52,211,153,0.45)',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 23,
                  fontWeight: 900,
                  color: '#34D399',
                  opacity: donePop,
                  transform: `translateY(${(1 - donePop) * 10}px)`,
                }}
              >
                {cfg.summaryLine}
              </div>
            </div>

            {/* Right pane: Live JSON output */}
            <div
              style={{
                flex: 0.88,
                background: '#090D16',
                padding: '34px 38px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 20,
                    fontWeight: 800,
                    color: '#64748B',
                    marginBottom: 22,
                  }}
                >
                  // 实时结构化输出 · output.json
                </div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 28,
                    fontWeight: 700,
                    color: '#94A3B8',
                    lineHeight: 1.9,
                  }}
                >
                  <div>{'{'}</div>
                  {cfg.jsonPairs.map(([jk, jv], ji) => {
                    const jp = spring({
                      frame: Math.max(0, frame - (28 + ji * 15)),
                      fps,
                      config: { damping: 16, stiffness: 175 },
                    });
                    return (
                      <div
                        key={`jp-${ji}`}
                        style={{
                          paddingLeft: 32,
                          opacity: jp,
                          transform: `translateX(${(1 - jp) * 16}px)`,
                        }}
                      >
                        <span style={{ color: '#7DD3FC' }}>{`"${jk}"`}</span>
                        <span style={{ color: '#64748B' }}>: </span>
                        <span
                          style={{
                            color: ji >= 2 ? '#34D399' : '#FBBF24',
                            fontWeight: 900,
                          }}
                        >
                          {jv}
                        </span>
                        {ji < cfg.jsonPairs.length - 1 ? ',' : ''}
                      </div>
                    );
                  })}
                  <div>{'}'}</div>
                </div>
              </div>

              <div
                style={{
                  borderRadius: 18,
                  background: 'rgba(30,41,59,0.72)',
                  border: '1px solid rgba(148,163,184,0.2)',
                  padding: '22px 26px',
                  opacity: donePop,
                }}
              >
                <div style={{ fontSize: 21, fontWeight: 700, color: '#94A3B8' }}>
                  人工等价工时对比
                </div>
                <div
                  style={{
                    fontSize: 32,
                    fontWeight: 900,
                    color: '#FACC15',
                    marginTop: 6,
                  }}
                >
                  2.5 小时手工 → 2.33 秒搞定
                </div>
              </div>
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
