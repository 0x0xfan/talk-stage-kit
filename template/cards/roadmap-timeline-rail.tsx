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

export type RoadmapMilestone = {
  time: string;
  title: string;
  detail: string;
  highlight?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_MILESTONES: RoadmapMilestone[] = [
  { time: '第 1 天', title: '跑通最小原型', detail: '选定刚需切口，零库存验证成交' },
  { time: '第 7 天', title: '固定转化话术', detail: '沉淀高频问答模板，点击率翻倍' },
  { time: '第 14 天', title: '接入自动交付', detail: '脚本替代人工发货，释放 90% 时间' },
  { time: '第 30 天', title: '稳定复利放量', detail: '老客复购占比突破 45%', highlight: true },
];

export const CONFIG = {
  title: '从冷启动到稳定盈利的四步时间轴',
  milestones: DEFAULT_MILESTONES,
  accentColor: '#2563EB',
  highlightColor: '#D9481E',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function RoadmapTimelineRail(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const items = (cfg.milestones.length >= 3 ? cfg.milestones : DEFAULT_MILESTONES).slice(0, 4);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const railP = interpolate(frame, [14, 84], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const railLeft = 220;
  const railRight = 1700;
  const railW = railRight - railLeft;
  const railY = 540;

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
          background: 'linear-gradient(155deg, #F7F9FC 0%, #EEF2F7 55%, #E3EAF3 100%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'linear-gradient(rgba(24,24,27,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(24,24,27,0.04) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 110,
            right: 110,
            fontSize: 58,
            fontWeight: 900,
            color: '#18181B',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Base Rail */}
        <div
          style={{
            position: 'absolute',
            left: railLeft,
            top: railY - 4,
            width: railW,
            height: 8,
            borderRadius: 999,
            background: 'rgba(100, 116, 139, 0.22)',
          }}
        />

        {/* Progress Rail */}
        <div
          style={{
            position: 'absolute',
            left: railLeft,
            top: railY - 4,
            width: railW * railP,
            height: 8,
            borderRadius: 999,
            background: `linear-gradient(90deg, ${cfg.accentColor} 0%, ${cfg.highlightColor} 100%)`,
            boxShadow: '0 0 18px rgba(37, 99, 235, 0.35)',
          }}
        />

        {items.map((item, idx) => {
          const frac = items.length === 1 ? 0 : idx / (items.length - 1);
          const nx = railLeft + railW * frac;
          const reached = railP >= frac - 0.02;
          const triggerFrame = 14 + Math.round(frac * 66);
          const nodePop = spring({
            frame: Math.max(0, frame - triggerFrame),
            fps,
            config: { damping: 14, stiffness: 185 },
          });
          const isTop = idx % 2 === 0;
          const isHero = Boolean(item.highlight);
          const dotColor = isHero ? cfg.highlightColor : cfg.accentColor;

          return (
            <React.Fragment key={`ms-${idx}`}>
              {/* Stem */}
              <div
                style={{
                  position: 'absolute',
                  left: nx - 2,
                  top: isTop ? railY - 96 : railY + 20,
                  width: 4,
                  height: 76 * nodePop,
                  background: reached ? dotColor : 'rgba(148,163,184,0.35)',
                  borderRadius: 4,
                }}
              />

              {/* Dot */}
              <div
                style={{
                  position: 'absolute',
                  left: nx - (isHero ? 22 : 16),
                  top: railY - (isHero ? 22 : 16),
                  width: isHero ? 44 : 32,
                  height: isHero ? 44 : 32,
                  borderRadius: '50%',
                  background: reached ? dotColor : '#FFFFFF',
                  border: `5px solid ${reached ? '#FFFFFF' : '#CBD5E1'}`,
                  boxShadow: reached
                    ? `0 0 0 ${isHero ? 10 : 6}px ${isHero ? 'rgba(217,72,30,0.22)' : 'rgba(37,99,235,0.18)'}`
                    : 'none',
                  transform: `scale(${0.8 + 0.25 * nodePop})`,
                }}
              />

              {/* Card */}
              <div
                style={{
                  position: 'absolute',
                  left: Math.max(80, Math.min(1420, nx - 205)),
                  top: isTop ? railY - 290 : railY + 112,
                  width: 410,
                  borderRadius: 20,
                  background: isHero ? '#18181B' : '#FFFFFF',
                  border: isHero
                    ? `2.5px solid ${cfg.highlightColor}`
                    : '1.5px solid rgba(24,24,27,0.1)',
                  boxShadow: isHero
                    ? '0 22px 54px rgba(217, 72, 30, 0.22)'
                    : '0 14px 36px rgba(15, 23, 42, 0.08)',
                  padding: '24px 28px',
                  boxSizing: 'border-box',
                  opacity: nodePop,
                  transform: `translateY(${(1 - nodePop) * (isTop ? 18 : -18)}px)`,
                }}
              >
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 24,
                    fontWeight: 900,
                    color: isHero ? '#FACC15' : cfg.accentColor,
                  }}
                >
                  {item.time}
                </div>
                <div
                  style={{
                    fontSize: 34,
                    fontWeight: 900,
                    color: isHero ? '#FFFFFF' : '#18181B',
                    marginTop: 6,
                  }}
                >
                  {item.title}
                </div>
                <div
                  style={{
                    fontSize: 24,
                    fontWeight: 600,
                    color: isHero ? '#CBD5E1' : '#475569',
                    marginTop: 8,
                    lineHeight: 1.35,
                  }}
                >
                  {item.detail}
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
