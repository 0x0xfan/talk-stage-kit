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
  durationInFrames: 135,
};

export type CashOutflow = {
  label: string;
  amount: string;
  pct: string;
  color: string;
  isNet?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_OUTFLOWS: CashOutflow[] = [
  { label: '上游直采结算', amount: '¥3,800', pct: '38%', color: '#60A5FA' },
  { label: '平台技术与风控', amount: '¥1,400', pct: '14%', color: '#F472B6' },
  { label: '净现金流落袋', amount: '¥4,800', pct: '48%', color: '#34D399', isNet: true },
];

export const CONFIG = {
  title: '一万块流水进来，钱是怎么转成纯现金流的？',
  inflowTitle: '买家实付流水池',
  inflowAmount: '¥10,000',
  inflowSub: 'T+0 即时到账担保',
  hubLabel: '自动分账中枢',
  hubSub: '毫秒级拆账路由',
  outflows: DEFAULT_OUTFLOWS,
  loopBadge: '回流复投增长飞轮 · 账期仅 1.2 天',
  background: '#0B1120',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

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
  data_flow: {"dur":0.24,"f0":420,"f1":880,"wave":"sine","toneVol":0.26,"toneDecay":11,"noiseF0":420,"noiseF1":1750,"noiseQ":2,"noiseVol":0.38,"noiseDecay":12,"gain":0.66},
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'data_flow', frame: 18, vol: 0.48 }, // 买家实付总流水入分账池
  { name: 'num_tick', frame: 40, vol: 0.42, rate: 0.96 }, // 成本与抽佣分流拆解
  { name: 'num_tick', frame: 52, vol: 0.44, rate: 1.04 }, // 净现金流通道分流落定
  { name: 'data_flow', frame: 76, vol: 0.5, rate: 1.08 }, // 底部回流箭启动闭环
  { name: 'coin_cash', frame: 88, vol: 0.68 }, // 净现金流闭环徽章亮起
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

export default function CashflowLedgerLoop(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const outflows = (cfg.outflows.length >= 3 ? cfg.outflows : DEFAULT_OUTFLOWS).slice(0, 3);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const leftPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  const hubPop = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 14, stiffness: 170 },
  });

  const inDraw = interpolate(frame, [16, 36], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const loopDraw = interpolate(frame, [74, 102], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const loopBadgePop = spring({
    frame: Math.max(0, frame - 86),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  const inCard = { x: 110, y: 365, w: 380, h: 240 };
  const hubCard = { x: 700, y: 375, w: 340, h: 220 };
  const outX = 1290;
  const outW = 520;
  const outYs = [225, 430, 635];
  const outH = 165;

  const pulsePos = (frame % 36) / 36;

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
          background:
            'radial-gradient(ellipse 85% 75% at 50% 45%, #122136 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 110,
            right: 110,
            fontSize: 54,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* SVG pipes */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {/* Inflow pipe */}
          <line
            x1={inCard.x + inCard.w}
            y1={inCard.y + inCard.h / 2}
            x2={inCard.x + inCard.w + (hubCard.x - inCard.x - inCard.w) * inDraw}
            y2={hubCard.y + hubCard.h / 2}
            stroke="#38BDF8"
            strokeWidth={12}
            strokeLinecap="round"
          />

          {/* 3 Bezier outflow pipes */}
          {outflows.map((of, idx) => {
            const sx = hubCard.x + hubCard.w;
            const sy = hubCard.y + hubCard.h / 2;
            const ex = outX;
            const ey = outYs[idx] + outH / 2;
            const cx1 = sx + 125;
            const cx2 = ex - 125;
            const pathD = `M ${sx} ${sy} C ${cx1} ${sy}, ${cx2} ${ey}, ${ex} ${ey}`;
            const draw = interpolate(frame, [32 + idx * 10, 56 + idx * 10], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const len = 420;
            return (
              <path
                key={`cf-p-${idx}`}
                d={pathD}
                fill="none"
                stroke={of.color}
                strokeWidth={of.isNet ? 14 : 7}
                strokeLinecap="round"
                strokeDasharray={len}
                strokeDashoffset={len * (1 - draw)}
                opacity={of.isNet ? 1 : 0.72}
              />
            );
          })}

          {/* Bottom feedback return loop: Net Cashflow -> Inflow */}
          <path
            d={`M ${outX + outW / 2} ${outYs[2] + outH} L ${outX + outW / 2} 910 L ${inCard.x + inCard.w / 2} 910 L ${inCard.x + inCard.w / 2} ${inCard.y + inCard.h + 12}`}
            fill="none"
            stroke="#34D399"
            strokeWidth={5}
            strokeDasharray="14 10"
            opacity={loopDraw * 0.9}
          />
          {loopDraw > 0.85 && (
            <polygon
              points={`${inCard.x + inCard.w / 2},612 ${inCard.x + inCard.w / 2 - 12},636 ${inCard.x + inCard.w / 2 + 12},636`}
              fill="#34D399"
              opacity={loopDraw}
            />
          )}

          {/* Moving flow pulse on inflow pipe */}
          {inDraw > 0.95 && (
            <circle
              cx={inCard.x + inCard.w + (hubCard.x - inCard.x - inCard.w) * pulsePos}
              cy={inCard.y + inCard.h / 2}
              r={8}
              fill="#E0F2FE"
            />
          )}
        </svg>

        {/* Left inflow pool card */}
        <div
          style={{
            position: 'absolute',
            left: inCard.x,
            top: inCard.y,
            width: inCard.w,
            height: inCard.h,
            borderRadius: 24,
            background: 'linear-gradient(155deg, rgba(56,189,248,0.18) 0%, rgba(15,23,42,0.95) 75%)',
            border: '2px solid rgba(56, 189, 248, 0.55)',
            boxShadow: '0 18px 44px rgba(0,0,0,0.42)',
            padding: '30px 32px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: leftPop,
            transform: `translateX(${(1 - leftPop) * -24}px)`,
          }}
        >
          <div style={{ fontSize: 24, fontWeight: 800, color: '#7DD3FC' }}>
            {cfg.inflowTitle}
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 66,
              fontWeight: 900,
              color: '#F8FAFC',
              lineHeight: 1,
            }}
          >
            {cfg.inflowAmount}
          </div>
          <div style={{ fontSize: 21, fontWeight: 600, color: '#94A3B8' }}>
            {cfg.inflowSub}
          </div>
        </div>

        {/* Center ledger hub */}
        <div
          style={{
            position: 'absolute',
            left: hubCard.x,
            top: hubCard.y,
            width: hubCard.w,
            height: hubCard.h,
            borderRadius: 28,
            background: '#0F172A',
            border: '2.5px solid rgba(148, 163, 184, 0.4)',
            boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            boxSizing: 'border-box',
            opacity: hubPop,
            transform: `scale(${0.86 + 0.14 * hubPop})`,
          }}
        >
          <div
            style={{
              fontSize: 18,
              fontWeight: 900,
              padding: '5px 14px',
              borderRadius: 999,
              background: 'rgba(56,189,248,0.16)',
              color: '#38BDF8',
              marginBottom: 12,
            }}
          >
            AUTO SPLIT
          </div>
          <div style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC' }}>
            {cfg.hubLabel}
          </div>
          <div style={{ fontSize: 21, fontWeight: 600, color: '#94A3B8', marginTop: 8 }}>
            {cfg.hubSub}
          </div>
        </div>

        {/* 3 outflow cards */}
        {outflows.map((of, idx) => {
          const pop = spring({
            frame: Math.max(0, frame - (40 + idx * 10)),
            fps,
            config: { damping: 14, stiffness: 170 },
          });
          return (
            <div
              key={`cf-o-${idx}`}
              style={{
                position: 'absolute',
                left: outX,
                top: outYs[idx],
                width: outW,
                height: outH,
                borderRadius: 22,
                background: of.isNet
                  ? 'linear-gradient(145deg, rgba(16,185,129,0.22) 0%, rgba(15,23,42,0.96) 75%)'
                  : 'rgba(15, 23, 42, 0.9)',
                border: of.isNet
                  ? '2.5px solid #34D399'
                  : `1.5px solid ${of.color}55`,
                boxShadow: of.isNet
                  ? '0 18px 48px rgba(16,185,129,0.25)'
                  : '0 12px 30px rgba(0,0,0,0.35)',
                padding: '24px 32px',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: pop,
                transform: `translateX(${(1 - pop) * 28}px)`,
              }}
            >
              <div>
                <div style={{ fontSize: 28, fontWeight: 900, color: '#F8FAFC' }}>
                  {of.label}
                </div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 22,
                    fontWeight: 800,
                    color: of.color,
                    marginTop: 8,
                  }}
                >
                  占比 {of.pct}
                </div>
              </div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: of.isNet ? 56 : 44,
                  fontWeight: 900,
                  color: of.isNet ? '#34D399' : '#E2E8F0',
                }}
              >
                {of.amount}
              </div>
            </div>
          );
        })}

        {/* Bottom feedback loop badge */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 882,
            transform: `translateX(-50%) scale(${loopBadgePop})`,
            opacity: loopBadgePop,
            padding: '10px 28px',
            borderRadius: 999,
            background: '#059669',
            color: '#FFFFFF',
            fontSize: 23,
            fontWeight: 900,
            boxShadow: '0 8px 24px rgba(5,150,105,0.4)',
            whiteSpace: 'nowrap',
          }}
        >
          {cfg.loopBadge}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
