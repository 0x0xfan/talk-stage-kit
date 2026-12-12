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
  durationInFrames: 138,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '拆开这套跑通系统的外壳，底层是四层精密工程架构',
  specCode: 'DWG NO. TK-200 // SCALE 1:1',
  callouts: [
    { tag: 'LAYER 01', title: '前端入口触发器', desc: '过滤出精准付费意向', side: 'left', y: 230, anchor: [750, 355], knee: [620, 290] },
    { tag: 'LAYER 02', title: '核心校验中枢', desc: '0.8s 自动拦截异常风险', side: 'left', y: 640, anchor: [750, 625], knee: [620, 700] },
    { tag: 'LAYER 03', title: '标准化发货接口', desc: '全自动回传免人工盯盘', side: 'right', y: 230, anchor: [1170, 445], knee: [1300, 290] },
    { tag: 'LAYER 04', title: '复购唤醒账本', desc: '周期到期自动回捞留存', side: 'right', y: 640, anchor: [1170, 715], knee: [1300, 700] },
  ],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.62,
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
  scan_laser: {"dur":0.28,"f0":540,"f1":1280,"wave":"sine","toneVol":0.28,"toneDecay":8,"noiseF0":520,"noiseF1":2600,"noiseQ":3.2,"noiseVol":0.42,"noiseDecay":9,"gain":0.66},
  mouse_click: {"dur":0.038,"f0":1100,"f1":340,"wave":"triangle","toneVol":0.32,"toneDecay":74,"noiseF0":2500,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.44,"noiseDecay":86,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'scan_laser', frame: 16, vol: 0.46 }, // 工程蓝图等距机械剖面线框绘出
  { name: 'mouse_click', frame: 56, vol: 0.4, rate: 0.95 }, // 第 1 条引线拉出精密参数标注
  { name: 'mouse_click', frame: 65, vol: 0.4 }, // 第 2 条引线拉出精密参数标注
  { name: 'mouse_click', frame: 74, vol: 0.4, rate: 1.04 }, // 第 3 条引线拉出精密参数标注
  { name: 'mouse_click', frame: 83, vol: 0.4, rate: 1.08 }, // 第 4 条引线拉出精密参数标注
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
}> = ({ volume = 0.62, overrides }) => {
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

export default function BlueprintCrossSection(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const drawP = interpolate(frame, [16, 58], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  return (
    <AbsoluteFill style={{ background: '#072442', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 48%, #0E3F73 0%, #072240 100%)',
          fontFamily: cfg.fontFamily,
          border: '18px solid #05182E',
          boxSizing: 'border-box',
        }}
      >
        {/* Blueprint Engineering Grid */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'linear-gradient(rgba(186, 230, 253, 0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(186, 230, 253, 0.14) 1px, transparent 1px), linear-gradient(rgba(186, 230, 253, 0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(186, 230, 253, 0.06) 1px, transparent 1px)',
            backgroundSize: '120px 120px, 120px 120px, 24px 24px, 24px 24px',
          }}
        />

        {/* Inner Technical Frame */}
        <div
          style={{
            position: 'absolute',
            inset: 34,
            border: '2px solid rgba(186, 230, 253, 0.4)',
            pointerEvents: 'none',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 66,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 44,
            fontWeight: 900,
            color: '#F0F9FF',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 14}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Isometric Cross-Section Stack & Leader Lines SVG */}
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0 }}
        >
          {/* Central 3 isometric plates */}
          {[0, 1, 2, 3].map((li) => {
            const cy = 355 + li * 120;
            const isCore = li === 1 || li === 2;
            const d = `M 960 ${cy - 76} L 1185 ${cy} L 960 ${cy + 76} L 735 ${cy} Z`;
            return (
              <g key={li}>
                <path
                  d={d}
                  fill={isCore ? 'rgba(56, 189, 248, 0.18)' : 'rgba(224, 242, 254, 0.08)'}
                  stroke={isCore ? '#7DD3FC' : '#E0F2FE'}
                  strokeWidth="4"
                  strokeDasharray={1000}
                  strokeDashoffset={(1 - drawP) * 1000}
                />
                {/* Vertical cross-section ticks */}
                <path
                  d={`M 735 ${cy} L 735 ${cy + 26} L 960 ${cy + 102} L 1185 ${cy + 26} L 1185 ${cy}`}
                  fill="none"
                  stroke="rgba(186, 230, 253, 0.65)"
                  strokeWidth="3"
                  strokeDasharray={1000}
                  strokeDashoffset={(1 - drawP) * 1000}
                />
              </g>
            );
          })}

          {/* Vertical center axis dashed */}
          <line
            x1="960"
            y1="230"
            x2="960"
            y2="870"
            stroke="#FACC15"
            strokeWidth="2.5"
            strokeDasharray="10 8"
            opacity={drawP * 0.85}
          />

          {/* Leader callout polylines */}
          {cfg.callouts.map((c, idx) => {
            const lp = interpolate(frame, [54 + idx * 9, 76 + idx * 9], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const endX = c.side === 'left' ? 500 : 1420;
            return (
              <g key={idx}>
                <polyline
                  points={`${c.anchor[0]},${c.anchor[1]} ${c.knee[0]},${c.knee[1]} ${endX},${c.knee[1]}`}
                  fill="none"
                  stroke="#FACC15"
                  strokeWidth="3.5"
                  strokeDasharray={500}
                  strokeDashoffset={(1 - lp) * 500}
                />
                <circle cx={c.anchor[0]} cy={c.anchor[1]} r="8" fill="#FACC15" opacity={lp} />
              </g>
            );
          })}
        </svg>

        {/* 4 Callout Spec Boxes */}
        {cfg.callouts.map((c, idx) => {
          const p = spring({
            frame: Math.max(0, frame - (62 + idx * 9)),
            fps,
            config: { damping: 16, stiffness: 170 },
          });
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: c.side === 'left' ? 92 : undefined,
                right: c.side === 'right' ? 92 : undefined,
                top: c.y,
                width: 400,
                padding: '22px 26px',
                background: 'rgba(6, 31, 58, 0.92)',
                border: '2px solid #7DD3FC',
                boxShadow: '0 14px 32px rgba(0,0,0,0.35)',
                boxSizing: 'border-box',
                opacity: p,
                transform: `translateY(${(1 - p) * 14}px)`,
              }}
            >
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 18,
                  fontWeight: 900,
                  color: '#FACC15',
                  letterSpacing: '0.1em',
                  marginBottom: 8,
                }}
              >
                {c.tag}
              </div>
              <div style={{ fontSize: 32, fontWeight: 900, color: '#FFFFFF', marginBottom: 8 }}>
                {c.title}
              </div>
              <div style={{ fontSize: 23, fontWeight: 600, color: '#BAE6FD', lineHeight: 1.45 }}>
                {c.desc}
              </div>
            </div>
          );
        })}

        {/* Bottom-Right Blueprint Stamp Block */}
        <div
          style={{
            position: 'absolute',
            right: 60,
            bottom: 54,
            padding: '12px 26px',
            border: '2px solid rgba(186, 230, 253, 0.55)',
            background: 'rgba(5, 24, 46, 0.85)',
            fontFamily: cfg.monoFontFamily,
            fontSize: 20,
            fontWeight: 800,
            color: '#BAE6FD',
            letterSpacing: '0.08em',
          }}
        >
          {cfg.specCode}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
