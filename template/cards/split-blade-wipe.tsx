import React from 'react';
import {
  Easing,
  interpolate,
  useCurrentFrame,
  Audio,
  Sequence,
  useVideoConfig,
} from 'remotion';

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

  muted: false as boolean,
  sfxVolume: 0.64 as number,
  sfxOverrides: {} as Record<string, string>,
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


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  curtain_whoosh: 'data:audio/mpeg;base64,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',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  curtain_whoosh: 0.24,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 27, vol: 0.64 }, // 14° 斜切光刃丝滑劈开旧场景
  { name: 'check_ok', frame: 58, vol: 0.5 }, // 浅色编辑部新结论舞台落定
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.64, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (volume <= 0 || CARD_SFX_CUES.length === 0) return null;
  return (
    <>
      {CARD_SFX_CUES.map((c, idx) => {
        const src = overrides?.[c.name] ?? CARD_SFX_URIS[c.name];
        if (!src) return null;
        const durFrames = Math.min(
          Math.max(4, Math.ceil(((CARD_SFX_DURATIONS[c.name] ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        );
        return (
          <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={durFrames} layout="none">
            <Audio src={src} volume={Math.max(0, Math.min(1, c.vol * volume))} playbackRate={c.rate ?? 1} />
          </Sequence>
        );
      })}
    </>
  );
};
// === END SFX ENGINE ===

export default function SplitBladeWipe(props?: Partial<typeof CONFIG>) {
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
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
