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

export type AppleBentoTile = {
  label: string;
  value: string;
  sub: string;
  kind: 'chip' | 'chart' | 'speed' | 'shield' | 'cost' | 'sync';
  hero?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_TILES: AppleBentoTile[] = [
  {
    label: '全链路响应延迟',
    value: '0.8 秒',
    sub: '毫秒级并发调度引擎',
    kind: 'speed',
  },
  {
    label: '核心自动引擎',
    value: '24×7 无人值守',
    sub: '自动接单 · 校验 · 回执闭环',
    kind: 'chip',
    hero: true,
  },
  {
    label: '单人日吞吐',
    value: '1,200+',
    sub: '多店协同不串号',
    kind: 'chart',
  },
  {
    label: '单笔履约成本',
    value: '¥0.06',
    sub: '比人工客服降本 94%',
    kind: 'cost',
  },
  {
    label: '异常拦截率',
    value: '99.9%',
    sub: '自动熔断高危账号',
    kind: 'shield',
  },
  {
    label: '云端实时同步',
    value: '多端互通',
    sub: '账目流水秒级归档',
    kind: 'sync',
  },
];

export const CONFIG = {
  title: '新一代自动化履约底座 · 六项核心突破',
  tiles: DEFAULT_TILES,
  background: '#05070B',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.65,
  sfxOverrides: {} as Record<string, string>,
};

// 6 asymmetric Apple Bento slots on 1920x1080
const SLOT_RECTS = [
  { x: 120, y: 204, w: 460, h: 350 },
  { x: 604, y: 204, w: 712, h: 350 },
  { x: 1340, y: 204, w: 460, h: 350 },
  { x: 120, y: 578, w: 540, h: 392 },
  { x: 684, y: 578, w: 552, h: 392 },
  { x: 1260, y: 578, w: 540, h: 392 },
];


// === TALK-STAGE-KIT SFX ENGINE ===
type _SfxSpec = {
  dur: number; f0: number; f1: number; wave: string; toneVol: number; toneDecay: number;
  f2?: number; f2End?: number; f2Vol?: number; f2Delay?: number; f2Decay?: number;
  f3?: number; f3Vol?: number; f3Delay?: number; f3Decay?: number;
  noiseF0?: number; noiseF1?: number; noiseQ?: number; noiseVol?: number; noiseDecay?: number;
  pulseHz?: number; gain?: number;
};

const CARD_SFX_PRESETS: Record<string, _SfxSpec> = {
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  scan_laser: {"dur":0.28,"f0":540,"f1":1280,"wave":"sine","toneVol":0.28,"toneDecay":8,"noiseF0":520,"noiseF1":2600,"noiseQ":3.2,"noiseVol":0.42,"noiseDecay":9,"gain":0.66},
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 11, vol: 0.3, rate: 0.94 }, // Bento 第 1 格钛金面板落位
  { name: 'num_tick', frame: 17, vol: 0.3, rate: 0.98 }, // Bento 第 2 格钛金面板落位
  { name: 'num_tick', frame: 23, vol: 0.3, rate: 1.01 }, // Bento 第 3 格钛金面板落位
  { name: 'num_tick', frame: 29, vol: 0.3, rate: 1.04 }, // Bento 第 4 格钛金面板落位
  { name: 'num_tick', frame: 35, vol: 0.3, rate: 1.07 }, // Bento 第 5 格钛金面板落位
  { name: 'num_tick', frame: 41, vol: 0.3, rate: 1.1 }, // Bento 第 6 格钛金面板落位
  { name: 'scan_laser', frame: 64, vol: 0.48 }, // 金属扫光掠过聚焦核心卖点
  { name: 'toast_notify', frame: 90, vol: 0.62 }, // 核心亮点格发光锁死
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
}> = ({ volume = 0.65, overrides }) => {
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

export default function AppleBentoSpotlight(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const tiles = (cfg.tiles.length >= 6 ? cfg.tiles : DEFAULT_TILES).slice(0, 6);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const spotlightX = interpolate(frame, [46, 118], [100, 1780], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const heroGlow = interpolate(frame, [62, 92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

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
            'radial-gradient(ellipse 80% 60% at 50% 0%, #171D2B 0%, #05070B 75%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Ambient moving Apple spotlight */}
        <div
          style={{
            position: 'absolute',
            left: spotlightX - 380,
            top: 160,
            width: 760,
            height: 760,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(96,165,250,0.14) 0%, rgba(167,139,250,0.06) 40%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 74,
            left: 120,
            right: 120,
            textAlign: 'center',
            fontSize: 56,
            fontWeight: 900,
            background: 'linear-gradient(180deg, #FFFFFF 0%, #94A3B8 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {tiles.map((tile, idx) => {
          const rect = SLOT_RECTS[idx];
          const pop = spring({
            frame: Math.max(0, frame - (10 + idx * 6)),
            fps,
            config: { damping: 15, stiffness: 165 },
          });
          const isHero = Boolean(tile.hero);
          const cx = rect.x + rect.w / 2;
          const dist = Math.abs(spotlightX - cx);
          const beamProximity = Math.max(0, 1 - dist / 420);

          return (
            <div
              key={`ab-${idx}`}
              style={{
                position: 'absolute',
                left: rect.x,
                top: rect.y,
                width: rect.w,
                height: rect.h,
                borderRadius: 30,
                background: isHero
                  ? 'linear-gradient(145deg, rgba(37, 99, 235, 0.24) 0%, rgba(17, 24, 39, 0.96) 65%)'
                  : 'linear-gradient(160deg, rgba(30, 41, 59, 0.56) 0%, rgba(13, 17, 26, 0.94) 100%)',
                border: isHero
                  ? `2px solid rgba(96, 165, 250, ${0.42 + heroGlow * 0.58})`
                  : `1.5px solid rgba(255, 255, 255, ${0.09 + beamProximity * 0.22})`,
                boxShadow: isHero
                  ? `0 22px 60px rgba(59, 130, 246, ${0.15 + heroGlow * 0.2})`
                  : '0 16px 40px rgba(0, 0, 0, 0.45)',
                padding: '32px 36px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                overflow: 'hidden',
                opacity: pop,
                transform: `translateY(${(1 - pop) * 22}px) scale(${0.92 + 0.08 * pop})`,
              }}
            >
              {/* Decorative micro graphic per tile kind */}
              {tile.kind === 'chip' && (
                <div
                  style={{
                    position: 'absolute',
                    right: -24,
                    bottom: -24,
                    width: 220,
                    height: 220,
                    borderRadius: 40,
                    background:
                      'linear-gradient(135deg, rgba(59,130,246,0.34), rgba(168,85,247,0.18))',
                    border: '2px solid rgba(147,197,253,0.45)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: `0 0 ${32 + heroGlow * 36}px rgba(96,165,250,0.45)`,
                  }}
                >
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 40,
                      fontWeight: 900,
                      color: '#E0F2FE',
                    }}
                  >
                    AI CORE
                  </span>
                </div>
              )}

              {tile.kind === 'chart' && (
                <svg
                  width={220}
                  height={110}
                  style={{ position: 'absolute', right: 24, bottom: 20, opacity: 0.78 }}
                >
                  {[28, 46, 40, 68, 86, 102].map((bh, bi) => (
                    <rect
                      key={`bar-${bi}`}
                      x={bi * 34}
                      y={110 - bh}
                      width={22}
                      height={bh}
                      rx={6}
                      fill={bi === 5 ? '#38BDF8' : 'rgba(148,163,184,0.28)'}
                    />
                  ))}
                </svg>
              )}

              {tile.kind === 'speed' && (
                <svg
                  width={180}
                  height={90}
                  style={{ position: 'absolute', right: 26, bottom: 24, opacity: 0.65 }}
                >
                  <path
                    d="M 10 75 Q 60 65, 95 40 T 170 12"
                    fill="none"
                    stroke="#34D399"
                    strokeWidth={6}
                    strokeLinecap="round"
                  />
                  <circle cx={170} cy={12} r={8} fill="#6EE7B7" />
                </svg>
              )}

              {tile.kind === 'shield' && (
                <svg
                  width={130}
                  height={130}
                  style={{ position: 'absolute', right: 24, bottom: 18, opacity: 0.35 }}
                >
                  <circle cx={65} cy={65} r={52} fill="none" stroke="#34D399" strokeWidth={4} />
                  <circle cx={65} cy={65} r={34} fill="none" stroke="#34D399" strokeWidth={3} strokeDasharray="8 6" />
                </svg>
              )}

              {tile.kind === 'cost' && (
                <div
                  style={{
                    position: 'absolute',
                    right: 32,
                    bottom: 28,
                    padding: '8px 18px',
                    borderRadius: 999,
                    background: 'rgba(16, 185, 129, 0.16)',
                    border: '1px solid rgba(16, 185, 129, 0.45)',
                    color: '#34D399',
                    fontSize: 22,
                    fontWeight: 900,
                  }}
                >
                  -94% 降本
                </div>
              )}

              {tile.kind === 'sync' && (
                <div
                  style={{
                    position: 'absolute',
                    right: 34,
                    bottom: 28,
                    display: 'flex',
                    gap: 10,
                  }}
                >
                  {['PC', 'APP', 'API'].map((tag) => (
                    <span
                      key={tag}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 10,
                        background: 'rgba(148,163,184,0.16)',
                        color: '#CBD5E1',
                        fontFamily: cfg.monoFontFamily,
                        fontSize: 20,
                        fontWeight: 800,
                      }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div
                style={{
                  fontSize: 23,
                  fontWeight: 800,
                  color: isHero ? '#93C5FD' : '#94A3B8',
                }}
              >
                {tile.label}
              </div>

              <div style={{ zIndex: 2 }}>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: isHero ? 64 : 58,
                    fontWeight: 900,
                    color: '#F8FAFC',
                    lineHeight: 1.08,
                  }}
                >
                  {tile.value}
                </div>
                <div
                  style={{
                    fontSize: 23,
                    fontWeight: 600,
                    color: '#CBD5E1',
                    marginTop: 10,
                  }}
                >
                  {tile.sub}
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
