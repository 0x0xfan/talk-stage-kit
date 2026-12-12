import React, { useMemo } from 'react';
import {
  AbsoluteFill,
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

const PINS = [
  { x: 430, y: 415, name: '成渝圈', hero: false },
  { x: 640, y: 310, name: '京津冀', hero: true },
  { x: 860, y: 495, name: '长三角', hero: true },
  { x: 710, y: 690, name: '珠三角', hero: true },
  { x: 560, y: 530, name: '华中枢纽', hero: false },
  { x: 930, y: 310, name: '东北区', hero: false },
  { x: 320, y: 605, name: '西南区', hero: false },
  { x: 825, y: 615, name: '海峡带', hero: false },
  { x: 495, y: 315, name: '西北圈', hero: false },
  { x: 695, y: 435, name: '中原带', hero: false },
  { x: 960, y: 585, name: '沿海港', hero: false },
  { x: 585, y: 745, name: '南疆线', hero: false },
];

export const CONFIG = {
  title: '这套模型一旦在一个点跑通，就能迅速复制铺满全国版图',
  targetCities: 328,
  footerText: '单城标准模型已验证 → 无差别横向复制，边际落地成本递减 70%',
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
  mouse_click: {"dur":0.038,"f0":1100,"f1":340,"wave":"triangle","toneVol":0.32,"toneDecay":74,"noiseF0":2500,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.44,"noiseDecay":86,"gain":0.68},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'mouse_click', frame: 18, vol: 0.48, rate: 0.92 }, // 区域网点大头针批落波次 #1
  { name: 'mouse_click', frame: 28, vol: 0.48, rate: 0.97 }, // 区域网点大头针批落波次 #2
  { name: 'mouse_click', frame: 38, vol: 0.48, rate: 1.02 }, // 区域网点大头针批落波次 #3
  { name: 'mouse_click', frame: 48, vol: 0.48, rate: 1.07 }, // 区域网点大头针批落波次 #4
  { name: 'mouse_click', frame: 58, vol: 0.48, rate: 1.12 }, // 区域网点大头针批落波次 #5
  { name: 'check_ok', frame: 86, vol: 0.66 }, // 右侧已跑通城市数跳涨定格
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

export default function MapPinClusterDrop(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const footP = spring({
    frame: Math.max(0, frame - 86),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const droppedCount = PINS.filter((_, i) => frame >= 16 + i * 5 + 4).length;
  const cityNum = Math.round((droppedCount / PINS.length) * cfg.targetCities);

  return (
    <AbsoluteFill style={{ background: '#ECE5D8', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 45%, #F6F1E7 0%, #E6DDD0 100%)',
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
            color: '#1C1917',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Cartographic Stylised Landmass + Pins SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Grid lines */}
          {[240, 400, 560, 720, 880].map((y, i) => (
            <line key={`g1-${i}`} x1="120" y1={y} x2="1220" y2={y} stroke="rgba(120, 113, 108, 0.16)" strokeWidth="2" />
          ))}
          {[220, 440, 660, 880, 1100].map((x, i) => (
            <line key={`g2-${i}`} x1={x} y1="180" x2={x} y2="900" stroke="rgba(120, 113, 108, 0.16)" strokeWidth="2" />
          ))}

          {/* Stylized Editorial Landmass Polygon */}
          <path
            d="M 250 510 L 340 270 L 570 250 L 760 220 L 1060 230 L 1110 380 L 980 460 L 1045 615 L 870 760 L 660 805 L 480 765 L 265 675 Z"
            fill="#DED3C0"
            stroke="#A89F91"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M 330 500 L 420 330 L 740 290 L 930 340 L 950 560 L 755 720 L 470 690 Z"
            fill="#D4C7B2"
            stroke="rgba(120, 113, 108, 0.3)"
            strokeWidth="2.5"
            strokeDasharray="10 8"
          />

          {/* Network links between major hubs */}
          <polyline
            points="640,310 560,530 860,495 710,690 560,530 430,415"
            fill="none"
            stroke="#DC2626"
            strokeWidth="3.5"
            strokeOpacity={droppedCount > 6 ? 0.55 : 0}
            strokeDasharray="10 8"
          />

          {/* Dropping Pins */}
          {PINS.map((pin, idx) => {
            const trig = 16 + idx * 5;
            const p = spring({
              frame: Math.max(0, frame - trig),
              fps,
              config: { damping: 12, stiffness: 210 },
            });
            if (frame < trig) return null;
            const dropY = interpolate(p, [0, 1], [-120, 0]);
            const col = pin.hero ? '#DC2626' : '#EA580C';
            const s = pin.hero ? 1.18 : 0.92;
            return (
              <g key={idx}>
                {/* Shadow ellipse on map */}
                <ellipse cx={pin.x} cy={pin.y + 4} rx={16 * p} ry={6 * p} fill="rgba(28, 25, 23, 0.28)" />
                {/* Teardrop Pin */}
                <g transform={`translate(${pin.x}, ${pin.y + dropY}) scale(${s})`}>
                  <path
                    d="M 0 0 C -18 -22, -26 -38, -26 -50 C -26 -64, -14 -76, 0 -76 C 14 -76, 26 -64, 26 -50 C 26 -38, 18 -22, 0 0 Z"
                    fill={col}
                    stroke="#FFFDF9"
                    strokeWidth="4"
                  />
                  <circle cx="0" cy="-50" r="9" fill="#FFFDF9" />
                  {pin.hero && (
                    <rect x="-56" y="-112" width="112" height="32" rx="8" fill="#1C1917" />
                  )}
                  {pin.hero && (
                    <text x="0" y="-89" textAnchor="middle" fill="#FEF3C7" fontSize="20" fontWeight="900">
                      {pin.name}
                    </text>
                  )}
                </g>
              </g>
            );
          })}
        </svg>

        {/* Right HUD Card */}
        <div
          style={{
            position: 'absolute',
            right: 110,
            top: 230,
            width: 560,
            padding: '44px 42px',
            borderRadius: 26,
            background: '#1C1917',
            border: '3px solid #D97706',
            boxShadow: '0 28px 64px rgba(28, 25, 23, 0.35)',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ fontSize: 25, fontWeight: 800, color: '#FCD34D', marginBottom: 12 }}>
            已完成标准化铺设网点
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 128,
              fontWeight: 900,
              color: '#FFFFFF',
              lineHeight: 1,
              marginBottom: 18,
            }}
          >
            {cityNum}
            <span style={{ fontSize: 38, color: '#F59E0B', marginLeft: 12 }}>座城市</span>
          </div>
          <div style={{ borderTop: '1px solid #44403C', paddingTop: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#E7E5E4' }}>
              • 核心城市群已连点成网
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#A7F3D0' }}>
              • 新落城直接复用总部成熟剧本
            </div>
          </div>
        </div>

        {/* Bottom Conclusion */}
        <div
          style={{
            position: 'absolute',
            left: 220,
            right: 220,
            bottom: 54,
            padding: '20px 42px',
            borderRadius: 16,
            background: '#DC2626',
            color: '#FFFFFF',
            textAlign: 'center',
            fontSize: 30,
            fontWeight: 900,
            boxShadow: '0 14px 32px rgba(220, 38, 38, 0.3)',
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
