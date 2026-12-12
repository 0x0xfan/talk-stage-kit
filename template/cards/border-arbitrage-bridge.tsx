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
  title: '赚钱最直接的公式：找到两个板块之间的信息差并架起通道',
  leftZone: '源头供给板块',
  leftDesc: '产能过剩 · 同质化低价',
  leftPrice: '¥14',
  rightZone: '高需消费板块',
  rightDesc: '急需省事 · 愿付确定溢价',
  rightPrice: '¥58',
  bridgeBadge: '跨区直连套利 · 毛利净差 4.1 倍',
  footerBar: '不用自己发明创造 · 仅仅打通供需两边的信息墙，就足以吃透稳定差价',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.68,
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
  radar_ping: {"dur":0.34,"f0":1046.5,"f1":1040,"wave":"sine","toneVol":0.46,"toneDecay":8,"f2":2093,"f2Vol":0.14,"f2Delay":0,"f2Decay":12,"gain":0.68},
  data_flow: {"dur":0.24,"f0":420,"f1":880,"wave":"sine","toneVol":0.26,"toneDecay":11,"noiseF0":420,"noiseF1":1750,"noiseQ":2,"noiseVol":0.38,"noiseDecay":12,"gain":0.66},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'radar_ping', frame: 12, vol: 0.48 }, // 东西两片市场板块报价定位
  { name: 'data_flow', frame: 30, vol: 0.56 }, // 发光跨海悬索桥跨区延伸连通
  { name: 'coin_cash', frame: 74, vol: 0.72 }, // 桥接成功打出 3.8 倍价差套利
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

export default function BorderArbitrageBridge(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const landP = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const bridgeP = interpolate(frame, [28, 72], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const badgeP = spring({
    frame: Math.max(0, frame - 74),
    fps,
    config: { damping: 15, stiffness: 175 },
  });

  const pulse = (frame % 42) / 42;

  return (
    <AbsoluteFill style={{ background: '#07131E', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 55%, #0D263C 0%, #050E17 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 54,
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

        {/* Ocean Straits + Twin Continents + Suspension Bridge SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Sea contour ripples */}
          {[680, 740, 800].map((wy, wi) => (
            <line
              key={wi}
              x1="600"
              y1={wy}
              x2="1320"
              y2={wy}
              stroke="rgba(56, 189, 248, 0.14)"
              strokeWidth="2.5"
              strokeDasharray="18 14"
            />
          ))}

          {/* Left Landmass */}
          <path
            d="M 80 260 L 650 280 L 725 480 L 675 840 L 80 860 Z"
            fill="#1E293B"
            stroke="#475569"
            strokeWidth="4"
            opacity={landP}
          />
          {/* Right Landmass */}
          <path
            d="M 1240 280 L 1840 260 L 1840 860 L 1220 840 L 1195 480 Z"
            fill="#142923"
            stroke="#34D399"
            strokeWidth="4"
            opacity={landP}
          />

          {/* Bridge Towers */}
          <line x1="695" y1="360" x2="695" y2="595" stroke="#CBD5E1" strokeWidth="14" strokeLinecap="round" opacity={bridgeP} />
          <line x1="1225" y1="360" x2="1225" y2="595" stroke="#CBD5E1" strokeWidth="14" strokeLinecap="round" opacity={bridgeP} />

          {/* Suspension Main Cable */}
          <path
            d="M 590 595 Q 650 420 695 360 Q 960 545 1225 360 Q 1270 420 1330 595"
            fill="none"
            stroke="#FBBF24"
            strokeWidth="6"
            strokeDasharray={1300}
            strokeDashoffset={(1 - bridgeP) * 1300}
          />

          {/* Vertical Suspension Hangers */}
          {[770, 845, 920, 995, 1070, 1145].map((hx, hi) => (
            <line
              key={hi}
              x1={hx}
              y1="455"
              x2={hx}
              y2="595"
              stroke="rgba(251, 191, 36, 0.6)"
              strokeWidth="3"
              opacity={bridgeP}
            />
          ))}

          {/* Bridge Deck Roadway */}
          <line
            x1="560"
            y1="595"
            x2={interpolate(bridgeP, [0, 1], [560, 1360])}
            y2="595"
            stroke="#34D399"
            strokeWidth="16"
            strokeLinecap="round"
          />

          {/* Moving Value Flow Bullet */}
          {bridgeP > 0.9 && (
            <circle cx={interpolate(pulse, [0, 1], [580, 1340])} cy="595" r="11" fill="#FEF08A" />
          )}
        </svg>

        {/* Left Land Price Card */}
        <div
          style={{
            position: 'absolute',
            left: 130,
            top: 315,
            width: 440,
            padding: '38px 36px',
            borderRadius: 24,
            background: 'rgba(15, 23, 42, 0.92)',
            border: '2px solid #64748B',
            boxSizing: 'border-box',
            opacity: landP,
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 800, color: '#94A3B8', marginBottom: 8 }}>
            A 地 · {cfg.leftZone}
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 108,
              fontWeight: 900,
              color: '#CBD5E1',
              lineHeight: 1,
              marginBottom: 18,
            }}
          >
            {cfg.leftPrice}
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, color: '#94A3B8' }}>
            {cfg.leftDesc}
          </div>
        </div>

        {/* Right Land Price Card */}
        <div
          style={{
            position: 'absolute',
            right: 130,
            top: 315,
            width: 440,
            padding: '38px 36px',
            borderRadius: 24,
            background: 'rgba(6, 78, 59, 0.92)',
            border: '3px solid #34D399',
            boxShadow: '0 22px 54px rgba(16, 185, 129, 0.28)',
            boxSizing: 'border-box',
            opacity: landP,
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 800, color: '#A7F3D0', marginBottom: 8 }}>
            B 地 · {cfg.rightZone}
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 108,
              fontWeight: 900,
              color: '#34D399',
              lineHeight: 1,
              marginBottom: 18,
            }}
          >
            {cfg.rightPrice}
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#ECFDF5' }}>
            {cfg.rightDesc}
          </div>
        </div>

        {/* Center Arbitrage Spread Pill above Bridge */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 255,
            transform: `translateX(-50%) scale(${0.86 + badgeP * 0.14})`,
            padding: '18px 40px',
            borderRadius: 18,
            background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
            color: '#111827',
            fontSize: 32,
            fontWeight: 900,
            boxShadow: '0 18px 46px rgba(245, 158, 11, 0.36)',
            opacity: badgeP,
            whiteSpace: 'nowrap',
          }}
        >
          ★ {cfg.bridgeBadge}
        </div>

        {/* Bottom Takeaway */}
        <div
          style={{
            position: 'absolute',
            left: 200,
            right: 200,
            bottom: 62,
            padding: '20px 44px',
            borderRadius: 18,
            background: 'rgba(15, 23, 42, 0.9)',
            border: '2px solid rgba(52, 211, 153, 0.48)',
            textAlign: 'center',
            fontSize: 29,
            fontWeight: 900,
            color: '#E2E8F0',
            opacity: badgeP,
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
