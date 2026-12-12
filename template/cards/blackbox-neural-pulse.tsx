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
  title: '掀开智能引擎的「黑盒」外壳：0.4 秒内到底发生了什么？',
  inputs: ['买家自然提问', '历史复购记录', '实时库存成本'],
  outputBadge: '决策准确率 99.4%',
  outputTitle: '精准触发\n自动化最优交付',
  outputSub: '替代人工 8 轮来回翻表核对',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.68,
  sfxOverrides: {} as Record<string, string>,
};

const L1 = [340, 540, 740];
const L2 = [285, 455, 625, 795];
const L3 = [430, 650];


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
  data_flow: {"dur":0.24,"f0":420,"f1":880,"wave":"sine","toneVol":0.26,"toneDecay":11,"noiseF0":420,"noiseF1":1750,"noiseQ":2,"noiseVol":0.38,"noiseDecay":12,"gain":0.66},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 14, vol: 0.56 }, // 黑盒装甲滑开露出三层神经元权重
  { name: 'data_flow', frame: 38, vol: 0.5, rate: 0.96 }, // 第 1 层脉冲信号穿越激活
  { name: 'data_flow', frame: 56, vol: 0.54, rate: 1.08 }, // 第 2 层权重映射激活传导
  { name: 'check_ok', frame: 82, vol: 0.66 }, // 右侧黑盒输出精准结构化结果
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

