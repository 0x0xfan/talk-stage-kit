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
  durationInFrames: 126,
};

export type ReceiptRow = {
  name: string;
  amount: string;
  isDeduction?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_ROWS: ReceiptRow[] = [
  { name: '客户实付订单金额', amount: '¥59.90' },
  { name: '源头接口结算成本', amount: '-¥11.80', isDeduction: true },
  { name: '平台技术服务费', amount: '-¥3.50', isDeduction: true },
  { name: '云端自动履约分摊', amount: '-¥2.00', isDeduction: true },
];

export const CONFIG = {
  headline: '把每一分成本扒干净，实收多少一目了然',
  subHeadline: '每一笔数字都经得起逐行打票核对，不靠模糊估算画饼',
  receiptTitle: '自动化订单结算凭据',
  orderNo: 'NO.2026-0894',
  rows: DEFAULT_ROWS,
  totalLabel: '单笔实收纯利',
  totalValue: '¥42.60',
  stampText: '已核验结算',
  accentColor: '#D9481E',
  background: '#0F172A',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.76,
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
  receipt_feed: {"dur":0.075,"f0":950,"f1":320,"wave":"triangle","toneVol":0.24,"toneDecay":46,"noiseF0":3200,"noiseF1":1800,"noiseQ":1.6,"noiseVol":0.45,"noiseDecay":38,"gain":0.68},
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'receipt_feed', frame: 18, vol: 0.46, rate: 0.95 }, // 热敏小票吐出第 1 行明细
  { name: 'receipt_feed', frame: 29, vol: 0.46 }, // 热敏小票吐出第 2 行明细
  { name: 'receipt_feed', frame: 40, vol: 0.46, rate: 1.04 }, // 热敏小票吐出第 3 行明细
  { name: 'receipt_feed', frame: 51, vol: 0.46, rate: 0.98 }, // 热敏小票吐出第 4 行明细
  { name: 'receipt_feed', frame: 62, vol: 0.46, rate: 1.06 }, // 热敏小票吐出第 5 行明细
  { name: 'stamp_thud', frame: 78, vol: 0.84 }, // 核验实收印章猛砸小票封账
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
}> = ({ volume = 0.76, overrides }) => {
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

export default function ReceiptInvoicePrint(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const rows = (cfg.rows.length >= 3 ? cfg.rows : DEFAULT_ROWS).slice(0, 5);

  const leftPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const feedP = interpolate(frame, [10, 74], [0.14, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const stampPop = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 10, stiffness: 220, mass: 0.7 },
  });

  const ticketW = 680;
  const fullTicketH = 740;
  const visibleH = fullTicketH * feedP;

  // Zigzag sawtooth points for bottom edge
  const teethCount = 24;
  const toothW = ticketW / teethCount;
  const sawPath = Array.from({ length: teethCount + 1 })
    .map((_, i) => `${i === 0 ? 'M' : 'L'} ${(i * toothW).toFixed(1)} ${i % 2 === 0 ? 0 : 14}`)
    .join(' ');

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
          background: 'radial-gradient(ellipse 85% 75% at 65% 45%, #1E293B 0%, #090D16 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Left Editorial Column */}
        <div
          style={{
            position: 'absolute',
            left: 140,
            top: 260,
            width: 720,
            opacity: leftPop,
            transform: `translateY(${(1 - leftPop) * 20}px)`,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '8px 22px',
              borderRadius: 999,
              background: 'rgba(250, 204, 21, 0.14)',
              border: '1.5px solid rgba(250, 204, 21, 0.45)',
              color: '#FACC15',
              fontSize: 26,
              fontWeight: 900,
              marginBottom: 28,
            }}
          >
            逐笔透明核账
          </div>
          <div
            style={{
              fontSize: 64,
              fontWeight: 900,
              color: '#F8FAFC',
              lineHeight: 1.24,
            }}
          >
            {cfg.headline}
          </div>
          <div
            style={{
              fontSize: 32,
              fontWeight: 600,
              color: '#94A3B8',
              marginTop: 28,
              lineHeight: 1.5,
            }}
          >
            {cfg.subHeadline}
          </div>
        </div>

        {/* Printer Slot Lip */}
        <div
          style={{
            position: 'absolute',
            left: 1030,
            top: 120,
            width: 740,
            height: 28,
            borderRadius: 14,
            background: 'linear-gradient(180deg, #334155 0%, #0F172A 100%)',
            border: '2px solid rgba(148, 163, 184, 0.35)',
            boxShadow: '0 14px 30px rgba(0, 0, 0, 0.6)',
            zIndex: 20,
          }}
        />

        {/* Clip Viewport Below Slot */}
        <div
          style={{
            position: 'absolute',
            left: 1060,
            top: 134,
            width: ticketW,
            height: visibleH + 24,
            overflow: 'hidden',
            zIndex: 10,
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              bottom: 14,
              width: ticketW,
              height: fullTicketH,
              background: '#FAF8F2',
              color: '#18181B',
              padding: '46px 48px',
              boxSizing: 'border-box',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.48)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  borderBottom: '3px dashed #CBD5E1',
                  paddingBottom: 24,
                }}
              >
                <span style={{ fontSize: 36, fontWeight: 900 }}>{cfg.receiptTitle}</span>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 24,
                    fontWeight: 700,
                    color: '#64748B',
                  }}
                >
                  {cfg.orderNo}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 24,
                  marginTop: 32,
                }}
              >
                {rows.map((r, idx) => {
                  const rowPop = spring({
                    frame: Math.max(0, frame - (18 + idx * 11)),
                    fps,
                    config: { damping: 18, stiffness: 170 },
                  });
                  return (
                    <div
                      key={`rc-${idx}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        opacity: rowPop,
                        transform: `translateY(${(1 - rowPop) * 10}px)`,
                      }}
                    >
                      <span style={{ fontSize: 30, fontWeight: 700, color: '#334155' }}>
                        {r.name}
                      </span>
                      <span
                        style={{
                          fontFamily: cfg.monoFontFamily,
                          fontSize: 32,
                          fontWeight: 900,
                          color: r.isDeduction ? '#DC2626' : '#18181B',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {r.amount}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                borderTop: '3px dashed #18181B',
                paddingTop: 28,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
              }}
            >
              <span style={{ fontSize: 34, fontWeight: 900, color: '#18181B' }}>
                {cfg.totalLabel}
              </span>
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 72,
                  fontWeight: 900,
                  color: '#15803D',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {cfg.totalValue}
              </span>
            </div>

            {/* Stamp placed cleanly on upper-right area away from totalValue */}
            <div
              style={{
                position: 'absolute',
                right: 48,
                top: 120,
                padding: '10px 24px',
                borderRadius: 12,
                border: `4px solid ${cfg.accentColor}`,
                color: cfg.accentColor,
                fontSize: 32,
                fontWeight: 900,
                background: 'rgba(250, 248, 242, 0.92)',
                opacity: stampPop,
                transform: `rotate(-11deg) scale(${1.5 - 0.5 * stampPop})`,
              }}
            >
              {cfg.stampText}
            </div>
          </div>

          {/* Bottom Sawtooth */}
          <svg
            width={ticketW}
            height={16}
            style={{ position: 'absolute', left: 0, bottom: 0 }}
          >
            <path d={`${sawPath} L ${ticketW} 0 L 0 0 Z`} fill="#FAF8F2" />
          </svg>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
