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
  durationInFrames: 126,
};

export type PrismPillar = {
  tag: string;
  title: string;
  note: string;
  color: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_PILLARS: PrismPillar[] = [
  { tag: '01 资质', title: '一级官方直采通道', note: '跳过中间商加价，成本低 42%', color: '#38BDF8' },
  { tag: '02 速度', title: '1.8 秒毫秒级回执', note: '高并发不卡单，体验断层领先', color: '#34D399' },
  { tag: '03 风控', title: '全自动异常熔断', note: '黑号与恶意刷单秒级自动拦截', color: '#FBBF24' },
  { tag: '04 复利', title: '52% 老客自然续费', note: '沉淀私域资产不靠投流续命', color: '#A78BFA' },
];

export const CONFIG = {
  title: '这套模式真正抄不走的四道核心护城河',
  badgeTag: 'VERIFIED MOAT',
  badgeMain: '4× 壁垒',
  badgeSub: '稳态自动护城河',
  pillars: DEFAULT_PILLARS,
  background: '#050811',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.7,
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
  scan_laser: {"dur":0.28,"f0":540,"f1":1280,"wave":"sine","toneVol":0.28,"toneDecay":8,"noiseF0":520,"noiseF1":2600,"noiseQ":3.2,"noiseVol":0.42,"noiseDecay":9,"gain":0.66},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'scan_laser', frame: 20, vol: 0.46 }, // 3D 全息棱镜盾徽折射流光
  { name: 'check_ok', frame: 24, vol: 0.48, rate: 0.95 }, // 第 1 块硬核壁垒铭牌放射弹出
  { name: 'check_ok', frame: 31, vol: 0.48 }, // 第 2 块硬核壁垒铭牌放射弹出
  { name: 'check_ok', frame: 38, vol: 0.48, rate: 1.05 }, // 第 3 块硬核壁垒铭牌放射弹出
  { name: 'check_ok', frame: 45, vol: 0.48, rate: 1.1 }, // 第 4 块硬核壁垒铭牌放射弹出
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
}> = ({ volume = 0.7, overrides }) => {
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

export default function HoloPrismBadge(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const pillars = (cfg.pillars.length >= 4 ? cfg.pillars : DEFAULT_PILLARS).slice(0, 4);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 14, stiffness: 165 },
  });

  const rotY = Math.sin(frame * 0.065) * 11;
  const rotX = Math.cos(frame * 0.05) * 6;
  const sheen = interpolate(frame, [20, 96], [-240, 420], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cx = 960;
  const cy = 570;
  const cardPos = [
    { x: 110, y: 230, lx: 560, ly: 340 },
    { x: 1360, y: 230, lx: 1360, ly: 340 },
    { x: 110, y: 690, lx: 560, ly: 780 },
    { x: 1360, y: 690, lx: 1360, ly: 780 },
  ];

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
            'radial-gradient(ellipse 75% 70% at 50% 53%, #172342 0%, #050811 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 120,
            right: 120,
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

        {/* Radial beam lines */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {cardPos.map((cp, idx) => {
            const draw = interpolate(frame, [20 + idx * 7, 38 + idx * 7], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            return (
              <line
                key={`hl-${idx}`}
                x1={cx}
                y1={cy}
                x2={cx + (cp.lx - cx) * draw}
                y2={cy + (cp.ly - cy) * draw}
                stroke={pillars[idx].color}
                strokeWidth={3.5}
                strokeDasharray="10 7"
                opacity={draw * 0.72}
              />
            );
          })}
        </svg>

        {/* Center 3D Holo Prism Shield Badge */}
        <div
          style={{
            position: 'absolute',
            left: cx - 195,
            top: cy - 195,
            width: 390,
            height: 390,
            perspective: 1200,
            zIndex: 10,
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              background:
                'conic-gradient(from 45deg, #38BDF8, #818CF8, #F472B6, #FBBF24, #34D399, #38BDF8)',
              padding: 5,
              boxSizing: 'border-box',
              boxShadow: '0 0 70px rgba(96, 165, 250, 0.35)',
              opacity: badgePop,
              transform: `scale(${0.75 + 0.25 * badgePop}) rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg)`,
            }}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: '50%',
                background: 'radial-gradient(circle at 35% 30%, #1E293B 0%, #090E1A 82%)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: -60,
                  left: sheen,
                  width: 90,
                  height: 520,
                  background:
                    'linear-gradient(90deg, transparent, rgba(255,255,255,0.18), transparent)',
                  transform: 'rotate(24deg)',
                }}
              />
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 19,
                  fontWeight: 900,
                  color: '#93C5FD',
                  letterSpacing: '0.1em',
                }}
              >
                {cfg.badgeTag}
              </span>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 64,
                  fontWeight: 900,
                  color: '#FFFFFF',
                  marginTop: 8,
                }}
              >
                {cfg.badgeMain}
              </div>
              <div
                style={{
                  fontSize: 23,
                  fontWeight: 800,
                  color: '#34D399',
                  marginTop: 8,
                }}
              >
                {cfg.badgeSub}
              </div>
            </div>
          </div>
        </div>

        {/* 4 Corner Pillar Cards */}
        {pillars.map((pl, idx) => {
          const cp = cardPos[idx];
          const pop = spring({
            frame: Math.max(0, frame - (22 + idx * 7)),
            fps,
            config: { damping: 14, stiffness: 175 },
          });
          return (
            <div
              key={`hp-${idx}`}
              style={{
                position: 'absolute',
                left: cp.x,
                top: cp.y,
                width: 450,
                height: 220,
                borderRadius: 24,
                background: 'rgba(15, 23, 42, 0.92)',
                border: `2px solid ${pl.color}66`,
                boxShadow: `0 16px 40px rgba(0,0,0,0.45)`,
                padding: '28px 32px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: pop,
                transform: `scale(${0.86 + 0.14 * pop})`,
              }}
            >
              <span
                style={{
                  alignSelf: 'flex-start',
                  padding: '4px 14px',
                  borderRadius: 999,
                  background: `${pl.color}22`,
                  color: pl.color,
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 19,
                  fontWeight: 900,
                }}
              >
                {pl.tag}
              </span>
              <div>
                <div style={{ fontSize: 32, fontWeight: 900, color: '#F8FAFC' }}>
                  {pl.title}
                </div>
                <div
                  style={{
                    fontSize: 21,
                    fontWeight: 600,
                    color: '#94A3B8',
                    marginTop: 8,
                  }}
                >
                  {pl.note}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
