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
  durationInFrames: 138,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '永远别只靠一条单线路赚钱：过载时必须有冗余保险接管',
  sourceLabel: '核心营收源头',
  mainLineTitle: '单一孤立通道（风控/封号过载熔断）',
  backupLineTitle: '多节点冗余通道（毫秒级自动吸合续流）',
  loadLabel: '系统持续稳定出单',
  footerText: '单线依赖一断全灭 · 提前布好冗余通道，风控冲击也能稳如泰山',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.66,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  alert_warn: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA8HV6pzAAAAAAD/+zDEAAAHBE0MFaSACRWLZ1M5AAAzZ80qs1qkBNzAKDlZj7eD2SgMtN5QOhANcaBRB7I3P/XCgIChhMVgmCZOghCEIQhBuYeHh4YAAAAABIACzkogARgQOCgyBSPLBANbtsweI07Tk5BBQCAeSMDhxlSli0lcqnJh0HLwwAXwGUiiZpECCCQtAo4uUct7WT5iZrU2AAABTJaJg87/+zLEBINIQFU4fcyAIQgJpk3PbIBnZSOmeZmnZtj3GUQwYbBAOQKlIOHBggDSF6TAwJGhFCzAkfu7HoTyZhz6GBv05GXf/4Ytbj88t24igNXAwIMi9k/6ZDK4PNrfA2xgeQMMAZSLnJn5CNCEEMfLdK2DEQopFzE14iJKSXPb7psdvLbeT4If3n8/d+cXqcmKAAABPUkBAwHjMQkQ//syxAaDSIRTNG7p5yEdDGbN7Rz1YCjGYdf4YxQ2YNCEFxRoUwsUBVcyJiOofCmleiuyTeuFv1Z5oYg8GgMuDgoGqdszQw7dsqtm1UmAWFEIAAEHnMT4DQwFgLzBRMANK8IUwSQDAscDbhaUKixaC1AGkz2oEcwIGOKuX/Drdu7ZBb4qS/i/YMcvUBrsBJnE/xx8yiwAB5UzzBq0Tv/7MsQEg0icUS5O+2QBBwnlQd9shJoCwULhjDeBwCh0GCuAaX4CWkQgJgwWDil8BDBmWBjgkDATdiveDwTp0ERbC81NcILfjf8/57tSWjWb0KpA0HTDa8TroczBgcjFbODdFFSMA8DcOHQkZIhcHEJEALrGKs1gFSIFHw2wNiEuVDxVJ7bZYA6bNn7e87z8rX0ElUAT+MMzC4I5Mfb/+zDEBQNH/EkmLHtAmPoH4sK48AAJ0wNAkjDtQuNKEWoVBBMREH1I8aMUPFjDNjbXwUxUsNXuDoMEMxc2xDcHZtrRdcmz//9V47QgAxkcaGMkya8ZIdXTiuyPBpYzomTEA2MHB4eL5igPpCGAQMDgcFAaYOBJfkICVi2qXylVrinoj5XRiyodg0r/5o0CGNgc/+xOH8ypqBZ/0/n/+zLECQAHWJMQGbiAAV+H5Ws68ACKATebwG2KQ/FKDJlD/IgQc+h/5FzeZl//83AYeb+XcBHf8MKDBR3/pAAgEAgQFAgFggYAMCglM0WRMQlgNsJ8MPIGNb7cEmrYeZLgcCgLNvhUMHAVMIw3FhTMNQZEguMMARVU2nxZhbBxRnPWWS91GNaE335362X/6v/uts+v/10AAA4AAAAC//syxAOCR4xFM13WACjxiOSFn2wMUAAcGxpOrYQDBgSDJ5kNRhcHoKAotqMgYJAQ35gSILZREBIGECXxdcUgwWhrGyw93URalejQXmZ1xnhHjGA4C4YSYxp0sAWJXnpOIYBiBoAxS5BwXY4xg62EvsSGg3ZACJcToiDKNfbFf7qYotwV2u6hACQAAHQHxkhk1lAEBh4mKmvoCuNK5//7MsQLAsdYQyzIe2Bg4ohlga9sDCo8NBYqZBxgSCwIYVYTF40DLMSSDxcp7GwIU2VH8dYbp+anV7QCIMNTMZIqQwIAdTEzZDNEQMkxcUOoFFhA4XFkEEiJ240PBZnzCLE7KVnTaOsyk5I9Mo7r/ov7eSphYiCQMAg5ksBxmE1ZiYEwspoVQAJMw4aMKbRYXBNGZ2SO6ZjnDTiQcjj/+zDEFQLHLEMmD28E6NYIJVXdmLUsvNaJHSx8GI8y+Ys/KeThQoMKxnN846MlwzOuNlPoxJNqJg2PLeGPGha8diQcShYGNIXUmGiyelRJsoS5M0Se7POzR2FI8DA0GgMNuYJAjBjIRYGaSIgZZJnPoABBzQx0wIBBGGFQkLgB4ocBSAmEsfATq+BoZFmpvfbdanSYEEph+aGhOJT/+zLEIQPHJEEkD23k4OqII8HPbAiYGgOhrcpaGX0F0cPoiAmLfmSCichsACEVxC3m3kTwqV1F3rdYwHBtIrLRa1ue+a6RrQCFxhCnpj3ORgCm5m8RzmRkHeYOwgwVcAyojR6NJvjIwQwSJHiJdKC2Zc1+Ulm9p11X9fVv/Zya8YTIydaPeGE+Zn/0dKiOeqeAm5jCJoTCBE3mkfod//syxCsDxug/Gg77YgjqhiKB3WCQFlJlMXFhlL6ffd8npnQmWAyW/alejp/d/0//0DGUz8NTIo8M9PU0skjl8GDmuQBAs+VUltB4ZekKiV2pbhEodpYZiuNK4GQVdEQKhrlTst//vLPLVUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsQ2A8cEMQgNcwCAAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
  spark_zap: 'data:audio/mpeg;base64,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',
  gear_ratchet: 'data:audio/mpeg;base64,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',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  alert_warn: 0.28,
  spark_zap: 0.32,
  gear_ratchet: 0.28,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'alert_warn', frame: 22, vol: 0.54 }, // PCB 主线负载飙红过载告警
  { name: 'spark_zap', frame: 54, vol: 0.72 }, // 主线保险丝火花熔断切断
  { name: 'gear_ratchet', frame: 72, vol: 0.58 }, // 底部绿色冗余备用通路合闸
  { name: 'check_ok', frame: 90, vol: 0.56 }, // 系统零停摆续电保障亮灯
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.66, overrides }) => {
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

export default function CircuitBreakerFuse(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const overloadP = interpolate(frame, [20, 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const isBlown = frame >= 56;

  const switchP = interpolate(frame, [62, 84], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const footP = spring({
    frame: Math.max(0, frame - 90),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const flowDash = (frame * 7) % 44;

  return (
    <AbsoluteFill style={{ background: '#071411', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 45%, #0D2922 0%, #06100D 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Subtle PCB traces background */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.12,
            backgroundImage:
              'linear-gradient(#34D399 1px, transparent 1px), linear-gradient(90deg, #34D399 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 56,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Circuit SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Main Top Line (splits into broken gap at x=960) */}
          <path d="M 380 540 L 490 540 L 560 365 L 885 365" fill="none" stroke={isBlown ? '#EF4444' : '#FACC15'} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 1035 365 L 1360 365 L 1430 540 L 1540 540" fill="none" stroke={isBlown ? '#334155' : '#FACC15'} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />

          {/* Intact vs Blown Fuse wire */}
          {!isBlown ? (
            <path
              d="M 885 365 Q 960 335 1035 365"
              fill="none"
              stroke={overloadP > 0.5 ? '#EF4444' : '#FDE047'}
              strokeWidth={8 + overloadP * 4}
            />
          ) : (
            <g>
              <line x1="885" y1="365" x2="932" y2="335" stroke="#EF4444" strokeWidth="8" strokeLinecap="round" />
              <line x1="1035" y1="365" x2="988" y2="395" stroke="#EF4444" strokeWidth="8" strokeLinecap="round" />
              <circle cx="960" cy="365" r="36" fill="rgba(239, 68, 68, 0.25)" stroke="#EF4444" strokeWidth="4" strokeDasharray="8 6" />
            </g>
          )}

          {/* Backup Bottom Line */}
          <path d="M 380 540 L 490 540 L 560 725 L 885 725" fill="none" stroke={switchP > 0.4 ? '#10B981' : '#334155'} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 1035 725 L 1360 725 L 1430 540 L 1540 540" fill="none" stroke={switchP > 0.8 ? '#10B981' : '#334155'} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />

          {/* Moving Breaker Knife Switch [885..1035, y=725] */}
          <line
            x1="885"
            y1="725"
            x2={1035}
            y2={interpolate(switchP, [0, 1], [645, 725])}
            stroke={switchP > 0.8 ? '#34D399' : '#94A3B8'}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <circle cx="885" cy="725" r="12" fill="#E2E8F0" />
          <circle cx="1035" cy="725" r="12" fill={switchP > 0.8 ? '#34D399' : '#64748B'} />

          {/* Green current pulses once switched */}
          {switchP > 0.8 && (
            <path
              d="M 380 540 L 490 540 L 560 725 L 1360 725 L 1430 540 L 1540 540"
              fill="none"
              stroke="#6EE7B7"
              strokeWidth="6"
              strokeDasharray="20 24"
              strokeDashoffset={-flowDash}
            />
          )}
        </svg>

        {/* Source Block (Left) */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 430,
            width: 270,
            height: 220,
            borderRadius: 24,
            background: '#0F172A',
            border: '3px solid #38BDF8',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: 22,
            boxSizing: 'border-box',
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 800, color: '#7DD3FC', marginBottom: 10 }}>POWER SOURCE</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.3 }}>
            {cfg.sourceLabel}
          </div>
        </div>

        {/* Load Block (Right) */}
        <div
          style={{
            position: 'absolute',
            right: 110,
            top: 430,
            width: 270,
            height: 220,
            borderRadius: 24,
            background: switchP > 0.8 ? 'linear-gradient(155deg, #064E3B, #022C22)' : '#0F172A',
            border: `3px solid ${switchP > 0.8 ? '#34D399' : '#FACC15'}`,
            boxShadow: switchP > 0.8 ? '0 0 46px rgba(16, 185, 129, 0.36)' : 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: 22,
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 21,
              fontWeight: 900,
              color: switchP > 0.8 ? '#34D399' : '#FACC15',
              marginBottom: 10,
            }}
          >
            {switchP > 0.8 ? 'ONLINE · 续电成功' : isBlown ? '瞬时切路中...' : 'RUNNING'}
          </div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.3 }}>
            {cfg.loadLabel}
          </div>
        </div>

        {/* Top Main Fuse Label */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 230,
            transform: 'translateX(-50%)',
            padding: '14px 32px',
            borderRadius: 14,
            background: isBlown ? 'rgba(220, 38, 38, 0.24)' : 'rgba(30, 41, 59, 0.88)',
            border: `2px solid ${isBlown ? '#EF4444' : '#FACC15'}`,
            fontSize: 28,
            fontWeight: 900,
            color: isBlown ? '#FCA5A5' : '#FEF08A',
            whiteSpace: 'nowrap',
          }}
        >
          {isBlown ? '✕ 主路过载熔断：幸好未烧毁底层资产' : cfg.mainLineTitle}
        </div>

        {/* Bottom Backup Switch Label */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 785,
            transform: 'translateX(-50%)',
            padding: '14px 32px',
            borderRadius: 14,
            background: switchP > 0.8 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(30, 41, 59, 0.85)',
            border: `2px solid ${switchP > 0.8 ? '#34D399' : '#475569'}`,
            fontSize: 28,
            fontWeight: 900,
            color: switchP > 0.8 ? '#ECFDF5' : '#CBD5E1',
            whiteSpace: 'nowrap',
          }}
        >
          {switchP > 0.8 ? '✓ 冗余备份已合闸：0.2 秒无缝续流' : cfg.backupLineTitle}
        </div>

        {/* Bottom Verdict */}
        <div
          style={{
            position: 'absolute',
            left: 220,
            right: 220,
            bottom: 52,
            padding: '18px 40px',
            borderRadius: 16,
            background: 'rgba(15, 23, 42, 0.9)',
            border: '2px solid rgba(52, 211, 153, 0.5)',
            textAlign: 'center',
            fontSize: 28,
            fontWeight: 900,
            color: '#D1FAE5',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 16}px)`,
          }}
        >
          {cfg.footerText}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
