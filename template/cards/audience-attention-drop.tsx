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
  durationInFrames: 138,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '为什么 75% 的潜在观众，根本活不到你亮出底牌那一刻？',
  alertText: '前 3 秒黄金钩子失败 · 当场流失近半观众',
  conclusion: '无人在意你的铺垫：前 3 秒必须用反常识结论或利益落差强行留人',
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
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  alert_warn: {"dur":0.26,"f0":620,"f1":520,"wave":"triangle","toneVol":0.44,"toneDecay":12,"f2":310,"f2Vol":0.22,"f2Delay":0,"f2Decay":14,"pulseHz":11,"gain":0.74},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 22, vol: 0.36 }, // 留存折线随时间轴推进下滑
  { name: 'alert_warn', frame: 42, vol: 0.68 }, // 前 3 秒观众大规模离场红警卡点
  { name: 'check_ok', frame: 92, vol: 0.58 }, // 留存挽救核心解法底部亮出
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

export default function AudienceAttentionDrop(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const scanP = interpolate(frame, [20, 96], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const alertP = spring({
    frame: Math.max(0, frame - 42),
    fps,
    config: { damping: 16, stiffness: 175 },
  });

  const bottomP = spring({
    frame: Math.max(0, frame - 92),
    fps,
    config: { damping: 16, stiffness: 165 },
  });

  // 20 seats; last 15 drop out progressively during scan
  // Seats 0..4 stay active (25%), seats 5..10 drop at 0.55..0.85, seats 11..19 drop at 0.15..0.42
  const activeCount = Array.from({ length: 20 }).filter((_, i) => {
    if (i < 5) return true;
    const dropThreshold = i < 11 ? 0.52 + (10 - i) * 0.05 : 0.16 + (19 - i) * 0.03;
    return scanP < dropThreshold;
  }).length;

  const pctNow = Math.round((activeCount / 20) * 100);

  return (
    <AbsoluteFill style={{ background: '#0B1018', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 35%, #1A2438 0%, #090D14 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 52,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Top Row: 20 Viewer Silhouettes */}
        <div
          style={{
            position: 'absolute',
            left: 130,
            right: 130,
            top: 164,
            height: 210,
            borderRadius: 24,
            background: 'rgba(15, 23, 42, 0.8)',
            border: '2px solid rgba(148, 163, 184, 0.2)',
            padding: '26px 46px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 26, fontWeight: 900, color: '#CBD5E1' }}>
              实时在场观众席位监控（20 席样本）
            </span>
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 34,
                fontWeight: 900,
                color: pctNow <= 35 ? '#F87171' : '#34D399',
              }}
            >
              当前留存：{pctNow}%（{activeCount}/20 人）
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {Array.from({ length: 20 }).map((_, i) => {
              const stays = i < 5;
              const dropThreshold = stays
                ? 2
                : i < 11
                  ? 0.52 + (10 - i) * 0.05
                  : 0.16 + (19 - i) * 0.03;
              const dropAmt = stays
                ? 0
                : interpolate(scanP, [dropThreshold, dropThreshold + 0.12], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  });
              const col = dropAmt > 0.1 ? '#EF4444' : '#38BDF8';
              return (
                <div
                  key={i}
                  style={{
                    transform: `translateY(${dropAmt * 26}px) scale(${1 - dropAmt * 0.18})`,
                    opacity: 1 - dropAmt * 0.72,
                  }}
                >
                  <svg width="46" height="68" viewBox="0 0 38 54">
                    <circle cx="19" cy="11" r="7.5" fill={col} />
                    <path d="M 6 48 C 6 30, 10 23, 19 23 C 28 23, 32 30, 32 48 Z" fill={col} />
                  </svg>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Retention Cliff Chart */}
        <div
          style={{
            position: 'absolute',
            left: 130,
            right: 130,
            top: 412,
            height: 460,
            borderRadius: 24,
            background: 'rgba(15, 23, 42, 0.76)',
            border: '2px solid rgba(148, 163, 184, 0.2)',
          }}
        >
          <svg width="1660" height="460" viewBox="0 0 1660 460">
            {[100, 185, 270, 355].map((gy, gi) => (
              <line
                key={gi}
                x1="120"
                y1={gy}
                x2="1560"
                y2={gy}
                stroke="rgba(148, 163, 184, 0.15)"
                strokeWidth="2"
                strokeDasharray="8 8"
              />
            ))}

            {/* 3s danger zone vertical band */}
            <rect x="280" y="60" width="160" height="315" fill="rgba(239, 68, 68, 0.12)" rx="8" />

            {/* Retention Curve */}
            <path
              d="M 140 90 L 290 95 L 440 250 L 920 315 L 1540 340"
              fill="none"
              stroke="#F87171"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={1650}
              strokeDashoffset={(1 - scanP) * 1650}
            />

            {/* Key 3-second cliff dot */}
            <circle cx="440" cy="250" r="14" fill="#EF4444" stroke="#FEF2F2" strokeWidth="4" opacity={alertP} />

            {/* Time Labels */}
            {[
              { x: 140, lbl: '0s · 100%' },
              { x: 440, lbl: '3s · 跌至 55%' },
              { x: 920, lbl: '15s · 仅剩 35%' },
              { x: 1500, lbl: '60s · 留存 25%' },
            ].map((tk, ti) => (
              <text
                key={ti}
                x={tk.x}
                y="418"
                textAnchor={ti === 0 ? 'start' : ti === 3 ? 'end' : 'middle'}
                fill={ti === 1 ? '#FCA5A5' : '#94A3B8'}
                fontSize="24"
                fontWeight="900"
              >
                {tk.lbl}
              </text>
            ))}
          </svg>

          {/* Red Alert Callout beside 3s Cliff */}
          <div
            style={{
              position: 'absolute',
              left: 486,
              top: 102,
              padding: '18px 32px',
              borderRadius: 16,
              background: 'rgba(220, 38, 38, 0.22)',
              border: '2px solid #EF4444',
              color: '#FEE2E2',
              fontSize: 30,
              fontWeight: 900,
              opacity: alertP,
              transform: `translateY(${(1 - alertP) * 12}px)`,
            }}
          >
            ⚠ {cfg.alertText}
          </div>
        </div>

        {/* Bottom Conclusion */}
        <div
          style={{
            position: 'absolute',
            left: 190,
            right: 190,
            bottom: 54,
            padding: '20px 42px',
            borderRadius: 18,
            background: 'rgba(56, 189, 248, 0.14)',
            border: '2px solid #38BDF8',
            textAlign: 'center',
            fontSize: 30,
            fontWeight: 900,
            color: '#E0F2FE',
            opacity: bottomP,
            transform: `translateY(${(1 - bottomP) * 18}px)`,
          }}
        >
          {cfg.conclusion}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
