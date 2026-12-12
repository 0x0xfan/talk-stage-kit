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
  durationInFrames: 114,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const GRID_LABELS = [
  '常规日用', '低价零食', '服饰尾货', '平价百货',
  '普通教程', '大众影音', '垂直自动化工具', '泛娱乐号',
  '本地团购', '手工代工', '数码配件', '传统搬运',
];

export const CONFIG = {
  title: '俯瞰全盘，只扎进这一个高毛利突破口',
  targetIndex: 6,
  targetTitle: '垂直自动化工具',
  targetMetric: '毛利 78%',
  targetNote: '零库存交付 · 高频刚需 · 复购稳定',
  accentColor: '#F59E0B',
  background: '#080C16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function DroneDiveTarget(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const enterPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const diveP = interpolate(frame, [20, 72], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const detailPop = spring({
    frame: Math.max(0, frame - 66),
    fps,
    config: { damping: 16, stiffness: 165 },
  });

  const cols = 4;
  const cardW = 360;
  const cardH = 210;
  const gap = 28;
  const gridW = cols * cardW + (cols - 1) * gap;
  const gridH = 3 * cardH + 2 * gap;
  const gridLeft = (1920 - gridW) / 2;
  const gridTop = (1080 - gridH) / 2 + 40;

  const tIdx = Math.max(0, Math.min(11, cfg.targetIndex));
  const tc = tIdx % cols;
  const tr = Math.floor(tIdx / cols);
  const targetCx = gridLeft + tc * (cardW + gap) + cardW / 2;
  const targetCy = gridTop + tr * (cardH + gap) + cardH / 2;

  const camZoom = interpolate(diveP, [0, 1], [0.92, 2.35]);
  const camRotX = interpolate(diveP, [0, 1], [36, 0]);
  const camTx = (960 - targetCx) * diveP;
  const camTy = (540 - targetCy) * diveP;

  const titleFade = interpolate(diveP, [0, 0.35], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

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
          background: 'radial-gradient(ellipse 80% 70% at 50% 45%, #162038 0%, #070A12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
          perspective: 1600,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 76,
            left: 140,
            right: 140,
            textAlign: 'center',
            fontSize: 56,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: enterPop * titleFade,
            zIndex: 20,
          }}
        >
          {cfg.title}
        </div>

        {/* Camera World */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformOrigin: `${targetCx}px ${targetCy}px`,
            transform: `translate3d(${camTx}px, ${camTy}px, 0) scale(${camZoom}) rotateX(${camRotX}deg)`,
            opacity: enterPop,
          }}
        >
          {GRID_LABELS.map((lbl, idx) => {
            const c = idx % cols;
            const r = Math.floor(idx / cols);
            const x = gridLeft + c * (cardW + gap);
            const y = gridTop + r * (cardH + gap);
            const isTarget = idx === tIdx;
            const neighborFade = isTarget ? 1 : 1 - diveP * 0.78;

            return (
              <div
                key={`dd-${idx}`}
                style={{
                  position: 'absolute',
                  left: x,
                  top: y,
                  width: cardW,
                  height: cardH,
                  borderRadius: 18,
                  background: isTarget
                    ? 'linear-gradient(145deg, #1E293B 0%, #0F172A 100%)'
                    : 'rgba(30, 41, 59, 0.72)',
                  border: isTarget
                    ? `2.5px solid ${cfg.accentColor}`
                    : '1px solid rgba(148, 163, 184, 0.2)',
                  boxShadow: isTarget
                    ? '0 22px 60px rgba(245, 158, 11, 0.35)'
                    : '0 8px 22px rgba(0, 0, 0, 0.3)',
                  padding: '22px 26px',
                  boxSizing: 'border-box',
                  opacity: neighborFade,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div
                  style={{
                    fontSize: isTarget ? 26 : 24,
                    fontWeight: 900,
                    color: isTarget ? '#FEF08A' : '#94A3B8',
                  }}
                >
                  {isTarget ? cfg.targetTitle : lbl}
                </div>

                {isTarget ? (
                  <>
                    <div
                      style={{
                        fontFamily: cfg.monoFontFamily,
                        fontSize: 48,
                        fontWeight: 900,
                        lineHeight: 1,
                        color: cfg.accentColor,
                      }}
                    >
                      {cfg.targetMetric}
                    </div>
                    <div
                      style={{
                        fontSize: 16,
                        fontWeight: 700,
                        color: '#CBD5E1',
                        opacity: detailPop,
                      }}
                    >
                      {cfg.targetNote}
                    </div>
                  </>
                ) : (
                  <div
                    style={{
                      width: '65%',
                      height: 8,
                      borderRadius: 4,
                      background: 'rgba(148, 163, 184, 0.22)',
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
}
