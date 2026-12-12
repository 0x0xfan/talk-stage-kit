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

export type TocChapter = {
  num: string;
  title: string;
  sub: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_CHAPTERS: TocChapter[] = [
  { num: '01', title: '选品逻辑：为什么只做高频标品', sub: '剔除低复购陷阱，锁死刚需词根' },
  { num: '02', title: '成本算账：扒开表面价与真实底价', sub: '单笔利润率 64% 的底层拆解' },
  { num: '03', title: '实操部署：1.8 秒全自动履约链路', sub: 'API 对接、异常风控与自动回执' },
  { num: '04', title: '复利放大：老客续费与多店矩阵', sub: '从单店跑通到日稳百单复制' },
];

export const CONFIG = {
  eyebrow: '本期实战拆解进度 · NEXT CHAPTER',
  chapters: DEFAULT_CHAPTERS,
  prevActiveIdx: 1,
  nextActiveIdx: 2,
  nextBadge: '▶ 正在进入本章',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.6,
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
  paper_rustle: {"dur":0.16,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1500,"noiseF1":3100,"noiseQ":0.9,"noiseVol":0.52,"noiseDecay":18,"gain":0.66},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 28, vol: 0.5 }, // 目录指示条向新章节滑移接力
  { name: 'check_ok', frame: 54, vol: 0.6 }, // 新章节朱红高亮锁位翻篇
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
}> = ({ volume = 0.6, overrides }) => {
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

export default function ChapterIndexToc(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const chs = (cfg.chapters.length >= 3 ? cfg.chapters : DEFAULT_CHAPTERS).slice(0, 4);

  const headPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  // Active indicator glides from prevActiveIdx -> nextActiveIdx across f28..56
  const glide = interpolate(frame, [28, 56], [cfg.prevActiveIdx, cfg.nextActiveIdx], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const lockPhase = interpolate(frame, [52, 72], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const rowTop0 = 228;
  const rowH = 166;
  const rowGap = 24;

  const indicatorY = rowTop0 + glide * (rowH + rowGap) + 24;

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
          background: '#EEF2F7',
          backgroundImage:
            'linear-gradient(rgba(15,23,42,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.045) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 86,
            left: 160,
            fontSize: 28,
            fontWeight: 900,
            color: '#D9481E',
            letterSpacing: '0.08em',
            opacity: headPop,
            transform: `translateY(${(1 - headPop) * 14}px)`,
          }}
        >
          {cfg.eyebrow}
        </div>

        {/* Left sliding vermilion indicator bar */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            top: indicatorY,
            width: 12,
            height: rowH - 48,
            borderRadius: 6,
            background: '#D9481E',
            boxShadow: '0 4px 16px rgba(217, 72, 30, 0.4)',
            opacity: headPop,
          }}
        />

        {chs.map((ch, idx) => {
          const y = rowTop0 + idx * (rowH + rowGap);
          const pop = spring({
            frame: Math.max(0, frame - (8 + idx * 5)),
            fps,
            config: { damping: 16, stiffness: 165 },
          });

          const isDone = idx < cfg.nextActiveIdx && (idx < cfg.prevActiveIdx || lockPhase > 0.35);
          const isNext = idx === cfg.nextActiveIdx;
          const focusDist = Math.abs(glide - idx);
          const isCur = focusDist < 0.45;
          const shiftX = isNext ? lockPhase * 34 : 0;

          return (
            <div
              key={`toc-${idx}`}
              style={{
                position: 'absolute',
                left: 204 + shiftX,
                top: y,
                width: 1550 - shiftX,
                height: rowH,
                borderRadius: 24,
                background: isCur ? '#FFFFFF' : 'rgba(255, 255, 255, 0.52)',
                border: isNext && lockPhase > 0.25
                  ? `3px solid rgba(217, 72, 30, ${lockPhase})`
                  : isCur
                    ? '2px solid #CBD5E1'
                    : '1.5px solid #E2E8F0',
                boxShadow: isCur
                  ? '0 18px 46px rgba(15, 23, 42, 0.09)'
                  : 'none',
                padding: '0 44px',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: pop * (isCur ? 1 : isDone ? 0.55 : 0.48),
                transform: `translateY(${(1 - pop) * 16}px)`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 36 }}>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 48,
                    fontWeight: 900,
                    color: isCur ? '#D9481E' : isDone ? '#10B981' : '#94A3B8',
                  }}
                >
                  {ch.num}
                </span>

                <div>
                  <div
                    style={{
                      fontSize: 38,
                      fontWeight: 900,
                      color: isCur ? '#0F172A' : '#475569',
                    }}
                  >
                    {ch.title}
                  </div>
                  <div
                    style={{
                      fontSize: 22,
                      fontWeight: 600,
                      color: isCur ? '#475569' : '#94A3B8',
                      marginTop: 6,
                    }}
                  >
                    {ch.sub}
                  </div>
                </div>
              </div>

              <div>
                {isDone && (
                  <span
                    style={{
                      padding: '8px 22px',
                      borderRadius: 999,
                      background: 'rgba(16, 185, 129, 0.14)',
                      color: '#047857',
                      fontSize: 22,
                      fontWeight: 900,
                    }}
                  >
                    ✓ 已讲完
                  </span>
                )}
                {isNext && lockPhase > 0.3 && (
                  <span
                    style={{
                      padding: '10px 26px',
                      borderRadius: 999,
                      background: '#D9481E',
                      color: '#FFFFFF',
                      fontSize: 23,
                      fontWeight: 900,
                      boxShadow: '0 8px 20px rgba(217,72,30,0.32)',
                      opacity: lockPhase,
                    }}
                  >
                    {cfg.nextBadge}
                  </span>
                )}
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
