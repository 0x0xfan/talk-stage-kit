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

export type AccordionItem = {
  title: string;
  detail: string;
  tag: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const DEFAULT_ITEMS: AccordionItem[] = [
  {
    title: '第一关：刚需搜索词是否稳定',
    detail: '优先选日搜索量持续稳定的刚需品类，避开脉冲热点',
    tag: '需求筛选',
  },
  {
    title: '第二关：毛利率能否覆盖售后',
    detail: '扣除平台抽佣与损耗后，单笔净利至少保留 45% 以上',
    tag: '利润核算',
  },
  {
    title: '第三关：交付流程能否标准化',
    detail: '必须可以用模板或自动脚本三分钟内完成一单交付',
    tag: '效率杠杆',
  },
  {
    title: '第四关：是否有高频复购入口',
    detail: '首单解决一次痛点，后端顺势承接续费与升级包',
    tag: '长期复利',
  },
];

export const CONFIG = {
  title: '选品落地的四个关键卡点',
  items: DEFAULT_ITEMS,
  accentColor: '#D9481E',
  background: '#FAF9F4',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
};

export default function AccordionFocusStack(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const items = (cfg.items.length >= 3 ? cfg.items : DEFAULT_ITEMS).slice(0, 4);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  // Active index transitions smoothly: 0 -> 1 -> 2 -> 3
  const stepStarts = [10, 36, 62, 88];
  const weights = items.map((_, idx) => {
    const start = stepStarts[idx] ?? 10 + idx * 26;
    const nextStart = stepStarts[idx + 1] ?? 9999;
    const openP = interpolate(frame, [start, start + 12], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    const closeP =
      nextStart < 9000
        ? interpolate(frame, [nextStart, nextStart + 12], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.inOut(Easing.cubic),
          })
        : 0;
    return Math.max(0, openP - closeP);
  });

  const collapsedH = 104;
  const expandedH = 232;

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
          background: 'radial-gradient(ellipse 85% 75% at 50% 35%, #FAF9F4 0%, #EDE9DF 88%)',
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
            color: '#18181B',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        <div
          style={{
            position: 'absolute',
            left: 160,
            right: 160,
            top: 210,
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          {items.map((item, idx) => {
            const w = weights[idx];
            const rowH = collapsedH + (expandedH - collapsedH) * w;
            const entryPop = spring({
              frame: Math.max(0, frame - (cfg.startFrame + idx * 4)),
              fps,
              config: { damping: 18, stiffness: 160 },
            });
            const detailOpacity = interpolate(w, [0.35, 0.85], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });

            return (
              <div
                key={`acc-${idx}`}
                style={{
                  height: rowH,
                  borderRadius: 22,
                  background: w > 0.4 ? '#FFFFFF' : 'rgba(255,255,255,0.65)',
                  border:
                    w > 0.4
                      ? `2.5px solid ${cfg.accentColor}`
                      : '1.5px solid rgba(24,24,27,0.1)',
                  boxShadow:
                    w > 0.4
                      ? '0 20px 48px rgba(217, 72, 30, 0.14)'
                      : '0 6px 18px rgba(24,24,27,0.05)',
                  padding: '26px 38px',
                  boxSizing: 'border-box',
                  overflow: 'hidden',
                  opacity: entryPop,
                  transform: `translateY(${(1 - entryPop) * 18}px)`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 24,
                  }}
                >
                  <div
                    style={{
                      fontSize: 36,
                      fontWeight: 900,
                      color: w > 0.4 ? '#18181B' : '#52525B',
                    }}
                  >
                    {item.title}
                  </div>
                  <div
                    style={{
                      fontSize: 24,
                      fontWeight: 800,
                      padding: '6px 18px',
                      borderRadius: 999,
                      background: w > 0.4 ? cfg.accentColor : 'rgba(24,24,27,0.08)',
                      color: w > 0.4 ? '#FFFFFF' : '#52525B',
                      flexShrink: 0,
                    }}
                  >
                    {item.tag}
                  </div>
                </div>

                <div
                  style={{
                    fontSize: 30,
                    fontWeight: 600,
                    color: '#3F3F46',
                    lineHeight: 1.4,
                    opacity: detailOpacity,
                    transform: `translateY(${(1 - detailOpacity) * 10}px)`,
                  }}
                >
                  {item.detail}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
}
