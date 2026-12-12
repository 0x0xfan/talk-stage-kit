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

export type CascadeWindow = {
  title: string;
  tag: string;
  headline: string;
  metric: string;
  rows: [string, string][];
  accent: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_WINDOWS: CascadeWindow[] = [
  {
    title: '01 · 前台需求监控台',
    tag: '捕获新单',
    headline: '买家下单触发回调',
    metric: '¥68.00',
    rows: [
      ['商品规格', '旗舰月卡自动直充'],
      ['实时状态', '已校验付款成功'],
    ],
    accent: '#38BDF8',
  },
  {
    title: '02 · 源头供货查价端',
    tag: '成本核对',
    headline: '锁定官方批采通道',
    metric: '¥14.20',
    rows: [
      ['通道类型', 'API 官方直发通道'],
      ['库存余量', '9,400+ 即时可用'],
    ],
    accent: '#F59E0B',
  },
  {
    title: '03 · 自动履约结算窗',
    tag: '落袋纯利',
    headline: '秒级回执并记账归档',
    metric: '+¥53.80',
    rows: [
      ['单笔毛利率', '79.1% 纯利落袋'],
      ['履约耗时', '1.8 秒自动完成'],
    ],
    accent: '#10B981',
  },
];

export const CONFIG = {
  title: '三个桌面窗口接力，把手工活压成 1.8 秒',
  windows: DEFAULT_WINDOWS,
  background: '#090E1A',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function MultiWindowCascade(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const wins = (cfg.windows.length >= 3 ? cfg.windows : DEFAULT_WINDOWS).slice(0, 3);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  // Focus index: 0 (0..36), 1 (36..78), 2 (78..135)
  const s1 = interpolate(frame, [32, 50], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const s2 = interpolate(frame, [74, 92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const activeIdx = frame >= 83 ? 2 : frame >= 41 ? 1 : 0;

  const slots = [
    { x: 180, y: 240, sc: 0.86, op: 0.62, z: 1 }, // back-left
    { x: 760, y: 270, sc: 0.86, op: 0.62, z: 2 }, // back-right
    { x: 460, y: 310, sc: 1.04, op: 1.0, z: 10 }, // front-center hero
  ];

  // Map each window to slot based on activeIdx transitions
  const getPose = (idx: number) => {
    // At s=0: win0->front(2), win1->backR(1), win2->backL(0)
    // At s1=1: win1->front(2), win2->backR(1), win0->backL(0)
    // At s2=1: win2->front(2), win0->backR(1), win1->backL(0)
    const order0 = idx === 0 ? 2 : idx === 1 ? 1 : 0;
    const order1 = idx === 1 ? 2 : idx === 2 ? 1 : 0;
    const order2 = idx === 2 ? 2 : idx === 0 ? 1 : 0;

    const p0 = slots[order0];
    const p1 = slots[order1];
    const p2 = slots[order2];

    const x = p0.x + (p1.x - p0.x) * s1 + (p2.x - p1.x) * s2;
    const y = p0.y + (p1.y - p0.y) * s1 + (p2.y - p1.y) * s2;
    const sc = p0.sc + (p1.sc - p0.sc) * s1 + (p2.sc - p1.sc) * s2;
    const op = p0.op + (p1.op - p0.op) * s1 + (p2.op - p1.op) * s2;
    const z = idx === activeIdx ? 20 : idx === (activeIdx + 1) % 3 ? 6 : 3;

    return { x, y, sc, op, z };
  };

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
            'radial-gradient(ellipse 85% 75% at 50% 45%, #1A233A 0%, #090E1A 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 120,
            right: 120,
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

        {/* Step indicator pills top right */}
        <div
          style={{
            position: 'absolute',
            top: 174,
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: 16,
            opacity: titlePop,
          }}
        >
          {wins.map((w, wi) => {
            const isAct = wi === activeIdx;
            return (
              <div
                key={`wi-${wi}`}
                style={{
                  padding: '8px 22px',
                  borderRadius: 999,
                  background: isAct ? w.accent : 'rgba(30,41,59,0.85)',
                  color: isAct ? '#0B1120' : '#94A3B8',
                  fontSize: 21,
                  fontWeight: 900,
                  border: isAct
                    ? 'none'
                    : '1px solid rgba(148,163,184,0.22)',
                }}
              >
                {w.title}
              </div>
            );
          })}
        </div>

        {/* 3 Cascading macOS Windows */}
        {wins.map((w, idx) => {
          const pose = getPose(idx);
          const isFront = idx === activeIdx;
          const enter = spring({
            frame: Math.max(0, frame - (6 + idx * 5)),
            fps,
            config: { damping: 16, stiffness: 160 },
          });

          return (
            <div
              key={`mw-${idx}`}
              style={{
                position: 'absolute',
                left: pose.x,
                top: pose.y,
                width: 980,
                height: 580,
                borderRadius: 24,
                background: '#0F172A',
                border: isFront
                  ? `2.5px solid ${w.accent}`
                  : '1.5px solid rgba(148,163,184,0.25)',
                boxShadow: isFront
                  ? `0 34px 80px rgba(0,0,0,0.68), 0 0 36px ${w.accent}28`
                  : '0 16px 40px rgba(0,0,0,0.45)',
                overflow: 'hidden',
                zIndex: pose.z,
                opacity: enter * pose.op,
                transform: `scale(${pose.sc * (0.9 + 0.1 * enter)})`,
              }}
            >
              {/* macOS Window Titlebar */}
              <div
                style={{
                  height: 68,
                  background: '#1E293B',
                  borderBottom: '1px solid rgba(148,163,184,0.18)',
                  padding: '0 28px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ width: 15, height: 15, borderRadius: '50%', background: '#EF4444' }} />
                  <span style={{ width: 15, height: 15, borderRadius: '50%', background: '#F59E0B' }} />
                  <span style={{ width: 15, height: 15, borderRadius: '50%', background: '#10B981' }} />
                  <span
                    style={{
                      marginLeft: 16,
                      fontSize: 22,
                      fontWeight: 800,
                      color: '#E2E8F0',
                    }}
                  >
                    {w.title}
                  </span>
                </div>
                <span
                  style={{
                    padding: '4px 14px',
                    borderRadius: 999,
                    background: `${w.accent}22`,
                    color: w.accent,
                    fontSize: 19,
                    fontWeight: 900,
                  }}
                >
                  {w.tag}
                </span>
              </div>

              {/* Window body */}
              <div
                style={{
                  padding: '42px 46px',
                  height: 512,
                  boxSizing: 'border-box',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <div>
                    <div style={{ fontSize: 24, fontWeight: 700, color: '#94A3B8' }}>
                      当前处理节点
                    </div>
                    <div
                      style={{
                        fontSize: 40,
                        fontWeight: 900,
                        color: '#F8FAFC',
                        marginTop: 8,
                      }}
                    >
                      {w.headline}
                    </div>
                  </div>
                  <div
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 78,
                      fontWeight: 900,
                      color: w.accent,
                      lineHeight: 1,
                    }}
                  >
                    {w.metric}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                  {w.rows.map(([rk, rv], ri) => (
                    <div
                      key={`wr-${ri}`}
                      style={{
                        borderRadius: 16,
                        background: 'rgba(30, 41, 59, 0.72)',
                        border: '1px solid rgba(148,163,184,0.16)',
                        padding: '20px 28px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span style={{ fontSize: 24, fontWeight: 700, color: '#94A3B8' }}>
                        {rk}
                      </span>
                      <span style={{ fontSize: 26, fontWeight: 900, color: '#F1F5F9' }}>
                        {rv}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
