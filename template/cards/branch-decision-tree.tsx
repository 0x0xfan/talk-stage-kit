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

export const CONFIG = {
  title: '同一起点，两步拉开十倍差距',
  rootTitle: '获得精准需求流量',
  rootSub: '同等获客成本',
  winMid: '标准化自动交付',
  winEnd: '高频复购现金流',
  winBadge: '净利 3.8×',
  loseMid: '纯人工低价内卷',
  loseEnd: '利润归零停摆',
  accentWin: '#10B981',
  accentLose: '#EF4444',
  background: '#0C1220',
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
  data_flow: {"dur":0.24,"f0":420,"f1":880,"wave":"sine","toneVol":0.26,"toneDecay":11,"noiseF0":420,"noiseF1":1750,"noiseQ":2,"noiseVol":0.38,"noiseDecay":12,"gain":0.66},
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'data_flow', frame: 18, vol: 0.46 }, // 起点沿贝塞尔分支向右推演
  { name: 'data_flow', frame: 48, vol: 0.48, rate: 1.08 }, // 二阶分叉路径延展
  { name: 'pen_scribble', frame: 74, vol: 0.5 }, // 劣质分支红叉淘汰灰化
  { name: 'check_ok', frame: 84, vol: 0.66 }, // 高回报分支金绿亮起收口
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

export default function BranchDecisionTree(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const rootPop = spring({
    frame: Math.max(0, frame - (cfg.startFrame + 4)),
    fps,
    config: { damping: 16, stiffness: 165 },
  });

  const line1P = interpolate(frame, [16, 36], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const midPop = spring({
    frame: Math.max(0, frame - 32),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const line2P = interpolate(frame, [46, 68], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const endPop = spring({
    frame: Math.max(0, frame - 64),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const loseFade = interpolate(frame, [74, 92], [1, 0.32], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 12, stiffness: 200 },
  });

  const pathLen = 360;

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
          background: 'radial-gradient(ellipse 80% 70% at 30% 45%, #16213A 0%, #0C1220 75%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 110,
            right: 110,
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {/* Root -> WinMid */}
          <path
            d="M 480 540 C 590 540, 610 380, 730 380"
            fill="none"
            stroke={cfg.accentWin}
            strokeWidth={5}
            strokeDasharray={pathLen}
            strokeDashoffset={pathLen * (1 - line1P)}
            strokeLinecap="round"
          />
          {/* Root -> LoseMid */}
          <path
            d="M 480 540 C 590 540, 610 730, 730 730"
            fill="none"
            stroke={cfg.accentLose}
            strokeWidth={4}
            strokeDasharray={pathLen}
            strokeDashoffset={pathLen * (1 - line1P)}
            opacity={loseFade}
            strokeLinecap="round"
          />
          {/* WinMid -> WinEnd */}
          <path
            d="M 1110 380 C 1200 380, 1220 380, 1320 380"
            fill="none"
            stroke={cfg.accentWin}
            strokeWidth={6}
            strokeDasharray={pathLen}
            strokeDashoffset={pathLen * (1 - line2P)}
            strokeLinecap="round"
          />
          {/* LoseMid -> LoseEnd */}
          <path
            d="M 1110 730 C 1200 730, 1220 730, 1320 730"
            fill="none"
            stroke={cfg.accentLose}
            strokeWidth={4}
            strokeDasharray="12 10"
            opacity={line2P * loseFade}
            strokeLinecap="round"
          />
        </svg>

        {/* Root Node */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 455,
            width: 370,
            height: 170,
            borderRadius: 22,
            background: '#1E293B',
            border: '2px solid rgba(56, 189, 248, 0.55)',
            boxShadow: '0 18px 46px rgba(0, 0, 0, 0.45)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: '0 34px',
            boxSizing: 'border-box',
            opacity: rootPop,
            transform: `scale(${0.9 + 0.1 * rootPop})`,
          }}
        >
          <div style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC' }}>{cfg.rootTitle}</div>
          <div style={{ fontSize: 24, fontWeight: 600, color: '#38BDF8', marginTop: 10 }}>
            {cfg.rootSub}
          </div>
        </div>

        {/* Win Mid */}
        <div
          style={{
            position: 'absolute',
            left: 730,
            top: 310,
            width: 380,
            height: 140,
            borderRadius: 20,
            background: 'rgba(16, 185, 129, 0.14)',
            border: `2px solid ${cfg.accentWin}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 34,
            fontWeight: 800,
            color: '#ECFDF5',
            opacity: midPop,
            transform: `translateX(${(1 - midPop) * -20}px)`,
          }}
        >
          {cfg.winMid}
        </div>

        {/* Lose Mid */}
        <div
          style={{
            position: 'absolute',
            left: 730,
            top: 660,
            width: 380,
            height: 140,
            borderRadius: 20,
            background: 'rgba(239, 68, 68, 0.1)',
            border: `1.5px solid rgba(239, 68, 68, 0.5)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 32,
            fontWeight: 700,
            color: '#FCA5A5',
            opacity: midPop * loseFade,
            transform: `translateX(${(1 - midPop) * -20}px)`,
          }}
        >
          {cfg.loseMid}
        </div>

        {/* Win End */}
        <div
          style={{
            position: 'absolute',
            left: 1320,
            top: 292,
            width: 480,
            height: 176,
            borderRadius: 24,
            background: 'linear-gradient(135deg, #065F46 0%, #047857 100%)',
            border: '3px solid #34D399',
            boxShadow: '0 24px 60px rgba(16, 185, 129, 0.32)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: '0 38px',
            boxSizing: 'border-box',
            opacity: endPop,
            transform: `scale(${0.88 + 0.12 * endPop})`,
          }}
        >
          <div style={{ fontSize: 38, fontWeight: 900, color: '#FFFFFF' }}>{cfg.winEnd}</div>
          <div
            style={{
              marginTop: 12,
              display: 'inline-block',
              alignSelf: 'flex-start',
              background: '#FACC15',
              color: '#18181B',
              fontSize: 26,
              fontWeight: 900,
              padding: '4px 18px',
              borderRadius: 999,
              opacity: badgePop,
              transform: `scale(${0.75 + 0.25 * badgePop})`,
            }}
          >
            {cfg.winBadge}
          </div>
        </div>

        {/* Lose End */}
        <div
          style={{
            position: 'absolute',
            left: 1320,
            top: 660,
            width: 480,
            height: 140,
            borderRadius: 20,
            background: 'rgba(30, 41, 59, 0.65)',
            border: '1.5px solid rgba(239, 68, 68, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 36px',
            boxSizing: 'border-box',
            opacity: endPop * loseFade,
          }}
        >
          <span
            style={{
              fontSize: 32,
              fontWeight: 700,
              color: '#94A3B8',
              textDecoration: 'line-through',
            }}
          >
            {cfg.loseEnd}
          </span>
          <span style={{ fontSize: 36, fontWeight: 900, color: cfg.accentLose }}>✕</span>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
