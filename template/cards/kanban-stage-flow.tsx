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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '一笔新订单如何 3 秒自动走完三道状态？',
  columns: ['待处理队列', 'API 自动执行', '已结算入账'],
  heroTask: {
    id: '#ORD-9042',
    title: '标准年卡权益直充',
    amount: '+¥168.00',
    note: '自动校验账号 → 毫秒回执',
  },
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function KanbanStageFlow(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const colPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  // Hop 1: Col 0 -> Col 1 (frame 28..50)
  const hop1 = interpolate(frame, [28, 50], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  // Hop 2: Col 1 -> Col 2 (frame 64..88)
  const hop2 = interpolate(frame, [64, 88], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const colX = [120, 700, 1280];
  const colW = 520;
  const colTop = 216;
  const colH = 740;

  const heroX =
    colX[0] + 28 + hop1 * (colX[1] - colX[0]) + hop2 * (colX[2] - colX[1]);
  const arcLift =
    Math.sin(hop1 * Math.PI) * -44 + Math.sin(hop2 * Math.PI) * -44;
  const heroY = colTop + 126 + arcLift;

  const donePhase = interpolate(frame, [88, 104], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const c0Count = frame < 38 ? 3 : 2;
  const c1Count = frame < 38 ? 1 : frame < 76 ? 2 : 1;
  const c2Count = frame < 76 ? 18 : 19;

  const counts = [c0Count, c1Count, c2Count];
  const colColors = ['#94A3B8', '#38BDF8', '#10B981'];

  const staticTasks = [
    [
      { id: '#ORD-9043', title: '企业季度批量续费', amount: '+¥490.00' },
      { id: '#ORD-9044', title: '基础工具包授权码', amount: '+¥59.00' },
    ],
    [{ id: '#ORD-9041', title: '高级版自动扩容包', amount: '+¥298.00' }],
    [
      { id: '#ORD-9040', title: '标准年卡权益直充', amount: '+¥168.00' },
      { id: '#ORD-9039', title: '团队 5 席位激活码', amount: '+¥680.00' },
    ],
  ];

  const heroStatus =
    frame < 38 ? '等待分配' : frame < 86 ? '正在校验下发…' : '✓ 履约完成已入账';
  const heroBorder =
    frame < 38
      ? '#64748B'
      : frame < 86
        ? '#38BDF8'
        : '#10B981';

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
            'radial-gradient(ellipse 85% 75% at 50% 45%, #162038 0%, #0B1120 78%)',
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
            fontSize: 56,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* 3 Kanban columns */}
        {cfg.columns.slice(0, 3).map((colName, ci) => {
          const isRight = ci === 2;
          return (
            <div
              key={`kcol-${ci}`}
              style={{
                position: 'absolute',
                left: colX[ci],
                top: colTop,
                width: colW,
                height: colH,
                borderRadius: 24,
                background: 'rgba(15, 23, 42, 0.85)',
                border:
                  isRight && donePhase > 0.2
                    ? `2px solid rgba(16, 185, 129, ${0.3 + donePhase * 0.55})`
                    : '1.5px solid rgba(148, 163, 184, 0.18)',
                padding: '28px 28px',
                boxSizing: 'border-box',
                opacity: colPop,
                transform: `translateY(${(1 - colPop) * 20}px)`,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 24,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: '50%',
                      background: colColors[ci],
                    }}
                  />
                  <span style={{ fontSize: 28, fontWeight: 900, color: '#F1F5F9' }}>
                    {colName}
                  </span>
                </div>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 24,
                    fontWeight: 900,
                    padding: '4px 16px',
                    borderRadius: 999,
                    background: 'rgba(148, 163, 184, 0.14)',
                    color: isRight && donePhase > 0.2 ? '#34D399' : '#CBD5E1',
                  }}
                >
                  {counts[ci]}
                </span>
              </div>

              {/* Static background cards positioned below hero slot */}
              <div
                style={{
                  marginTop: ci === 0 ? 250 : ci === 2 ? 250 : 250,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 20,
                }}
              >
                {staticTasks[ci].map((st, si) => (
                  <div
                    key={`st-${ci}-${si}`}
                    style={{
                      borderRadius: 18,
                      background: 'rgba(30, 41, 59, 0.72)',
                      border: '1px solid rgba(148, 163, 184, 0.14)',
                      padding: '22px 24px',
                      opacity: 0.78,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontFamily: cfg.monoFontFamily,
                        fontSize: 19,
                        color: '#94A3B8',
                      }}
                    >
                      <span>{st.id}</span>
                      <span style={{ color: '#CBD5E1', fontWeight: 800 }}>
                        {st.amount}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 25,
                        fontWeight: 800,
                        color: '#E2E8F0',
                        marginTop: 10,
                      }}
                    >
                      {st.title}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {/* Hero migrating task card */}
        <div
          style={{
            position: 'absolute',
            left: heroX,
            top: heroY,
            width: colW - 56,
            height: 220,
            borderRadius: 20,
            background: 'linear-gradient(145deg, #1E293B 0%, #0F172A 100%)',
            border: `2.5px solid ${heroBorder}`,
            boxShadow: `0 24px 56px rgba(0, 0, 0, 0.55), 0 0 28px ${heroBorder}44`,
            padding: '26px 28px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            zIndex: 20,
            opacity: colPop,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 21,
                fontWeight: 800,
                color: '#94A3B8',
              }}
            >
              {cfg.heroTask.id}
            </span>
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 28,
                fontWeight: 900,
                color: '#FBBF24',
              }}
            >
              {cfg.heroTask.amount}
            </span>
          </div>

          <div>
            <div style={{ fontSize: 30, fontWeight: 900, color: '#F8FAFC' }}>
              {cfg.heroTask.title}
            </div>
            <div
              style={{
                fontSize: 21,
                fontWeight: 700,
                color: heroBorder,
                marginTop: 10,
              }}
            >
              {heroStatus}
            </div>
          </div>

          {/* Progress bar inside card */}
          <div
            style={{
              height: 8,
              borderRadius: 4,
              background: 'rgba(148, 163, 184, 0.2)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${Math.min(100, (hop1 * 50 + hop2 * 50)).toFixed(1)}%`,
                background: heroBorder,
                borderRadius: 4,
              }}
            />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
