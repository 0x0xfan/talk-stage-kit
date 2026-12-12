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

export type RoadmapMilestone = {
  time: string;
  title: string;
  detail: string;
  highlight?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_MILESTONES: RoadmapMilestone[] = [
  { time: '第 1 天', title: '跑通最小原型', detail: '选定刚需切口，零库存验证成交' },
  { time: '第 7 天', title: '固定转化话术', detail: '沉淀高频问答模板，点击率翻倍' },
  { time: '第 14 天', title: '接入自动交付', detail: '脚本替代人工发货，释放 90% 时间' },
  { time: '第 30 天', title: '稳定复利放量', detail: '老客复购占比突破 45%', highlight: true },
];

export const CONFIG = {
  title: '从冷启动到稳定盈利的四步时间轴',
  milestones: DEFAULT_MILESTONES,
  accentColor: '#2563EB',
  highlightColor: '#D9481E',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.64,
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
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'data_flow', frame: 16, vol: 0.44 }, // 水平发光进度条启动推进
  { name: 'check_ok', frame: 26, vol: 0.48, rate: 0.94 }, // 第 1 阶段里程碑节点点亮
  { name: 'check_ok', frame: 44, vol: 0.48, rate: 0.98 }, // 第 2 阶段里程碑节点点亮
  { name: 'check_ok', frame: 62, vol: 0.48, rate: 1.03 }, // 第 3 阶段里程碑节点点亮
  { name: 'check_ok', frame: 80, vol: 0.48, rate: 1.08 }, // 第 4 阶段里程碑节点点亮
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
}> = ({ volume = 0.64, overrides }) => {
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

export default function RoadmapTimelineRail(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const items = (cfg.milestones.length >= 3 ? cfg.milestones : DEFAULT_MILESTONES).slice(0, 4);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const railP = interpolate(frame, [14, 84], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const railLeft = 220;
  const railRight = 1700;
  const railW = railRight - railLeft;
  const railY = 540;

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
          background: 'linear-gradient(155deg, #F7F9FC 0%, #EEF2F7 55%, #E3EAF3 100%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'linear-gradient(rgba(24,24,27,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(24,24,27,0.04) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 110,
            right: 110,
            fontSize: 58,
            fontWeight: 900,
            color: '#18181B',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Base Rail */}
        <div
          style={{
            position: 'absolute',
            left: railLeft,
            top: railY - 4,
            width: railW,
            height: 8,
            borderRadius: 999,
            background: 'rgba(100, 116, 139, 0.22)',
          }}
        />

        {/* Progress Rail */}
        <div
          style={{
            position: 'absolute',
            left: railLeft,
            top: railY - 4,
            width: railW * railP,
            height: 8,
            borderRadius: 999,
            background: `linear-gradient(90deg, ${cfg.accentColor} 0%, ${cfg.highlightColor} 100%)`,
            boxShadow: '0 0 18px rgba(37, 99, 235, 0.35)',
          }}
        />

        {items.map((item, idx) => {
          const frac = items.length === 1 ? 0 : idx / (items.length - 1);
          const nx = railLeft + railW * frac;
          const reached = railP >= frac - 0.02;
          const triggerFrame = 14 + Math.round(frac * 66);
          const nodePop = spring({
            frame: Math.max(0, frame - triggerFrame),
            fps,
            config: { damping: 14, stiffness: 185 },
          });
          const isTop = idx % 2 === 0;
          const isHero = Boolean(item.highlight);
          const dotColor = isHero ? cfg.highlightColor : cfg.accentColor;

          return (
            <React.Fragment key={`ms-${idx}`}>
              {/* Stem */}
              <div
                style={{
                  position: 'absolute',
                  left: nx - 2,
                  top: isTop ? railY - 96 : railY + 20,
                  width: 4,
                  height: 76 * nodePop,
                  background: reached ? dotColor : 'rgba(148,163,184,0.35)',
                  borderRadius: 4,
                }}
              />

              {/* Dot */}
              <div
                style={{
                  position: 'absolute',
                  left: nx - (isHero ? 22 : 16),
                  top: railY - (isHero ? 22 : 16),
                  width: isHero ? 44 : 32,
                  height: isHero ? 44 : 32,
                  borderRadius: '50%',
                  background: reached ? dotColor : '#FFFFFF',
                  border: `5px solid ${reached ? '#FFFFFF' : '#CBD5E1'}`,
                  boxShadow: reached
                    ? `0 0 0 ${isHero ? 10 : 6}px ${isHero ? 'rgba(217,72,30,0.22)' : 'rgba(37,99,235,0.18)'}`
                    : 'none',
                  transform: `scale(${0.8 + 0.25 * nodePop})`,
                }}
              />

              {/* Card */}
              <div
                style={{
                  position: 'absolute',
                  left: Math.max(80, Math.min(1420, nx - 205)),
                  top: isTop ? railY - 290 : railY + 112,
                  width: 410,
                  borderRadius: 20,
                  background: isHero ? '#18181B' : '#FFFFFF',
                  border: isHero
                    ? `2.5px solid ${cfg.highlightColor}`
                    : '1.5px solid rgba(24,24,27,0.1)',
                  boxShadow: isHero
                    ? '0 22px 54px rgba(217, 72, 30, 0.22)'
                    : '0 14px 36px rgba(15, 23, 42, 0.08)',
                  padding: '24px 28px',
                  boxSizing: 'border-box',
                  opacity: nodePop,
                  transform: `translateY(${(1 - nodePop) * (isTop ? 18 : -18)}px)`,
                }}
              >
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 24,
                    fontWeight: 900,
                    color: isHero ? '#FACC15' : cfg.accentColor,
                  }}
                >
                  {item.time}
                </div>
                <div
                  style={{
                    fontSize: 34,
                    fontWeight: 900,
                    color: isHero ? '#FFFFFF' : '#18181B',
                    marginTop: 6,
                  }}
                >
                  {item.title}
                </div>
                <div
                  style={{
                    fontSize: 24,
                    fontWeight: 600,
                    color: isHero ? '#CBD5E1' : '#475569',
                    marginTop: 8,
                    lineHeight: 1.35,
                  }}
                >
                  {item.detail}
                </div>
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
