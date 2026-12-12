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
  title: '永远别只靠一条单线路赚钱：过载时必须有冗余保险接管',
  sourceLabel: '核心营收源头',
  mainLineTitle: '单一孤立通道（风控/封号过载熔断）',
  backupLineTitle: '多节点冗余通道（毫秒级自动吸合续流）',
  loadLabel: '系统持续稳定出单',
  footerText: '单线依赖一断全灭 · 提前布好冗余通道，风控冲击也能稳如泰山',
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
  alert_warn: {"dur":0.26,"f0":620,"f1":520,"wave":"triangle","toneVol":0.44,"toneDecay":12,"f2":310,"f2Vol":0.22,"f2Delay":0,"f2Decay":14,"pulseHz":11,"gain":0.74},
  spark_zap: {"dur":0.16,"f0":980,"f1":140,"wave":"sawtooth","toneVol":0.28,"toneDecay":24,"noiseF0":4200,"noiseF1":900,"noiseQ":1.6,"noiseVol":0.56,"noiseDecay":22,"gain":0.76},
  gear_ratchet: {"dur":0.068,"f0":1450,"f1":480,"wave":"triangle","toneVol":0.42,"toneDecay":44,"noiseF0":2600,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.36,"noiseDecay":55,"gain":0.72},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'alert_warn', frame: 22, vol: 0.6 }, // PCB 主线负载飙红过载告警
  { name: 'spark_zap', frame: 54, vol: 0.8 }, // 主线保险丝火花熔断切断
  { name: 'gear_ratchet', frame: 72, vol: 0.64 }, // 底部绿色冗余备用通路合闸
  { name: 'check_ok', frame: 90, vol: 0.64 }, // 系统零停摆续电保障亮灯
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

