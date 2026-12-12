import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Audio,
  Sequence,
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

  muted: false,
  sfxVolume: 0.76,
  sfxOverrides: {} as Record<string, string>,
};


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
  radar_ping: {"dur":0.34,"f0":1046.5,"f1":1040,"wave":"sine","toneVol":0.46,"toneDecay":8,"f2":2093,"f2Vol":0.14,"f2Delay":0,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 20, vol: 0.7 }, // 高空视角急拉无人机俯冲下切
  { name: 'radar_ping', frame: 66, vol: 0.74 }, // 气垫减速定格唯一高光机会点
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
}> = ({ volume = 0.76, overrides }) => {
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
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
