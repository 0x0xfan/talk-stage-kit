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
  durationInFrames: 132,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '锁定真正愿意长期复购的高价值人群画像',
  roleBadge: '典型付费画像 · A 类样本',
  roleName: '怕麻烦的效率刚需客',
  tags: ['每周高频使用', '讨厌反复比价', '看重稳定省心'],
  painPoints: [
    '自己到处找渠道太耗时间，试错两次直接放弃',
    '并不缺那十块八块差价，最怕售后断档找不到人',
    '一旦第一次履约体验丝滑，会顺手带走整年需求',
  ],
  meters: [
    { label: '对“省事确定性”支付意愿', pct: 92, color: '#10B981' },
    { label: '对“极限压低报价”挑剔度', pct: 24, color: '#64748B' },
  ],
  hookText: '转化核心：直接给「一步到位的省心交付」，而不是比谁更便宜',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.6,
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
  mouse_click: {"dur":0.038,"f0":1100,"f1":340,"wave":"triangle","toneVol":0.32,"toneDecay":74,"noiseF0":2500,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.44,"noiseDecay":86,"gain":0.68},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'mouse_click', frame: 24, vol: 0.44, rate: 0.96 }, // 用户第 1 大真实卡点展开
  { name: 'mouse_click', frame: 36, vol: 0.44 }, // 用户第 2 大真实卡点展开
  { name: 'mouse_click', frame: 48, vol: 0.44, rate: 1.05 }, // 用户第 3 大真实卡点展开
  { name: 'check_ok', frame: 82, vol: 0.58 }, // 破局抓手钩子总结亮出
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
}> = ({ volume = 0.6, overrides }) => {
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

export default function PersonaProfileCard(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const leftP = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 16, stiffness: 155 },
  });

  const hookP = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 16, stiffness: 165 },
  });

  return (
    <AbsoluteFill style={{ background: '#0F141D', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 32% 40%, #1C2638 0%, #0C1018 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 56,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 46,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left: Persona Card */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            top: 168,
            width: 560,
            height: 790,
            borderRadius: 28,
            background: 'linear-gradient(165deg, #1E293B 0%, #0F172A 100%)',
            border: '2px solid rgba(56, 189, 248, 0.35)',
            boxShadow: '0 28px 60px rgba(0, 0, 0, 0.48)',
            padding: '44px 40px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            opacity: leftP,
            transform: `translateX(${(1 - leftP) * -40}px)`,
          }}
        >
          <div
            style={{
              padding: '8px 20px',
              borderRadius: 999,
              background: 'rgba(56, 189, 248, 0.16)',
              border: '1.5px solid rgba(56, 189, 248, 0.48)',
              color: '#7DD3FC',
              fontSize: 22,
              fontWeight: 900,
              marginBottom: 34,
            }}
          >
            {cfg.roleBadge}
          </div>

          {/* Geometric stylized avatar */}
          <div
            style={{
              width: 220,
              height: 220,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #0EA5E9 0%, #6366F1 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 16px 40px rgba(14, 165, 233, 0.35)',
              marginBottom: 32,
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            <svg width="180" height="180" viewBox="0 0 180 180">
              <circle cx="90" cy="64" r="34" fill="#F8FAFC" />
              <path d="M 28 178 C 28 122, 50 106, 90 106 C 130 106, 152 122, 152 178 Z" fill="#E0F2FE" />
            </svg>
          </div>

          <div
            style={{
              fontSize: 38,
              fontWeight: 900,
              color: '#F8FAFC',
              marginBottom: 28,
              textAlign: 'center',
            }}
          >
            {cfg.roleName}
          </div>

          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {cfg.tags.map((tg, i) => (
              <div
                key={i}
                style={{
                  padding: '14px 22px',
                  borderRadius: 12,
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(148, 163, 184, 0.22)',
                  fontSize: 25,
                  fontWeight: 800,
                  color: '#E2E8F0',
                  textAlign: 'center',
                }}
              >
                # {tg}
              </div>
            ))}
          </div>
        </div>

        {/* Right: Pain Points + Sensitivity Meters + Hook */}
        <div
          style={{
            position: 'absolute',
            left: 726,
            top: 168,
            right: 120,
            height: 790,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          {/* 3 pain point rows */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {cfg.painPoints.map((pt, idx) => {
              const p = spring({
                frame: Math.max(0, frame - (24 + idx * 12)),
                fps,
                config: { damping: 17, stiffness: 165 },
              });
              return (
                <div
                  key={idx}
                  style={{
                    padding: '24px 30px',
                    borderRadius: 18,
                    background: 'rgba(30, 41, 59, 0.78)',
                    border: '1px solid rgba(148, 163, 184, 0.25)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 20,
                    opacity: p,
                    transform: `translateX(${(1 - p) * 32}px)`,
                  }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: 'rgba(249, 115, 22, 0.2)',
                      border: '2px solid #FB923C',
                      color: '#FB923C',
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 22,
                      fontWeight: 900,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    0{idx + 1}
                  </div>
                  <span style={{ fontSize: 28, fontWeight: 700, color: '#F1F5F9', lineHeight: 1.4 }}>
                    {pt}
                  </span>
                </div>
              );
            })}
          </div>

          {/* 2 Psychology Meters */}
          <div
            style={{
              padding: '28px 34px',
              borderRadius: 20,
              background: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              display: 'flex',
              flexDirection: 'column',
              gap: 22,
            }}
          >
            {cfg.meters.map((m, idx) => {
              const barP = interpolate(frame, [54 + idx * 10, 82 + idx * 10], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: Easing.out(Easing.cubic),
              });
              const curPct = Math.round(m.pct * barP);
              return (
                <div key={idx}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginBottom: 10,
                      fontSize: 24,
                      fontWeight: 800,
                      color: '#E2E8F0',
                    }}
                  >
                    <span>{m.label}</span>
                    <span style={{ fontFamily: cfg.monoFontFamily, color: m.color }}>
                      {curPct}%
                    </span>
                  </div>
                  <div
                    style={{
                      height: 18,
                      borderRadius: 999,
                      background: 'rgba(255,255,255,0.08)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${m.pct * barP}%`,
                        borderRadius: 999,
                        background: m.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Conversion Hook */}
          <div
            style={{
              padding: '22px 30px',
              borderRadius: 18,
              background: 'linear-gradient(90deg, rgba(16, 185, 129, 0.22) 0%, rgba(16, 185, 129, 0.08) 100%)',
              border: '2px solid #10B981',
              fontSize: 27,
              fontWeight: 900,
              color: '#ECFDF5',
              opacity: hookP,
              transform: `translateY(${(1 - hookP) * 18}px)`,
            }}
          >
            {cfg.hookText}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
