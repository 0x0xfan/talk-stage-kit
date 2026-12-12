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
  durationInFrames: 126,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  riskCode: 'RISK-ALERT · #403',
  alertTitle: '高危动作警示：检测到非官方无限制并发脚本',
  riskDesc: '强行继续将直接触发平台风控限流、通道封禁，甚至扣罚店铺保证金。',
  safeBtn: '✓ 立即拦截 · 切合规限流通道',
  dangerBtn: '强行继续高危脚本',
  safeResultTitle: '✓ 高危隐患已拦截，已切换至官方合规通道',
  safeResultSub: '单日稳定安全跑单 · 零封控零扣罚风险',
  background: '#080C16',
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
  mouse_click: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAFAAADxQBZWVlZWVlZWVlZWVlZWVlZWVlZg4ODg4ODg4ODg4ODg4ODg4ODg4OsrKysrKysrKysrKysrKysrKysrNbW1tbW1tbW1tbW1tbW1tbW1tbW//////////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAXZAAAAAAAAA8V84rRNAAAAAAD/+zDEAAAHWEs0FYMAARCPqpc0sABiEgfd348jwWkTUQnm5xsInw3NMddc9DEOBZNNoj3ZBCPZ5O2PD8ThYHyiwfEZ+XHA+90u/858Mcp4YAAC20AXkAAMCsL7KjcqTxCDRWRJSmhNFv30caM3uAhCBgleDshCtdx788TiYyW0l/pIuXf87f/NHNAZ34YDhnZ62CwuhRAxN3Fw2Az/+zLEBAAIpHlhuYmAERAJJNu6YAEFAAAAAAe+UaS32MLVWc5XbKDJpbxfF+UADyP7eUoAsYgOBUwXN8iackCHFH02zcniqT//m5cL5ic/KgQBgDqwAGZOuAAVMJgxCA8MOx+M40ENK5wOW0iM7C3MQAGAIfgoWEo0JRc1mDzAsNRyRGZn7VVKL4itxQYFd/NAqkI7n/lVAARtNxNO//syxAMABfQfLVWRACFJB+PDPZAAC5nhnEHLQGmG8cJzXEHn7kEuqsU++umettr4otFTOW9s1aj2abf9XjB8Fu0j0YHgLkSMAcB5givDAMAPNGYxAx6EfzZ4RTcvIxggiDBKAmMcwMkwVgLZHYPENmDorp3/sknrE4FsSEwoAx2yNUz5coZf9iGo/8Tpar/8SAAgFUEpfmYSqAIIYf/7MsQGAgeYKR7dsYAAxwRiXMwkkKJGRiRgC4ebJGyNZqyqID40EqMdCmlrtYLHkFPiV232zv9ehVakWsamd++hFLd67aSMwFqcZ+IZUBdSBz4AjgZS1n1GEbDcAfZgr2kMRfE3yp234lO2sktQdKhsse4lpa7+mhLnA0yhgcBAwQMEzJgVYZioqKiop4sLNpFhYWNAIFhYSA+ZcLf/+zDEEoPFXBqcoARgIAAANIAAAAQWb/4sLC1MQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  alert_warn: 0.28,
  mouse_click: 0.084,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'alert_warn', frame: 6, vol: 0.66 }, // 红色高危操作确认弹窗弹出告警
  { name: 'mouse_click', frame: 56, vol: 0.6 }, // 光标急转点击「立即拦截风险」
  { name: 'check_ok', frame: 64, vol: 0.58 }, // 系统瞬间切换回安全绿色状态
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

