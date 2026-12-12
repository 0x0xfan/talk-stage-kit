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
  durationInFrames: 150,
};

export type TactileTheme = 'paper' | 'darkroom';

export type PolaroidItem = {
  src: string;
  caption?: string;
  angleDeg?: number;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_HAND =
  '"Smiley Sans", "得意黑", "Noto Sans SC", "PingFang SC", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const makeMockPhotoUri = (
  bg: string,
  badge: string,
  title: string,
  metric: string,
  accent: string,
): string => {
  const ns = ['http', '://www.w3.org/2000/svg'].join('');
  const svg = `<svg xmlns="${ns}" width="420" height="440" viewBox="0 0 420 440">
    <rect width="420" height="440" fill="${bg}"/>
    <rect x="28" y="28" width="136" height="38" rx="19" fill="${accent}"/>
    <text x="96" y="54" text-anchor="middle" font-size="20" font-weight="800" fill="#111827" font-family="sans-serif">${badge}</text>
    <text x="32" y="138" font-size="34" font-weight="900" fill="#F8FAFC" font-family="sans-serif">${title}</text>
    <text x="32" y="256" font-size="76" font-weight="900" fill="${accent}" font-family="sans-serif">${metric}</text>
    <rect x="32" y="310" width="356" height="92" rx="14" fill="rgba(255,255,255,0.08)"/>
    <text x="52" y="366" font-size="24" font-weight="600" fill="#E2E8F0" font-family="sans-serif">后台实拍核验留存样本</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const DEFAULT_ITEMS: PolaroidItem[] = [
  {
    src: makeMockPhotoUri('#181B24', '样本 01', '前端钩子价', '¥0.58', '#FACC15'),
    caption: '引流钩子先起量',
  },
  {
    src: makeMockPhotoUri('#1A222D', '样本 02', '老客复购率', '34.2%', '#38BDF8'),
    caption: '复购沉淀真实口碑',
  },
  {
    src: makeMockPhotoUri('#24181C', '样本 03', '升级净毛利', '44.0%', '#FB7185'),
    caption: '长单才赚真钱',
  },
];

function resolveMediaSrc(src: string): string {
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

export const CONFIG = {
  items: DEFAULT_ITEMS,
  headline: '三张后台实拍，看清赚钱的真实链条',
  theme: 'paper' as TactileTheme,
  fontFamily: SYSTEM_SANS,
  captionFontFamily: SYSTEM_HAND,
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
  paper_rustle: {"dur":0.16,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1500,"noiseF1":3100,"noiseQ":0.9,"noiseVol":0.52,"noiseDecay":18,"gain":0.66},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 6, vol: 0.62, rate: 0.95 }, // 第 1 张拍立得相纸甩落桌面
  { name: 'paper_rustle', frame: 34, vol: 0.64, rate: 1.01 }, // 第 2 张拍立得相纸甩落桌面
  { name: 'paper_rustle', frame: 62, vol: 0.68, rate: 1.07 }, // 第 3 张拍立得相纸甩落桌面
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

export default function PolaroidTossDesk(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);

  const isDark = cfg.theme === 'darkroom';
  const palette = isDark
    ? {
        bgGradient:
          'radial-gradient(ellipse 82% 70% at 50% 42%, #1C202A 0%, #0A0C10 80%)',
        ink: '#F5F5F7',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 85% 75% at 50% 38%, #FAF9F4 0%, #E9E5DB 84%)',
        ink: '#18181B',
      };

  const safeItems = (cfg.items.length ? cfg.items : DEFAULT_ITEMS).slice(0, 4);
  const n = Math.max(1, safeItems.length);
  const cardW = n <= 3 ? 430 : 386;
  const mediaH = n <= 3 ? 440 : 410;
  const captionH = 82;
  const pad = 16;
  const cardH = pad + mediaH + captionH;

  const defaultAngles = [-6.5, 4.2, -3.4, 5.8];
  const spreadSpan = n <= 3 ? 410 : 350;
  const mid = (n - 1) / 2;

  const dropStep = Math.max(12, Math.round((total * 0.56) / n));
  const exitDur = Math.min(12, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  return (
    <AbsoluteFill style={{ background: palette.bgGradient, overflow: 'hidden' }}>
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
          opacity: exitOpacity,
          overflow: 'hidden',
        }}
      >
        {cfg.headline ? (
          <div
            style={{
              position: 'absolute',
              top: 46,
              left: 120,
              right: 120,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 44,
              fontWeight: 800,
              color: palette.ink,
            }}
          >
            {cfg.headline}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '48%',
            width: 0,
            height: 0,
          }}
        >
          {safeItems.map((item, i) => {
            const dropAt = Math.round(fps * 0.12) + i * dropStep;
            if (t < dropAt) return null;
            const local = t - dropAt;
            const land = spring({
              frame: local,
              fps,
              config: { damping: 14, stiffness: 140, mass: 0.88 },
            });

            const targetX = (i - mid) * spreadSpan;
            const targetY = (i % 2 === 0 ? -18 : 22) + (cfg.headline ? 14 : 0);
            const targetAngle = item.angleDeg ?? defaultAngles[i % defaultAngles.length];

            const fromX = targetX + (i % 2 === 0 ? -340 : 340);
            const fromY = -740;
            const fromAngle = targetAngle + (i % 2 === 0 ? -26 : 26);

            const x = fromX + (targetX - fromX) * land;
            const y = fromY + (targetY - fromY) * land;
            const angle = fromAngle + (targetAngle - fromAngle) * land;
            const cardScale = 1.18 - 0.18 * land;

            const captionOpacity = interpolate(local, [10, 22], [0, 1], CLAMP);

            return (
              <div
                key={`${i}-${item.caption ?? ''}`}
                style={{
                  position: 'absolute',
                  left: -cardW / 2,
                  top: -cardH / 2,
                  width: cardW,
                  height: cardH,
                  paddingTop: pad,
                  boxSizing: 'border-box',
                  backgroundColor: '#FDFCF8',
                  borderRadius: 6,
                  boxShadow: isDark
                    ? '0 24px 56px rgba(0,0,0,0.58), 0 4px 12px rgba(0,0,0,0.34)'
                    : '0 18px 44px rgba(24,24,27,0.18), 0 3px 10px rgba(24,24,27,0.10)',
                  transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(
                    1,
                  )}px, 0) rotate(${angle.toFixed(2)}deg) scale(${cardScale.toFixed(4)})`,
                  zIndex: i + 1,
                }}
              >
                <div
                  style={{
                    width: cardW - pad * 2,
                    height: mediaH,
                    margin: '0 auto',
                    backgroundColor: '#12141A',
                    borderRadius: 3,
                    overflow: 'hidden',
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
                    }}
                  />
                </div>
                <div
                  style={{
                    height: captionH,
                    padding: '0 22px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: cfg.captionFontFamily,
                    fontSize: 30,
                    fontWeight: 600,
                    color: '#26242C',
                    opacity: captionOpacity,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {item.caption ?? ''}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
