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

export type PodiumItem = {
  rank: 1 | 2 | 3;
  name: string;
  metric: string;
  note: string;
  tag: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

// Visual order: Left (#2), Center (#1), Right (#3)
const DEFAULT_PODIUM: PodiumItem[] = [
  {
    rank: 2,
    name: '垂直效率工具脚本',
    metric: '毛利 78%',
    note: '一次性交付，需定期小修迭代',
    tag: 'TOP 2',
  },
  {
    rank: 1,
    name: '高频品牌数字权益',
    metric: '复购 52%',
    note: '官方 API 毫秒发码，零售后扯皮',
    tag: 'TOP 1 · 王牌',
  },
  {
    rank: 3,
    name: '标准化模板合集',
    metric: '零边际成本',
    note: '流量稳但客单较低，靠走量补齐',
    tag: 'TOP 3',
  },
];

export const CONFIG = {
  title: '实测最稳的三类自动交付品',
  podium: DEFAULT_PODIUM,
  accentColor: '#F59E0B',
  background: '#0B1120',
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
  calc_press: {"dur":0.055,"f0":760,"f1":240,"wave":"sine","toneVol":0.46,"toneDecay":52,"noiseF0":1500,"noiseF1":850,"noiseQ":1.4,"noiseVol":0.26,"noiseDecay":68,"gain":0.7},
  heavy_press: {"dur":0.28,"f0":120,"f1":36,"wave":"sine","toneVol":0.78,"toneDecay":12,"noiseF0":620,"noiseF1":140,"noiseQ":0.85,"noiseVol":0.44,"noiseDecay":18,"gain":0.9},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'calc_press', frame: 16, vol: 0.52, rate: 0.92 }, // 季军第 3 名立柱升起
  { name: 'calc_press', frame: 34, vol: 0.58, rate: 1.02 }, // 亚军第 2 名立柱升起
  { name: 'heavy_press', frame: 54, vol: 0.74 }, // 冠军第 1 名立柱冲顶落位
  { name: 'coin_cash', frame: 66, vol: 0.76 }, // 冠军金牌柱放光揭晓断层第一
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

export default function LeaderboardPodiumPk(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const items = (cfg.podium.length >= 3 ? cfg.podium : DEFAULT_PODIUM).slice(0, 3);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const crownFocus = interpolate(frame, [64, 86], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const floorY = 930;
  const slots = [
    { x: 200, w: 460, pillarH: 250, delay: 30 }, // #2
    { x: 730, w: 460, pillarH: 370, delay: 54 }, // #1
    { x: 1260, w: 460, pillarH: 175, delay: 14 }, // #3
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
            'radial-gradient(ellipse 80% 70% at 50% 30%, #1E293B 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 220,
            width: 900,
            height: 600,
            marginLeft: -450,
            background:
              'radial-gradient(circle, rgba(245,158,11,0.16) 0%, transparent 65%)',
            opacity: crownFocus,
            pointerEvents: 'none',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 76,
            left: 120,
            right: 120,
            textAlign: 'center',
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Ground line */}
        <div
          style={{
            position: 'absolute',
            left: 140,
            right: 140,
            top: floorY,
            height: 3,
            background:
              'linear-gradient(90deg, transparent, rgba(148,163,184,0.45), transparent)',
          }}
        />

        {items.map((item, idx) => {
          const slot = slots[idx];
          const rise = spring({
            frame: Math.max(0, frame - slot.delay),
            fps,
            config: { damping: 14, stiffness: 155, mass: 0.9 },
          });
          const cardPop = spring({
            frame: Math.max(0, frame - (slot.delay + 8)),
            fps,
            config: { damping: 15, stiffness: 170 },
          });

          const isFirst = item.rank === 1;
          const isSecond = item.rank === 2;
          const dim = isFirst ? 1 : 1 - crownFocus * 0.22;
          const curH = slot.pillarH * rise;

          const pillarBg = isFirst
            ? 'linear-gradient(180deg, #F59E0B 0%, #B45309 100%)'
            : isSecond
              ? 'linear-gradient(180deg, #94A3B8 0%, #475569 100%)'
              : 'linear-gradient(180deg, #D97706 0%, #78350F 100%)';

          const rankNumColor = isFirst
            ? 'rgba(255,255,255,0.28)'
            : 'rgba(255,255,255,0.18)';

          const cardTop = floorY - curH - 275;

          return (
            <React.Fragment key={`pod-${idx}`}>
              {/* Floating info card above pillar */}
              <div
                style={{
                  position: 'absolute',
                  left: slot.x,
                  top: cardTop,
                  width: slot.w,
                  height: 245,
                  borderRadius: 24,
                  background: isFirst
                    ? 'linear-gradient(155deg, rgba(245,158,11,0.22) 0%, rgba(15,23,42,0.96) 70%)'
                    : 'rgba(15, 23, 42, 0.9)',
                  border: isFirst
                    ? `2.5px solid rgba(245, 158, 11, ${0.45 + crownFocus * 0.55})`
                    : '1.5px solid rgba(148, 163, 184, 0.24)',
                  boxShadow: isFirst
                    ? `0 22px 60px rgba(245,158,11,${0.18 + crownFocus * 0.22})`
                    : '0 14px 36px rgba(0,0,0,0.4)',
                  padding: '26px 30px',
                  boxSizing: 'border-box',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  opacity: cardPop * dim,
                  transform: `translateY(${(1 - cardPop) * 24}px) scale(${isFirst ? 1 + crownFocus * 0.03 : 1})`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontSize: 20,
                      fontWeight: 900,
                      padding: '4px 14px',
                      borderRadius: 999,
                      background: isFirst
                        ? '#F59E0B'
                        : isSecond
                          ? 'rgba(148,163,184,0.22)'
                          : 'rgba(217,119,6,0.22)',
                      color: isFirst ? '#111827' : '#E2E8F0',
                    }}
                  >
                    {item.tag}
                  </span>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 34,
                      fontWeight: 900,
                      color: isFirst ? '#FBBF24' : '#38BDF8',
                    }}
                  >
                    {item.metric}
                  </span>
                </div>

                <div>
                  <div style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC' }}>
                    {item.name}
                  </div>
                  <div
                    style={{
                      fontSize: 22,
                      fontWeight: 600,
                      color: '#94A3B8',
                      marginTop: 8,
                      lineHeight: 1.35,
                    }}
                  >
                    {item.note}
                  </div>
                </div>
              </div>

              {/* Pillar block */}
              <div
                style={{
                  position: 'absolute',
                  left: slot.x + 30,
                  top: floorY - curH,
                  width: slot.w - 60,
                  height: curH,
                  borderTopLeftRadius: 18,
                  borderTopRightRadius: 18,
                  background: pillarBg,
                  boxShadow: isFirst
                    ? '0 -8px 36px rgba(245,158,11,0.32)'
                    : '0 -4px 20px rgba(0,0,0,0.35)',
                  opacity: Math.min(1, rise * 1.4) * dim,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: isFirst ? 150 : 110,
                    fontWeight: 900,
                    color: rankNumColor,
                    lineHeight: 1,
                  }}
                >
                  {item.rank}
                </span>
              </div>
            </React.Fragment>
          );
        })}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
