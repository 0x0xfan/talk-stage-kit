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
  title: '脱离低价内卷泥潭：沿着差异化山脊线爬上高利润制高点',
  valleyText: '底层盆地：同质化拼低价（毛利 < 10%）',
  peakTag: '海拔 800m · 利润制高点',
  peakTitle: '独家自动服务体系 · 享 70% 定价权',
  waypoints: [
    { x: 500, y: 740, title: '海拔 200m · 跳出单纯卖货', trig: 28 },
    { x: 860, y: 565, title: '海拔 500m · 叠加省心工具链', trig: 50 },
    { x: 1210, y: 405, title: '海拔 800m · 占领复购制高点', trig: 72 },
  ],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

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
  meter_rise: {"dur":0.26,"f0":280,"f1":920,"wave":"triangle","toneVol":0.34,"toneDecay":10,"noiseF0":700,"noiseF1":2100,"noiseQ":1.8,"noiseVol":0.22,"noiseDecay":13,"gain":0.64},
  radar_ping: {"dur":0.34,"f0":1046.5,"f1":1040,"wave":"sine","toneVol":0.46,"toneDecay":8,"f2":2093,"f2Vol":0.14,"f2Delay":0,"f2Decay":12,"gain":0.68},
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'meter_rise', frame: 22, vol: 0.5 }, // 路径沿地形等高线突破低谷攀登
  { name: 'radar_ping', frame: 54, vol: 0.5 }, // 经过半山腰关键等高线坐标点
  { name: 'stamp_thud', frame: 84, vol: 0.72 }, // 登顶峰值高地插下高毛利标旗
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

export default function ElevationContourPeak(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const climbP = interpolate(frame, [20, 88], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const flagP = spring({
    frame: Math.max(0, frame - 84),
    fps,
    config: { damping: 15, stiffness: 175 },
  });

  return (
    <AbsoluteFill style={{ background: '#0E1410', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 68% 36%, #1C2E21 0%, #0A100C 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 52,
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

        {/* Topographic Contour Lines + Climbing Route SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Organic nested elevation contours centering toward top-right peak (1320, 390) */}
          <ellipse cx="1160" cy="480" rx="720" ry="380" transform="rotate(-14 1160 480)" fill="rgba(52, 211, 153, 0.04)" stroke="rgba(110, 231, 183, 0.16)" strokeWidth="2.5" />
          <ellipse cx="1210" cy="450" rx="560" ry="300" transform="rotate(-14 1210 450)" fill="rgba(52, 211, 153, 0.05)" stroke="rgba(110, 231, 183, 0.22)" strokeWidth="2.5" />
          <ellipse cx="1250" cy="425" rx="410" ry="225" transform="rotate(-14 1250 425)" fill="rgba(52, 211, 153, 0.06)" stroke="rgba(110, 231, 183, 0.28)" strokeWidth="2.5" />
          <ellipse cx="1280" cy="405" rx="270" ry="150" transform="rotate(-14 1280 405)" fill="rgba(245, 158, 11, 0.08)" stroke="rgba(251, 191, 36, 0.42)" strokeWidth="3" />
          <ellipse cx="1305" cy="390" rx="145" ry="82" transform="rotate(-14 1305 390)" fill="rgba(245, 158, 11, 0.16)" stroke="#FBBF24" strokeWidth="3.5" />

          {/* Valley dark zone in bottom-left */}
          <ellipse cx="360" cy="790" rx="240" ry="110" fill="rgba(239, 68, 68, 0.1)" stroke="rgba(248, 113, 113, 0.4)" strokeWidth="2.5" strokeDasharray="10 8" />

          {/* Ridge Climbing Path */}
          <path
            d="M 320 790 Q 410 780 500 740 Q 680 660 860 565 Q 1040 475 1210 405"
            fill="none"
            stroke="#F97316"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={1300}
            strokeDashoffset={(1 - climbP) * 1300}
          />

          {/* Waypoint circles */}
          <circle cx="320" cy="790" r="14" fill="#EF4444" stroke="#FFFFFF" strokeWidth="3" />
          {cfg.waypoints.map((w, wi) => {
            const p = spring({
              frame: Math.max(0, frame - w.trig),
              fps,
              config: { damping: 14, stiffness: 180 },
            });
            return (
              <circle
                key={wi}
                cx={w.x}
                cy={w.y}
                r={wi === 2 ? 18 : 13}
                fill={wi === 2 ? '#FBBF24' : '#FB923C'}
                stroke="#FFFFFF"
                strokeWidth="4"
                opacity={p}
              />
            );
          })}

          {/* Summit Flag Pole */}
          {flagP > 0.1 && (
            <g transform={`translate(1210, 405) scale(${flagP})`}>
              <line x1="0" y1="0" x2="0" y2="-115" stroke="#FEF08A" strokeWidth="6" strokeLinecap="round" />
              <polygon points="0,-115 96,-88 0,-60" fill="#F59E0B" />
            </g>
          )}
        </svg>

        {/* Bottom-left Red Ocean Valley Tag */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            bottom: 84,
            padding: '16px 28px',
            borderRadius: 14,
            background: 'rgba(127, 29, 29, 0.85)',
            border: '2px solid #EF4444',
            fontSize: 25,
            fontWeight: 900,
            color: '#FECACA',
          }}
        >
          ▼ {cfg.valleyText}
        </div>

        {/* Waypoint Cards */}
        {cfg.waypoints.slice(0, 2).map((w, wi) => {
          const p = spring({
            frame: Math.max(0, frame - w.trig),
            fps,
            config: { damping: 16, stiffness: 170 },
          });
          return (
            <div
              key={wi}
              style={{
                position: 'absolute',
                left: w.x - 160,
                top: w.y + 28,
                padding: '12px 22px',
                borderRadius: 12,
                background: 'rgba(15, 23, 42, 0.92)',
                border: '1.5px solid #FB923C',
                fontSize: 23,
                fontWeight: 900,
                color: '#FFEDD5',
                opacity: p,
                transform: `translateY(${(1 - p) * 10}px)`,
                whiteSpace: 'nowrap',
              }}
            >
              {w.title}
            </div>
          );
        })}

        {/* Summit Peak Callout Card (Right) */}
        <div
          style={{
            position: 'absolute',
            right: 76,
            top: 230,
            width: 465,
            padding: '32px 34px',
            borderRadius: 22,
            background: 'linear-gradient(155deg, rgba(245, 158, 11, 0.24) 0%, rgba(15, 23, 42, 0.95) 100%)',
            border: '2.5px solid #FBBF24',
            boxShadow: '0 24px 56px rgba(245, 158, 11, 0.3)',
            boxSizing: 'border-box',
            opacity: flagP,
            transform: `translateY(${(1 - flagP) * 18}px)`,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '6px 16px',
              borderRadius: 999,
              background: '#F59E0B',
              color: '#111827',
              fontFamily: cfg.monoFontFamily,
              fontSize: 20,
              fontWeight: 900,
              marginBottom: 14,
            }}
          >
            {cfg.peakTag}
          </div>
          <div style={{ fontSize: 34, fontWeight: 900, color: '#FEFCE8', lineHeight: 1.35 }}>
            {cfg.peakTitle}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
