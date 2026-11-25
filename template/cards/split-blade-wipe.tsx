import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
};

export const CONFIG = {
  angleDeg: 14,
  direction: 'left-to-right' as const,
  wipeStartFrame: 27,
  wipeEndFrame: 63,
  oldBg: '#121318',
  newBg: '#EEF2F7',
  bladeGlowColor: '#60A5FA',
  oldLabel: 'OLD WORKFLOW · 人工逐条堆砌',
  oldHeadline: '效率卡在手工重复 · 转化仅 1.8%',
  newLabel: 'NEW PARADIGM · 编辑部流程闭环',
  newHeadline: '三步自动流转 · 产出提效 4.6x',
} as const;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function computeBladeGeometry(
  width: number,
  height: number,
  progress: number,
  angleDeg: number,
  direction: 'left-to-right' | 'top-to-bottom',
): { clipPath: string; seamX: number; seamY: number; rotDeg: number } {
  const p = clamp01(progress);
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const baseRad = direction === 'top-to-bottom' ? Math.PI / 2 : 0;
  const rad = baseRad + (angleDeg * Math.PI) / 180;
  const nx = Math.cos(rad);
  const ny = Math.sin(rad);
  const cx = w / 2;
  const cy = h / 2;

  const corners = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];

  let minDot = Number.POSITIVE_INFINITY;
  let maxDot = Number.NEGATIVE_INFINITY;
  for (const c of corners) {
    const d = (c.x - cx) * nx + (c.y - cy) * ny;
    if (d < minDot) minDot = d;
    if (d > maxDot) maxDot = d;
  }
  const threshold = minDot + (maxDot - minDot) * p;
  const seamX = cx + threshold * nx;
  const seamY = cy + threshold * ny;
  const rotDeg = (rad * 180) / Math.PI;

  if (p <= 0) {
    return { clipPath: 'polygon(0% 0%, 0% 0%, 0% 0%)', seamX, seamY, rotDeg };
  }
  if (p >= 1) {
    return { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', seamX, seamY, rotDeg };
  }

  const inside = (pt: { x: number; y: number }): boolean =>
    (pt.x - cx) * nx + (pt.y - cy) * ny <= threshold;

  const edged: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < corners.length; i += 1) {
    const cur = corners[i];
    const nxt = corners[(i + 1) % corners.length];
    const curIn = inside(cur);
    const nxtIn = inside(nxt);
    if (curIn) edged.push(cur);
    if (curIn !== nxtIn) {
      const a = (cur.x - cx) * nx + (cur.y - cy) * ny;
      const b = (nxt.x - cx) * nx + (nxt.y - cy) * ny;
      const t = Math.abs(b - a) < 1e-6 ? 0 : (threshold - a) / (b - a);
      edged.push({ x: cur.x + (nxt.x - cur.x) * t, y: cur.y + (nxt.y - cur.y) * t });
    }
  }
  if (edged.length < 3) {
    return { clipPath: 'polygon(0% 0%, 0% 0%, 0% 0%)', seamX, seamY, rotDeg };
  }
  const r3 = (v: number): number => Math.round(v * 1000) / 1000;
  const poly = `polygon(${edged
    .map((pt) => `${r3((pt.x / w) * 100)}% ${r3((pt.y / h) * 100)}%`)
    .join(', ')})`;
  return { clipPath: poly, seamX, seamY, rotDeg };
}

