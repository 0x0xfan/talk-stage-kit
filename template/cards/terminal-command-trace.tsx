import React from 'react';
import {
  AbsoluteFill,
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
  durationInFrames: 126,
};

export type TerminalLogLine = {
  tag: string;
  text: string;
  tone?: 'info' | 'ok' | 'accent';
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_LOGS: TerminalLogLine[] = [
  { tag: '[1/3]', text: '已拉取待处理订单队列：120 条记录', tone: 'info' },
  { tag: '[2/3]', text: '正在校验核销凭证并自动回填流水...', tone: 'info' },
  { tag: '[OK]', text: '全部 120 单校验通过 · 0 异常拦截', tone: 'ok' },
  { tag: '[DONE]', text: '执行完毕：累计耗时 3.4s（节省人工 2.5 小时）', tone: 'accent' },
];

export const CONFIG = {
  title: '一条命令跑完原本两小时的人工活',
  prompt: '~/workspace $',
  command: 'node run-batch.mjs --orders 120 --auto-verify',
  logs: DEFAULT_LOGS,
  summaryBadge: '全流程 3.4 秒跑完 · 准确率 100%',
  background: '#090D16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.58,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  key_mech: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAFAAADxQBZWVlZWVlZWVlZWVlZWVlZWVlZg4ODg4ODg4ODg4ODg4ODg4ODg4OsrKysrKysrKysrKysrKysrKysrNbW1tbW1tbW1tbW1tbW1tbW1tbW//////////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAPiAAAAAAAAA8UJ3W9VAAAAAAD/+zDEAAAG5Lk/FBKAASKVbPMSMAAg1CwAApmN3m5AUhGzn85/kb85CVO//+hG853U5zuh3IRhMBw+gDh8+sHwO+J3g/ky74nHA+/L2CUlz/W0ptAAApASPDaAVttr6Uj6ySE0UC5jinjDMD1MM7717QS2PPTmZ3jl5oT+WbbRYxssAhIsFxLLB+811tZvQs2FG/+Nva5pdnpdbpL/+zLEA4AIbKmXuMKAEQ0XLTeeMABG0IhQKAADBrY2IXG1tfi/QpPs8CCjlVCC8yFfdRgo0SpZRN2nRDWcvsfSrspP2FHqLoP1cuaBAEGf8GFW3zTXapogrg4yRnuZBc0NQw85Fa4rtU21LIzLHQCFL7r+vgi/6qqa1Yf/+q1abQ/PXP+M2pS51aGFQLJp57+sGg7/agmpJZD2AwDV//syxAQACDSvT4ewYcEcFGh1hgw4DiHVWBUxKxROhJD10tH13T1t5dfhSpq35lavxuZl9azaL/P+kgo9V3LWSch4IUwMiYl6FZH2rds8eCXY9bY40iwACwRBCFEO5SEojiSZmRaqiTD2WeVRQPhaoGwshWwZn3bNRP+7PtDtyWn+mGHKdX81+DrGlUl6KgVv/qS0avyVAbkcbV9bAP/7MsQDgAhYVTmMJGWBAQvkAYYMUabJDNDuUzixHgqdUGyUUqC7BEhx1ptsskjKVmFLMqMZ0o06CR6tEOpWTGQ0PMKaw4E4wAtcRLK/mUlXrOATR1XDfhDGUrpkIHATlNmwwEGwzkzKarHJuqjsdDHCy37xRPoUNGmus2Kytz/k7x+9+NhNNiuXv9r5f/3/jaI0eD3YWOy0bWAwCAL/+zDEBgEH+FUIDJhjCL8EVBj0pFBEiYSpjX8KTNV4zqvVqqTCv5jlC8Lcx8+TbJIFBTTTsTYWUJ435/xNhQn4u/9f/+b02E+bFBIQElHMVZPA2EB4lRIioeXUXUXCAkNP4LBIXFWapoVFBYW/6xUWEgef7f/xYXFVTEFNRTMuMTAxIChiZXRhIDMpVVVVVVVVVVVVVVVVVVVVVVU=',
  key_enter: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAGAAAEYgBNTU1NTU1NTU1NTU1NTU1NcHBwcHBwcHBwcHBwcHBwcHCUlJSUlJSUlJSUlJSUlJSUuLi4uLi4uLi4uLi4uLi4uLjc3Nzc3Nzc3Nzc3Nzc3Nzc3P////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAUvAAAAAAAABGKq9a4XAAAAAAD/+zDEAAAHVMszNBEACRMN8rcYYAIAUAoAAD4AYAf/+d/56NOc6AYt0JOdDnkZTnnO/oQDOeQIIJIQjav9TizkAwMsACP/wBkA74Bg74DIBtLWNdtttZJAgmJAKABWw5hplKOB2JLOTJaLDPXxJLn5lmiwinR3c6ZIsg/7a+72LOJJ2t0Egt7uJgK/v6xV7TP/lgRDiimbZgROciz/+zLEA4AIdEVRHYGAAQsLqPGGCHC4rssReT6F8b81YlUin7j9VQzKQoFd1UiJgZy8sKHhp0FQmeFQlDctBo65r2CUqdYIgKdsoJOcWf9L9HDQwKEjTqloBA0FVYA19kJRj8AERJqlJQfGyVxg5guEOWBzBc0piQpQ3BvJNDrEPHnFjyIVEThhm0AqLIXbJPauxmu5dQpCZmQl14CG//syxAQACHyHQYwkYcEPFGlw9I2eY8oJCwJBtdkVi4BlA6iPvOiGDKSohqPeHtkakdll8qVXyPuYm0j4wcNRR50JrLSuzNsvhVqkMrnSSffeHI3I2wakAsBHo275anP9Jnk3IhkMtKAeSFqQhtxPRO1UyDw/jkamjzyNLDR52bE+RH8nUmvZhWix4KB8YbcqFEXYTMIAKkAPwAwuwP/7MsQEAAh4cy81pIAI74vlmzBQAORP7a13HkIhrF4YlDUjnYZrrwBNAjiVMMfNRS9TxZOiqUaz/wrKyUfisWiqXwysY81EVUuvEU4s6///6AAlRkAAQAGDueJWft/sLkUoZRutTWK9NW6Jiw1bAKpToatBZG16MowLHnXBhkki51MkScrLmg/S1Hu/TSikGg2JBYNhEEQAAAABPQf/+zDECAAJlK09uLaAAK2A5GuYMAKGgzydUb5vw/zU3MuXDjF5fl8xSL+tHxCh+EgC6HsxPDiLx345CiNwLYJYHLVmSn/JAfh9KRLFhvEQv6TIAErElJNUABA1sDSQkRInkWrMuLEaMeIzIMsI7yvRsCrCJk9/T70pv72f6ABEhtOcAao+C1QkCuJAoOEscgVr9uypHNW/d/+K+L7/+zLED4PEXBb+54hiAAAANIAAAASW+z/STEFNRTMuMTAxIChiZXRhIDMpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  key_mech: 0.095,
  key_enter: 0.114,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'key_mech', frame: 13, vol: 0.32, rate: 0.94 }, // 命令行字符键入波次 #1
  { name: 'key_mech', frame: 19, vol: 0.32, rate: 1.01 }, // 命令行字符键入波次 #2
  { name: 'key_mech', frame: 25, vol: 0.32, rate: 0.97 }, // 命令行字符键入波次 #3
  { name: 'key_mech', frame: 31, vol: 0.32, rate: 1.05 }, // 命令行字符键入波次 #4
  { name: 'key_mech', frame: 37, vol: 0.32, rate: 0.96 }, // 命令行字符键入波次 #5
  { name: 'key_mech', frame: 43, vol: 0.32, rate: 1.04 }, // 命令行字符键入波次 #6
  { name: 'key_enter', frame: 47, vol: 0.54 }, // 回车提交自动化脚本命令
  { name: 'check_ok', frame: 88, vol: 0.6 }, // 底部绿金 100% 交付横幅弹出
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

export default function TerminalCommandTrace(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const logs = (cfg.logs.length >= 2 ? cfg.logs : DEFAULT_LOGS).slice(0, 5);

  const winPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const chars = Array.from(cfg.command);
  const typedLen = Math.floor(
    interpolate(frame, [12, 46], [0, chars.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  );
  const visibleCmd = chars.slice(0, typedLen).join('');
  const cursorVisible = frame >= 10 && frame < 52 && frame % 14 < 8;

  const badgePop = spring({
    frame: Math.max(0, frame - 88),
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
          background: 'radial-gradient(ellipse 85% 75% at 50% 42%, #131D31 0%, #070A12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 160,
            right: 160,
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: winPop,
            transform: `translateY(${(1 - winPop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Terminal Window */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            right: 160,
            top: 205,
            height: 580,
            borderRadius: 24,
            background: '#0D131F',
            border: '1.5px solid rgba(56, 189, 248, 0.28)',
            boxShadow: '0 28px 80px rgba(0, 0, 0, 0.62)',
            overflow: 'hidden',
            opacity: winPop,
            transform: `scale(${0.94 + 0.06 * winPop})`,
          }}
        >
          {/* Title Bar */}
          <div
            style={{
              height: 68,
              background: '#161F33',
              borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
              display: 'flex',
              alignItems: 'center',
              padding: '0 30px',
              gap: 12,
            }}
          >
            <span style={{ width: 16, height: 16, borderRadius: '50%', background: '#EF4444' }} />
            <span style={{ width: 16, height: 16, borderRadius: '50%', background: '#F59E0B' }} />
            <span style={{ width: 16, height: 16, borderRadius: '50%', background: '#10B981' }} />
            <span
              style={{
                marginLeft: 20,
                fontFamily: cfg.monoFontFamily,
                fontSize: 22,
                fontWeight: 700,
                color: '#94A3B8',
              }}
            >
              automation-runner — zsh
            </span>
          </div>

          {/* Terminal Body */}
          <div style={{ padding: '40px 48px', display: 'flex', flexDirection: 'column', gap: 26 }}>
            {/* Prompt + Command */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 32,
                  fontWeight: 800,
                  color: '#34D399',
                }}
              >
                {cfg.prompt}
              </span>
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 32,
                  fontWeight: 700,
                  color: '#F8FAFC',
                }}
              >
                {visibleCmd}
                {cursorVisible ? (
                  <span
                    style={{
                      display: 'inline-block',
                      width: 16,
                      height: 34,
                      background: '#FACC15',
                      verticalAlign: 'middle',
                      marginLeft: 6,
                    }}
                  />
                ) : null}
              </span>
            </div>

            {/* Output Logs */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22, marginTop: 10 }}>
              {logs.map((lg, idx) => {
                const start = 50 + idx * 10;
                const lp = spring({
                  frame: Math.max(0, frame - start),
                  fps,
                  config: { damping: 18, stiffness: 180 },
                });
                const tagColor =
                  lg.tone === 'ok'
                    ? '#34D399'
                    : lg.tone === 'accent'
                      ? '#FACC15'
                      : '#38BDF8';
                const textColor = lg.tone === 'accent' ? '#FEF08A' : '#CBD5E1';

                return (
                  <div
                    key={`tl-${idx}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 18,
                      opacity: lp,
                      transform: `translateX(${(1 - lp) * 16}px)`,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: cfg.monoFontFamily,
                        fontSize: 28,
                        fontWeight: 900,
                        color: tagColor,
                        minWidth: 112,
                      }}
                    >
                      {lg.tag}
                    </span>
                    <span
                      style={{
                        fontSize: 30,
                        fontWeight: lg.tone === 'accent' ? 900 : 600,
                        color: textColor,
                      }}
                    >
                      {lg.text}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Verdict Pill */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            right: 160,
            top: 822,
            height: 108,
            borderRadius: 20,
            background: 'linear-gradient(90deg, #065F46 0%, #047857 100%)',
            border: '2.5px solid #34D399',
            boxShadow: '0 20px 50px rgba(16, 185, 129, 0.28)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 40,
            fontWeight: 900,
            color: '#FFFFFF',
            opacity: badgePop,
            transform: `translateY(${(1 - badgePop) * 16}px)`,
          }}
        >
          {cfg.summaryBadge}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
