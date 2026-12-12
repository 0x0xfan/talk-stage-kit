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

export type SketchNode = {
  tag: string;
  title: string;
  sub: string;
  accent: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

export const CONFIG = {
  title: '为什么同样流量，利润差了整整三倍？',
  nodes: [
    { tag: '第一步', title: '低门槛钩子', sub: '过滤出精准刚需人群', accent: '#1E293B' },
    { tag: '第二步', title: '标准化履约', sub: '自动交付把人力压到零', accent: '#2563EB' },
    { tag: '第三步', title: '高频复购池', sub: '二三单全部变成纯利润', accent: '#DC2626' },
  ] as SketchNode[],
  bottomCallout: '核心拐点：别把精力耗死在第一步拉新上！',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,

  muted: false,
  sfxVolume: 0.66,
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
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'pen_scribble', frame: 18, vol: 0.54, rate: 0.96 }, // 马克笔手绘第 1 个核心框图
  { name: 'pen_scribble', frame: 42, vol: 0.54, rate: 1.02 }, // 手绘连接箭头与第 2 框图
  { name: 'pen_scribble', frame: 64, vol: 0.56, rate: 1.07 }, // 手绘第 3 框图与弯箭头
  { name: 'pen_scribble', frame: 86, vol: 0.58 }, // 红笔双划线点题收尾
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
}> = ({ volume = 0.66, overrides }) => {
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

export default function WhiteboardSketchFlow(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titleP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const nodes = cfg.nodes.slice(0, 3);

  const arrow1P = interpolate(frame, [42, 60], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const arrow2P = interpolate(frame, [64, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const noteP = interpolate(frame, [84, 108], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const boxXs = [150, 745, 1340];

  return (
    <AbsoluteFill style={{ background: '#CBD5E1', overflow: 'hidden' }}>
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
          background: '#E2E8F0',
          padding: 36,
          boxSizing: 'border-box',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Aluminum whiteboard frame */}
        <div
          style={{
            width: '100%',
            height: '100%',
            background: '#FCFCFA',
            borderRadius: 18,
            border: '14px solid #94A3B8',
            boxShadow: 'inset 0 4px 20px rgba(15, 23, 42, 0.08), 0 18px 40px rgba(15, 23, 42, 0.18)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Subtle dot grid */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: 'radial-gradient(#CBD5E1 2px, transparent 2px)',
              backgroundSize: '40px 40px',
              opacity: 0.55,
            }}
          />

          {/* Top board heading + underline */}
          <div
            style={{
              position: 'absolute',
              top: 74,
              left: 120,
              right: 120,
              textAlign: 'center',
              opacity: titleP,
              transform: `translateY(${(1 - titleP) * 18}px)`,
            }}
          >
            <div style={{ fontSize: 54, fontWeight: 900, color: '#0F172A', letterSpacing: '-0.02em' }}>
              {cfg.title}
            </div>
            <svg width="780" height="24" viewBox="0 0 780 24" style={{ marginTop: 10 }}>
              <path
                d="M 16 14 Q 390 2 764 15"
                fill="none"
                stroke="#2563EB"
                strokeWidth={7}
                strokeLinecap="round"
                strokeDasharray={800}
                strokeDashoffset={(1 - titleP) * 800}
              />
            </svg>
          </div>

          {/* Hand-drawn arrows & circles SVG */}
          <svg
            width="1820"
            height="980"
            viewBox="0 0 1820 980"
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          >
            {/* Arrow 1 -> 2 */}
            <path
              d="M 565 445 Q 640 390 715 445"
              fill="none"
              stroke="#2563EB"
              strokeWidth={7}
              strokeLinecap="round"
              strokeDasharray={260}
              strokeDashoffset={(1 - arrow1P) * 260}
            />
            <path
              d="M 692 422 L 720 448 L 686 462"
              fill="none"
              stroke="#2563EB"
              strokeWidth={7}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={arrow1P > 0.7 ? 1 : 0}
            />

            {/* Arrow 2 -> 3 */}
            <path
              d="M 1160 445 Q 1235 500 1310 445"
              fill="none"
              stroke="#DC2626"
              strokeWidth={7}
              strokeLinecap="round"
              strokeDasharray={260}
              strokeDashoffset={(1 - arrow2P) * 260}
            />
            <path
              d="M 1286 426 L 1314 443 L 1294 468"
              fill="none"
              stroke="#DC2626"
              strokeWidth={7}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={arrow2P > 0.7 ? 1 : 0}
            />

            {/* Red highlight oval around Node 3 */}
            <path
              d="M 1312 316 C 1312 276, 1756 274, 1762 440 C 1766 606, 1312 612, 1308 446 C 1306 368, 1330 326, 1390 318"
              fill="none"
              stroke="#DC2626"
              strokeWidth={6}
              strokeLinecap="round"
              strokeDasharray={1600}
              strokeDashoffset={(1 - noteP) * 1600}
            />
          </svg>

          {/* Sketch cards */}
          {nodes.map((node, idx) => {
            const boxStart = 18 + idx * 20;
            const p = spring({
              frame: Math.max(0, frame - boxStart),
              fps,
              config: { damping: 16, stiffness: 170 },
            });
            const rot = idx === 0 ? -1.2 : idx === 1 ? 0.8 : -0.9;
            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left: boxXs[idx],
                  top: 310,
                  width: 410,
                  height: 270,
                  padding: '32px 34px',
                  boxSizing: 'border-box',
                  background: '#FFFFFF',
                  border: `5px solid ${node.accent}`,
                  borderRadius: 22,
                  boxShadow: `10px 12px 0 rgba(15, 23, 42, 0.1)`,
                  transform: `rotate(${rot}deg) scale(${0.86 + p * 0.14})`,
                  opacity: p,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div
                  style={{
                    display: 'inline-block',
                    alignSelf: 'flex-start',
                    padding: '6px 18px',
                    borderRadius: 999,
                    background: node.accent,
                    color: '#FFFFFF',
                    fontSize: 22,
                    fontWeight: 900,
                  }}
                >
                  {node.tag}
                </div>
                <div style={{ fontSize: 42, fontWeight: 900, color: '#0F172A' }}>
                  {node.title}
                </div>
                <div style={{ fontSize: 26, fontWeight: 700, color: '#475569' }}>
                  {node.sub}
                </div>
              </div>
            );
          })}

          {/* Bottom marker takeaway */}
          <div
            style={{
              position: 'absolute',
              bottom: 112,
              left: 150,
              right: 150,
              display: 'flex',
              justifyContent: 'center',
              opacity: noteP,
              transform: `translateY(${(1 - noteP) * 20}px)`,
            }}
          >
            <div
              style={{
                padding: '20px 44px',
                borderRadius: 16,
                background: '#FEF2F2',
                border: '4px dashed #DC2626',
                fontSize: 36,
                fontWeight: 900,
                color: '#B91C1C',
              }}
            >
              {cfg.bottomCallout}
            </div>
          </div>

          {/* Whiteboard marker tray at bottom */}
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: '50%',
              marginLeft: -220,
              width: 440,
              height: 28,
              background: '#CBD5E1',
              borderRadius: '10px 10px 0 0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 32,
            }}
          >
            <div style={{ width: 92, height: 12, borderRadius: 6, background: '#1E293B' }} />
            <div style={{ width: 92, height: 12, borderRadius: 6, background: '#2563EB' }} />
            <div style={{ width: 92, height: 12, borderRadius: 6, background: '#DC2626' }} />
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
