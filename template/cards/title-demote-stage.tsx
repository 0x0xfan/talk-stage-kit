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
  durationInFrames: 135,
};

export type ProDemoTheme = 'paper' | 'darkroom';

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

function resolveMediaSrc(src: string): string {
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
  title: '拆解源头价差底牌',
  stageHeadline: '同一个商品，换个入口成本直降九成',
  bullets: [
    '前台零售页只给散客看，利润空间早被吃干',
    '批量卡券渠道按周卡结算，单价压到几毛钱',
    '先拿小额订单跑通交付，再复制矩阵铺量',
  ],
  src: '',
  theme: 'paper' as ProDemoTheme,
  accentColor: '#C83E2B',
  fontFamily: SYSTEM_SANS,
  startFrame: 0,

  muted: false,
  sfxVolume: 0.58,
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
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 26, vol: 0.44 }, // 超大章节标题缩小退居左上角眉题
  { name: 'toast_notify', frame: 42, vol: 0.52 }, // 下方主结论与要点卡亮起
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
}> = ({ volume = 0.58, overrides }) => {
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

export default function TitleDemoteStage(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const W = 1920;
  const H = 1080;
  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);

  const isDark = cfg.theme === 'darkroom';
  const palette = isDark
    ? {
        bgGradient:
          'radial-gradient(ellipse 84% 72% at 50% 40%, #1B202C 0%, #090B10 80%)',
        surface: '#151922',
        surfaceBorder: 'rgba(255, 255, 255, 0.13)',
        ink: '#F8FAFC',
        accent: cfg.accentColor || '#FACC15',
        shadow: '0 26px 72px rgba(0, 0, 0, 0.54)',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 86% 76% at 50% 38%, #FAF9F4 0%, #EAE6DC 84%)',
        surface: '#FFFFFF',
        surfaceBorder: 'rgba(24, 24, 27, 0.11)',
        ink: '#18181B',
        accent: cfg.accentColor || '#C83E2B',
        shadow: '0 22px 60px rgba(24, 24, 27, 0.14)',
      };

  const revealFrames = 8;
  const standFrames = Math.round(fps * 0.6);
  const demoteStart = revealFrames + standFrames;
  const demoteDur = Math.round(fps * 0.6);

  const revealP = interpolate(t, [0, revealFrames], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });
  const demoteP = interpolate(t, [demoteStart, demoteStart + demoteDur], [0, 1], {
    ...CLAMP,
    easing: Easing.inOut(Easing.cubic),
  });

  const fromX = W / 2;
  const fromY = H * 0.45;
  const toX = 110;
  const toY = 76;
  const titleX = fromX + (toX - fromX) * demoteP;
  const titleY = fromY + (toY - fromY) * demoteP;
  const titleScale = 1 + (0.44 - 1) * demoteP;
  const centerShiftX = -(1 - demoteP) * 50;

  const stageStart = demoteStart + Math.round(demoteDur * 0.55);
  const stageEnter = spring({
    frame: Math.max(0, t - stageStart),
    fps,
    config: { damping: 19, stiffness: 145, mass: 0.9 },
  });

  const exitDur = Math.min(10, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  const resolvedSrc = cfg.src ? resolveMediaSrc(cfg.src) : '';

  return (
    <AbsoluteFill style={{ background: palette.bgGradient, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: W,
          height: H,
          marginLeft: -W / 2,
          marginTop: -H / 2,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          fontFamily: cfg.fontFamily,
          opacity: exitOpacity,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: titleX,
            top: titleY,
            fontSize: 86,
            fontWeight: 900,
            whiteSpace: 'nowrap',
            color: demoteP > 0.6 ? palette.accent : palette.ink,
            letterSpacing: '-0.02em',
            transformOrigin: '0% 50%',
            transform: `translate(${centerShiftX.toFixed(2)}%, -50%) scale(${titleScale.toFixed(
              4,
            )})`,
            opacity: revealP,
            filter: `blur(${((1 - revealP) * 10).toFixed(2)}px)`,
            zIndex: 20,
          }}
        >
          {cfg.title}
        </div>

        <AbsoluteFill
          style={{
            padding: '150px 110px 150px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 64,
          }}
        >
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              gap: 32,
            }}
          >
            <div
              style={{
                fontSize: 58,
                fontWeight: 900,
                lineHeight: 1.24,
                color: palette.ink,
                opacity: stageEnter,
                transform: `translateY(${((1 - stageEnter) * 26).toFixed(2)}px)`,
              }}
            >
              {cfg.stageHeadline}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              {cfg.bullets.slice(0, 4).map((line, i) => {
                const rowEnter = spring({
                  frame: Math.max(0, t - (stageStart + 6 + i * 7)),
                  fps,
                  config: { damping: 19, stiffness: 150, mass: 0.85 },
                });
                return (
                  <div
                    key={`${i}-${line}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 20,
                      padding: '20px 28px',
                      borderRadius: 16,
                      backgroundColor: palette.surface,
                      border: `1.5px solid ${palette.surfaceBorder}`,
                      boxShadow: '0 10px 28px rgba(0,0,0,0.08)',
                      opacity: rowEnter,
                      transform: `translateY(${((1 - rowEnter) * 24).toFixed(2)}px)`,
                      clipPath: `inset(0 ${((1 - rowEnter) * 35).toFixed(2)}% 0 0)`,
                    }}
                  >
                    <div
                      style={{
                        width: 8,
                        height: 40,
                        borderRadius: 4,
                        backgroundColor: palette.accent,
                        flexShrink: 0,
                      }}
                    />
                    <div
                      style={{
                        fontSize: 34,
                        fontWeight: 700,
                        color: palette.ink,
                        lineHeight: 1.38,
                      }}
                    >
                      {line}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {resolvedSrc ? (
            <div
              style={{
                flex: '0 0 560px',
                height: 680,
                padding: 14,
                borderRadius: 22,
                backgroundColor: palette.surface,
                border: `1.5px solid ${palette.surfaceBorder}`,
                boxShadow: palette.shadow,
                boxSizing: 'border-box',
                opacity: stageEnter,
                transform: `translateY(${((1 - stageEnter) * 28).toFixed(
                  2,
                )}px) scale(${(0.94 + 0.06 * stageEnter).toFixed(4)})`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 12,
                  overflow: 'hidden',
                  backgroundColor: '#11141B',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Img
                  src={resolvedSrc}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              </div>
            </div>
          ) : null}
        </AbsoluteFill>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