export default function SplitBladeWipe() {
  const frame = useCurrentFrame();

  const wipeP = interpolate(frame, [CONFIG.wipeStartFrame, CONFIG.wipeEndFrame], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.33, 0, 0.18, 1),
  });

  const oldDrift = interpolate(frame, [0, CONFIG.wipeEndFrame], [1, 1.035], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const newSettleP = interpolate(frame, [CONFIG.wipeEndFrame - 4, CONFIG.wipeEndFrame + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.back(1.4)),
  });

  const { clipPath, seamX, seamY, rotDeg } = computeBladeGeometry(
    meta.width,
    meta.height,
    wipeP,
    CONFIG.angleDeg,
    CONFIG.direction,
  );
  const seamOpacity = wipeP > 0.01 && wipeP < 0.99 ? Math.sin(wipeP * Math.PI) : 0;

  const newSteps = [
    { step: '01', label: '规则模板导入', val: '10 分钟' },
    { step: '02', label: '语义自动校准', val: '零人工核验' },
    { step: '03', label: '结构化输出', val: '转化 8.3%' },
  ];

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        overflow: 'hidden',
        backgroundColor: CONFIG.oldBg,
        fontFamily: '"HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
      }}
    >
      {/* 底幕：暗调旧现状 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle at 30% 40%, #1E1B24 0%, #121318 72%)',
          transform: `scale(${oldDrift.toFixed(4)})`,
          padding: '64px 72px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 22,
        }}
      >
        <span
          style={{
            alignSelf: 'flex-start',
            fontSize: 13,
            fontWeight: 800,
            letterSpacing: 1.8,
            color: '#F87171',
            padding: '5px 12px',
            borderRadius: 6,
            backgroundColor: 'rgba(239, 68, 68, 0.14)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
          }}
        >
          {CONFIG.oldLabel}
        </span>

        <div style={{ fontSize: 40, fontWeight: 900, color: '#E2E8F0', lineHeight: 1.2 }}>
          {CONFIG.oldHeadline}
        </div>

        <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
          {['日均手工整理 3.5h', '口径错漏率 19%', '线索流失无法回溯'].map((txt, idx) => (
            <div
              key={idx}
              style={{
                flex: 1,
                padding: '16px 18px',
                borderRadius: 12,
                backgroundColor: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid rgba(248, 113, 113, 0.25)',
                color: '#94A3B8',
                fontSize: 16,
                fontWeight: 700,
              }}
            >
              <span style={{ color: '#EF4444', marginRight: 8 }}>✕</span>
              {txt}
            </div>
          ))}
        </div>
      </div>

      {/* 顶幕：14° 斜切光刃揭示出的浅色编辑部新幕 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          clipPath,
          WebkitClipPath: clipPath,
          background: 'linear-gradient(155deg, #F8FAFC 0%, #EEF2F7 55%, #E2E8F0 100%)',
          padding: '64px 72px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 24,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span
            style={{
              fontSize: 13,
              fontWeight: 800,
              letterSpacing: 1.8,
              color: '#2563EB',
              padding: '5px 12px',
              borderRadius: 6,
              backgroundColor: '#DBEAFE',
            }}
          >
            {CONFIG.newLabel}
          </span>
          <span
            style={{
              fontSize: 15,
              fontWeight: 900,
              color: '#FFFFFF',
              backgroundColor: '#15803D',
              padding: '7px 16px',
              borderRadius: 999,
              boxShadow: '0 8px 20px rgba(21, 128, 61, 0.24)',
              transform: `scale(${(0.8 + 0.2 * newSettleP).toFixed(3)})`,
            }}
          >
            整体效率 4.6x
          </span>
        </div>

        <div style={{ fontSize: 42, fontWeight: 900, color: '#18181B', lineHeight: 1.2 }}>
          {CONFIG.newHeadline}
        </div>

        <div style={{ display: 'flex', gap: 18, marginTop: 6 }}>
          {newSteps.map((s, idx) => (
            <div
              key={idx}
              style={{
                flex: 1,
                backgroundColor: '#FFFFFF',
                border: '1px solid #CBD5E1',
                borderRadius: 14,
                padding: '18px 20px',
                boxShadow: '0 12px 26px rgba(15, 23, 42, 0.06)',
                transform: `translate3d(0, ${((1 - newSettleP) * 14).toFixed(2)}px, 0)`,
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 900, color: '#2563EB' }}>STEP {s.step}</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#18181B', marginTop: 6 }}>
                {s.label}
              </div>
              <div style={{ fontSize: 15, fontWeight: 800, color: '#15803D', marginTop: 6 }}>
                {s.val}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 光学斜切光刃边缘辉光 */}
      {seamOpacity > 0.01 && (
        <div
          style={{
            position: 'absolute',
            left: seamX - 10,
            top: seamY - 500,
            width: 20,
            height: 1000,
            transformOrigin: 'center center',
            transform: `rotate(${rotDeg.toFixed(2)}deg)`,
            opacity: seamOpacity,
            pointerEvents: 'none',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: 3,
              height: '100%',
              backgroundColor: '#FFFFFF',
              boxShadow: `0 0 16px 4px ${CONFIG.bladeGlowColor}, 0 0 34px 8px rgba(255,255,255,0.65)`,
            }}
          />
        </div>
      )}
    </div>
  );
}
