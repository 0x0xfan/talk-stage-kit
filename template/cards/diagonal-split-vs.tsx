import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  Audio,
  Sequence,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
};

export type DiagonalCampSpec = {
  heading: string;
  value?: string;
  detail?: string;
  imageSrc?: string;
  background?: string;
  textColor?: string;
  accentColor?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

function resolveAssetSrc(src: string): string {
  if (!src) return '';
  if (
    src.startsWith('data:') ||
    src.startsWith('blob:') ||
    src.startsWith('/') ||
    src.indexOf('://') !== -1
  ) {
    return src;
  }
  return staticFile(src);
}

export const CONFIG = {
  title: '硬拼一次性差价 vs 搭建长周期复购结构',
  left: {
    heading: '普通散户单买差价',
    value: '¥2.4',
    detail: '纯靠比价抢单，一单结束即流失，广告费越来越贵',
    background: '#0F172A',
    textColor: '#F8FAFC',
    accentColor: '#FACC15',
  } as DiagonalCampSpec,
  right: {
    heading: '后端升级复购闭环',
    value: '¥148',
    detail: '前端低价筛精准买家，后端自动化承接长期升级服务',
    background: '#EEF2F7',
    textColor: '#18181B',
    accentColor: '#D9481E',
  } as DiagonalCampSpec,
  slashAngleShift: 8,
  startFrame: 0,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.78,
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
  curtain_whoosh: {"dur":0.26,"f0":140,"f1":72,"wave":"sine","toneVol":0.3,"toneDecay":12,"noiseF0":260,"noiseF1":1550,"noiseQ":1.1,"noiseVol":0.56,"noiseDecay":11,"gain":0.74},
  heavy_press: {"dur":0.28,"f0":120,"f1":36,"wave":"sine","toneVol":0.78,"toneDecay":12,"noiseF0":620,"noiseF1":140,"noiseQ":0.85,"noiseVol":0.44,"noiseDecay":18,"gain":0.9},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 6, vol: 0.72 }, // 斜切光刃高速劈开画面
  { name: 'heavy_press', frame: 16, vol: 0.78 }, // 双阵营斜向切入对峙定格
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
}> = ({ volume = 0.78, overrides }) => {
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

export default function DiagonalSplitVs(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const splitProgress = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 115 },
  });

  const contentProgress = spring({
    frame: Math.max(0, frame - (cfg.startFrame + 10)),
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  const topX = 50 + cfg.slashAngleShift;
  const botX = 50 - cfg.slashAngleShift;

  const leftBg = cfg.left.background ?? '#0F172A';
  const leftText = cfg.left.textColor ?? '#F8FAFC';
  const leftAccent = cfg.left.accentColor ?? '#FACC15';

  const rightBg = cfg.right.background ?? '#EEF2F7';
  const rightText = cfg.right.textColor ?? '#18181B';
  const rightAccent = cfg.right.accentColor ?? '#D9481E';

  const leftOffset = (1 - splitProgress) * -120;
  const rightOffset = (1 - splitProgress) * 120;

  const renderCamp = (
    camp: DiagonalCampSpec,
    textColor: string,
    accent: string,
    align: 'left' | 'right',
  ) => (
    <div
      style={{
        position: 'absolute',
        top: cfg.title ? 210 : 140,
        bottom: 160,
        left: align === 'left' ? 96 : undefined,
        right: align === 'right' ? 96 : undefined,
        width: 720,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: align === 'left' ? 'flex-start' : 'flex-end',
        textAlign: align,
        gap: 20,
        opacity: contentProgress,
        transform: `translateY(${(1 - contentProgress) * 26}px)`,
      }}
    >
      <div
        style={{
          fontFamily: cfg.fontFamily,
          fontSize: 60,
          fontWeight: 900,
          color: textColor,
          lineHeight: 1.15,
        }}
      >
        {camp.heading}
      </div>

      {camp.value ? (
        <div
          style={{
            fontFamily: cfg.monoFontFamily,
            fontSize: 104,
            fontWeight: 900,
            color: accent,
            lineHeight: 1.05,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {camp.value}
        </div>
      ) : null}

      {camp.detail ? (
        <div
          style={{
            fontFamily: cfg.fontFamily,
            fontSize: 32,
            fontWeight: 600,
            color: textColor,
            opacity: 0.82,
            lineHeight: 1.45,
            maxWidth: 620,
          }}
        >
          {camp.detail}
        </div>
      ) : null}

      {camp.imageSrc ? (
        <div
          style={{
            marginTop: 8,
            width: 580,
            height: 360,
            borderRadius: 20,
            padding: 12,
            boxSizing: 'border-box',
            background:
              align === 'left' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.06)',
            border: `2px solid ${accent}55`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Img
            src={resolveAssetSrc(camp.imageSrc)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
            }}
          />
        </div>
      ) : null}
    </div>
  );

  const lineX1 = (topX / 100) * 1920;
  const lineX2 = (botX / 100) * 1920;
  const lineProgress = interpolate(
    frame,
    [cfg.startFrame + 4, cfg.startFrame + 22],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    },
  );

  return (
    <AbsoluteFill style={{ background: rightBg, overflow: 'hidden' }}>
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
          background: rightBg,
          overflow: 'hidden',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: rightBg,
            clipPath: `polygon(${topX}% 0%, 100% 0%, 100% 100%, ${botX}% 100%)`,
            transform: `translateX(${rightOffset}px)`,
          }}
        >
          {renderCamp(cfg.right, rightText, rightAccent, 'right')}
        </div>

        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: leftBg,
            clipPath: `polygon(0% 0%, ${topX}% 0%, ${botX}% 100%, 0% 100%)`,
            transform: `translateX(${leftOffset}px)`,
          }}
        >
          {renderCamp(cfg.left, leftText, leftAccent, 'left')}
        </div>

        <svg
          width={1920}
          height={1080}
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 15 }}
          aria-hidden="true"
        >
          <line
            x1={lineX1}
            y1={0}
            x2={lineX1 + (lineX2 - lineX1) * lineProgress}
            y2={1080 * lineProgress}
            stroke="#D9481E"
            strokeWidth={10}
            strokeLinecap="round"
          />
        </svg>

        {cfg.title ? (
          <div
            style={{
              position: 'absolute',
              top: 66,
              left: '50%',
              transform: `translate(-50%, ${(1 - splitProgress) * -20}px)`,
              opacity: splitProgress,
              background: '#18181B',
              color: '#F8FAFC',
              padding: '14px 44px',
              borderRadius: 999,
              fontFamily: cfg.fontFamily,
              fontSize: 44,
              fontWeight: 900,
              letterSpacing: '0.03em',
              boxShadow: '0 14px 36px rgba(0, 0, 0, 0.28)',
              border: '2px solid #FACC15',
              zIndex: 25,
              whiteSpace: 'nowrap',
            }}
          >
            {cfg.title}
          </div>
        ) : null}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
