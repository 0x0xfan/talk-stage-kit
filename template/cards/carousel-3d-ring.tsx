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

export type Carousel3DItem = {
  src: string;
  caption?: string;
  conclusion?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const makeSlideSvg = (
  bg: string,
  tag: string,
  title: string,
  metric: string,
  accent: string,
): string => {
  const ns = ['http', '://www.w3.org/2000/svg'].join('');
  const svg = `<svg xmlns="${ns}" width="520" height="520" viewBox="0 0 520 520">
    <rect width="520" height="520" fill="${bg}"/>
    <rect x="34" y="34" width="150" height="42" rx="21" fill="${accent}"/>
    <text x="109" y="62" text-anchor="middle" font-size="22" font-weight="800" fill="#FFFFFF" font-family="sans-serif">${tag}</text>
    <text x="36" y="156" font-size="38" font-weight="900" fill="#0F172A" font-family="sans-serif">${title}</text>
    <text x="36" y="288" font-size="88" font-weight="900" fill="${accent}" font-family="sans-serif">${metric}</text>
    <rect x="36" y="348" width="448" height="128" rx="16" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2"/>
    <text x="60" y="402" font-size="24" font-weight="700" fill="#334155" font-family="sans-serif">实测履约面板 · 核心转化节点</text>
    <text x="60" y="446" font-size="22" font-weight="500" fill="#64748B" font-family="sans-serif">已核验真实后台结算流水</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const DEFAULT_ITEMS: Carousel3DItem[] = [
  {
    src: makeSlideSvg('#F8FAFC', '节点 01', '前端引流商品', '¥0.58', '#64748B'),
    caption: '极低门槛先吸引精准询单',
  },
  {
    src: makeSlideSvg('#FEFCE8', '节点 02', '首单试用转化', '34.2%', '#D97706'),
    caption: '体验闭环打消首单顾虑',
  },
  {
    src: makeSlideSvg('#EFF6FF', '节点 03', '周期复购续费', '68.0%', '#2563EB'),
    caption: '老客留存撑起稳定底盘',
  },
  {
    src: makeSlideSvg('#FEF2F2', '节点 04', '高毛利升级单', '44.0%', '#D9481E'),
    caption: '第四步高毛利升级才是真正利润池',
  },
];

function resolveAssetSrc(src: string): string {
  if (!src) return DEFAULT_ITEMS[0].src;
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

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export const CONFIG = {
  title: '四步拆穿完整闭环，真正赚钱的是最后一张牌',
  items: DEFAULT_ITEMS,
  focusIndex: 3,
  spinStartFrame: 8,
  spinDurationFrames: 52,
  radius: 520,
  cardWidth: 520,
  cardHeight: 520,
  accentColor: '#D9481E',
  background: '#EEF2F7',
  fontFamily: SYSTEM_SANS,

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
  curtain_whoosh: {"dur":0.26,"f0":140,"f1":72,"wave":"sine","toneVol":0.3,"toneDecay":12,"noiseF0":260,"noiseF1":1550,"noiseQ":1.1,"noiseVol":0.56,"noiseDecay":11,"gain":0.74},
  shutter_snap: {"dur":0.11,"f0":920,"f1":280,"wave":"triangle","toneVol":0.32,"toneDecay":45,"f2":1250,"f2End":420,"f2Vol":0.28,"f2Delay":0.042,"f2Decay":52,"noiseF0":2800,"noiseF1":950,"noiseQ":1.4,"noiseVol":0.48,"noiseDecay":48,"gain":0.76},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 10, vol: 0.6 }, // 3D 环形展架开始飞转掠过
  { name: 'shutter_snap', frame: 54, vol: 0.7 }, // 展架弹簧锁死目标核心证据卡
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

export default function Carousel3DRing(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const safeItems = (cfg.items.length ? cfg.items : DEFAULT_ITEMS).slice(0, 5);
  const count = safeItems.length;
  const targetIdx = Math.max(0, Math.min(count - 1, cfg.focusIndex ?? count - 1));
  const angleStep = 360 / count;
  const totalAngle = targetIdx === 0 ? 360 : targetIdx * angleStep;

  const stageEnter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  const spinRaw = interpolate(
    frame,
    [cfg.spinStartFrame, cfg.spinStartFrame + cfg.spinDurationFrames],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.22, 0.88, 0.24, 1),
    },
  );

  const settleStart = cfg.spinStartFrame + Math.max(10, cfg.spinDurationFrames - 10);
  const settleSpring = spring({
    frame: Math.max(0, frame - settleStart),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const baseRotation = spinRaw * totalAngle;
  const currentRotation =
    frame >= settleStart
      ? baseRotation + (totalAngle - baseRotation) * settleSpring
      : baseRotation;

  const lockProgress = spring({
    frame: Math.max(0, frame - (cfg.spinStartFrame + cfg.spinDurationFrames - 6)),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const focusedItem = safeItems[targetIdx];
  const conclusionText = focusedItem.conclusion ?? focusedItem.caption;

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
          background: cfg.background,
          overflow: 'hidden',
          fontFamily: cfg.fontFamily,
        }}
      >
        {cfg.title ? (
          <div
            style={{
              position: 'absolute',
              top: 76,
              left: 120,
              right: 120,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 54,
              fontWeight: 900,
              color: '#18181B',
              letterSpacing: '0.02em',
              lineHeight: 1.15,
              opacity: stageEnter,
              transform: `translateY(${(1 - stageEnter) * 20}px)`,
              zIndex: 20,
            }}
          >
            {cfg.title}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: cfg.title ? 40 : 0,
            paddingBottom: conclusionText ? 110 : 60,
            perspective: '1700px',
            perspectiveOrigin: '50% 48%',
          }}
        >
          <div
            style={{
              width: cfg.cardWidth,
              height: cfg.cardHeight,
              position: 'relative',
              transformStyle: 'preserve-3d',
              transform: `translateY(${(1 - stageEnter) * 32}px) rotateX(${interpolate(
                lockProgress,
                [0, 1],
                [-7, -2],
              )}deg) rotateY(${-currentRotation}deg)`,
            }}
          >
            {safeItems.map((item, idx) => {
              const itemAngle = idx * angleStep;
              const rawDiff = (((itemAngle - currentRotation) % 360) + 540) % 360 - 180;
              const absDiff = Math.abs(rawDiff);
              const depthRatio = clamp01(absDiff / 180);
              const isTarget = idx === targetIdx;
              const focusScale = isTarget
                ? 1 + 0.1 * lockProgress
                : interpolate(depthRatio, [0, 0.5, 1], [1.0, 0.9, 0.82]);
              const cardOpacity = isTarget
                ? 1
                : interpolate(depthRatio, [0, 0.45, 1], [0.95, 0.45, 0.18]) *
                  interpolate(lockProgress, [0, 1], [1, 0.55]);

              return (
                <div
                  key={`carousel-card-${idx}`}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    transform: `rotateY(${itemAngle}deg) translateZ(${cfg.radius}px) scale(${focusScale})`,
                    opacity: cardOpacity,
                    background: '#FFFFFF',
                    borderRadius: 24,
                    padding: 18,
                    boxSizing: 'border-box',
                    border: isTarget
                      ? `${2 + Math.round(lockProgress * 2)}px solid ${cfg.accentColor}`
                      : '1.5px solid rgba(15, 23, 42, 0.12)',
                    boxShadow: isTarget
                      ? `0 28px 64px rgba(15, 23, 42, 0.22), 0 0 0 ${Math.round(
                          lockProgress * 6,
                        )}px ${cfg.accentColor}22`
                      : '0 14px 36px rgba(15, 23, 42, 0.10)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    backfaceVisibility: 'visible',
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: 14,
                      overflow: 'hidden',
                      background: '#F8FAFC',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Img
                      src={resolveAssetSrc(item.src)}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {conclusionText ? (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              bottom: 138,
              transform: `translate(-50%, ${(1 - lockProgress) * 24}px) scale(${
                0.94 + lockProgress * 0.06
              })`,
              opacity: lockProgress,
              background: '#18181B',
              color: '#F8FAFC',
              padding: '16px 38px',
              borderRadius: 999,
              fontFamily: cfg.fontFamily,
              fontSize: 32,
              fontWeight: 700,
              letterSpacing: '0.02em',
              boxShadow: '0 16px 40px rgba(15, 23, 42, 0.24)',
              borderLeft: `6px solid ${cfg.accentColor}`,
              maxWidth: 1360,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              zIndex: 25,
            }}
          >
            {conclusionText}
          </div>
        ) : null}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
