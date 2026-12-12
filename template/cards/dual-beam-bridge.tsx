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
  durationInFrames: 135,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '一个中央调度核，同时接通三端获客与三路交付',
  leftNodes: [
    { title: '搜索自然流入口', sub: '长尾词精准进店' },
    { title: '内容主页挂车端', sub: '短直联动引流' },
    { title: '老客私域复购口', sub: '到期提醒回流' },
  ],
  centerTitle: 'AI 调度核',
  centerSub: '鉴权 · 算价 · 路由',
  rightNodes: [
    { title: '自动发码通道', sub: '1.8s 毫秒回执', metric: '99.4%' },
    { title: '云端记账台账', sub: '成本净利实时落账', metric: '0 误差' },
    { title: '异常风控熔断', sub: '拦截高危刷单请求', metric: '0 封号' },
  ],
  footerBadge: '双向并发吞吐 2,400+ 单/日 · 零人工盯盘',
  background: '#060A13',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.66,
  sfxOverrides: {} as Record<string, string>,
};

function cubicAt(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
  t: number,
): [number, number] {
  const u = 1 - t;
  const x =
    u * u * u * p0[0] +
    3 * u * u * t * p1[0] +
    3 * u * t * t * p2[0] +
    t * t * t * p3[0];
  const y =
    u * u * u * p0[1] +
    3 * u * u * t * p1[1] +
    3 * u * t * t * p2[1] +
    t * t * t * p3[1];
  return [x, y];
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
  data_flow: {"dur":0.24,"f0":420,"f1":880,"wave":"sine","toneVol":0.26,"toneDecay":11,"noiseF0":420,"noiseF1":1750,"noiseQ":2,"noiseVol":0.38,"noiseDecay":12,"gain":0.66},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'data_flow', frame: 20, vol: 0.5 }, // 左侧三端获客脉冲汇入 AI 引擎
  { name: 'data_flow', frame: 52, vol: 0.54, rate: 1.1 }, // 经中枢桥接分发至右侧履约端
  { name: 'check_ok', frame: 84, vol: 0.62 }, // 双侧流光桥接全线跑通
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

