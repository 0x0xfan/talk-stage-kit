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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '把这 1 个王牌品做透，抵得上十个杂货铺',
  badge: 'FLAGSHIP ENGINE · 王牌模型',
  cardTitle: '高频刚需 · 全自动履约标品',
  cardSub: '一次对接好源头 API，后面每一单都在睡后自动完成',
  metric: '64.8%',
  metricLabel: '实测平均净利率',
  chips: ['0 囤货风险', '1.8s 秒发', '52% 复购'],
  leftNote: '不需要人工客服天天盯消息',
  rightNote: '老客每月自动回来续费复购',
  background: '#05070D',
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
  scan_laser: {"dur":0.28,"f0":540,"f1":1280,"wave":"sine","toneVol":0.28,"toneDecay":8,"noiseF0":520,"noiseF1":2600,"noiseQ":3.2,"noiseVol":0.42,"noiseDecay":9,"gain":0.66},
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'scan_laser', frame: 28, vol: 0.48 }, // 镜面斜向高光掠过 3D 主卡表面
  { name: 'toast_notify', frame: 46, vol: 0.62 }, // 浮动角标与核心数据立体亮出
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

export default function Tilt3dHeroCard(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const enter = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 15, stiffness: 135, mass: 0.95 },
  });

  // Gentle 3D breathing sway after landing
  const rotY = interpolate(enter, [0, 1], [-24, 0]) + Math.sin(frame * 0.055) * 6;
  const rotX = interpolate(enter, [0, 1], [18, 0]) + Math.cos(frame * 0.045) * 4;

  // Specular sheen sweep across card surface
  const sheenX = interpolate(frame, [28, 92], [-420, 1400], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const floatPop = spring({
    frame: Math.max(0, frame - 24),
    fps,
    config: { damping: 14, stiffness: 170 },
  });

  const sidePop = spring({
    frame: Math.max(0, frame - 46),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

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
            'radial-gradient(ellipse 75% 65% at 50% 48%, #18233D 0%, #05070D 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Ambient spotlight glow behind card */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '54%',
            width: 1120,
            height: 620,
            marginLeft: -560,
            marginTop: -310,
            background:
              'radial-gradient(ellipse, rgba(59,130,246,0.22) 0%, rgba(168,85,247,0.08) 45%, transparent 72%)',
            opacity: enter,
            pointerEvents: 'none',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 120,
            right: 120,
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

        {/* 3D perspective stage */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 230,
            width: 1080,
            height: 650,
            marginLeft: -540,
            perspective: 1800,
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              borderRadius: 34,
              background:
                'linear-gradient(145deg, rgba(30,41,59,0.92) 0%, rgba(11,17,32,0.98) 70%)',
              border: '2px solid rgba(147, 197, 253, 0.38)',
              boxShadow:
                '0 42px 96px rgba(0,0,0,0.72), inset 0 1px 0 rgba(255,255,255,0.22)',
              padding: '56px 64px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              position: 'relative',
              transformStyle: 'preserve-3d',
              transform: `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale(${0.86 + 0.14 * enter})`,
              opacity: enter,
            }}
          >
            {/* Clipped glossy sheen layer */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: 34,
                overflow: 'hidden',
                pointerEvents: 'none',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: -120,
                  left: sheenX,
                  width: 240,
                  height: 920,
                  background:
                    'linear-gradient(90deg, transparent, rgba(255,255,255,0.14), transparent)',
                  transform: 'rotate(22deg)',
                }}
              />
            </div>

            {/* Top badge + chips */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                transform: `translateZ(${44 * floatPop}px)`,
              }}
            >
              <span
                style={{
                  padding: '8px 22px',
                  borderRadius: 999,
                  background: 'rgba(59, 130, 246, 0.22)',
                  border: '1px solid rgba(147, 197, 253, 0.5)',
                  color: '#93C5FD',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 21,
                  fontWeight: 900,
                }}
              >
                {cfg.badge}
              </span>

              <div style={{ display: 'flex', gap: 12 }}>
                {cfg.chips.map((ch, ci) => (
                  <span
                    key={`ch-${ci}`}
                    style={{
                      padding: '8px 18px',
                      borderRadius: 12,
                      background: 'rgba(15, 23, 42, 0.8)',
                      border: '1px solid rgba(148, 163, 184, 0.25)',
                      color: '#E2E8F0',
                      fontSize: 21,
                      fontWeight: 800,
                    }}
                  >
                    {ch}
                  </span>
                ))}
              </div>
            </div>

            {/* Middle title + floating giant metric */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 40,
                transform: `translateZ(${68 * floatPop}px)`,
              }}
            >
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    fontSize: 54,
                    fontWeight: 900,
                    color: '#FFFFFF',
                    lineHeight: 1.18,
                  }}
                >
                  {cfg.cardTitle}
                </div>
                <div
                  style={{
                    fontSize: 27,
                    fontWeight: 600,
                    color: '#94A3B8',
                    marginTop: 18,
                    lineHeight: 1.5,
                  }}
                >
                  {cfg.cardSub}
                </div>
              </div>

              <div
                style={{
                  padding: '32px 42px',
                  borderRadius: 26,
                  background:
                    'linear-gradient(145deg, rgba(16,185,129,0.22) 0%, rgba(15,23,42,0.92) 85%)',
                  border: '2px solid rgba(52, 211, 153, 0.55)',
                  boxShadow: '0 24px 48px rgba(0,0,0,0.55)',
                  textAlign: 'center',
                  flexShrink: 0,
                }}
              >
                <div style={{ fontSize: 21, fontWeight: 800, color: '#6EE7B7' }}>
                  {cfg.metricLabel}
                </div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 88,
                    fontWeight: 900,
                    color: '#34D399',
                    lineHeight: 1.05,
                    marginTop: 8,
                  }}
                >
                  {cfg.metric}
                </div>
              </div>
            </div>

            {/* Bottom status bar */}
            <div
              style={{
                borderTop: '1px solid rgba(148,163,184,0.18)',
                paddingTop: 24,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: 22,
                fontWeight: 700,
                color: '#CBD5E1',
                transform: `translateZ(${32 * floatPop}px)`,
              }}
            >
              <span>✓ 支持多渠道同步分发</span>
              <span style={{ color: '#FBBF24' }}>★ 建议优先单点打穿</span>
            </div>
          </div>
        </div>

        {/* Left & right side callout pills */}
        <div
          style={{
            position: 'absolute',
            left: 84,
            top: 490,
            width: 300,
            padding: '20px 24px',
            borderRadius: 18,
            background: 'rgba(15, 23, 42, 0.9)',
            border: '1.5px solid rgba(96, 165, 250, 0.45)',
            color: '#E2E8F0',
            fontSize: 23,
            fontWeight: 800,
            lineHeight: 1.4,
            boxShadow: '0 14px 36px rgba(0,0,0,0.45)',
            opacity: sidePop,
            transform: `translateX(${(1 - sidePop) * -28}px)`,
          }}
        >
          ← {cfg.leftNote}
        </div>

        <div
          style={{
            position: 'absolute',
            right: 84,
            top: 560,
            width: 300,
            padding: '20px 24px',
            borderRadius: 18,
            background: 'rgba(15, 23, 42, 0.9)',
            border: '1.5px solid rgba(52, 211, 153, 0.45)',
            color: '#E2E8F0',
            fontSize: 23,
            fontWeight: 800,
            lineHeight: 1.4,
            boxShadow: '0 14px 36px rgba(0,0,0,0.45)',
            opacity: sidePop,
            transform: `translateX(${(1 - sidePop) * 28}px)`,
          }}
        >
          {cfg.rightNote} →
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
