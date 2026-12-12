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

export type RackFocusCard = {
  src: string;
  conclusion: string;
  tag?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

const makePairCard = (title: string, big: string, desc: string, tone: string, badge: string): string => {
  const ns = ['http', '://www.w3.org/2000/svg'].join('');
  const svg = `<svg xmlns="${ns}" width="640" height="580" viewBox="0 0 640 580">
    <rect width="640" height="580" fill="#FFFFFF"/>
    <rect width="640" height="90" fill="${tone}"/>
    <text x="40" y="58" font-size="28" font-weight="900" fill="#FFFFFF" font-family="sans-serif">${title}</text>
    <rect x="440" y="22" width="160" height="44" rx="22" fill="rgba(255,255,255,0.22)"/>
    <text x="520" y="52" text-anchor="middle" font-size="22" font-weight="800" fill="#FFFFFF" font-family="sans-serif">${badge}</text>
    <text x="40" y="200" font-size="82" font-weight="900" fill="${tone}" font-family="sans-serif">${big}</text>
    <text x="40" y="258" font-size="26" font-weight="700" fill="#475569" font-family="sans-serif">${desc}</text>
    <rect x="40" y="302" width="560" height="220" rx="16" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="2"/>
    <text x="70" y="366" font-size="24" font-weight="800" fill="#18181B" font-family="sans-serif">核验项 1 · 商品授权链接实测完成</text>
    <text x="70" y="422" font-size="24" font-weight="700" fill="#475569" font-family="sans-serif">核验项 2 · 客户登录权限独立隔离</text>
    <text x="70" y="478" font-size="24" font-weight="700" fill="#475569" font-family="sans-serif">核验项 3 · 规避高客诉纠纷风险</text>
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
  left: {
    src: makePairCard('渠道 A · 跳转外链验证', '¥0.58', '需索要手机号短信验证码', '#DC2626', '高风险环节'),
    conclusion: '左图看着正常，实操却得交出短信验证码',
    tag: '非合规外链链路',
  } as RackFocusCard,
  right: {
    src: makePairCard('渠道 B · 官方卡密直兑', '¥11.90', '仅通过官方授权接口核销', '#15803D', '安全推荐'),
    conclusion: '右图官方卡密直兑，不索要账号密码才稳当',
    tag: '官方权益卡密',
  } as RackFocusCard,
  switchAtFrame: undefined as number | undefined,
  switchBackAtFrame: undefined as number | undefined,
  theme: 'paper' as 'paper' | 'darkroom',
  accentColor: '#C83E2B',
  fontFamily: SYSTEM_SANS,
  startFrame: 0,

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
  shutter_snap: {"dur":0.11,"f0":920,"f1":280,"wave":"triangle","toneVol":0.32,"toneDecay":45,"f2":1250,"f2End":420,"f2Vol":0.28,"f2Delay":0.042,"f2Decay":52,"noiseF0":2800,"noiseF1":950,"noiseQ":1.4,"noiseVol":0.48,"noiseDecay":48,"gain":0.76},
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'shutter_snap', frame: 50, vol: 0.58 }, // 电影变焦从左卡虚化切换锁定右卡真相
  { name: 'toast_notify', frame: 70, vol: 0.56 }, // 右卡核心真相焦点锐化完成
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

export default function RackFocusPair(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);
  const isDark = cfg.theme === 'darkroom';

  const bgGradient = isDark
    ? 'radial-gradient(ellipse 80% 68% at 50% 42%, #1D212B 0%, #0B0D12 78%)'
    : 'radial-gradient(ellipse 85% 75% at 50% 40%, #FAF9F5 0%, #ECE9E0 82%)';
  const ink = isDark ? '#F5F5F7' : '#18181B';
  const accent = cfg.accentColor || (isDark ? '#FACC15' : '#C83E2B');
  const cardBg = isDark ? '#F6F5F1' : '#FFFFFF';
  const cardInnerBg = isDark ? '#12141A' : '#F7F6F2';
  const cardBorder = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(24,24,27,0.10)';
  const cardShadow = isDark ? '0 24px 72px rgba(0,0,0,0.52)' : '0 20px 60px rgba(24,24,27,0.14)';
  const pillBg = isDark ? 'rgba(14,16,21,0.86)' : 'rgba(24,24,27,0.88)';

  const shiftFrames = Math.max(12, Math.round(fps * 0.65));
  const firstSwitch = cfg.switchAtFrame ?? Math.round(total * 0.46);

  const toRight = Easing.inOut(Easing.quad)(clamp01((t - firstSwitch) / shiftFrames));
  const backToLeft =
    cfg.switchBackAtFrame !== undefined
      ? Easing.inOut(Easing.quad)(clamp01((t - cfg.switchBackAtFrame) / shiftFrames))
      : 0;
  const focus = clamp01(toRight - backToLeft);

  const leftSharpness = 1 - focus;
  const rightSharpness = focus;

  const enterL = spring({ frame: Math.max(0, t - 2), fps, config: { damping: 19, stiffness: 145, mass: 0.9 } });
  const enterR = spring({ frame: Math.max(0, t - 6), fps, config: { damping: 19, stiffness: 145, mass: 0.9 } });

  const exitDur = Math.min(12, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  const cardStyleFor = (sharpness: number, enter: number): React.CSSProperties => {
    const blur = (1 - sharpness) * 8.5;
    const brightness = 0.6 + sharpness * 0.4;
    const cardScale = 0.95 + sharpness * 0.08;
    const yOff = (1 - enter) * 24 + (1 - sharpness) * 10;
    return {
      width: 680,
      height: 610,
      padding: 14,
      borderRadius: 20,
      backgroundColor: cardBg,
      border: sharpness > 0.65 ? `3px solid ${accent}` : `1px solid ${cardBorder}`,
      boxShadow: cardShadow,
      boxSizing: 'border-box',
      position: 'relative',
      opacity: clamp01(enter),
      filter: `blur(${blur.toFixed(2)}px) brightness(${brightness.toFixed(3)})`,
      transform: `translateY(${yOff.toFixed(2)}px) scale(${cardScale.toFixed(4)})`,
      zIndex: sharpness >= 0.5 ? 10 : 5,
    };
  };

  return (
    <div style={{ position: 'relative', width, height, overflow: 'hidden', background: isDark ? '#0B0D12' : '#ECE9E0' }}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 1920,
          height: 1080,
          transformOrigin: 'top left',
          transform: `scale(${scale.toFixed(5)})`,
          background: bgGradient,
          overflow: 'hidden',
          fontFamily: cfg.fontFamily || SYSTEM_SANS,
          opacity: exitOpacity,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 56,
            left: 120,
            right: 120,
            height: 110,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              position: 'absolute',
              fontSize: 50,
              fontWeight: 900,
              color: ink,
              textAlign: 'center',
              opacity: leftSharpness,
              transform: `translateY(${((1 - leftSharpness) * -14).toFixed(2)}px)`,
            }}
          >
            {cfg.left.conclusion}
          </div>
          <div
            style={{
              position: 'absolute',
              fontSize: 50,
              fontWeight: 900,
              color: ink,
              textAlign: 'center',
              opacity: rightSharpness,
              transform: `translateY(${((1 - rightSharpness) * 14).toFixed(2)}px)`,
            }}
          >
            {cfg.right.conclusion}
          </div>
        </div>

        <AbsoluteFill
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 72,
            padding: '150px 120px 120px',
            boxSizing: 'border-box',
          }}
        >
          <div style={cardStyleFor(leftSharpness, enterL)}>
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 10,
                overflow: 'hidden',
                backgroundColor: cardInnerBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Img src={resolveMediaSrc(cfg.left.src)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
            {cfg.left.tag ? (
              <div
                style={{
                  position: 'absolute',
                  left: 28,
                  bottom: 28,
                  padding: '8px 18px',
                  borderRadius: 10,
                  backgroundColor: pillBg,
                  color: '#FAFAF9',
                  fontSize: 24,
                  fontWeight: 700,
                }}
              >
                {cfg.left.tag}
              </div>
            ) : null}
          </div>

          <div style={cardStyleFor(rightSharpness, enterR)}>
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 10,
                overflow: 'hidden',
                backgroundColor: cardInnerBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Img src={resolveMediaSrc(cfg.right.src)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
            {cfg.right.tag ? (
              <div
                style={{
                  position: 'absolute',
                  right: 28,
                  bottom: 28,
                  padding: '8px 18px',
                  borderRadius: 10,
                  backgroundColor: pillBg,
                  color: '#FAFAF9',
                  fontSize: 24,
                  fontWeight: 700,
                }}
              >
                {cfg.right.tag}
              </div>
            ) : null}
          </div>
        </AbsoluteFill>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
