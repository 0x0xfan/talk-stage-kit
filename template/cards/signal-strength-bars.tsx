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

export type SignalRow = {
  label: string;
  bars: 1 | 2 | 3 | 4 | 5;
  text: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_LEFT: SignalRow[] = [
  { label: '货源通道稳定性', bars: 1, text: '1 格 · 随时断货' },
  { label: '老客自然复购率', bars: 1, text: '1 格 · 买完即走' },
  { label: '售后纠纷发生率', bars: 2, text: '2 格 · 扯皮极多' },
  { label: '抗平台压价壁垒', bars: 1, text: '1 格 · 一卷就死' },
];

const DEFAULT_RIGHT: SignalRow[] = [
  { label: '货源通道稳定性', bars: 5, text: '5 格 · 官方直连' },
  { label: '老客自然复购率', bars: 5, text: '5 格 · 52% 复购' },
  { label: '履约自动化程度', bars: 5, text: '5 格 · 秒级回调' },
  { label: '长期复利抗卷力', bars: 4, text: '4 格 · 稳态领先' },
];

export const CONFIG = {
  title: '四维信号体检仪：哪一种才经得起长期跑？',
  leftHeader: '短命跟风杂货品',
  leftVerdict: '⚠ 信号极弱 · 随时断流',
  leftItems: DEFAULT_LEFT,
  rightHeader: '高频标准自动权益',
  rightVerdict: '✓ 满格绿灯 · 稳态跑通',
  rightItems: DEFAULT_RIGHT,
  background: '#080C17',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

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
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  alert_warn: {"dur":0.26,"f0":620,"f1":520,"wave":"triangle","toneVol":0.44,"toneDecay":12,"f2":310,"f2Vol":0.22,"f2Delay":0,"f2Decay":14,"pulseHz":11,"gain":0.74},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 18, vol: 0.38, rate: 0.94 }, // 信号格逐格点亮检测 #1
  { name: 'num_tick', frame: 28, vol: 0.38 }, // 信号格逐格点亮检测 #2
  { name: 'num_tick', frame: 38, vol: 0.38, rate: 1.06 }, // 信号格逐格点亮检测 #3
  { name: 'alert_warn', frame: 48, vol: 0.56 }, // 左侧脆断红 2 格低信号警告
  { name: 'check_ok', frame: 64, vol: 0.64 }, // 右侧满格 5 格青绿信号胜出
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

export default function SignalStrengthBars(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const panelPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const verdictPop = spring({
    frame: Math.max(0, frame - 64),
    fps,
    config: { damping: 13, stiffness: 185 },
  });

  const renderPanel = (isRight: boolean) => {
    const items = isRight ? cfg.rightItems : cfg.leftItems;
    const accent = isRight ? '#10B981' : '#EF4444';

    return (
      <div
        style={{
          width: 810,
          height: 730,
          borderRadius: 28,
          background: isRight
            ? 'linear-gradient(155deg, rgba(16,185,129,0.16) 0%, #0F172A 78%)'
            : '#0F172A',
          border: isRight
            ? '2.5px solid #10B981'
            : '1.5px solid rgba(239, 68, 68, 0.45)',
          boxShadow: isRight
            ? '0 24px 64px rgba(16,185,129,0.2)'
            : '0 22px 54px rgba(0,0,0,0.45)',
          padding: '40px 44px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          opacity: panelPop * (isRight ? 1 : 1 - verdictPop * 0.16),
          transform: `translateY(${(1 - panelPop) * 20}px)`,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC' }}>
            {isRight ? cfg.rightHeader : cfg.leftHeader}
          </span>
          <span
            style={{
              padding: '6px 18px',
              borderRadius: 999,
              background: `${accent}22`,
              color: isRight ? '#34D399' : '#FCA5A5',
              fontFamily: cfg.monoFontFamily,
              fontSize: 20,
              fontWeight: 900,
            }}
          >
            {isRight ? '19 / 20' : '5 / 20'}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
          {items.map((row, ri) => (
            <div
              key={`sr-${isRight}-${ri}`}
              style={{
                borderRadius: 18,
                background: 'rgba(30, 41, 59, 0.65)',
                border: '1px solid rgba(148,163,184,0.14)',
                padding: '20px 26px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ fontSize: 26, fontWeight: 900, color: '#F1F5F9' }}>
                  {row.label}
                </div>
                <div
                  style={{
                    fontSize: 20,
                    fontWeight: 700,
                    color: isRight ? '#6EE7B7' : '#FCA5A5',
                    marginTop: 4,
                  }}
                >
                  {row.text}
                </div>
              </div>

              {/* 5 ascending signal bars */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: 8,
                  height: 54,
                }}
              >
                {[1, 2, 3, 4, 5].map((barNum) => {
                  const barDelay = 16 + ri * 8 + barNum * 4 + (isRight ? 6 : 0);
                  const lit = frame >= barDelay && barNum <= row.bars;
                  const barH = 14 + barNum * 8;
                  return (
                    <div
                      key={`b-${barNum}`}
                      style={{
                        width: 14,
                        height: barH,
                        borderRadius: 4,
                        background: lit
                          ? isRight
                            ? '#10B981'
                            : '#EF4444'
                          : 'rgba(148, 163, 184, 0.16)',
                        boxShadow: lit ? `0 0 10px ${accent}66` : 'none',
                      }}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            padding: '16px 24px',
            borderRadius: 16,
            background: isRight ? '#059669' : 'rgba(239, 68, 68, 0.16)',
            color: isRight ? '#FFFFFF' : '#FCA5A5',
            fontSize: 25,
            fontWeight: 900,
            textAlign: 'center',
            opacity: verdictPop,
            transform: `scale(${0.88 + 0.12 * verdictPop})`,
          }}
        >
          {isRight ? cfg.rightVerdict : cfg.leftVerdict}
        </div>
      </div>
    );
  };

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
            'radial-gradient(ellipse 85% 75% at 50% 45%, #15213A 0%, #080C17 78%)',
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
            textAlign: 'center',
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

        <div
          style={{
            position: 'absolute',
            left: 120,
            right: 120,
            top: 204,
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          {renderPanel(false)}
          {renderPanel(true)}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
