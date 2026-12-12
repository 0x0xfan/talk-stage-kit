import React, { useMemo } from 'react';
import {
  AbsoluteFill,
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

export type MosaicImageItem = {
  src: string;
  caption?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const makeMosaicCellSvg = (
  badge: string,
  title: string,
  metric: string,
  accent: string,
  highlighted: boolean,
): string => {
  const ns = ['http', '://www.w3.org/2000/svg'].join('');
  const svg = `<svg xmlns="${ns}" width="580" height="310" viewBox="0 0 580 310">
    <rect width="580" height="310" fill="${highlighted ? '#172554' : '#0F172A'}"/>
    <rect x="28" y="26" width="132" height="36" rx="18" fill="${accent}"/>
    <text x="94" y="50" text-anchor="middle" font-size="18" font-weight="800" fill="#111827" font-family="sans-serif">${badge}</text>
    <text x="28" y="122" font-size="34" font-weight="900" fill="#F8FAFC" font-family="sans-serif">${title}</text>
    <text x="28" y="216" font-size="70" font-weight="900" fill="${accent}" font-family="sans-serif">${metric}</text>
    <text x="28" y="274" font-size="22" font-weight="600" fill="#94A3B8" font-family="sans-serif">实测后台样本归档 · 已剥离无效噪音</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const DEFAULT_IMAGES: MosaicImageItem[] = [
  {
    src: makeMosaicCellSvg('样本 A', '纯铺货低价流', '2.1%', '#94A3B8', false),
    caption: '泛流量点击高但几乎不转化',
  },
  {
    src: makeMosaicCellSvg('样本 B', '同质图文搬运', '4.8%', '#94A3B8', false),
    caption: '缺少差异化证据难以留人',
  },
  {
    src: makeMosaicCellSvg('关键证据', '前端钩子+后台核销', '34.2%', '#FACC15', true),
    caption: '真正拉开差距的，是这一条高复购核销链路',
  },
  {
    src: makeMosaicCellSvg('样本 D', '无引导自然静默', '6.3%', '#94A3B8', false),
    caption: '没有承接动作白白流失老客',
  },
];

function resolveAssetSrc(src: string): string {
  if (!src) return DEFAULT_IMAGES[0].src;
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
  title: '四组实测横向一字排开，唯一跑通的是这一张',
  images: DEFAULT_IMAGES,
  focusIndex: 2,
  focusStartFrame: 32,
  columns: 2 as 2 | 3,
  accentColor: '#D9481E',
  background: '#0F172A',
  fontFamily: SYSTEM_SANS,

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
  shutter_snap: {"dur":0.11,"f0":920,"f1":280,"wave":"triangle","toneVol":0.32,"toneDecay":45,"f2":1250,"f2End":420,"f2Vol":0.28,"f2Delay":0.042,"f2Decay":52,"noiseF0":2800,"noiseF1":950,"noiseQ":1.4,"noiseVol":0.48,"noiseDecay":48,"gain":0.76},
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'shutter_snap', frame: 32, vol: 0.64 }, // 镜头 3D 纵深推近锁定唯一核心图
  { name: 'toast_notify', frame: 48, vol: 0.56 }, // 其余画面去色退后、焦点结论亮出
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

export default function MosaicGridReframe(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const safeImages = (cfg.images.length ? cfg.images : DEFAULT_IMAGES).slice(0, 6);
  const count = safeImages.length;
  const cols = cfg.columns ?? (count <= 4 ? 2 : 3);
  const rows = Math.ceil(count / cols);
  const targetIdx = Math.max(0, Math.min(count - 1, cfg.focusIndex));

  const gridW = cols === 2 ? 1240 : 1500;
  const gridH = rows === 2 ? 660 : 520;
  const gap = 28;
  const cellW = (gridW - gap * (cols - 1)) / cols;
  const cellH = (gridH - gap * (rows - 1)) / rows;

  const targetCol = targetIdx % cols;
  const targetRow = Math.floor(targetIdx / cols);
  const targetCenterX = targetCol * (cellW + gap) + cellW / 2 - gridW / 2;
  const targetCenterY = targetRow * (cellH + gap) + cellH / 2 - gridH / 2;

  const targetScale = Math.min(1080 / cellW, 600 / cellH);

  const reframeProgress = spring({
    frame: Math.max(0, frame - cfg.focusStartFrame),
    fps,
    config: { damping: 18, stiffness: 95, mass: 1.05 },
  });

  const cameraScale = interpolate(reframeProgress, [0, 1], [1, targetScale]);
  const cameraTx = -targetCenterX * reframeProgress;
  const cameraTy = -targetCenterY * reframeProgress;

  const captionProgress = spring({
    frame: Math.max(0, frame - (cfg.focusStartFrame + 16)),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const focusedCaption = safeImages[targetIdx].caption;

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
              top: 68,
              left: 120,
              right: 120,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 52,
              fontWeight: 900,
              color: '#F8FAFC',
              letterSpacing: '0.02em',
              zIndex: 30,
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
            paddingTop: cfg.title ? 48 : 0,
            paddingBottom: focusedCaption ? 96 : 56,
            perspective: '1600px',
          }}
        >
          <div
            style={{
              width: gridW,
              height: gridH,
              position: 'relative',
              transformStyle: 'preserve-3d',
              transform: `scale(${cameraScale}) translate3d(${cameraTx}px, ${cameraTy}px, 0px)`,
              transformOrigin: 'center center',
            }}
          >
            {safeImages.map((item, idx) => {
              const c = idx % cols;
              const r = Math.floor(idx / cols);
              const left = c * (cellW + gap);
              const top = r * (cellH + gap);
              const isTarget = idx === targetIdx;

              const staggerEnter = spring({
                frame: Math.max(0, frame - idx * 3),
                fps,
                config: { damping: 16, stiffness: 160 },
              });

              const otherFade = isTarget
                ? 1
                : interpolate(reframeProgress, [0, 0.75, 1], [1, 0.14, 0.06]);
              const otherRecedeZ = isTarget ? 0 : -220 * reframeProgress;

              return (
                <div
                  key={`mosaic-cell-${idx}`}
                  style={{
                    position: 'absolute',
                    left,
                    top,
                    width: cellW,
                    height: cellH,
                    borderRadius: 18,
                    padding: 12,
                    boxSizing: 'border-box',
                    background: '#1E293B',
                    border: isTarget
                      ? `${Math.max(1.5, 3 / cameraScale)}px solid ${cfg.accentColor}`
                      : '1.5px solid rgba(255, 255, 255, 0.14)',
                    boxShadow: isTarget
                      ? `0 24px 64px rgba(0, 0, 0, 0.48), 0 0 ${Math.round(
                          32 * reframeProgress,
                        )}px ${cfg.accentColor}55`
                      : '0 12px 28px rgba(0, 0, 0, 0.28)',
                    opacity: staggerEnter * otherFade,
                    transform: `translate3d(0px, ${(1 - staggerEnter) * 26}px, ${otherRecedeZ}px)`,
                    filter: isTarget
                      ? 'none'
                      : `grayscale(${Math.round(reframeProgress * 90)}%)`,
                    zIndex: isTarget ? 10 : 1,
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: 10,
                      overflow: 'hidden',
                      background: '#0F172A',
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

        {focusedCaption ? (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              bottom: 136,
              transform: `translate(-50%, ${(1 - captionProgress) * 22}px)`,
              opacity: captionProgress,
              background: 'rgba(15, 23, 42, 0.92)',
              border: `2px solid ${cfg.accentColor}`,
              color: '#F8FAFC',
              padding: '14px 36px',
              borderRadius: 999,
              fontFamily: cfg.fontFamily,
              fontSize: 32,
              fontWeight: 700,
              maxWidth: 1320,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              zIndex: 35,
            }}
          >
            {focusedCaption}
          </div>
        ) : null}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
