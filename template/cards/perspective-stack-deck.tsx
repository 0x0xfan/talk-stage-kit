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

export type DeckCard = {
  step: string;
  title: string;
  metric: string;
  note: string;
  color: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_CARDS: DeckCard[] = [
  {
    step: 'STAGE 01',
    title: '锁定高频标品',
    metric: '选品降维',
    note: '只做用户每月自然复购的标准化数字刚需品',
    color: '#38BDF8',
  },
  {
    step: 'STAGE 02',
    title: '接入直采接口',
    metric: '成本砍半',
    note: '绕开二级代理加价，直接拿源头 API 结算底价',
    color: '#A78BFA',
  },
  {
    step: 'STAGE 03',
    title: '配置自动履约',
    metric: '1.8s 发码',
    note: '买家拍下秒级回调完成交付，彻底解放双手',
    color: '#34D399',
  },
  {
    step: 'STAGE 04',
    title: '复购矩阵放大',
    metric: '净利 4.2×',
    note: '单店跑通即一键复制到多平台多店放大收益',
    color: '#F59E0B',
  },
];

export const CONFIG = {
  title: '四层纵深进化，把小副业做成自动赚钱系统',
  subtitle: '每推开一层，利润率和省心程度就跃升一个台阶',
  cards: DEFAULT_CARDS,
  background: '#080C17',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function PerspectiveStackDeck(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const cards = (cfg.cards.length >= 4 ? cfg.cards : DEFAULT_CARDS).slice(0, 4);

  const leftPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  // Continuous deck advance: 0 -> 3 across frames 20..88
  const p1 = interpolate(frame, [20, 38], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const p2 = interpolate(frame, [44, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const p3 = interpolate(frame, [68, 86], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const progressIdx = p1 + p2 + p3; // 0..3
  const activeStep = Math.min(3, Math.round(progressIdx));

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
            'radial-gradient(ellipse 80% 75% at 68% 50%, #17233C 0%, #080C17 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Left editorial anchor column */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 210,
            width: 590,
            opacity: leftPop,
            transform: `translateY(${(1 - leftPop) * 18}px)`,
          }}
        >
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 21,
              fontWeight: 900,
              color: cards[activeStep].color,
              letterSpacing: '0.06em',
            }}
          >
            3D DECK SEQUENCE · 0{activeStep + 1} / 04
          </div>
          <div
            style={{
              fontSize: 58,
              fontWeight: 900,
              color: '#F8FAFC',
              lineHeight: 1.2,
              marginTop: 18,
            }}
          >
            {cfg.title}
          </div>
          <div
            style={{
              fontSize: 27,
              fontWeight: 600,
              color: '#94A3B8',
              lineHeight: 1.5,
              marginTop: 24,
            }}
          >
            {cfg.subtitle}
          </div>

          {/* Step progress dots */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 44 }}>
            {cards.map((c, ci) => {
              const isAct = ci === activeStep;
              return (
                <div
                  key={`ind-${ci}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    opacity: isAct ? 1 : ci < activeStep ? 0.35 : 0.55,
                  }}
                >
                  <span
                    style={{
                      width: isAct ? 38 : 14,
                      height: 14,
                      borderRadius: 7,
                      background: isAct ? c.color : '#475569',
                    }}
                  />
                  <span
                    style={{
                      fontSize: 24,
                      fontWeight: isAct ? 900 : 700,
                      color: isAct ? '#F8FAFC' : '#94A3B8',
                    }}
                  >
                    {c.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 3D perspective card stack */}
        <div
          style={{
            position: 'absolute',
            left: 800,
            top: 190,
            width: 980,
            height: 700,
            perspective: 1800,
          }}
        >
          {cards.map((c, ci) => {
            const rel = ci - progressIdx; // < 0 means dismissed, 0 = front, >0 = behind
            const isDismissed = rel < -0.02;
            const flyOut = isDismissed ? Math.min(1, -rel) : 0;

            const tx = isDismissed
              ? flyOut * 220
              : rel * 92;
            const ty = isDismissed
              ? flyOut * -340
              : -rel * 38;
            const sc = isDismissed
              ? 1 + flyOut * 0.08
              : Math.max(0.68, 1 - rel * 0.09);
            const rotY = isDismissed ? flyOut * 14 : -rel * 5;
            const rotZ = isDismissed ? flyOut * 8 : 0;
            const op = isDismissed
              ? Math.max(0, 1 - flyOut * 1.45)
              : Math.max(0.25, 1 - rel * 0.24);
            const zIndex = isDismissed ? 30 - ci : 20 - ci;

            const isFront = Math.abs(rel) < 0.25;

            return (
              <div
                key={`dkc-${ci}`}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 90,
                  width: 820,
                  height: 540,
                  borderRadius: 30,
                  background: isFront
                    ? `linear-gradient(145deg, ${c.color}26 0%, #0F172A 72%)`
                    : '#0F172A',
                  border: isFront
                    ? `3px solid ${c.color}`
                    : '1.5px solid rgba(148,163,184,0.28)',
                  boxShadow: isFront
                    ? `0 32px 72px rgba(0,0,0,0.65), 0 0 36px ${c.color}30`
                    : '0 18px 40px rgba(0,0,0,0.45)',
                  padding: '48px 54px',
                  boxSizing: 'border-box',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  zIndex,
                  opacity: op * leftPop,
                  transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(4)}) rotateY(${rotY.toFixed(1)}deg) rotateZ(${rotZ.toFixed(1)}deg)`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 22,
                      fontWeight: 900,
                      padding: '6px 18px',
                      borderRadius: 999,
                      background: `${c.color}26`,
                      color: c.color,
                    }}
                  >
                    {c.step}
                  </span>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 42,
                      fontWeight: 900,
                      color: c.color,
                    }}
                  >
                    {c.metric}
                  </span>
                </div>

                <div>
                  <div style={{ fontSize: 54, fontWeight: 900, color: '#F8FAFC' }}>
                    {c.title}
                  </div>
                  <div
                    style={{
                      fontSize: 28,
                      fontWeight: 600,
                      color: '#CBD5E1',
                      marginTop: 18,
                      lineHeight: 1.5,
                    }}
                  >
                    {c.note}
                  </div>
                </div>

                <div
                  style={{
                    borderTop: '1px solid rgba(148,163,184,0.18)',
                    paddingTop: 20,
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 21,
                    fontWeight: 700,
                    color: '#94A3B8',
                  }}
                >
                  <span>核心能力节点</span>
                  <span style={{ color: c.color }}>第 {ci + 1} / 4 阶</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
}
