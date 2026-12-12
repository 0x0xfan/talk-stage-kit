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

const SPOKES = [
  { name: '华北枢纽', stat: '日发 1,400 单', deg: -90 },
  { name: '东北分站', stat: '次日达 96%', deg: -45 },
  { name: '华东核心', stat: '日发 3,200 单', deg: 0 },
  { name: '东南海峡', stat: '周转 1.2 天', deg: 45 },
  { name: '华南大区', stat: '日发 2,800 单', deg: 90 },
  { name: '西南枢纽', stat: '破损 < 0.2%', deg: 135 },
  { name: '西北节点', stat: '运费降 40%', deg: 180 },
  { name: '华中中转', stat: '秒级回传', deg: 225 },
];

export const CONFIG = {
  title: '一盘中心化智能调度中枢，稳定辐射全网八大区域节点',
  hubTitle: '中央智能中枢',
  hubStat: '统一控盘 · 0 重复囤货',
  footerBar: '库存周转提速 3.4 倍 · 分发调拨全自动 · 区域损耗压低 62%',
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
  radar_ping: {"dur":0.34,"f0":1046.5,"f1":1040,"wave":"sine","toneVol":0.46,"toneDecay":8,"f2":2093,"f2Vol":0.14,"f2Delay":0,"f2Decay":12,"gain":0.68},
  data_flow: {"dur":0.24,"f0":420,"f1":880,"wave":"sine","toneVol":0.26,"toneDecay":11,"noiseF0":420,"noiseF1":1750,"noiseQ":2,"noiseVol":0.38,"noiseDecay":12,"gain":0.66},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'radar_ping', frame: 10, vol: 0.52 }, // 中央大型调度中枢锚定亮灯
  { name: 'data_flow', frame: 24, vol: 0.56 }, // 向八方卫星分站同步放射直线光束
  { name: 'check_ok', frame: 88, vol: 0.64 }, // 卫星网吞吐与全国降本比例定格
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

export default function HubSpokeLogistics(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const hubP = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 16, stiffness: 165 },
  });

  const footP = spring({
    frame: Math.max(0, frame - 88),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const cx = 960;
  const cy = 535;
  const rx = 620;
  const ry = 278;
  const pulse = (frame % 36) / 36;

  return (
    <AbsoluteFill style={{ background: '#070E18', overflow: 'hidden' }}>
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
          background: 'radial-gradient(circle at 50% 50%, #10253D 0%, #060B14 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 48,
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

        {/* Radial Spoke Network SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="rgba(56, 189, 248, 0.14)" strokeWidth="2" strokeDasharray="10 10" />
          <ellipse cx={cx} cy={cy} rx={rx * 0.56} ry={ry * 0.56} fill="none" stroke="rgba(56, 189, 248, 0.12)" strokeWidth="2" />

          {SPOKES.map((sp, i) => {
            const rad = (sp.deg * Math.PI) / 180;
            const tx = cx + Math.cos(rad) * rx;
            const ty = cy + Math.sin(rad) * ry;
            const lp = interpolate(frame, [20 + i * 5, 42 + i * 5], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const px = interpolate(pulse, [0, 1], [cx, tx]);
            const py = interpolate(pulse, [0, 1], [cy, ty]);
            const len = Math.hypot(tx - cx, ty - cy);

            return (
              <g key={i}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={tx}
                  y2={ty}
                  stroke="#38BDF8"
                  strokeWidth="4"
                  strokeOpacity="0.65"
                  strokeDasharray={len}
                  strokeDashoffset={(1 - lp) * len}
                />
                {lp > 0.85 && <circle cx={px} cy={py} r="7.5" fill="#34D399" />}
              </g>
            );
          })}
        </svg>

        {/* Central Hub Card */}
        <div
          style={{
            position: 'absolute',
            left: cx,
            top: cy,
            width: 340,
            height: 210,
            borderRadius: 28,
            background: 'linear-gradient(145deg, #0369A1 0%, #0F172A 100%)',
            border: '3.5px solid #38BDF8',
            boxShadow: '0 0 64px rgba(56, 189, 248, 0.4)',
            transform: `translate(-50%, -50%) scale(${0.84 + hubP * 0.16})`,
            opacity: hubP,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            zIndex: 5,
          }}
        >
          <div style={{ fontSize: 34, fontWeight: 900, color: '#FFFFFF', marginBottom: 10 }}>
            {cfg.hubTitle}
          </div>
          <div
            style={{
              padding: '6px 16px',
              borderRadius: 999,
              background: 'rgba(16, 185, 129, 0.2)',
              border: '1.5px solid #34D399',
              fontSize: 20,
              fontWeight: 900,
              color: '#6EE7B7',
            }}
          >
            {cfg.hubStat}
          </div>
        </div>

        {/* 8 Satellite Node Cards */}
        {SPOKES.map((sp, i) => {
          const rad = (sp.deg * Math.PI) / 180;
          const tx = cx + Math.cos(rad) * rx;
          const ty = cy + Math.sin(rad) * ry;
          const p = spring({
            frame: Math.max(0, frame - (30 + i * 5)),
            fps,
            config: { damping: 16, stiffness: 170 },
          });

          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: tx,
                top: ty,
                width: 248,
                padding: '16px 20px',
                borderRadius: 16,
                background: 'rgba(15, 23, 42, 0.94)',
                border: '2px solid #38BDF8',
                boxShadow: '0 14px 32px rgba(0, 0, 0, 0.45)',
                transform: `translate(-50%, -50%) scale(${0.86 + p * 0.14})`,
                opacity: p,
                textAlign: 'center',
                boxSizing: 'border-box',
                zIndex: 4,
              }}
            >
              <div style={{ fontSize: 25, fontWeight: 900, color: '#F8FAFC', marginBottom: 4 }}>
                {sp.name}
              </div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 20,
                  fontWeight: 900,
                  color: '#34D399',
                }}
              >
                {sp.stat}
              </div>
            </div>
          );
        })}

        {/* Bottom Conclusion */}
        <div
          style={{
            position: 'absolute',
            left: 240,
            right: 240,
            bottom: 46,
            padding: '18px 42px',
            borderRadius: 16,
            background: 'rgba(16, 185, 129, 0.16)',
            border: '2px solid #34D399',
            textAlign: 'center',
            fontSize: 29,
            fontWeight: 900,
            color: '#ECFDF5',
            opacity: footP,
            transform: `translateY(${(1 - footP) * 16}px)`,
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
