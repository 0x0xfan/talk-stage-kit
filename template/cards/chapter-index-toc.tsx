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
  durationInFrames: 126,
};

export type TocChapter = {
  num: string;
  title: string;
  sub: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_CHAPTERS: TocChapter[] = [
  { num: '01', title: '选品逻辑：为什么只做高频标品', sub: '剔除低复购陷阱，锁死刚需词根' },
  { num: '02', title: '成本算账：扒开表面价与真实底价', sub: '单笔利润率 64% 的底层拆解' },
  { num: '03', title: '实操部署：1.8 秒全自动履约链路', sub: 'API 对接、异常风控与自动回执' },
  { num: '04', title: '复利放大：老客续费与多店矩阵', sub: '从单店跑通到日稳百单复制' },
];

export const CONFIG = {
  eyebrow: '本期实战拆解进度 · NEXT CHAPTER',
  chapters: DEFAULT_CHAPTERS,
  prevActiveIdx: 1,
  nextActiveIdx: 2,
  nextBadge: '▶ 正在进入本章',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function ChapterIndexToc(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const chs = (cfg.chapters.length >= 3 ? cfg.chapters : DEFAULT_CHAPTERS).slice(0, 4);

  const headPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  // Active indicator glides from prevActiveIdx -> nextActiveIdx across f28..56
  const glide = interpolate(frame, [28, 56], [cfg.prevActiveIdx, cfg.nextActiveIdx], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const lockPhase = interpolate(frame, [52, 72], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const rowTop0 = 228;
  const rowH = 166;
  const rowGap = 24;

  const indicatorY = rowTop0 + glide * (rowH + rowGap) + 24;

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
          background: '#EEF2F7',
          backgroundImage:
            'linear-gradient(rgba(15,23,42,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.045) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 86,
            left: 160,
            fontSize: 28,
            fontWeight: 900,
            color: '#D9481E',
            letterSpacing: '0.08em',
            opacity: headPop,
            transform: `translateY(${(1 - headPop) * 14}px)`,
          }}
        >
          {cfg.eyebrow}
        </div>

        {/* Left sliding vermilion indicator bar */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            top: indicatorY,
            width: 12,
            height: rowH - 48,
            borderRadius: 6,
            background: '#D9481E',
            boxShadow: '0 4px 16px rgba(217, 72, 30, 0.4)',
            opacity: headPop,
          }}
        />

        {chs.map((ch, idx) => {
          const y = rowTop0 + idx * (rowH + rowGap);
          const pop = spring({
            frame: Math.max(0, frame - (8 + idx * 5)),
            fps,
            config: { damping: 16, stiffness: 165 },
          });

          const isDone = idx < cfg.nextActiveIdx && (idx < cfg.prevActiveIdx || lockPhase > 0.35);
          const isNext = idx === cfg.nextActiveIdx;
          const focusDist = Math.abs(glide - idx);
          const isCur = focusDist < 0.45;
          const shiftX = isNext ? lockPhase * 34 : 0;

          return (
            <div
              key={`toc-${idx}`}
              style={{
                position: 'absolute',
                left: 204 + shiftX,
                top: y,
                width: 1550 - shiftX,
                height: rowH,
                borderRadius: 24,
                background: isCur ? '#FFFFFF' : 'rgba(255, 255, 255, 0.52)',
                border: isNext && lockPhase > 0.25
                  ? `3px solid rgba(217, 72, 30, ${lockPhase})`
                  : isCur
                    ? '2px solid #CBD5E1'
                    : '1.5px solid #E2E8F0',
                boxShadow: isCur
                  ? '0 18px 46px rgba(15, 23, 42, 0.09)'
                  : 'none',
                padding: '0 44px',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: pop * (isCur ? 1 : isDone ? 0.55 : 0.48),
                transform: `translateY(${(1 - pop) * 16}px)`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 36 }}>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 48,
                    fontWeight: 900,
                    color: isCur ? '#D9481E' : isDone ? '#10B981' : '#94A3B8',
                  }}
                >
                  {ch.num}
                </span>

                <div>
                  <div
                    style={{
                      fontSize: 38,
                      fontWeight: 900,
                      color: isCur ? '#0F172A' : '#475569',
                    }}
                  >
                    {ch.title}
                  </div>
                  <div
                    style={{
                      fontSize: 22,
                      fontWeight: 600,
                      color: isCur ? '#475569' : '#94A3B8',
                      marginTop: 6,
                    }}
                  >
                    {ch.sub}
                  </div>
                </div>
              </div>

              <div>
                {isDone && (
                  <span
                    style={{
                      padding: '8px 22px',
                      borderRadius: 999,
                      background: 'rgba(16, 185, 129, 0.14)',
                      color: '#047857',
                      fontSize: 22,
                      fontWeight: 900,
                    }}
                  >
                    ✓ 已讲完
                  </span>
                )}
                {isNext && lockPhase > 0.3 && (
                  <span
                    style={{
                      padding: '10px 26px',
                      borderRadius: 999,
                      background: '#D9481E',
                      color: '#FFFFFF',
                      fontSize: 23,
                      fontWeight: 900,
                      boxShadow: '0 8px 20px rgba(217,72,30,0.32)',
                      opacity: lockPhase,
                    }}
                  >
                    {cfg.nextBadge}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