export default function DualBeamBridge(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const hubPop = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 14, stiffness: 170 },
  });

  const leftBeamP = interpolate(frame, [20, 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const rightBeamP = interpolate(frame, [52, 88], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 84),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  const leftX = 110;
  const nodeW = 390;
  const nodeH = 152;
  const ys = [240, 464, 688];
  const hubCx = 960;
  const hubCy = 540;
  const rightX = 1420;

  // Continuous loop pulse offset (0..1)
  const loopT = (frame % 45) / 45;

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
          background:
            'radial-gradient(ellipse 75% 70% at 50% 50%, #15213B 0%, #060A13 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 54,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* SVG Bezier fiber cables + traveling beam pulses */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {ys.map((ny, idx) => {
            const p0: [number, number] = [leftX + nodeW, ny + nodeH / 2];
            const p3: [number, number] = [hubCx - 125, hubCy + (idx - 1) * 32];
            const p1: [number, number] = [p0[0] + 165, p0[1]];
            const p2: [number, number] = [p3[0] - 165, p3[1]];
            const d = `M ${p0[0]} ${p0[1]} C ${p1[0]} ${p1[1]}, ${p2[0]} ${p2[1]}, ${p3[0]} ${p3[1]}`;
            const [bx, by] = cubicAt(p0, p1, p2, p3, leftBeamP >= 0.99 ? loopT : leftBeamP);

            return (
              <g key={`lb-${idx}`}>
                <path d={d} fill="none" stroke="rgba(56,189,248,0.18)" strokeWidth={5} />
                <path
                  d={d}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth={5}
                  strokeDasharray="480"
                  strokeDashoffset={480 * (1 - leftBeamP)}
                  strokeLinecap="round"
                />
                {leftBeamP > 0.04 && (
                  <circle cx={bx} cy={by} r={9} fill="#E0F2FE" stroke="#38BDF8" strokeWidth={4} />
                )}
              </g>
            );
          })}

          {ys.map((ny, idx) => {
            const p0: [number, number] = [hubCx + 125, hubCy + (idx - 1) * 32];
            const p3: [number, number] = [rightX, ny + nodeH / 2];
            const p1: [number, number] = [p0[0] + 165, p0[1]];
            const p2: [number, number] = [p3[0] - 165, p3[1]];
            const d = `M ${p0[0]} ${p0[1]} C ${p1[0]} ${p1[1]}, ${p2[0]} ${p2[1]}, ${p3[0]} ${p3[1]}`;
            const [bx, by] = cubicAt(p0, p1, p2, p3, rightBeamP >= 0.99 ? loopT : rightBeamP);

            return (
              <g key={`rb-${idx}`}>
                <path d={d} fill="none" stroke="rgba(52,211,153,0.18)" strokeWidth={5} />
                <path
                  d={d}
                  fill="none"
                  stroke="#34D399"
                  strokeWidth={5}
                  strokeDasharray="480"
                  strokeDashoffset={480 * (1 - rightBeamP)}
                  strokeLinecap="round"
                />
                {rightBeamP > 0.04 && (
                  <circle cx={bx} cy={by} r={9} fill="#ECFDF5" stroke="#10B981" strokeWidth={4} />
                )}
              </g>
            );
          })}
        </svg>

        {/* Left 3 input nodes */}
        {cfg.leftNodes.map((nd, idx) => {
          const pop = spring({
            frame: Math.max(0, frame - (8 + idx * 6)),
            fps,
            config: { damping: 15, stiffness: 170 },
          });
          return (
            <div
              key={`ln-${idx}`}
              style={{
                position: 'absolute',
                left: leftX,
                top: ys[idx],
                width: nodeW,
                height: nodeH,
                borderRadius: 22,
                background: 'rgba(15, 23, 42, 0.92)',
                border: '1.5px solid rgba(56, 189, 248, 0.4)',
                boxShadow: '0 14px 32px rgba(0,0,0,0.42)',
                padding: '28px 30px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                opacity: pop,
                transform: `translateX(${(1 - pop) * -22}px)`,
              }}
            >
              <div style={{ fontSize: 30, fontWeight: 900, color: '#F8FAFC' }}>
                {nd.title}
              </div>
              <div style={{ fontSize: 21, fontWeight: 600, color: '#7DD3FC', marginTop: 8 }}>
                {nd.sub}
              </div>
            </div>
          );
        })}

        {/* Center AI Engine Hub */}
        <div
          style={{
            position: 'absolute',
            left: hubCx - 135,
            top: hubCy - 135,
            width: 270,
            height: 270,
            borderRadius: '50%',
            background:
              'radial-gradient(circle at 35% 30%, #1E3A8A 0%, #0F172A 82%)',
            border: `3px solid rgba(96, 165, 250, ${0.45 + rightBeamP * 0.55})`,
            boxShadow: `0 0 ${40 + rightBeamP * 40}px rgba(59, 130, 246, ${0.28 + rightBeamP * 0.25})`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            opacity: hubPop,
            transform: `scale(${0.82 + 0.18 * hubPop})`,
          }}
        >
          <span
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 18,
              fontWeight: 900,
              color: '#93C5FD',
              letterSpacing: '0.08em',
            }}
          >
            CORE ROUTER
          </span>
          <div style={{ fontSize: 38, fontWeight: 900, color: '#FFFFFF', marginTop: 8 }}>
            {cfg.centerTitle}
          </div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#CBD5E1', marginTop: 8 }}>
            {cfg.centerSub}
          </div>
        </div>

        {/* Right 3 output nodes */}
        {cfg.rightNodes.map((nd, idx) => {
          const pop = spring({
            frame: Math.max(0, frame - (54 + idx * 8)),
            fps,
            config: { damping: 14, stiffness: 175 },
          });
          return (
            <div
              key={`rn-${idx}`}
              style={{
                position: 'absolute',
                left: rightX,
                top: ys[idx],
                width: nodeW,
                height: nodeH,
                borderRadius: 22,
                background: 'rgba(15, 23, 42, 0.92)',
                border: `2px solid rgba(52, 211, 153, ${0.3 + rightBeamP * 0.6})`,
                boxShadow: '0 14px 36px rgba(0,0,0,0.42)',
                padding: '24px 28px',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: pop,
                transform: `translateX(${(1 - pop) * 24}px)`,
              }}
            >
              <div>
                <div style={{ fontSize: 28, fontWeight: 900, color: '#F8FAFC' }}>
                  {nd.title}
                </div>
                <div style={{ fontSize: 20, fontWeight: 600, color: '#94A3B8', marginTop: 8 }}>
                  {nd.sub}
                </div>
              </div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 30,
                  fontWeight: 900,
                  color: '#34D399',
                  flexShrink: 0,
                }}
              >
                {nd.metric}
              </div>
            </div>
          );
        })}

        {/* Bottom status pill */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 72,
            transform: `translateX(-50%) scale(${badgePop})`,
            opacity: badgePop,
            padding: '12px 30px',
            borderRadius: 999,
            background: '#059669',
            color: '#FFFFFF',
            fontSize: 23,
            fontWeight: 900,
            boxShadow: '0 10px 28px rgba(5,150,105,0.42)',
            whiteSpace: 'nowrap',
          }}
        >
          ✓ {cfg.footerBadge}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
