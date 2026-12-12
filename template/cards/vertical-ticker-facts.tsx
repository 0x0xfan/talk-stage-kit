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

export type TickerFact = {
  tag: string;
  text: string;
  metric: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_FACTS: TickerFact[] = [
  { tag: '实测 01', text: '单笔订单从付款到自动回执', metric: '1.8 秒' },
  { tag: '实测 02', text: '跳过二级代理后的真实进货价', metric: '降 73%' },
  { tag: '实测 03', text: '30 天自然复购老客贡献占比', metric: '52.0%' },
  { tag: '实测 04', text: '人工客服日均介入处理耗时', metric: '< 10 分' },
  { tag: '实测 05', text: '单月实收综合净利润率稳态', metric: '64.8%' },
];

export const CONFIG = {
  eyebrow: 'FACT CHECK TICKER',
  title: '五组实盘核验数据，一条比一条实在',
  subtitle: '不是拍脑袋画饼，每一条都是后台跑出来的真实数字。',
  facts: DEFAULT_FACTS,
  background: '#080C17',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function VerticalTickerFacts(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const facts = (cfg.facts.length >= 4 ? cfg.facts : DEFAULT_FACTS).slice(0, 5);

  const leftPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  // Scroll focus from index 0 -> 4 over frames 14..94
  const focusIdx = interpolate(frame, [14, 94], [0, facts.length - 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const itemH = 190;
  const itemGap = 24;
  const stepH = itemH + itemGap;
  const viewportCenterY = 440;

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
            'radial-gradient(ellipse 80% 75% at 65% 50%, #15213B 0%, #080C17 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Left editorial anchor */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 260,
            width: 560,
            opacity: leftPop,
            transform: `translateY(${(1 - leftPop) * 18}px)`,
          }}
        >
          <span
            style={{
              display: 'inline-block',
              padding: '7px 20px',
              borderRadius: 999,
              background: 'rgba(250, 204, 21, 0.16)',
              border: '1px solid rgba(250, 204, 21, 0.45)',
              color: '#FACC15',
              fontFamily: cfg.monoFontFamily,
              fontSize: 20,
              fontWeight: 900,
              letterSpacing: '0.06em',
            }}
          >
            {cfg.eyebrow}
          </span>
          <div
            style={{
              fontSize: 60,
              fontWeight: 900,
              color: '#F8FAFC',
              lineHeight: 1.2,
              marginTop: 24,
            }}
          >
            {cfg.title}
          </div>
          <div
            style={{
              fontSize: 27,
              fontWeight: 600,
              color: '#94A3B8',
              lineHeight: 1.55,
              marginTop: 26,
            }}
          >
            {cfg.subtitle}
          </div>
          <div
            style={{
              marginTop: 48,
              fontFamily: cfg.monoFontFamily,
              fontSize: 24,
              fontWeight: 800,
              color: '#34D399',
            }}
          >
            ✓ 已核验 {Math.min(facts.length, Math.round(focusIdx) + 1)} / {facts.length} 项
          </div>
        </div>

        {/* Right scrolling ticker viewport */}
        <div
          style={{
            position: 'absolute',
            left: 740,
            top: 100,
            width: 1070,
            height: 880,
            overflow: 'hidden',
            opacity: leftPop,
          }}
        >
          {/* Center highlight focus frame */}
          <div
            style={{
              position: 'absolute',
              left: 16,
              right: 16,
              top: viewportCenterY - itemH / 2 - 8,
              height: itemH + 16,
              borderRadius: 26,
              border: '3px solid #FACC15',
              background: 'rgba(250, 204, 21, 0.06)',
              boxShadow: '0 0 40px rgba(250, 204, 21, 0.14)',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          />

          {/* Scrolling items */}
          {facts.map((fact, idx) => {
            const delta = idx - focusIdx;
            const cy = viewportCenterY + delta * stepH;
            const dist = Math.abs(delta);
            const isFocus = dist < 0.45;
            const sc = Math.max(0.88, 1.02 - dist * 0.08);
            const op = Math.max(0.14, 1 - dist * 0.42);

            return (
              <div
                key={`vt-${idx}`}
                style={{
                  position: 'absolute',
                  left: 36,
                  right: 36,
                  top: cy - itemH / 2,
                  height: itemH,
                  borderRadius: 22,
                  background: isFocus ? '#0F172A' : 'rgba(15, 23, 42, 0.72)',
                  border: isFocus
                    ? '1.5px solid rgba(250, 204, 21, 0.4)'
                    : '1px solid rgba(148, 163, 184, 0.16)',
                  padding: '0 40px',
                  boxSizing: 'border-box',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  opacity: op,
                  transform: `scale(${sc.toFixed(4)})`,
                  zIndex: isFocus ? 5 : 2,
                }}
              >
                <div>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 19,
                      fontWeight: 900,
                      color: isFocus ? '#FACC15' : '#64748B',
                    }}
                  >
                    {fact.tag}
                  </span>
                  <div
                    style={{
                      fontSize: isFocus ? 34 : 29,
                      fontWeight: 900,
                      color: isFocus ? '#F8FAFC' : '#94A3B8',
                      marginTop: 8,
                    }}
                  >
                    {fact.text}
                  </div>
                </div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: isFocus ? 54 : 42,
                    fontWeight: 900,
                    color: isFocus ? '#34D399' : '#64748B',
                    flexShrink: 0,
                  }}
                >
                  {fact.metric}
                </div>
              </div>
            );
          })}

          {/* Top & Bottom edge fade masks */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              height: 150,
              background: 'linear-gradient(180deg, #080C17 0%, transparent 100%)',
              pointerEvents: 'none',
              zIndex: 10,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 150,
              background: 'linear-gradient(0deg, #080C17 0%, transparent 100%)',
              pointerEvents: 'none',
              zIndex: 10,
            }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
}
