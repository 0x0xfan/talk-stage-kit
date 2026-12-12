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
  durationInFrames: 165,
};

export type FanCardItem = {
  src: string;
  caption?: string;
  highlight?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const makeEvidenceCard = (tag: string, stat: string, sub: string, color: string): string => {
  const ns = ['http', '://www.w3.org/2000/svg'].join('');
  const svg = `<svg xmlns="${ns}" width="360" height="500" viewBox="0 0 360 500">
    <rect width="360" height="500" fill="#FFFFFF"/>
    <rect width="360" height="68" fill="${color}"/>
    <text x="24" y="44" font-size="22" font-weight="900" fill="#FFFFFF" font-family="sans-serif">${tag}</text>
    <text x="24" y="160" font-size="60" font-weight="900" fill="${color}" font-family="sans-serif">${stat}</text>
    <text x="24" y="212" font-size="20" font-weight="700" fill="#475569" font-family="sans-serif">${sub}</text>
    <rect x="24" y="250" width="312" height="198" rx="12" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="2"/>
    <text x="42" y="302" font-size="18" font-weight="700" fill="#1E293B" font-family="sans-serif">数据已核验 · 真实留存曲线</text>
    <path d="M 44 410 L 106 376 L 172 390 L 242 332 L 310 304" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round"/>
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
  headline: '四张核心成交截屏一字摊开：真正拉流与吃利润各司其职',
  items: [
    { src: makeEvidenceCard('引流款 · 日卡', '¥0.08', '单链 6.5 万想要', '#2563EB'), caption: '用 8 分钱日卡把进店点击拉爆' },
    { src: makeEvidenceCard('直充款 · 单天', '¥0.58', '直充用户自己账号', '#D9481E'), caption: '批卡进价 5 分，转手翻倍走量' },
    { src: makeEvidenceCard('主力款 · 月卡', '¥11.90', '官网原价 21 元', '#0F766E'), caption: '高毛利主力款开始拉大净赚差价' },
    { src: makeEvidenceCard('利润牛 · 年卡', '¥76.60', '单笔顶几十单日卡', '#B91C1C'), caption: '后端年卡才是整家店赚钱核心' },
  ] as FanCardItem[],
  flattenToRow: true,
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
  paper_rustle: {"dur":0.16,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1500,"noiseF1":3100,"noiseQ":0.9,"noiseVol":0.52,"noiseDecay":18,"gain":0.66},
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 22, vol: 0.6 }, // 叠放案例卡片扑克般扇形弹开
  { name: 'toast_notify', frame: 65, vol: 0.6 }, // 目标案例卡片上浮居中高亮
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

export default function CardFanSpread(props?: Partial<typeof CONFIG>) {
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
  const pillBg = isDark ? 'rgba(14,16,21,0.88)' : 'rgba(24,24,27,0.88)';

  const safeItems = cfg.items.slice(0, 5);
  const n = Math.max(1, safeItems.length);
  const mid = (n - 1) / 2;

  const baseW = 360;
  const baseH = 500;
  const flatW = n <= 3 ? 420 : n === 4 ? 360 : 316;
  const flatGap = n <= 3 ? 48 : 30;
  const flatPitch = flatW + flatGap;
  const fanAngle = n <= 3 ? 20 : 26;
  const arcRadius = 960;

  const fanStart = Math.round(fps * 0.42);
  const fanDur = Math.round(fps * 0.62);
  const flatStart = fanStart + fanDur + Math.round(fps * 0.45);
  const flatDur = Math.round(fps * 0.5);
  const exitDur = Math.min(12, Math.round(total * 0.08));
  const highlightStart = cfg.flattenToRow ? flatStart + flatDur : fanStart + fanDur + 6;
  const highlightSpan = Math.max(1, total - exitDur - highlightStart);

  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  const fanP = Easing.out(Easing.cubic)(clamp01((t - fanStart) / Math.max(1, fanDur)));
  const flatP = cfg.flattenToRow
    ? Easing.inOut(Easing.cubic)(clamp01((t - flatStart) / Math.max(1, flatDur)))
    : 0;

  let activeHighlight = -1;
  if (t >= highlightStart && t < total - exitDur) {
    const localH = t - highlightStart;
    const perCard = highlightSpan / n;
    activeHighlight = Math.min(n - 1, Math.floor(localH / Math.max(1, perCard)));
  }

  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  const titleEnter = spring({
    frame: t,
    fps,
    config: { damping: 20, stiffness: 150, mass: 0.85 },
  });

  const activeCaption = activeHighlight >= 0 ? safeItems[activeHighlight]?.caption : undefined;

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
        {cfg.headline ? (
          <div
            style={{
              position: 'absolute',
              top: 56,
              left: 120,
              right: 120,
              textAlign: 'center',
              fontSize: 48,
              fontWeight: 900,
              color: ink,
              letterSpacing: '-0.015em',
              opacity: clamp01(titleEnter),
              transform: `translateY(${((1 - titleEnter) * 18).toFixed(2)}px)`,
            }}
          >
            {cfg.headline}
          </div>
        ) : null}

        <div style={{ position: 'absolute', left: '50%', top: '48%', width: 0, height: 0 }}>
          {safeItems.map((item, i) => {
            const stackIn = spring({
              frame: Math.max(0, t - i * 2),
              fps,
              config: { damping: 18, stiffness: 170, mass: 0.8 },
            });

            const stackX = (i - mid) * 7;
            const stackY = (i - mid) * -5;
            const stackRot = (i - mid) * 1.6;

            const deg = n === 1 ? 0 : -fanAngle + i * ((2 * fanAngle) / (n - 1));
            const rad = (deg * Math.PI) / 180;
            const fanX = Math.sin(rad) * arcRadius;
            const fanY = (1 - Math.cos(rad)) * arcRadius - 24;

            const flatX = (i - mid) * flatPitch;
            const flatY = 0;
            const flatScale = flatW / baseW;

            const x1 = stackX + (fanX - stackX) * fanP;
            const y1 = stackY + (fanY - stackY) * fanP;
            const r1 = stackRot + (deg - stackRot) * fanP;

            const x = x1 + (flatX - x1) * flatP;
            const yBase = y1 + (flatY - y1) * flatP;
            const rot = r1 * (1 - flatP);
            const scaleBase = 1 + (flatScale - 1) * flatP;

            const isHighlighted = activeHighlight === i;
            const hasHighlight = activeHighlight >= 0;
            const liftY = isHighlighted ? -18 : 0;
            const boostScale = isHighlighted ? 1.07 : hasHighlight ? 0.96 : 1;
            const cardOpacity = clamp01(stackIn) * (hasHighlight ? (isHighlighted ? 1 : 0.56) : 1);

            return (
              <div
                key={`${item.caption ?? 'card'}-${i}`}
                style={{
                  position: 'absolute',
                  left: -baseW / 2,
                  top: -baseH / 2,
                  width: baseW,
                  height: baseH,
                  padding: 12,
                  borderRadius: 18,
                  backgroundColor: cardBg,
                  border: isHighlighted ? `3px solid ${accent}` : `1px solid ${cardBorder}`,
                  boxShadow: isHighlighted
                    ? `0 28px 72px rgba(0, 0, 0, ${isDark ? '0.58' : '0.22'})`
                    : cardShadow,
                  boxSizing: 'border-box',
                  opacity: cardOpacity,
                  zIndex: isHighlighted ? 20 : i + 1,
                  transform: `translate3d(${x.toFixed(2)}px, ${(yBase + liftY).toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${(scaleBase * boostScale).toFixed(4)})`,
                }}
              >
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
                  <Img src={resolveMediaSrc(item.src)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </div>
              </div>
            );
          })}
        </div>

        {activeCaption ? (
          <div
            style={{
              position: 'absolute',
              bottom: 120,
              left: 160,
              right: 160,
              display: 'flex',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                padding: '12px 28px',
                borderRadius: 999,
                backgroundColor: pillBg,
                color: '#FAFAF9',
                fontSize: 30,
                fontWeight: 700,
                boxShadow: '0 10px 30px rgba(0,0,0,0.18)',
              }}
            >
              {activeCaption}
            </div>
          </div>
        ) : null}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
