import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  OffthreadVideo,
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

export type ProDemoTheme = 'darkroom' | 'paper';

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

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

const isVideoAsset = (src: string): boolean =>
  /\.(mp4|webm|mov|m4v)(?:[?#]|$)/i.test(src);

export const CONFIG = {
  src: '',
  headline: '实操定位：直接锁定源头低价入口',
  zoom: 2.2,
  focusX: 0.62,
  focusY: 0.44,
  clickAtFrame: undefined as number | undefined,
  clickLabel: '底价直通 · ¥0.42',
  trimBefore: 0,
  theme: 'darkroom' as ProDemoTheme,
  accentColor: '#FACC15',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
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
  shutter_snap: {"dur":0.11,"f0":920,"f1":280,"wave":"triangle","toneVol":0.32,"toneDecay":45,"f2":1250,"f2End":420,"f2Vol":0.28,"f2Delay":0.042,"f2Decay":52,"noiseF0":2800,"noiseF1":950,"noiseQ":1.4,"noiseVol":0.48,"noiseDecay":48,"gain":0.76},
  mouse_click: {"dur":0.038,"f0":1100,"f1":340,"wave":"triangle","toneVol":0.32,"toneDecay":74,"noiseF0":2500,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.44,"noiseDecay":86,"gain":0.68},
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'shutter_snap', frame: 22, vol: 0.48 }, // 镜头启动 2.2x 变焦推近网页
  { name: 'mouse_click', frame: 56, vol: 0.72 }, // 矢量光标点击目标区域激起波纹
  { name: 'toast_notify', frame: 62, vol: 0.6 }, // 点击后弹出实证结果浮签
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

export default function ScreenZoomCursor(props?: Partial<typeof CONFIG>) {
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
          'radial-gradient(ellipse 84% 72% at 50% 40%, #1B202C 0%, #090B10 80%)',
        surfaceBorder: 'rgba(255, 255, 255, 0.13)',
        ink: '#F8FAFC',
        accent: cfg.accentColor || '#FACC15',
        shadow: '0 26px 72px rgba(0, 0, 0, 0.54)',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 86% 76% at 50% 38%, #FAF9F4 0%, #EAE6DC 84%)',
        surfaceBorder: 'rgba(24, 24, 27, 0.11)',
        ink: '#18181B',
        accent: cfg.accentColor || '#C83E2B',
        shadow: '0 22px 60px rgba(24, 24, 27, 0.14)',
      };

  const resolvedSrc = cfg.src ? resolveMediaSrc(cfg.src) : '';
  const isVideo = resolvedSrc ? isVideoAsset(resolvedSrc) : false;

  const zoomStart = Math.round(total * 0.16);
  const zoomEnd = Math.round(total * 0.46);
  const pullStart = Math.round(total * 0.82);
  const pullEnd = Math.round(total * 0.94);
  const clickAt = cfg.clickAtFrame ?? Math.round(total * 0.52);

  const pushIn = interpolate(t, [zoomStart, zoomEnd], [0, 1], {
    ...CLAMP,
    easing: Easing.inOut(Easing.cubic),
  });
  const pullOut = interpolate(t, [pullStart, pullEnd], [0, 1], {
    ...CLAMP,
    easing: Easing.inOut(Easing.cubic),
  });
  const zoomFactor = clamp01(pushIn - pullOut * 0.35);
  const currentZoom = 1 + (cfg.zoom - 1) * zoomFactor;

  const rawTx = (0.5 - cfg.focusX) * 100 * (currentZoom - 1);
  const rawTy = (0.5 - cfg.focusY) * 100 * (currentZoom - 1);
  const maxShift = ((currentZoom - 1) / 2) * 100;
  const txPct = Math.max(-maxShift, Math.min(maxShift, rawTx));
  const tyPct = Math.max(-maxShift, Math.min(maxShift, rawTy));

  const cursorP = interpolate(t, [Math.round(total * 0.1), clickAt - 4], [0, 1], {
    ...CLAMP,
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const cursorX = 0.24 + (cfg.focusX - 0.24) * cursorP;
  const cursorY = 0.74 + (cfg.focusY - 0.74) * cursorP;

  const clickLocal = t - clickAt;
  const pressScale =
    clickLocal >= 0 && clickLocal <= 10
      ? 1 - Math.sin((clickLocal / 10) * Math.PI) * 0.18
      : 1;
  const rippleP = interpolate(clickLocal, [0, Math.round(fps * 0.65)], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });
  const badgePop = spring({
    frame: Math.max(0, clickLocal - 2),
    fps,
    config: { damping: 16, stiffness: 185, mass: 0.8 },
  });

  const exitDur = Math.min(10, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  const renderFallbackMock = () => (
    <div
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: '#111520',
        padding: '44px 56px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: 28,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255,255,255,0.12)',
          paddingBottom: 22,
        }}
      >
        <div style={{ fontSize: 34, fontWeight: 800, color: '#F8FAFC' }}>
          渠道货源比价面板
        </div>
        <div style={{ fontSize: 32, fontWeight: 600, color: '#94A3B8' }}>
          实时结算口径
        </div>
      </div>
      {[
        { name: '常规零售直充周卡', price: '¥5.80', tag: '公开价' },
        { name: '源头渠道批量周卡', price: '¥0.42', tag: '核心底价', hot: true },
        { name: '散户拼单月卡通道', price: '¥3.60', tag: '二道加价' },
      ].map((row) => (
        <div
          key={row.name}
          style={{
            flex: 1,
            borderRadius: 16,
            padding: '0 36px',
            backgroundColor: row.hot
              ? 'rgba(250, 204, 21, 0.12)'
              : 'rgba(255, 255, 255, 0.04)',
            border: row.hot
              ? `2px solid ${palette.accent}`
              : '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ fontSize: 36, fontWeight: 700, color: '#F8FAFC' }}>
            {row.name}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
            <div style={{ fontSize: 32, fontWeight: 600, color: '#CBD5E1' }}>
              {row.tag}
            </div>
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 44,
                fontWeight: 900,
                color: row.hot ? palette.accent : '#E2E8F0',
              }}
            >
              {row.price}
            </div>
          </div>
        </div>
      ))}
    </div>
  );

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
          fontFamily: cfg.fontFamily,
          opacity: exitOpacity,
          overflow: 'hidden',
        }}
      >
        {cfg.headline ? (
          <div
            style={{
              position: 'absolute',
              top: 40,
              left: 110,
              right: 110,
              textAlign: 'center',
              fontSize: 54,
              fontWeight: 900,
              color: palette.ink,
              letterSpacing: '-0.02em',
              lineHeight: 1.18,
            }}
          >
            {cfg.headline}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            left: 110,
            right: 110,
            top: cfg.headline ? 126 : 64,
            bottom: 146,
            borderRadius: 24,
            overflow: 'hidden',
            border: `1.5px solid ${palette.surfaceBorder}`,
            boxShadow: palette.shadow,
            backgroundColor: '#0E1118',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              transform: `translate3d(${txPct.toFixed(3)}%, ${tyPct.toFixed(
                3,
              )}%, 0) scale(${currentZoom.toFixed(4)})`,
              transformOrigin: '50% 50%',
            }}
          >
            {resolvedSrc ? (
              <>
                <AbsoluteFill
                  style={{
                    transform: 'scale(1.22)',
                    filter: 'blur(28px) brightness(0.45) saturate(0.85)',
                  }}
                >
                  {isVideo ? (
                    <OffthreadVideo
                      src={resolvedSrc}
                      muted
                      trimBefore={cfg.trimBefore}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <Img
                      src={resolvedSrc}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  )}
                </AbsoluteFill>
                <AbsoluteFill
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 12,
                    boxSizing: 'border-box',
                  }}
                >
                  {isVideo ? (
                    <OffthreadVideo
                      src={resolvedSrc}
                      muted
                      trimBefore={cfg.trimBefore}
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  ) : (
                    <Img
                      src={resolvedSrc}
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  )}
                </AbsoluteFill>
              </>
            ) : (
              renderFallbackMock()
            )}

            {clickLocal >= 0 && rippleP < 1 ? (
              <>
                <div
                  style={{
                    position: 'absolute',
                    left: `${(cfg.focusX * 100).toFixed(2)}%`,
                    top: `${(cfg.focusY * 100).toFixed(2)}%`,
                    width: 24 + rippleP * 120,
                    height: 24 + rippleP * 120,
                    marginLeft: -(12 + rippleP * 60),
                    marginTop: -(12 + rippleP * 60),
                    borderRadius: '50%',
                    border: `3px solid ${palette.accent}`,
                    opacity: 1 - rippleP,
                    pointerEvents: 'none',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: `${(cfg.focusX * 100).toFixed(2)}%`,
                    top: `${(cfg.focusY * 100).toFixed(2)}%`,
                    width: 14 + rippleP * 68,
                    height: 14 + rippleP * 68,
                    marginLeft: -(7 + rippleP * 34),
                    marginTop: -(7 + rippleP * 34),
                    borderRadius: '50%',
                    backgroundColor: `${palette.accent}33`,
                    opacity: (1 - rippleP) * 0.9,
                    pointerEvents: 'none',
                  }}
                />
              </>
            ) : null}

            <div
              style={{
                position: 'absolute',
                left: `${(cursorX * 100).toFixed(2)}%`,
                top: `${(cursorY * 100).toFixed(2)}%`,
                transform: `scale(${(pressScale / Math.sqrt(currentZoom)).toFixed(4)})`,
                transformOrigin: '4px 4px',
                filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.45))',
                pointerEvents: 'none',
              }}
            >
              <svg width={44} height={44} viewBox="0 0 36 36" fill="none">
                <path
                  d="M6 4 L6 28 L13 22 L18 32 L22 30 L17 20 L26 20 Z"
                  fill="#FFFFFF"
                  stroke="#111827"
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>

          {cfg.clickLabel && clickLocal >= 2 ? (
            <div
              style={{
                position: 'absolute',
                right: 34,
                bottom: 30,
                padding: '14px 28px',
                borderRadius: 14,
                backgroundColor: 'rgba(12, 14, 20, 0.90)',
                border: `2px solid ${palette.accent}`,
                color: palette.accent,
                fontSize: 34,
                fontWeight: 800,
                boxShadow: '0 14px 36px rgba(0, 0, 0, 0.42)',
                opacity: badgePop,
                transform: `translateY(${((1 - badgePop) * 18).toFixed(
                  2,
                )}px) scale(${(0.92 + 0.08 * badgePop).toFixed(4)})`,
              }}
            >
              {cfg.clickLabel}
            </div>
          ) : null}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
