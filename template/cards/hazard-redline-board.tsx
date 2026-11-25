import React from 'react';
import {
  AbsoluteFill,
  spring,
  useCurrentFrame,
  useVideoConfig,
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
};

export type HazardRedlineBoardProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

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
    </AbsoluteFill>
  );
}
