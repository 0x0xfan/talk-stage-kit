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
  durationInFrames: 120,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '叠上源头通道券，实付直接省下 80%',
  itemTitle: '标准企业高效协作年卡套餐',
  itemSub: '含 12 个月全功能权限 · 自动激活到账',
  originalPrice: 198,
  finalPrice: 38,
  couponLabel: '内部渠道核销立减 -¥160',
  btnBefore: '立即确认下单',
  btnAfter: '✓ 核销支付成功',
  accentColor: '#D9481E',
  background: '#EEF2F7',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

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
  paper_rustle: {"dur":0.16,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1500,"noiseF1":3100,"noiseQ":0.9,"noiseVol":0.52,"noiseDecay":18,"gain":0.66},
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
  mouse_click: {"dur":0.038,"f0":1100,"f1":340,"wave":"triangle","toneVol":0.32,"toneDecay":74,"noiseF0":2500,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.44,"noiseDecay":86,"gain":0.68},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 24, vol: 0.48 }, // 优惠券标签滑入吸附
  { name: 'pen_scribble', frame: 44, vol: 0.5 }, // 原价划除跳降至底价
  { name: 'mouse_click', frame: 72, vol: 0.64 }, // 光标点击确认结算按钮
  { name: 'coin_cash', frame: 76, vol: 0.72 }, // 按钮变绿打勾完成核销支付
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

export default function CouponCheckoutStamp(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const cardPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const couponPop = spring({
    frame: Math.max(0, frame - 24),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  const dropP = interpolate(frame, [30, 54], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const currentPrice = Math.round(
    cfg.originalPrice + (cfg.finalPrice - cfg.originalPrice) * dropP,
  );

  // Cursor flies in f52..70, clicks at f72
  const cursorFly = interpolate(frame, [50, 70], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const clickAt = 72;
  const isPaid = frame >= clickAt;
  const pressScale =
    frame >= clickAt && frame <= clickAt + 10
      ? 1 - Math.sin(((frame - clickAt) / 10) * Math.PI) * 0.08
      : 1;
  const rippleP = interpolate(frame, [clickAt, clickAt + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cursorX = interpolate(cursorFly, [0, 1], [1480, 980]);
  const cursorY = interpolate(cursorFly, [0, 1], [940, 815]);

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
          background: 'linear-gradient(155deg, #F7F9FC 0%, #EEF2F7 55%, #E3EAF3 100%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 200,
            right: 200,
            textAlign: 'center',
            fontSize: 56,
            fontWeight: 900,
            color: '#18181B',
            opacity: cardPop,
            transform: `translateY(${(1 - cardPop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Checkout Card */}
        <div
          style={{
            position: 'absolute',
            left: 410,
            right: 410,
            top: 205,
            height: 700,
            borderRadius: 30,
            background: '#FFFFFF',
            border: '1.5px solid rgba(24, 24, 27, 0.1)',
            boxShadow: '0 28px 72px rgba(15, 23, 42, 0.12)',
            padding: '50px 64px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: cardPop,
            transform: `scale(${0.92 + 0.08 * cardPop})`,
          }}
        >
          <div>
            <div style={{ fontSize: 40, fontWeight: 900, color: '#18181B' }}>
              {cfg.itemTitle}
            </div>
            <div style={{ fontSize: 26, fontWeight: 600, color: '#64748B', marginTop: 10 }}>
              {cfg.itemSub}
            </div>
          </div>

          {/* Coupon Strip */}
          <div
            style={{
              height: 104,
              borderRadius: 20,
              background: 'rgba(217, 72, 30, 0.08)',
              border: `2px dashed ${cfg.accentColor}`,
              padding: '0 32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              opacity: couponPop,
              transform: `translateX(${(1 - couponPop) * 48}px)`,
            }}
          >
            <span style={{ fontSize: 30, fontWeight: 900, color: cfg.accentColor }}>
              {cfg.couponLabel}
            </span>
            <span
              style={{
                padding: '6px 18px',
                borderRadius: 999,
                background: cfg.accentColor,
                color: '#FFFFFF',
                fontSize: 22,
                fontWeight: 900,
              }}
            >
              已核销生效
            </span>
          </div>

          {/* Price Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              borderTop: '2px solid #F1F5F9',
              paddingTop: 28,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 18 }}>
              <span style={{ fontSize: 30, fontWeight: 800, color: '#475569' }}>实付金额</span>
              {dropP > 0.2 && (
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 36,
                    fontWeight: 700,
                    color: '#94A3B8',
                    textDecoration: 'line-through',
                  }}
                >
                  ¥{cfg.originalPrice}
                </span>
              )}
            </div>

            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 104,
                fontWeight: 900,
                lineHeight: 1,
                color: dropP > 0.5 ? '#15803D' : '#18181B',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              ¥{currentPrice}
            </div>
          </div>

          {/* Confirm Button */}
          <div
            style={{
              height: 102,
              borderRadius: 20,
              background: isPaid ? '#15803D' : '#18181B',
              color: isPaid ? '#FFFFFF' : '#FACC15',
              fontSize: 38,
              fontWeight: 900,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: isPaid
                ? '0 18px 44px rgba(21, 128, 61, 0.34)'
                : '0 14px 32px rgba(24, 24, 27, 0.22)',
              transform: `scale(${pressScale})`,
            }}
          >
            {isPaid ? cfg.btnAfter : cfg.btnBefore}
          </div>
        </div>

        {/* Click Ripple */}
        {rippleP > 0 && rippleP < 1 && (
          <div
            style={{
              position: 'absolute',
              left: 980 - 50 * rippleP,
              top: 815 - 50 * rippleP,
              width: 100 * rippleP,
              height: 100 * rippleP,
              borderRadius: '50%',
              border: '4px solid #15803D',
              opacity: 1 - rippleP,
              pointerEvents: 'none',
            }}
          />
        )}

        {/* Cursor */}
        {frame >= 48 && (
          <svg
            width={44}
            height={50}
            viewBox="0 0 28 32"
            style={{
              position: 'absolute',
              left: cursorX,
              top: cursorY,
              filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.35))',
              pointerEvents: 'none',
              opacity: cursorFly,
            }}
          >
            <path
              d="M2 2 L24 14 L14 17 L10 27 Z"
              fill="#FFFFFF"
              stroke="#18181B"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
