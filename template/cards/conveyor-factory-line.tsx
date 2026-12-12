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

  muted: false,
  sfxVolume: 0.7,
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
  gear_ratchet: {"dur":0.068,"f0":1450,"f1":480,"wave":"triangle","toneVol":0.42,"toneDecay":44,"noiseF0":2600,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.36,"noiseDecay":55,"gain":0.72},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'gear_ratchet', frame: 26, vol: 0.56, rate: 0.94 }, // 原始需求穿过第 1 座龙门架加工
  { name: 'gear_ratchet', frame: 50, vol: 0.6, rate: 1.02 }, // 穿过第 2 座龙门架标准化封装
  { name: 'gear_ratchet', frame: 74, vol: 0.64, rate: 1.08 }, // 穿过第 3 座龙门架质检贴标
  { name: 'coin_cash', frame: 92, vol: 0.68 }, // 发光高毛利标准化成品箱出库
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
}> = ({ volume = 0.7, overrides }) => {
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
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
