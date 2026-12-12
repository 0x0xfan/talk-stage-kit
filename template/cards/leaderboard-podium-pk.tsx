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

export type PodiumItem = {
  rank: 1 | 2 | 3;
  name: string;
  metric: string;
  note: string;
  tag: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

// Visual order: Left (#2), Center (#1), Right (#3)
const DEFAULT_PODIUM: PodiumItem[] = [
  {
    rank: 2,
    name: '垂直效率工具脚本',
    metric: '毛利 78%',
    note: '一次性交付，需定期小修迭代',
    tag: 'TOP 2',
  },
  {
    rank: 1,
    name: '高频品牌数字权益',
    metric: '复购 52%',
    note: '官方 API 毫秒发码，零售后扯皮',
    tag: 'TOP 1 · 王牌',
  },
  {
    rank: 3,
    name: '标准化模板合集',
    metric: '零边际成本',
    note: '流量稳但客单较低，靠走量补齐',
    tag: 'TOP 3',
  },
];

export const CONFIG = {
  title: '实测最稳的三类自动交付品',
  podium: DEFAULT_PODIUM,
  accentColor: '#F59E0B',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function LeaderboardPodiumPk(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const items = (cfg.podium.length >= 3 ? cfg.podium : DEFAULT_PODIUM).slice(0, 3);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const crownFocus = interpolate(frame, [64, 86], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const floorY = 930;
  const slots = [
    { x: 200, w: 460, pillarH: 250, delay: 30 }, // #2
    { x: 730, w: 460, pillarH: 370, delay: 54 }, // #1
    { x: 1260, w: 460, pillarH: 175, delay: 14 }, // #3
  ];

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
            'radial-gradient(ellipse 80% 70% at 50% 30%, #1E293B 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 220,
            width: 900,
            height: 600,
            marginLeft: -450,
            background:
              'radial-gradient(circle, rgba(245,158,11,0.16) 0%, transparent 65%)',
            opacity: crownFocus,
            pointerEvents: 'none',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 76,
            left: 120,
            right: 120,
            textAlign: 'center',
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Ground line */}
        <div
          style={{
            position: 'absolute',
            left: 140,
            right: 140,
            top: floorY,
            height: 3,
            background:
              'linear-gradient(90deg, transparent, rgba(148,163,184,0.45), transparent)',
          }}
        />

        {items.map((item, idx) => {
          const slot = slots[idx];
          const rise = spring({
            frame: Math.max(0, frame - slot.delay),
            fps,
            config: { damping: 14, stiffness: 155, mass: 0.9 },
          });
          const cardPop = spring({
            frame: Math.max(0, frame - (slot.delay + 8)),
            fps,
            config: { damping: 15, stiffness: 170 },
          });

          const isFirst = item.rank === 1;
          const isSecond = item.rank === 2;
          const dim = isFirst ? 1 : 1 - crownFocus * 0.22;
          const curH = slot.pillarH * rise;

          const pillarBg = isFirst
            ? 'linear-gradient(180deg, #F59E0B 0%, #B45309 100%)'
            : isSecond
              ? 'linear-gradient(180deg, #94A3B8 0%, #475569 100%)'
              : 'linear-gradient(180deg, #D97706 0%, #78350F 100%)';

          const rankNumColor = isFirst
            ? 'rgba(255,255,255,0.28)'
            : 'rgba(255,255,255,0.18)';

          const cardTop = floorY - curH - 275;

          return (
            <React.Fragment key={`pod-${idx}`}>
              {/* Floating info card above pillar */}
              <div
                style={{
                  position: 'absolute',
                  left: slot.x,
                  top: cardTop,
                  width: slot.w,
                  height: 245,
                  borderRadius: 24,
                  background: isFirst
                    ? 'linear-gradient(155deg, rgba(245,158,11,0.22) 0%, rgba(15,23,42,0.96) 70%)'
                    : 'rgba(15, 23, 42, 0.9)',
                  border: isFirst
                    ? `2.5px solid rgba(245, 158, 11, ${0.45 + crownFocus * 0.55})`
                    : '1.5px solid rgba(148, 163, 184, 0.24)',
                  boxShadow: isFirst
                    ? `0 22px 60px rgba(245,158,11,${0.18 + crownFocus * 0.22})`
                    : '0 14px 36px rgba(0,0,0,0.4)',
                  padding: '26px 30px',
                  boxSizing: 'border-box',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  opacity: cardPop * dim,
                  transform: `translateY(${(1 - cardPop) * 24}px) scale(${isFirst ? 1 + crownFocus * 0.03 : 1})`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontSize: 20,
                      fontWeight: 900,
                      padding: '4px 14px',
                      borderRadius: 999,
                      background: isFirst
                        ? '#F59E0B'
                        : isSecond
                          ? 'rgba(148,163,184,0.22)'
                          : 'rgba(217,119,6,0.22)',
                      color: isFirst ? '#111827' : '#E2E8F0',
                    }}
                  >
                    {item.tag}
                  </span>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 34,
                      fontWeight: 900,
                      color: isFirst ? '#FBBF24' : '#38BDF8',
                    }}
                  >
                    {item.metric}
                  </span>
                </div>

                <div>
                  <div style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC' }}>
                    {item.name}
                  </div>
                  <div
                    style={{
                      fontSize: 22,
                      fontWeight: 600,
                      color: '#94A3B8',
                      marginTop: 8,
                      lineHeight: 1.35,
                    }}
                  >
                    {item.note}
                  </div>
                </div>
              </div>

              {/* Pillar block */}
              <div
                style={{
                  position: 'absolute',
                  left: slot.x + 30,
                  top: floorY - curH,
                  width: slot.w - 60,
                  height: curH,
                  borderTopLeftRadius: 18,
                  borderTopRightRadius: 18,
                  background: pillarBg,
                  boxShadow: isFirst
                    ? '0 -8px 36px rgba(245,158,11,0.32)'
                    : '0 -4px 20px rgba(0,0,0,0.35)',
                  opacity: Math.min(1, rise * 1.4) * dim,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: isFirst ? 150 : 110,
                    fontWeight: 900,
                    color: rankNumColor,
                    lineHeight: 1,
                  }}
                >
                  {item.rank}
                </span>
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
