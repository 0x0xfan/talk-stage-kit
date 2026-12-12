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
  eyebrow: 'WINDOW ALERT · 红利窗口期监测',
  title: '每一波信息差窗口，都在按天快速收窄',
  barLabel: '当前赛道红利剩余空间',
  startPct: 86,
  endPct: 24,
  earlyTitle: '窗口早期入局',
  earlyMetric: '64%',
  earlyNote: '同行少 · 客单稳 · 自然流量好拿',
  lateTitle: '红海晚期跟风',
  lateMetric: '12%',
  lateNote: '全员打价格战 · 辛苦一天赚吆喝',
  bottomCallout: '趁多数人还没搭起自动化，先把标准品链路跑通',
  background: '#090D16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.74,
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
  alert_warn: {"dur":0.26,"f0":620,"f1":520,"wave":"triangle","toneVol":0.44,"toneDecay":12,"f2":310,"f2Vol":0.22,"f2Delay":0,"f2Decay":14,"pulseHz":11,"gain":0.74},
  receipt_feed: {"dur":0.075,"f0":950,"f1":320,"wave":"triangle","toneVol":0.24,"toneDecay":46,"noiseF0":3200,"noiseF1":1800,"noiseQ":1.6,"noiseVol":0.45,"noiseDecay":38,"gain":0.68},
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'alert_warn', frame: 8, vol: 0.66 }, // 窗口期黑黄警报横幅亮起
  { name: 'receipt_feed', frame: 22, vol: 0.42, rate: 0.95 }, // 机械翻页倒计时跳字 #1
  { name: 'receipt_feed', frame: 36, vol: 0.42 }, // 机械翻页倒计时跳字 #2
  { name: 'receipt_feed', frame: 50, vol: 0.42, rate: 1.06 }, // 机械翻页倒计时跳字 #3
  { name: 'stamp_thud', frame: 70, vol: 0.72 }, // 红利窗口收缩对比结论定格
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
}> = ({ volume = 0.74, overrides }) => {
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

export default function CountdownDeadlineBanner(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const cardPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  // Window shrinks from startPct -> endPct across f20..70
  const shrinkP = interpolate(frame, [20, 70], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const curPct = Math.round(cfg.startPct - (cfg.startPct - cfg.endPct) * shrinkP);
  const isCritical = curPct <= 40;

  const cmpPop = spring({
    frame: Math.max(0, frame - 36),
    fps,
    config: { damping: 15, stiffness: 170 },
  });

  const footPop = spring({
    frame: Math.max(0, frame - 70),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const barColor = isCritical ? '#F97316' : '#10B981';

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
            'radial-gradient(ellipse 80% 70% at 50% 45%, #261B16 0%, #090D16 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Main Window Alert Container */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            top: 106,
            width: 1600,
            height: 868,
            borderRadius: 30,
            background: '#0F172A',
            border: '2px solid rgba(245, 158, 11, 0.5)',
            boxShadow: '0 30px 76px rgba(0, 0, 0, 0.6)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: cardPop,
            transform: `scale(${0.9 + 0.1 * cardPop})`,
          }}
        >
          {/* Top hazard stripe accent */}
          <div
            style={{
              height: 16,
              backgroundImage:
                'repeating-linear-gradient(-45deg, #F59E0B 0px, #F59E0B 24px, #111827 24px, #111827 48px)',
            }}
          />

          <div
            style={{
              padding: '40px 64px 48px',
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <span
                style={{
                  padding: '6px 20px',
                  borderRadius: 999,
                  background: 'rgba(245, 158, 11, 0.18)',
                  border: '1px solid rgba(245, 158, 11, 0.5)',
                  color: '#FBBF24',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 21,
                  fontWeight: 900,
                  letterSpacing: '0.06em',
                }}
              >
                {cfg.eyebrow}
              </span>
              <div
                style={{
                  fontSize: 56,
                  fontWeight: 900,
                  color: '#F8FAFC',
                  marginTop: 18,
                  letterSpacing: '-0.02em',
                }}
              >
                {cfg.title}
              </div>
            </div>

            {/* Shrinking Window Bar */}
            <div
              style={{
                padding: '30px 36px',
                borderRadius: 22,
                background: 'rgba(30, 41, 59, 0.68)',
                border: '1.5px solid rgba(148, 163, 184, 0.2)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  marginBottom: 18,
                }}
              >
                <span style={{ fontSize: 27, fontWeight: 800, color: '#E2E8F0' }}>
                  {cfg.barLabel}
                </span>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 52,
                    fontWeight: 900,
                    color: barColor,
                  }}
                >
                  剩余 {curPct}%
                </span>
              </div>

              <div
                style={{
                  height: 36,
                  borderRadius: 18,
                  background: 'rgba(15, 23, 42, 0.9)',
                  overflow: 'hidden',
                  border: '1px solid rgba(148,163,184,0.2)',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${curPct}%`,
                    borderRadius: 18,
                    background: isCritical
                      ? 'linear-gradient(90deg, #DC2626 0%, #F97316 100%)'
                      : 'linear-gradient(90deg, #059669 0%, #34D399 100%)',
                    boxShadow: `0 0 22px ${barColor}66`,
                  }}
                />
              </div>
            </div>

            {/* Early vs Late comparison */}
            <div
              style={{
                display: 'flex',
                gap: 32,
                opacity: cmpPop,
                transform: `translateY(${(1 - cmpPop) * 18}px)`,
              }}
            >
              <div
                style={{
                  flex: 1,
                  padding: '28px 34px',
                  borderRadius: 22,
                  background: 'rgba(16, 185, 129, 0.14)',
                  border: '2px solid rgba(52, 211, 153, 0.55)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: 30, fontWeight: 900, color: '#6EE7B7' }}>
                    {cfg.earlyTitle}
                  </div>
                  <div style={{ fontSize: 21, fontWeight: 700, color: '#CBD5E1', marginTop: 8 }}>
                    {cfg.earlyNote}
                  </div>
                </div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 72,
                    fontWeight: 900,
                    color: '#34D399',
                  }}
                >
                  {cfg.earlyMetric}
                </div>
              </div>

              <div
                style={{
                  flex: 1,
                  padding: '28px 34px',
                  borderRadius: 22,
                  background: 'rgba(239, 68, 68, 0.12)',
                  border: '1.5px solid rgba(248, 113, 113, 0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: 30, fontWeight: 900, color: '#FCA5A5' }}>
                    {cfg.lateTitle}
                  </div>
                  <div style={{ fontSize: 21, fontWeight: 700, color: '#94A3B8', marginTop: 8 }}>
                    {cfg.lateNote}
                  </div>
                </div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 72,
                    fontWeight: 900,
                    color: '#F87171',
                  }}
                >
                  {cfg.lateMetric}
                </div>
              </div>
            </div>

            {/* Bottom action callout */}
            <div
              style={{
                height: 78,
                borderRadius: 18,
                background: '#F59E0B',
                color: '#090D16',
                fontSize: 30,
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 12px 32px rgba(245, 158, 11, 0.35)',
                opacity: footPop,
                transform: `scale(${0.9 + 0.1 * footPop})`,
              }}
            >
              ⚡ {cfg.bottomCallout}
            </div>
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
