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
  title: '找准前置核心杠杆，一个动作直接撞飞末端结果',
  leftLabel: '前置推力：重构首单体验',
  middleLabel: '自动流程无损传导',
  rightLabel: '末端爆发：复购率翻 3.2 倍',
  footerText: '别死磕中间细枝末节 · 抓住前端第一推力，势能自然穿透全链路',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,

  muted: false,
  sfxVolume: 0.74,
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
  gear_ratchet: {"dur":0.068,"f0":1450,"f1":480,"wave":"triangle","toneVol":0.42,"toneDecay":44,"noiseF0":2600,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.36,"noiseDecay":55,"gain":0.72},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 40, vol: 0.36 }, // 左侧首因钢球释放下摆
  { name: 'gear_ratchet', frame: 59, vol: 0.86, rate: 0.88 }, // 钢球刚性碰撞穿透中球传导势能
  { name: 'check_ok', frame: 86, vol: 0.62 }, // 末端结果球高高撞飞结论定格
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

export default function PendulumMomentumCradle(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  // Left ball pulls to +44 deg during [12..40], drops [40..60]
  // Right ball launches to -44 deg during [60..84], slightly settles to -34 deg [84..135]
  const pullLeft = interpolate(frame, [12, 40], [0, 44], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const dropLeft = interpolate(frame, [40, 60], [0, 44], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });
  const leftAngleDeg = pullLeft - dropLeft;

  const launchRight = interpolate(frame, [60, 86], [0, -44], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const settleRight = interpolate(frame, [86, 135], [0, 12], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const rightAngleDeg = launchRight + settleRight;

  const impactGlow = interpolate(frame, [57, 63, 74], [0, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const rightBadgeP = spring({
    frame: Math.max(0, frame - 68),
    fps,
    config: { damping: 16, stiffness: 175 },
  });

  const footP = spring({
    frame: Math.max(0, frame - 88),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const pivotY = 250;
  const ropeL = 360;
  const r = 52;
  const cxStart = 960 - 2 * (2 * r);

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
          background: 'radial-gradient(ellipse at 50% 42%, #182235 0%, #090D14 100%)',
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

        {/* Cradle Frame + 5 Steel Spheres */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <radialGradient id="steel" cx="35%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="45%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#1E293B" />
            </radialGradient>
            <radialGradient id="goldBall" cx="35%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="45%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#78350F" />
            </radialGradient>
          </defs>

          {/* Metal top bar & support legs */}
          <path d="M 520 790 L 580 250 L 1340 250 L 1400 790" fill="none" stroke="#475569" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="460" y1="790" x2="1460" y2="790" stroke="#334155" strokeWidth="18" strokeLinecap="round" />
          <line x1="560" y1="250" x2="1360" y2="250" stroke="#94A3B8" strokeWidth="14" strokeLinecap="round" />

          {[0, 1, 2, 3, 4].map((bi) => {
            const px = cxStart + bi * (2 * r);
            const deg = bi === 0 ? leftAngleDeg : bi === 4 ? rightAngleDeg : 0;
            const rad = (deg * Math.PI) / 180;
            const bx = px - Math.sin(rad) * ropeL;
            const by = pivotY + Math.cos(rad) * ropeL;
            const fillUrl = bi === 4 && frame >= 60 ? 'url(#goldBall)' : bi === 0 ? '#38BDF8' : 'url(#steel)';

            return (
              <g key={bi}>
                <line x1={px} y1={pivotY} x2={bx} y2={by} stroke="#CBD5E1" strokeWidth="4" />
                <circle cx={px} cy={pivotY} r="7" fill="#E2E8F0" />
                <circle
                  cx={bx}
                  cy={by}
                  r={r}
                  fill={fillUrl}
                  stroke={bi === 0 ? '#BAE6FD' : bi === 4 && frame >= 60 ? '#FEF08A' : '#CBD5E1'}
                  strokeWidth="3"
                />
              </g>
            );
          })}

          {/* Impact shockwave ring at first contact */}
          <circle
            cx={cxStart + r}
            cy={pivotY + ropeL}
            r={30 + impactGlow * 85}
            fill="none"
            stroke="#38BDF8"
            strokeWidth="6"
            opacity={impactGlow}
          />
        </svg>

        {/* Left Callout Pill */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 390,
            width: 390,
            padding: '22px 28px',
            borderRadius: 18,
            background: 'rgba(14, 165, 233, 0.16)',
            border: '2px solid #38BDF8',
            fontSize: 28,
            fontWeight: 900,
            color: '#E0F2FE',
            textAlign: 'center',
          }}
        >
          {cfg.leftLabel}
        </div>

        {/* Middle conduction tag */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 706,
            transform: 'translateX(-50%)',
            padding: '8px 26px',
            borderRadius: 999,
            background: 'rgba(30, 41, 59, 0.92)',
            border: '1.5px solid #64748B',
            fontSize: 23,
            fontWeight: 800,
            color: '#CBD5E1',
          }}
        >
          {cfg.middleLabel}
        </div>

        {/* Right Launch Result Pill */}
        <div
          style={{
            position: 'absolute',
            right: 100,
            top: 365,
            width: 410,
            padding: '24px 30px',
            borderRadius: 20,
            background: 'rgba(245, 158, 11, 0.2)',
            border: '2.5px solid #FBBF24',
            boxShadow: '0 18px 46px rgba(245, 158, 11, 0.3)',
            fontSize: 30,
            fontWeight: 900,
            color: '#FEFCE8',
            textAlign: 'center',
            opacity: rightBadgeP,
            transform: `translateX(${(1 - rightBadgeP) * 28}px)`,
          }}
        >
          ★ {cfg.rightLabel}
        </div>

        {/* Bottom Conclusion */}
        <div
          style={{
            position: 'absolute',
            left: 240,
            right: 240,
            bottom: 62,
            padding: '20px 40px',
            borderRadius: 18,
            background: 'rgba(15, 23, 42, 0.88)',
            border: '2px solid rgba(148, 163, 184, 0.3)',
            textAlign: 'center',
            fontSize: 29,
            fontWeight: 900,
            color: '#F1F5F9',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 18}px)`,
          }}
        >
          {cfg.footerText}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
