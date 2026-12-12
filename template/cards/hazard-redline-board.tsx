import React from 'react';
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
  durationInFrames: 114,
} as const;

export interface HazardRuleItem {
  num: string;
  main: string;
  tail: string;
}

export const CONFIG = {
  bannerText: '公开视频制作 · 三大合规红线',
  rules: [
    {
      num: '01',
      main: '严禁虚构未核实数据',
      tail: '口播数字须与原始凭证一致',
    },
    {
      num: '02',
      main: '严禁未授权品牌贴图',
      tail: '素材去壳脱敏后再入镜',
    },
    {
      num: '03',
      main: '画面与字幕保持纯净',
      tail: '零外链网址与零诱导话术',
    },
  ] as HazardRuleItem[],
  triggerFrames: [12, 34, 56],
  palette: {
    ink: '#18181B',
    yellow: '#FACC15',
    red: '#D9481E',
    tail: '#475569',
  },

  muted: false,
  sfxVolume: 0.7,
  sfxOverrides: {} as Record<string, string>,
};

export type HazardRedlineBoardProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  alert_warn: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA8HV6pzAAAAAAD/+zDEAAAHBE0MFaSACRWLZ1M5AAAzZ80qs1qkBNzAKDlZj7eD2SgMtN5QOhANcaBRB7I3P/XCgIChhMVgmCZOghCEIQhBuYeHh4YAAAAABIACzkogARgQOCgyBSPLBANbtsweI07Tk5BBQCAeSMDhxlSli0lcqnJh0HLwwAXwGUiiZpECCCQtAo4uUct7WT5iZrU2AAABTJaJg87/+zLEBINIQFU4fcyAIQgJpk3PbIBnZSOmeZmnZtj3GUQwYbBAOQKlIOHBggDSF6TAwJGhFCzAkfu7HoTyZhz6GBv05GXf/4Ytbj88t24igNXAwIMi9k/6ZDK4PNrfA2xgeQMMAZSLnJn5CNCEEMfLdK2DEQopFzE14iJKSXPb7psdvLbeT4If3n8/d+cXqcmKAAABPUkBAwHjMQkQ//syxAaDSIRTNG7p5yEdDGbN7Rz1YCjGYdf4YxQ2YNCEFxRoUwsUBVcyJiOofCmleiuyTeuFv1Z5oYg8GgMuDgoGqdszQw7dsqtm1UmAWFEIAAEHnMT4DQwFgLzBRMANK8IUwSQDAscDbhaUKixaC1AGkz2oEcwIGOKuX/Drdu7ZBb4qS/i/YMcvUBrsBJnE/xx8yiwAB5UzzBq0Tv/7MsQEg0icUS5O+2QBBwnlQd9shJoCwULhjDeBwCh0GCuAaX4CWkQgJgwWDil8BDBmWBjgkDATdiveDwTp0ERbC81NcILfjf8/57tSWjWb0KpA0HTDa8TroczBgcjFbODdFFSMA8DcOHQkZIhcHEJEALrGKs1gFSIFHw2wNiEuVDxVJ7bZYA6bNn7e87z8rX0ElUAT+MMzC4I5Mfb/+zDEBQNH/EkmLHtAmPoH4sK48AAJ0wNAkjDtQuNKEWoVBBMREH1I8aMUPFjDNjbXwUxUsNXuDoMEMxc2xDcHZtrRdcmz//9V47QgAxkcaGMkya8ZIdXTiuyPBpYzomTEA2MHB4eL5igPpCGAQMDgcFAaYOBJfkICVi2qXylVrinoj5XRiyodg0r/5o0CGNgc/+xOH8ypqBZ/0/n/+zLECQAHWJMQGbiAAV+H5Ws68ACKATebwG2KQ/FKDJlD/IgQc+h/5FzeZl//83AYeb+XcBHf8MKDBR3/pAAgEAgQFAgFggYAMCglM0WRMQlgNsJ8MPIGNb7cEmrYeZLgcCgLNvhUMHAVMIw3FhTMNQZEguMMARVU2nxZhbBxRnPWWS91GNaE335362X/6v/uts+v/10AAA4AAAAC//syxAOCR4xFM13WACjxiOSFn2wMUAAcGxpOrYQDBgSDJ5kNRhcHoKAotqMgYJAQ35gSILZREBIGECXxdcUgwWhrGyw93URalejQXmZ1xnhHjGA4C4YSYxp0sAWJXnpOIYBiBoAxS5BwXY4xg62EvsSGg3ZACJcToiDKNfbFf7qYotwV2u6hACQAAHQHxkhk1lAEBh4mKmvoCuNK5//7MsQLAsdYQyzIe2Bg4ohlga9sDCo8NBYqZBxgSCwIYVYTF40DLMSSDxcp7GwIU2VH8dYbp+anV7QCIMNTMZIqQwIAdTEzZDNEQMkxcUOoFFhA4XFkEEiJ240PBZnzCLE7KVnTaOsyk5I9Mo7r/ov7eSphYiCQMAg5ksBxmE1ZiYEwspoVQAJMw4aMKbRYXBNGZ2SO6ZjnDTiQcjj/+zDEFQLHLEMmD28E6NYIJVXdmLUsvNaJHSx8GI8y+Ys/KeThQoMKxnN846MlwzOuNlPoxJNqJg2PLeGPGha8diQcShYGNIXUmGiyelRJsoS5M0Se7POzR2FI8DA0GgMNuYJAjBjIRYGaSIgZZJnPoABBzQx0wIBBGGFQkLgB4ocBSAmEsfATq+BoZFmpvfbdanSYEEph+aGhOJT/+zLEIQPHJEEkD23k4OqII8HPbAiYGgOhrcpaGX0F0cPoiAmLfmSCichsACEVxC3m3kTwqV1F3rdYwHBtIrLRa1ue+a6RrQCFxhCnpj3ORgCm5m8RzmRkHeYOwgwVcAyojR6NJvjIwQwSJHiJdKC2Zc1+Ulm9p11X9fVv/Zya8YTIydaPeGE+Zn/0dKiOeqeAm5jCJoTCBE3mkfod//syxCsDxug/Gg77YgjqhiKB3WCQFlJlMXFhlL6ffd8npnQmWAyW/alejp/d/0//0DGUz8NTIo8M9PU0skjl8GDmuQBAs+VUltB4ZekKiV2pbhEodpYZiuNK4GQVdEQKhrlTst//vLPLVUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsQ2A8cEMQgNcwCAAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
  heavy_press: 'data:audio/mpeg;base64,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',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  alert_warn: 0.28,
  heavy_press: 0.36,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'alert_warn', frame: 4, vol: 0.64 }, // 黄黑斜纹警戒牌压阵告警
  { name: 'heavy_press', frame: 14, vol: 0.6, rate: 0.95 }, // 红线铁律 01 硬核弹出
  { name: 'heavy_press', frame: 36, vol: 0.6 }, // 红线铁律 02 硬核弹出
  { name: 'heavy_press', frame: 58, vol: 0.6, rate: 1.06 }, // 红线铁律 03 硬核弹出
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.7, overrides }) => {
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

export default function HazardRedlineBoard(props?: HazardRedlineBoardProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const bannerText = props?.bannerText ?? CONFIG.bannerText;
  const rules = props?.rules ?? CONFIG.rules;
  const triggerFrames = props?.triggerFrames ?? CONFIG.triggerFrames;
  const palette = props?.palette ?? CONFIG.palette;

  const hazardSpring = spring({
    frame,
    fps,
    config: { damping: 15, stiffness: 185, mass: 0.85 },
  });

  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(180deg, #F7F9FC 0%, #EEF2F7 65%, #E3EAF3 100%)',
        fontFamily:
          '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif',
        overflow: 'hidden',
      }}
    >
      <svg
        width={960}
        height={540}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <defs>
          <pattern id="tsk-grid-hazard" width={24} height={24} patternUnits="userSpaceOnUse">
            <path
              d="M 10 12 H 14 M 12 10 V 14"
              stroke="rgba(37, 99, 235, 0.11)"
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect width={960} height={540} fill="url(#tsk-grid-hazard)" />
      </svg>

      {/* 黄黑斜纹警戒牌 */}
      <div
        style={{
          position: 'absolute',
          left: 210,
          top: 76,
          width: 540,
          height: 58,
          background:
            'repeating-linear-gradient(-45deg, #FACC15, #FACC15 11px, #18181B 11px, #18181B 22px)',
          padding: 6,
          borderRadius: 6,
          boxShadow: '0 10px 24px rgba(24, 24, 27, 0.16)',
          opacity: clamp01(hazardSpring * 1.3),
          transform: `scale(${(0.94 + 0.06 * hazardSpring).toFixed(4)})`,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            backgroundColor: palette.ink,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            fontSize: 21,
            fontWeight: 900,
            color: palette.yellow,
            letterSpacing: '1.5px',
          }}
        >
          <svg width={22} height={22} viewBox="0 0 24 24" fill="none">
            <path
              d="M 12 3 L 22 20 H 2 Z"
              fill={palette.yellow}
              stroke={palette.yellow}
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
            <path d="M 12 9 V 14" stroke={palette.ink} strokeWidth={2.2} strokeLinecap="round" />
            <circle cx={12} cy={17.2} r={1.2} fill={palette.ink} />
          </svg>
          <span>{bannerText}</span>
        </div>
      </div>

      {/* 无框三行高对比大字红线 */}
      <div
        style={{
          position: 'absolute',
          left: 165,
          top: 186,
          width: 680,
          display: 'flex',
          flexDirection: 'column',
          gap: 36,
        }}
      >
        {rules.slice(0, 3).map((rule, idx) => {
          const rStart = triggerFrames[idx] ?? 12 + idx * 22;
          const reached = frame >= rStart;
          const pop = reached
            ? spring({
                frame: frame - rStart,
                fps,
                config: { damping: 16, stiffness: 170, mass: 0.85 },
              })
            : 0;

          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 16,
                whiteSpace: 'nowrap',
                opacity: reached ? clamp01(pop * 1.25) : 0,
                transform: `translate3d(0, ${((1 - pop) * 10).toFixed(2)}px, 0)`,
              }}
            >
              <span
                style={{
                  fontSize: 26,
                  fontWeight: 900,
                  color: palette.red,
                  lineHeight: 1,
                }}
              >
                {rule.num}
              </span>
              <span
                style={{
                  fontSize: 22,
                  fontWeight: 900,
                  color: palette.ink,
                }}
              >
                {rule.main}
              </span>
              {rule.tail ? (
                <span
                  style={{
                    fontSize: 16,
                    fontWeight: 700,
                    color: palette.tail,
                  }}
                >
                  {rule.tail}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
