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
  durationInFrames: 144,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '把非标苦力活塞进自动化流水线，单人产能瞬间放大十倍',
  stations: [
    { x: 540, num: '工位 01', name: '标准清洗', color: '#38BDF8' },
    { x: 960, num: '工位 02', name: '自动组装', color: '#818CF8' },
    { x: 1380, num: '工位 03', name: '质检出货', color: '#34D399' },
  ],
  footerBar: '单笔处理耗时：2 小时 → 45 秒 · 人工介入归零 · 标准化良品率 99.8%',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function ConveyorFactoryLine(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const beltShift = (frame * 5) % 60;
  const rollerRot = frame * 6;

  const footP = spring({
    frame: Math.max(0, frame - 92),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  // 3 items moving along the conveyor from x = 180 to 1640
  const items = [
    { startF: 12, dur: 96, tag: '订单 A' },
    { startF: 36, dur: 96, tag: '订单 B' },
    { startF: 60, dur: 84, tag: '订单 C' },
  ];

  return (
    <AbsoluteFill style={{ background: '#0B1018', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 42%, #172336 0%, #090D15 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 56,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* 3 Processing Gantries */}
        {cfg.stations.map((st, idx) => {
          const sp = spring({
            frame: Math.max(0, frame - (10 + idx * 8)),
            fps,
            config: { damping: 17, stiffness: 165 },
          });
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: st.x - 135,
                top: 230,
                width: 270,
                height: 450,
                borderRadius: '22px 22px 0 0',
                background: 'linear-gradient(180deg, rgba(30, 41, 59, 0.92) 0%, rgba(15, 23, 42, 0.4) 100%)',
                border: `3px solid ${st.color}`,
                borderBottom: 'none',
                opacity: sp,
                transform: `translateY(${(1 - sp) * -32}px)`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                paddingTop: 28,
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 20,
                  fontWeight: 900,
                  color: st.color,
                  letterSpacing: '0.08em',
                  marginBottom: 8,
                }}
              >
                {st.num}
              </div>
              <div style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC' }}>
                {st.name}
              </div>
              {/* Laser scan curtain */}
              <div
                style={{
                  marginTop: 24,
                  width: 6,
                  height: 290,
                  background: `linear-gradient(180deg, ${st.color}, transparent)`,
                  opacity: 0.75,
                }}
              />
            </div>
          );
        })}

        {/* Moving Workpieces on Belt (top of belt = 668) */}
        {items.map((it, idx) => {
          const p = interpolate(frame, [it.startF, it.startF + it.dur], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.linear,
          });
          if (p <= 0) return null;
          const maxEnd = idx === 0 ? 1630 : idx === 1 ? 1420 : 1010;
          const x = interpolate(p, [0, 1], [170, maxEnd]);
          const stage = x >= 1380 ? 3 : x >= 960 ? 2 : x >= 540 ? 1 : 0;
          const bg =
            stage === 0
              ? '#475569'
              : stage === 1
                ? '#0284C7'
                : stage === 2
                  ? '#4F46E5'
                  : '#059669';
          const border =
            stage === 0
              ? '#94A3B8'
              : stage === 1
                ? '#7DD3FC'
                : stage === 2
                  ? '#A5B4FC'
                  : '#6EE7B7';
          const label =
            stage === 0
              ? '原始毛坯'
              : stage === 1
                ? '已清洗'
                : stage === 2
                  ? '已组装'
                  : '✓ 标准成品';

          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: x - 92,
                top: 528,
                width: 184,
                height: 136,
                borderRadius: stage === 3 ? 20 : 12,
                background: bg,
                border: `3px solid ${border}`,
                boxShadow: stage === 3 ? '0 0 34px rgba(16, 185, 129, 0.55)' : '0 10px 24px rgba(0,0,0,0.45)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                zIndex: 4,
              }}
            >
              <span style={{ fontSize: 19, fontWeight: 800, color: 'rgba(255,255,255,0.8)' }}>
                {it.tag}
              </span>
              <span style={{ fontSize: 27, fontWeight: 900, color: '#FFFFFF' }}>
                {label}
              </span>
            </div>
          );
        })}

        {/* Conveyor Belt Base */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            right: 110,
            top: 668,
            height: 118,
            borderRadius: 59,
            background: '#1E293B',
            border: '5px solid #475569',
            boxShadow: '0 24px 50px rgba(0, 0, 0, 0.55)',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 44px',
            boxSizing: 'border-box',
          }}
        >
          {/* Moving tread chevrons */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: -60,
              right: -60,
              height: 18,
              backgroundImage:
                'repeating-linear-gradient(90deg, #38BDF8 0px, #38BDF8 18px, transparent 18px, transparent 60px)',
              transform: `translateX(${beltShift}px)`,
              opacity: 0.75,
            }}
          />

          {/* 7 Rotating Rollers */}
          {[0, 1, 2, 3, 4, 5, 6].map((ri) => (
            <div
              key={ri}
              style={{
                width: 66,
                height: 66,
                borderRadius: '50%',
                background: '#0F172A',
                border: '5px solid #94A3B8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `rotate(${rollerRot}deg)`,
                zIndex: 2,
              }}
            >
              <div style={{ width: 42, height: 6, background: '#38BDF8', borderRadius: 3 }} />
            </div>
          ))}
        </div>

        {/* Bottom Efficiency Summary Bar */}
        <div
          style={{
            position: 'absolute',
            left: 180,
            right: 180,
            bottom: 66,
            padding: '22px 44px',
            borderRadius: 18,
            background: 'rgba(16, 185, 129, 0.16)',
            border: '2px solid #34D399',
            textAlign: 'center',
            fontSize: 31,
            fontWeight: 900,
            color: '#ECFDF5',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 18}px)`,
          }}
        >
          {cfg.footerBar}
        </div>
      </div>
    </AbsoluteFill>
  );
}
