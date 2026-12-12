import React, { useMemo } from 'react';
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
  sfxVolume: 0.74 as number,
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
type _SfxSpec = {
  dur: number; f0: number; f1: number; wave: string; toneVol: number; toneDecay: number;
  f2?: number; f2End?: number; f2Vol?: number; f2Delay?: number; f2Decay?: number;
  f3?: number; f3Vol?: number; f3Delay?: number; f3Decay?: number;
  noiseF0?: number; noiseF1?: number; noiseQ?: number; noiseVol?: number; noiseDecay?: number;
  pulseHz?: number; gain?: number;
};

const CARD_SFX_PRESETS: Record<string, _SfxSpec> = {
  curtain_whoosh: {"dur":0.26,"f0":140,"f1":72,"wave":"sine","toneVol":0.3,"toneDecay":12,"noiseF0":260,"noiseF1":1550,"noiseQ":1.1,"noiseVol":0.56,"noiseDecay":11,"gain":0.74},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 27, vol: 0.74 }, // 14° 斜切光刃丝滑劈开旧场景
  { name: 'check_ok', frame: 58, vol: 0.58 }, // 浅色编辑部新结论舞台落定
];

const _CARD_SFX_URI_CACHE: Record<string, string> = {};

function _buildCardSfxUri(name: string): string {
  if (_CARD_SFX_URI_CACHE[name]) return _CARD_SFX_URI_CACHE[name];
  const spec = CARD_SFX_PRESETS[name];
  if (!spec) return '';
  const sr = 22050;
  const n = Math.max(1, Math.floor(sr * spec.dur));
  const pcm = new Float32Array(n);
  let seed = 1337, x1 = 0, x2 = 0, y1 = 0, y2 = 0, p1 = 0, p2 = 0, p3 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, prog = t / spec.dur;
    const attack = Math.min(1, t / 0.003), tail = Math.min(1, (spec.dur - t) / 0.008);
    const gate = spec.pulseHz ? 0.45 + 0.55 * Math.max(0, Math.sin(2 * Math.PI * spec.pulseHz * t)) : 1;
    let s = 0;
    if (spec.f0 > 0 && spec.toneVol > 0) {
      const freq = spec.f1 && spec.f1 !== spec.f0 ? spec.f0 * Math.pow(spec.f1 / spec.f0, Math.min(1, prog * 1.35)) : spec.f0;
      p1 += (2 * Math.PI * freq) / sr;
      const osc = spec.wave === 'triangle' ? (2 / Math.PI) * Math.asin(Math.sin(p1)) : spec.wave === 'sawtooth' ? ((p1 / Math.PI) % 2) - 1 : Math.sin(p1);
      s += osc * spec.toneVol * Math.exp(-t * (spec.toneDecay || 18)) * gate;
    }
    if (spec.f2 && t >= (spec.f2Delay ?? 0)) {
      const dt2 = t - (spec.f2Delay ?? 0);
      const f2Now = spec.f2End ? spec.f2 * Math.pow(spec.f2End / spec.f2, dt2 / Math.max(0.01, spec.dur - (spec.f2Delay ?? 0))) : spec.f2;
      p2 += (2 * Math.PI * f2Now) / sr;
      s += Math.sin(p2) * (spec.f2Vol ?? 0.2) * Math.exp(-dt2 * (spec.f2Decay ?? 16));
    }
    if (spec.f3 && t >= (spec.f3Delay ?? 0)) {
      const dt3 = t - (spec.f3Delay ?? 0);
      p3 += (2 * Math.PI * spec.f3) / sr;
      s += Math.sin(p3) * (spec.f3Vol ?? 0.12) * Math.exp(-dt3 * (spec.f3Decay ?? 20));
    }
    if (spec.noiseVol && spec.noiseVol > 0 && spec.noiseF0 && spec.noiseF1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const white = (seed / 4294967296) * 2 - 1;
      const nf = spec.noiseF0 * Math.pow(spec.noiseF1 / spec.noiseF0, prog);
      const w0 = (2 * Math.PI * Math.min(nf, sr * 0.42)) / sr;
      const alpha = Math.sin(w0) / (2 * (spec.noiseQ ?? 1.4));
      const yn = (alpha * white - alpha * x2 + 2 * Math.cos(w0) * y1 - (1 - alpha) * y2) / (1 + alpha);
      x2 = x1; x1 = white; y2 = y1; y1 = yn;
      s += yn * spec.noiseVol * Math.exp(-t * (spec.noiseDecay ?? 20)) * gate;
    }
    pcm[i] = Math.tanh(s * 1.15) * attack * tail * (spec.gain ?? 0.72);
  }
  let peak = 0;
  for (let i = 0; i < n; i++) { const a = Math.abs(pcm[i]); if (a > peak) peak = a; }
  const targetPeak = 0.707 * (spec.gain ?? 0.75);
  if (peak > 0.001) { const sc = Math.min(2.2, targetPeak / peak); for (let i = 0; i < n; i++) pcm[i] *= sc; }
  const bytes = new Uint8Array(44 + n * 2);
  const view = new DataView(bytes.buffer);
  const ws = (o: number, str: string) => { for (let i = 0; i < str.length; i++) bytes[o + i] = str.charCodeAt(i); };
  ws(0, 'RIFF'); view.setUint32(4, 36 + n * 2, true); ws(8, 'WAVE'); ws(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sr, true); view.setUint32(28, sr * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  ws(36, 'data'); view.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) view.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, pcm[i])) * 32767), true);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const uri = 'data:audio/wav;base64,' + btoa(bin);
  _CARD_SFX_URI_CACHE[name] = uri;
  return uri;
}

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.74, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const items = useMemo(
    () =>
      CARD_SFX_CUES.map((c) => ({
        ...c,
        src: overrides?.[c.name] ?? _buildCardSfxUri(c.name),
        durFrames: Math.min(
          Math.max(4, Math.ceil(((CARD_SFX_PRESETS[c.name]?.dur ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        ),
      })),
    [fps, durationInFrames, overrides],
  );
  if (volume <= 0 || items.length === 0) return null;
  return (
    <>
      {items.map((c, idx) => (
        <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={c.durFrames} layout="none">
          <Audio src={c.src} volume={Math.max(0, Math.min(1, c.vol * volume))} playbackRate={c.rate ?? 1} />
        </Sequence>
      ))}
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