export default function CircuitBreakerFuse(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const overloadP = interpolate(frame, [20, 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const isBlown = frame >= 56;

  const switchP = interpolate(frame, [62, 84], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const footP = spring({
    frame: Math.max(0, frame - 90),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const flowDash = (frame * 7) % 44;

  return (
    <AbsoluteFill style={{ background: '#071411', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 45%, #0D2922 0%, #06100D 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Subtle PCB traces background */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.12,
            backgroundImage:
              'linear-gradient(#34D399 1px, transparent 1px), linear-gradient(90deg, #34D399 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />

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

        {/* Circuit SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Main Top Line (splits into broken gap at x=960) */}
          <path d="M 380 540 L 490 540 L 560 365 L 885 365" fill="none" stroke={isBlown ? '#EF4444' : '#FACC15'} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 1035 365 L 1360 365 L 1430 540 L 1540 540" fill="none" stroke={isBlown ? '#334155' : '#FACC15'} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />

          {/* Intact vs Blown Fuse wire */}
          {!isBlown ? (
            <path
              d="M 885 365 Q 960 335 1035 365"
              fill="none"
              stroke={overloadP > 0.5 ? '#EF4444' : '#FDE047'}
              strokeWidth={8 + overloadP * 4}
            />
          ) : (
            <g>
              <line x1="885" y1="365" x2="932" y2="335" stroke="#EF4444" strokeWidth="8" strokeLinecap="round" />
              <line x1="1035" y1="365" x2="988" y2="395" stroke="#EF4444" strokeWidth="8" strokeLinecap="round" />
              <circle cx="960" cy="365" r="36" fill="rgba(239, 68, 68, 0.25)" stroke="#EF4444" strokeWidth="4" strokeDasharray="8 6" />
            </g>
          )}

          {/* Backup Bottom Line */}
          <path d="M 380 540 L 490 540 L 560 725 L 885 725" fill="none" stroke={switchP > 0.4 ? '#10B981' : '#334155'} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 1035 725 L 1360 725 L 1430 540 L 1540 540" fill="none" stroke={switchP > 0.8 ? '#10B981' : '#334155'} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />

          {/* Moving Breaker Knife Switch [885..1035, y=725] */}
          <line
            x1="885"
            y1="725"
            x2={1035}
            y2={interpolate(switchP, [0, 1], [645, 725])}
            stroke={switchP > 0.8 ? '#34D399' : '#94A3B8'}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <circle cx="885" cy="725" r="12" fill="#E2E8F0" />
          <circle cx="1035" cy="725" r="12" fill={switchP > 0.8 ? '#34D399' : '#64748B'} />

          {/* Green current pulses once switched */}
          {switchP > 0.8 && (
            <path
              d="M 380 540 L 490 540 L 560 725 L 1360 725 L 1430 540 L 1540 540"
              fill="none"
              stroke="#6EE7B7"
              strokeWidth="6"
              strokeDasharray="20 24"
              strokeDashoffset={-flowDash}
            />
          )}
        </svg>

        {/* Source Block (Left) */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 430,
            width: 270,
            height: 220,
            borderRadius: 24,
            background: '#0F172A',
            border: '3px solid #38BDF8',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: 22,
            boxSizing: 'border-box',
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 800, color: '#7DD3FC', marginBottom: 10 }}>POWER SOURCE</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.3 }}>
            {cfg.sourceLabel}
          </div>
        </div>

        {/* Load Block (Right) */}
        <div
          style={{
            position: 'absolute',
            right: 110,
            top: 430,
            width: 270,
            height: 220,
            borderRadius: 24,
            background: switchP > 0.8 ? 'linear-gradient(155deg, #064E3B, #022C22)' : '#0F172A',
            border: `3px solid ${switchP > 0.8 ? '#34D399' : '#FACC15'}`,
            boxShadow: switchP > 0.8 ? '0 0 46px rgba(16, 185, 129, 0.36)' : 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: 22,
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 21,
              fontWeight: 900,
              color: switchP > 0.8 ? '#34D399' : '#FACC15',
              marginBottom: 10,
            }}
          >
            {switchP > 0.8 ? 'ONLINE · 续电成功' : isBlown ? '瞬时切路中...' : 'RUNNING'}
          </div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.3 }}>
            {cfg.loadLabel}
          </div>
        </div>

        {/* Top Main Fuse Label */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 230,
            transform: 'translateX(-50%)',
            padding: '14px 32px',
            borderRadius: 14,
            background: isBlown ? 'rgba(220, 38, 38, 0.24)' : 'rgba(30, 41, 59, 0.88)',
            border: `2px solid ${isBlown ? '#EF4444' : '#FACC15'}`,
            fontSize: 28,
            fontWeight: 900,
            color: isBlown ? '#FCA5A5' : '#FEF08A',
            whiteSpace: 'nowrap',
          }}
        >
          {isBlown ? '✕ 主路过载熔断：幸好未烧毁底层资产' : cfg.mainLineTitle}
        </div>

        {/* Bottom Backup Switch Label */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 785,
            transform: 'translateX(-50%)',
            padding: '14px 32px',
            borderRadius: 14,
            background: switchP > 0.8 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(30, 41, 59, 0.85)',
            border: `2px solid ${switchP > 0.8 ? '#34D399' : '#475569'}`,
            fontSize: 28,
            fontWeight: 900,
            color: switchP > 0.8 ? '#ECFDF5' : '#CBD5E1',
            whiteSpace: 'nowrap',
          }}
        >
          {switchP > 0.8 ? '✓ 冗余备份已合闸：0.2 秒无缝续流' : cfg.backupLineTitle}
        </div>

        {/* Bottom Verdict */}
        <div
          style={{
            position: 'absolute',
            left: 220,
            right: 220,
            bottom: 52,
            padding: '18px 40px',
            borderRadius: 16,
            background: 'rgba(15, 23, 42, 0.9)',
            border: '2px solid rgba(52, 211, 153, 0.5)',
            textAlign: 'center',
            fontSize: 28,
            fontWeight: 900,
            color: '#D1FAE5',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 16}px)`,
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
