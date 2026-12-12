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

export type CorkClue = {
  tag: string;
  text: string;
  tilt: number;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

export const CONFIG = {
  title: '四条反常信号背后的同一条暗线',
  clues: [
    { tag: '线索 01 · 流量端', text: '大词竞价三月内暴涨 240%', tilt: -2.4 },
    { tag: '线索 02 · 转化端', text: '低价引流品退货率冲破 41%', tilt: 2.1 },
    { tag: '线索 03 · 复购端', text: '老客首单后二次触达几乎归零', tilt: 1.8 },
    { tag: '线索 04 · 利润端', text: '月流水翻倍但现金净留存反降', tilt: -2.0 },
  ] as CorkClue[],
  truthTag: '核心归因锁定',
  truthTitle: '表面拼前端获客\n实则失守后端复购定价权',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,

  muted: false,
  sfxVolume: 0.68,
  sfxOverrides: {} as Record<string, string>,
};

const CLUE_POS = [
  { x: 110, y: 200, pinX: 350, pinY: 222 },
  { x: 1330, y: 200, pinX: 1570, pinY: 222 },
  { x: 110, y: 690, pinX: 350, pinY: 712 },
  { x: 1330, y: 690, pinX: 1570, pinY: 712 },
];


// === TALK-STAGE-KIT SFX ENGINE ===
type _SfxSpec = {
  dur: number; f0: number; f1: number; wave: string; toneVol: number; toneDecay: number;
  f2?: number; f2End?: number; f2Vol?: number; f2Delay?: number; f2Decay?: number;
  f3?: number; f3Vol?: number; f3Delay?: number; f3Decay?: number;
  noiseF0?: number; noiseF1?: number; noiseQ?: number; noiseVol?: number; noiseDecay?: number;
  pulseHz?: number; gain?: number;
};

const CARD_SFX_PRESETS: Record<string, _SfxSpec> = {
  mouse_click: {"dur":0.038,"f0":1100,"f1":340,"wave":"triangle","toneVol":0.32,"toneDecay":74,"noiseF0":2500,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.44,"noiseDecay":86,"gain":0.68},
  data_flow: {"dur":0.24,"f0":420,"f1":880,"wave":"sine","toneVol":0.26,"toneDecay":11,"noiseF0":420,"noiseF1":1750,"noiseQ":2,"noiseVol":0.38,"noiseDecay":12,"gain":0.66},
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'mouse_click', frame: 14, vol: 0.48, rate: 0.95 }, // 线索卡 #1 图钉按入软木板
  { name: 'mouse_click', frame: 24, vol: 0.48 }, // 线索卡 #2 图钉按入软木板
  { name: 'mouse_click', frame: 34, vol: 0.48, rate: 1.04 }, // 线索卡 #3 图钉按入软木板
  { name: 'mouse_click', frame: 44, vol: 0.48, rate: 1.08 }, // 线索卡 #4 图钉按入软木板
  { name: 'data_flow', frame: 60, vol: 0.44 }, // 鲜红毛线按因果顺序绷紧连向中心
  { name: 'stamp_thud', frame: 92, vol: 0.78 }, // 中心核心归因真相卡重砸定论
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
}> = ({ volume = 0.68, overrides }) => {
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

export default function CorkboardRedString(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const clues = cfg.clues.slice(0, 4);

  const headerPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const truthPop = spring({
    frame: Math.max(0, frame - 92),
    fps,
    config: { damping: 16, stiffness: 185 },
  });

  const camScale = interpolate(frame, [0, 144], [1.0, 1.035], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cx = 960;
  const cy = 550;

  return (
    <AbsoluteFill style={{ background: '#6A472C', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 1920,
          height: 1080,
          marginLeft: -960,
          marginTop: -540,
          transform: `scale(${scale * camScale})`,
          transformOrigin: 'center center',
          background:
            'radial-gradient(ellipse at 50% 45%, #B98759 0%, #8D623D 58%, #634125 100%)',
          fontFamily: cfg.fontFamily,
          border: '24px solid #3C2414',
          boxSizing: 'border-box',
        }}
      >
        {/* Subtle cork grain */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.22,
            backgroundImage:
              'radial-gradient(#422611 1.6px, transparent 1.6px), radial-gradient(#E8C89E 1.2px, transparent 1.2px)',
            backgroundSize: '26px 26px',
            backgroundPosition: '0 0, 13px 13px',
          }}
        />

        {/* Top taped title strip */}
        <div
          style={{
            position: 'absolute',
            top: 48,
            left: '50%',
            transform: `translate(-50%, ${(1 - headerPop) * -28}px) rotate(-0.6deg)`,
            opacity: headerPop,
            background: '#FBF4E4',
            padding: '16px 52px',
            borderRadius: 6,
            boxShadow: '0 14px 28px rgba(30, 16, 6, 0.38)',
            borderBottom: '4px solid #E2D2B5',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: -12,
              left: 34,
              width: 90,
              height: 22,
              background: 'rgba(245, 224, 150, 0.78)',
              transform: 'rotate(-8deg)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: -12,
              right: 34,
              width: 90,
              height: 22,
              background: 'rgba(245, 224, 150, 0.78)',
              transform: 'rotate(7deg)',
            }}
          />
          <span
            style={{
              fontSize: 44,
              fontWeight: 900,
              color: '#1F1711',
              letterSpacing: '-0.02em',
            }}
          >
            {cfg.title}
          </span>
        </div>

        {/* Red string SVG layer */}
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 3 }}
        >
          {CLUE_POS.map((pos, idx) => {
            const lineStart = 58 + idx * 10;
            const prog = interpolate(frame, [lineStart, lineStart + 18], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const dx = cx - pos.pinX;
            const dy = cy - pos.pinY;
            const len = Math.hypot(dx, dy);
            const midX = (pos.pinX + cx) / 2;
            const midY = (pos.pinY + cy) / 2 + (idx < 2 ? 26 : -26);
            return (
              <g key={idx}>
                <path
                  d={`M ${pos.pinX} ${pos.pinY} Q ${midX} ${midY} ${cx} ${cy}`}
                  fill="none"
                  stroke="rgba(35, 10, 8, 0.35)"
                  strokeWidth={7}
                  strokeLinecap="round"
                  strokeDasharray={len * 1.15}
                  strokeDashoffset={(1 - prog) * len * 1.15}
                  transform="translate(0, 6)"
                />
                <path
                  d={`M ${pos.pinX} ${pos.pinY} Q ${midX} ${midY} ${cx} ${cy}`}
                  fill="none"
                  stroke="#DC2626"
                  strokeWidth={5}
                  strokeLinecap="round"
                  strokeDasharray={len * 1.15}
                  strokeDashoffset={(1 - prog) * len * 1.15}
                />
              </g>
            );
          })}
        </svg>

        {/* Four clue cards */}
        {clues.map((clue, idx) => {
          const pos = CLUE_POS[idx];
          const p = spring({
            frame: Math.max(0, frame - (14 + idx * 10)),
            fps,
            config: { damping: 15, stiffness: 170 },
          });
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: pos.x,
                top: pos.y,
                width: 480,
                padding: '38px 32px 30px',
                background: idx % 2 === 0 ? '#FFFDF7' : '#FBF3DF',
                borderRadius: 6,
                boxShadow: '0 18px 34px rgba(32, 16, 4, 0.42)',
                transform: `scale(${0.86 + p * 0.14}) rotate(${clue.tilt}deg)`,
                opacity: p,
                zIndex: 2,
              }}
            >
              {/* Red pushpin */}
              <div
                style={{
                  position: 'absolute',
                  top: 10,
                  left: '50%',
                  marginLeft: -12,
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  background: 'radial-gradient(circle at 35% 35%, #FCA5A5 0%, #DC2626 65%, #7F1D1D 100%)',
                  boxShadow: '0 5px 8px rgba(0,0,0,0.45)',
                  zIndex: 5,
                }}
              />
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  color: '#B91C1C',
                  marginBottom: 10,
                  letterSpacing: '0.02em',
                }}
              >
                {clue.tag}
              </div>
              <div
                style={{
                  fontSize: 32,
                  fontWeight: 800,
                  color: '#1E293B',
                  lineHeight: 1.38,
                }}
              >
                {clue.text}
              </div>
            </div>
          );
        })}

        {/* Central Truth Card */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: cy,
            width: 620,
            padding: '44px 42px 38px',
            background: '#18181B',
            border: '4px solid #EF4444',
            borderRadius: 12,
            boxShadow: '0 28px 64px rgba(0, 0, 0, 0.58)',
            transform: `translate(-50%, -50%) scale(${0.8 + truthPop * 0.2})`,
            opacity: truthPop,
            zIndex: 4,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: -15,
              left: '50%',
              marginLeft: -15,
              width: 30,
              height: 30,
              borderRadius: '50%',
              background: 'radial-gradient(circle at 35% 35%, #FEF08A 0%, #EAB308 65%, #854D0E 100%)',
              boxShadow: '0 6px 12px rgba(0,0,0,0.5)',
            }}
          />
          <div
            style={{
              display: 'inline-block',
              padding: '6px 18px',
              borderRadius: 6,
              background: '#DC2626',
              color: '#FFFFFF',
              fontSize: 22,
              fontWeight: 900,
              marginBottom: 18,
            }}
          >
            {cfg.truthTag}
          </div>
          <div
            style={{
              fontSize: 40,
              fontWeight: 900,
              color: '#FEFCE8',
              lineHeight: 1.35,
              whiteSpace: 'pre-line',
            }}
          >
            {cfg.truthTitle}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