export default function BlackboxNeuralPulse(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const openP = interpolate(frame, [12, 38], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const pulse1 = interpolate(frame, [38, 60], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const pulse2 = interpolate(frame, [56, 80], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const outP = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  return (
    <AbsoluteFill style={{ background: '#070B12', overflow: 'hidden' }}>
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
          background: 'radial-gradient(circle at 50% 50%, #151E34 0%, #060910 100%)',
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

        {/* Left Inputs */}
        {cfg.inputs.map((inp, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 96,
              top: L1[i] - 40,
              width: 320,
              height: 80,
              borderRadius: 16,
              background: 'rgba(15, 23, 42, 0.9)',
              border: '2px solid #38BDF8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 27,
              fontWeight: 900,
              color: '#E0F2FE',
            }}
          >
            {inp}
          </div>
        ))}

        {/* Neural Network Core Stage */}
        <div
          style={{
            position: 'absolute',
            left: 480,
            top: 205,
            width: 820,
            height: 690,
            borderRadius: 28,
            background: '#090F1B',
            border: '2.5px solid rgba(99, 102, 241, 0.5)',
            boxShadow: '0 26px 68px rgba(79, 70, 229, 0.25)',
            overflow: 'hidden',
          }}
        >
          <svg width="820" height="690" viewBox="0 0 820 690">
            {/* Ambient dark edges */}
            {L1.map((y1, i) =>
              L2.map((y2, j) => (
                <line
                  key={`a-${i}-${j}`}
                  x1="130"
                  y1={y1 - 205}
                  x2="410"
                  y2={y2 - 205}
                  stroke="rgba(148, 163, 184, 0.16)"
                  strokeWidth="2.5"
                />
              )),
            )}
            {L2.map((y2, i) =>
              L3.map((y3, j) => (
                <line
                  key={`b-${i}-${j}`}
                  x1="410"
                  y1={y2 - 205}
                  x2="690"
                  y2={y3 - 205}
                  stroke="rgba(148, 163, 184, 0.16)"
                  strokeWidth="2.5"
                />
              )),
            )}

            {/* Highlight Active Inference Paths */}
            {[
              [L1[0], L2[1]],
              [L1[1], L2[1]],
              [L1[1], L2[2]],
              [L1[2], L2[2]],
            ].map(([y1, y2], idx) => (
              <line
                key={`hp1-${idx}`}
                x1="130"
                y1={y1 - 205}
                x2="410"
                y2={y2 - 205}
                stroke="#38BDF8"
                strokeWidth="5"
                strokeDasharray={360}
                strokeDashoffset={(1 - pulse1) * 360}
              />
            ))}

            {[
              [L2[1], L3[0]],
              [L2[2], L3[0]],
              [L2[2], L3[1]],
            ].map(([y2, y3], idx) => (
              <line
                key={`hp2-${idx}`}
                x1="410"
                y1={y2 - 205}
                x2="690"
                y2={y3 - 205}
                stroke="#A855F7"
                strokeWidth="5.5"
                strokeDasharray={360}
                strokeDashoffset={(1 - pulse2) * 360}
              />
            ))}

            {/* Layer 1 Nodes */}
            {L1.map((y, i) => (
              <circle
                key={`n1-${i}`}
                cx="130"
                cy={y - 205}
                r="26"
                fill={pulse1 > 0.1 ? '#0EA5E9' : '#1E293B'}
                stroke="#7DD3FC"
                strokeWidth="4"
              />
            ))}

            {/* Layer 2 Nodes */}
            {L2.map((y, i) => {
              const hot = (i === 1 || i === 2) && pulse1 > 0.8;
              return (
                <circle
                  key={`n2-${i}`}
                  cx="410"
                  cy={y - 205}
                  r={hot ? 30 : 22}
                  fill={hot ? '#8B5CF6' : '#1E293B'}
                  stroke={hot ? '#E9D5FF' : '#475569'}
                  strokeWidth="4"
                />
              );
            })}

            {/* Layer 3 Nodes */}
            {L3.map((y, i) => {
              const hot = i === 0 && pulse2 > 0.75;
              return (
                <circle
                  key={`n3-${i}`}
                  cx="690"
                  cy={y - 205}
                  r={hot ? 34 : 24}
                  fill={hot ? '#10B981' : '#1E293B'}
                  stroke={hot ? '#6EE7B7' : '#475569'}
                  strokeWidth="4"
                />
              );
            })}
          </svg>

          {/* Sliding Blackbox Shutter Doors */}
          <div
            style={{
              position: 'absolute',
              left: `${-openP * 52}%`,
              top: 0,
              width: '50%',
              height: '100%',
              background: '#18181B',
              borderRight: '3px solid #6366F1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              paddingRight: 28,
            }}
          >
            <span style={{ fontSize: 34, fontWeight: 900, color: '#94A3B8' }}>黑盒</span>
          </div>
          <div
            style={{
              position: 'absolute',
              right: `${-openP * 52}%`,
              top: 0,
              width: '50%',
              height: '100%',
              background: '#18181B',
              borderLeft: '3px solid #6366F1',
              display: 'flex',
              alignItems: 'center',
              paddingLeft: 28,
            }}
          >
            <span style={{ fontSize: 34, fontWeight: 900, color: '#94A3B8' }}>引擎</span>
          </div>
        </div>

        {/* Connector lines from Inputs -> Core -> Output */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          {L1.map((y, i) => (
            <line key={i} x1="416" y1={y} x2="480" y2={y} stroke="#38BDF8" strokeWidth="4" />
          ))}
          <line x1="1300" y1="540" x2="1400" y2="540" stroke="#34D399" strokeWidth="6" opacity={outP} />
        </svg>

        {/* Right Result Card */}
        <div
          style={{
            position: 'absolute',
            right: 96,
            top: 340,
            width: 424,
            padding: '44px 36px',
            borderRadius: 26,
            background: 'linear-gradient(155deg, #064E3B 0%, #09131F 100%)',
            border: '3px solid #34D399',
            boxShadow: '0 26px 68px rgba(16, 185, 129, 0.3)',
            boxSizing: 'border-box',
            opacity: outP,
            transform: `translateX(${(1 - outP) * 28}px)`,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '7px 18px',
              borderRadius: 999,
              background: '#10B981',
              color: '#022C22',
              fontFamily: cfg.monoFontFamily,
              fontSize: 21,
              fontWeight: 900,
              marginBottom: 22,
            }}
          >
            {cfg.outputBadge}
          </div>
          <div
            style={{
              fontSize: 44,
              fontWeight: 900,
              color: '#ECFDF5',
              lineHeight: 1.28,
              whiteSpace: 'pre-line',
              marginBottom: 18,
            }}
          >
            {cfg.outputTitle}
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, color: '#A7F3D0', lineHeight: 1.45 }}>
            {cfg.outputSub}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
