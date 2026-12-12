import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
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
  durationInFrames: 180,
};

export type GalleryWallItem = {
  src: string;
  caption?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

const makeSampleShot = (title: string, price: string, note: string, tone: string): string => {
  const ns = ['http', '://www.w3.org/2000/svg'].join('');
  const svg = `<svg xmlns="${ns}" width="520" height="620" viewBox="0 0 520 620">
    <rect width="520" height="620" fill="#FFFFFF"/>
    <rect width="520" height="84" fill="${tone}"/>
    <text x="34" y="54" font-size="26" font-weight="900" fill="#FFFFFF" font-family="sans-serif">${title}</text>
    <text x="34" y="162" font-size="68" font-weight="900" fill="${tone}" font-family="sans-serif">${price}</text>
    <text x="34" y="218" font-size="24" font-weight="700" fill="#475569" font-family="sans-serif">${note}</text>
    <rect x="34" y="256" width="452" height="126" rx="12" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="2"/>
    <text x="56" y="308" font-size="22" font-weight="700" fill="#1E293B" font-family="sans-serif">实测交付记录：24 小时自动核销</text>
    <text x="56" y="352" font-size="20" font-weight="600" fill="#64748B" font-family="sans-serif">已核验真实后台账单截图存证</text>
    <rect x="34" y="410" width="452" height="156" rx="12" fill="#FFFBEB" stroke="#FDE68A" stroke-width="2"/>
    <text x="56" y="468" font-size="24" font-weight="800" fill="#B45309" font-family="sans-serif">核心差异点</text>
    <text x="56" y="516" font-size="22" font-weight="600" fill="#78350F" font-family="sans-serif">前端低价拉权重 · 后端长单吃利润</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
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
  headline: '连续四家样本店横向巡检：价格带层层抬升',
  items: [
    { src: makeSampleShot('样本 A · 共享试用', '¥0.08', '单链 6.5 万人想要', '#2563EB'), caption: '低价引流入口' },
    { src: makeSampleShot('样本 B · 个人直充', '¥0.58', '直充自己账号到账', '#D9481E'), caption: '日常高复购款' },
    { src: makeSampleShot('样本 C · 季卡主力', '¥27.20', '利润率开始显著拉开', '#0F766E'), caption: '中端毛利主力' },
    { src: makeSampleShot('样本 D · 年卡收割', '¥76.60', '一单顶几十单日卡', '#7C3AED'), caption: '后端高毛利核心' },
  ] as GalleryWallItem[],
  theme: 'darkroom' as 'darkroom' | 'paper',
  wallAngleDeg: -11,
  accentColor: '#FACC15',
  fontFamily: SYSTEM_SANS,
  startFrame: 0,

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
  curtain_whoosh: {"dur":0.26,"f0":140,"f1":72,"wave":"sine","toneVol":0.3,"toneDecay":12,"noiseF0":260,"noiseF1":1550,"noiseQ":1.1,"noiseVol":0.56,"noiseDecay":11,"gain":0.74},
  shutter_snap: {"dur":0.11,"f0":920,"f1":280,"wave":"triangle","toneVol":0.32,"toneDecay":45,"f2":1250,"f2End":420,"f2Vol":0.28,"f2Delay":0.042,"f2Decay":52,"noiseF0":2800,"noiseF1":950,"noiseQ":1.4,"noiseVol":0.48,"noiseDecay":48,"gain":0.76},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 45, vol: 0.48 }, // 3D 展墙镜头横扫滑移
  { name: 'shutter_snap', frame: 94, vol: 0.62 }, // 镜头弹簧锁死目标核心实证卡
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

export default function GalleryWallDolly(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const stageW = 1920;
  const stageH = 1080;
  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);
  const isDark = cfg.theme === 'darkroom';

  const bgGradient = isDark
    ? 'radial-gradient(ellipse 80% 68% at 50% 42%, #1D212B 0%, #0B0D12 78%)'
    : 'radial-gradient(ellipse 85% 75% at 50% 40%, #FAF9F5 0%, #ECE9E0 82%)';
  const ink = isDark ? '#F5F5F7' : '#18181B';
  const accent = cfg.accentColor || (isDark ? '#FACC15' : '#C83E2B');
  const cardBg = isDark ? '#F6F5F1' : '#FFFFFF';
  const cardBorder = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(24,24,27,0.10)';
  const cardShadow = isDark ? '0 24px 72px rgba(0,0,0,0.52)' : '0 20px 60px rgba(24,24,27,0.14)';
  const pillBg = isDark ? 'rgba(14,16,21,0.86)' : 'rgba(24,24,27,0.88)';

  const safeItems = cfg.items.slice(0, 5);
  const count = Math.max(1, safeItems.length);
  const cardW = 540;
  const cardH = 620;
  const gap = 110;
  const pitch = cardW + gap;
  const wallPad = 240;
  const wallW = wallPad * 2 + count * cardW + (count - 1) * gap;
  const pivotX = wallW / 2;
  const centerY = stageH * 0.5;

  const centers = useMemo(
    () => safeItems.map((_, i) => wallPad + cardW / 2 + i * pitch),
    [safeItems.length, wallPad, cardW, pitch],
  );

  const rad = (cfg.wallAngleDeg * Math.PI) / 180;
  const wallX = (x: number) => pivotX + (x - pivotX) * Math.cos(rad);

  const leadDur = Math.round(total * 0.11);
  const pullDur = Math.round(total * 0.13);
  const exitDur = Math.min(12, Math.round(total * 0.08));
  const tourDur = Math.max(1, total - leadDur - pullDur - exitDur);
  const perStop = tourDur / count;
  const moveFrac = 0.48;

  const wideZ = Math.min(0.76, (stageW * 0.86) / (wallW * Math.cos(rad)));
  const stopZ = 1.12;
  const wideTargetX = pivotX;

  let camZ = wideZ;
  let camPx = wideTargetX;
  let activeIndex = -1;
  let focusStrength = 0;

  if (t < leadDur) {
    camZ = wideZ;
    camPx = wideTargetX;
  } else if (t < leadDur + tourDur) {
    const local = t - leadDur;
    const idx = Math.min(count - 1, Math.floor(local / perStop));
    const stopLocal = local - idx * perStop;
    const moveDur = perStop * moveFrac;
    activeIndex = idx;

    const prevX = idx === 0 ? wideTargetX : wallX(centers[idx - 1]);
    const prevZ = idx === 0 ? wideZ : stopZ;
    const nextX = wallX(centers[idx]);

    if (stopLocal < moveDur) {
      const p = Easing.inOut(Easing.cubic)(clamp01(stopLocal / Math.max(1, moveDur)));
      camPx = prevX + (nextX - prevX) * p;
      camZ = prevZ + (stopZ - prevZ) * p;
      focusStrength = interpolate(p, [0.45, 0.95], [0, 1], CLAMP);
    } else {
      camPx = nextX;
      camZ = stopZ;
      focusStrength = 1;
    }
  } else {
    const pullLocal = t - (leadDur + tourDur);
    const p = Easing.inOut(Easing.cubic)(clamp01(pullLocal / Math.max(1, pullDur)));
    const lastX = wallX(centers[count - 1]);
    camPx = lastX + (wideTargetX - lastX) * p;
    camZ = stopZ + (wideZ - stopZ) * p;
    activeIndex = count - 1;
    focusStrength = 1 - p;
  }

  const camTx = stageW / 2 - camZ * camPx;
  const camTy = stageH * 0.5 - camZ * centerY;
  const enterOpacity = interpolate(t, [0, 10], [0, 1], CLAMP);
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  return (
    <div style={{ position: 'relative', width, height, overflow: 'hidden', background: isDark ? '#0B0D12' : '#ECE9E0' }}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: stageW,
          height: stageH,
          transformOrigin: 'top left',
          transform: `scale(${scale.toFixed(5)})`,
          background: bgGradient,
          perspective: 1800,
          perspectiveOrigin: '50% 50%',
          overflow: 'hidden',
          fontFamily: cfg.fontFamily || SYSTEM_SANS,
          opacity: enterOpacity * exitOpacity,
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformOrigin: '0 0',
            transformStyle: 'preserve-3d',
            transform: `translate3d(${camTx.toFixed(2)}px, ${camTy.toFixed(2)}px, 0px) scale(${camZ.toFixed(4)})`,
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: wallW,
              height: stageH,
              transformStyle: 'preserve-3d',
              transformOrigin: `${pivotX}px ${centerY}px`,
              transform: `rotateY(${cfg.wallAngleDeg}deg)`,
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: -320,
                right: -320,
                top: centerY + cardH / 2 + 28,
                height: 420,
                background: isDark
                  ? 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, transparent 65%)'
                  : 'linear-gradient(180deg, rgba(24,24,27,0.06) 0%, transparent 65%)',
                transform: 'rotateX(78deg)',
                transformOrigin: 'top center',
              }}
            />

            {safeItems.map((item, i) => {
              const left = wallPad + i * pitch;
              const isFocused = activeIndex === i;
              const dimAmount = activeIndex >= 0 && !isFocused ? focusStrength : 0;
              const brightness = 1 - dimAmount * 0.48;
              const blurPx = dimAmount * 4.5;
              const stopStart = leadDur + i * perStop + perStop * moveFrac * 0.65;
              const innerPush = interpolate(t, [stopStart, stopStart + perStop * 0.65], [1, 1.032], CLAMP);

              return (
                <div
                  key={`${item.caption ?? 'item'}-${i}`}
                  style={{
                    position: 'absolute',
                    left,
                    top: centerY - cardH / 2,
                    width: cardW,
                    height: cardH,
                    padding: 14,
                    borderRadius: 18,
                    backgroundColor: cardBg,
                    border: isFocused && focusStrength > 0.5 ? `3px solid ${accent}` : `1px solid ${cardBorder}`,
                    boxShadow: cardShadow,
                    boxSizing: 'border-box',
                    filter: `brightness(${brightness.toFixed(3)}) blur(${blurPx.toFixed(2)}px)`,
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: 10,
                      overflow: 'hidden',
                      backgroundColor: isDark ? '#12141A' : '#F7F6F2',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Img
                      src={resolveMediaSrc(item.src)}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        transform: `scale(${innerPush.toFixed(4)})`,
                      }}
                    />
                  </div>
                  {item.caption ? (
                    <div
                      style={{
                        position: 'absolute',
                        left: 26,
                        bottom: 26,
                        maxWidth: cardW - 52,
                        padding: '8px 18px',
                        borderRadius: 10,
                        backgroundColor: pillBg,
                        color: '#F5F5F7',
                        fontSize: 24,
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        opacity: isFocused ? 0.4 + 0.6 * focusStrength : 0.72,
                      }}
                    >
                      {item.caption}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        {cfg.headline ? (
          <div
            style={{
              position: 'absolute',
              top: 44,
              left: 96,
              right: 96,
              textAlign: 'center',
              fontSize: 40,
              fontWeight: 900,
              color: ink,
              textShadow: isDark ? '0 4px 20px rgba(0,0,0,0.45)' : undefined,
            }}
          >
            {cfg.headline}
          </div>
        ) : null}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