export default function WarningModalConfirm(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const modalPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 14, stiffness: 175 },
  });

  // Cursor moves to danger button (f14..30), hesitates & pivots to safe button (f34..56), clicks at f58
  const toDanger = interpolate(frame, [14, 30], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const toSafe = interpolate(frame, [34, 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const cx = 960 + toDanger * 280 - toSafe * 530;
  const cy = 780 - toDanger * 95 - Math.sin(toSafe * Math.PI) * 56;

  const clickRipple = interpolate(frame, [56, 72], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const safePhase = interpolate(frame, [60, 78], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const isSafe = frame >= 64;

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
          background: isSafe
            ? 'radial-gradient(ellipse 80% 70% at 50% 48%, #0E2B24 0%, #080C16 80%)'
            : 'radial-gradient(ellipse 80% 70% at 50% 48%, #2E131B 0%, #080C16 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Center Modal */}
        <div
          style={{
            position: 'absolute',
            left: 330,
            top: 190,
            width: 1260,
            height: 690,
            borderRadius: 32,
            background: '#0F172A',
            border: isSafe
              ? '3px solid #10B981'
              : '3px solid #EF4444',
            boxShadow: isSafe
              ? '0 32px 84px rgba(16, 185, 129, 0.25)'
              : '0 32px 84px rgba(239, 68, 68, 0.28)',
            padding: '54px 62px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: modalPop,
            transform: `scale(${0.86 + 0.14 * modalPop})`,
          }}
        >
          {/* Modal header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
            <div
              style={{
                width: 96,
                height: 96,
                borderRadius: 24,
                background: isSafe
                  ? 'rgba(16, 185, 129, 0.18)'
                  : 'rgba(239, 68, 68, 0.18)',
                border: isSafe ? '2px solid #34D399' : '2px solid #F87171',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 48,
                fontWeight: 900,
                color: isSafe ? '#34D399' : '#F87171',
                flexShrink: 0,
              }}
            >
              {isSafe ? '✓' : '⚠'}
            </div>

            <div>
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 20,
                  fontWeight: 900,
                  color: isSafe ? '#34D399' : '#F87171',
                  letterSpacing: '0.06em',
                }}
              >
                {isSafe ? 'SAFEGUARD ACTIVE · 已阻断' : cfg.riskCode}
              </span>
              <div
                style={{
                  fontSize: 42,
                  fontWeight: 900,
                  color: '#F8FAFC',
                  marginTop: 8,
                  lineHeight: 1.25,
                }}
              >
                {isSafe ? cfg.safeResultTitle : cfg.alertTitle}
              </div>
            </div>
          </div>

          {/* Description / Status box */}
          <div
            style={{
              padding: '32px 36px',
              borderRadius: 20,
              background: isSafe
                ? 'rgba(16, 185, 129, 0.1)'
                : 'rgba(239, 68, 68, 0.1)',
              border: isSafe
                ? '1.5px solid rgba(52, 211, 153, 0.35)'
                : '1.5px solid rgba(248, 113, 113, 0.35)',
              fontSize: 30,
              fontWeight: 700,
              color: isSafe ? '#A7F3D0' : '#FECACA',
              lineHeight: 1.5,
            }}
          >
            {isSafe ? cfg.safeResultSub : cfg.riskDesc}
          </div>

          {/* Two action buttons */}
          <div style={{ display: 'flex', gap: 28 }}>
            <div
              style={{
                flex: 1.3,
                height: 102,
                borderRadius: 20,
                background: isSafe
                  ? '#10B981'
                  : toSafe > 0.7
                    ? '#059669'
                    : 'rgba(16, 185, 129, 0.18)',
                border: '2.5px solid #34D399',
                color: '#FFFFFF',
                fontSize: 29,
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow:
                  toSafe > 0.7
                    ? '0 14px 34px rgba(16, 185, 129, 0.4)'
                    : 'none',
                transform: `scale(${frame >= 56 && frame <= 62 ? 0.96 : 1})`,
              }}
            >
              {cfg.safeBtn}
            </div>

            <div
              style={{
                flex: 0.9,
                height: 102,
                borderRadius: 20,
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1.5px solid rgba(248, 113, 113, 0.35)',
                color: '#FCA5A5',
                fontSize: 25,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: 1 - safePhase * 0.65,
                textDecoration: isSafe ? 'line-through' : 'none',
              }}
            >
              {cfg.dangerBtn}
            </div>
          </div>
        </div>

        {/* Click ripple & cursor */}
        {frame >= 14 && frame <= 78 && (
          <>
            {clickRipple > 0 && clickRipple < 1 && (
              <div
                style={{
                  position: 'absolute',
                  left: cx - 42,
                  top: cy - 42,
                  width: 84,
                  height: 84,
                  borderRadius: '50%',
                  border: '4px solid #34D399',
                  transform: `scale(${0.4 + clickRipple * 1.4})`,
                  opacity: 1 - clickRipple,
                  zIndex: 25,
                }}
              />
            )}
            <svg
              width={46}
              height={46}
              viewBox="0 0 24 24"
              style={{
                position: 'absolute',
                left: cx,
                top: cy,
                zIndex: 30,
                filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.65))',
              }}
            >
              <path
                d="M4 2 L20 11 L13 13 L10 20 Z"
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth={1.8}
              />
            </svg>
          </>
        )}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
