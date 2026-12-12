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
  eyebrow: '互动投票站队 · POLL RESULT',
  question: '同样做轻资产副业，你会优先选哪一条路？',
  optionA: {
    badge: '选项 A',
    label: '打低价价格战，每天人工回复接单',
    pct: 18,
  },
  optionB: {
    badge: '选项 B',
    label: '锁定高频刚需品 + 全自动履约收复购',
    pct: 82,
  },
  totalVotes: 2840,
  footerHint: '评论区扣 1 或 2，看看大家选哪边',
  background: '#0B1120',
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
  mouse_click: {"dur":0.038,"f0":1100,"f1":340,"wave":"triangle","toneVol":0.32,"toneDecay":74,"noiseF0":2500,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.44,"noiseDecay":86,"gain":0.68},
  num_tick: {"dur":0.036,"f0":1320,"f1":880,"wave":"sine","toneVol":0.42,"toneDecay":72,"noiseF0":3400,"noiseF1":2200,"noiseQ":2,"noiseVol":0.18,"noiseDecay":95,"gain":0.62},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'mouse_click', frame: 22, vol: 0.64 }, // 光标点击投票选项触发进度条竞速
  { name: 'num_tick', frame: 42, vol: 0.36 }, // 投票百分比实时涨条跳数
  { name: 'check_ok', frame: 62, vol: 0.64 }, // 82% 胜出选项高亮锁定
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

export default function PollBarVote(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const cardPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  // Vote bars race from f22..64
  const fillProg = interpolate(frame, [22, 64], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const lockPhase = interpolate(frame, [62, 80], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const curA = Math.round(cfg.optionA.pct * fillProg);
  const curB = Math.round(cfg.optionB.pct * fillProg);
  const curVotes = Math.round(cfg.totalVotes * fillProg);

  const cursorX = interpolate(frame, [10, 22], [1360, 1180], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const cursorY = interpolate(frame, [10, 22], [780, 620], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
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
            'radial-gradient(ellipse 80% 75% at 50% 48%, #17233E 0%, #0B1120 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Center Interactive Poll Card */}
        <div
          style={{
            position: 'absolute',
            left: 260,
            top: 144,
            width: 1400,
            height: 792,
            borderRadius: 32,
            background: '#FFFFFF',
            border: '2px solid #E2E8F0',
            boxShadow: '0 32px 80px rgba(0, 0, 0, 0.45)',
            padding: '58px 66px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: cardPop,
            transform: `scale(${0.88 + 0.12 * cardPop})`,
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span
                style={{
                  padding: '8px 22px',
                  borderRadius: 999,
                  background: '#EFF6FF',
                  color: '#2563EB',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 21,
                  fontWeight: 900,
                }}
              >
                {cfg.eyebrow}
              </span>
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 24,
                  fontWeight: 800,
                  color: '#64748B',
                }}
              >
                已有 {curVotes.toLocaleString()} 人参与投票
              </span>
            </div>

            <div
              style={{
                fontSize: 52,
                fontWeight: 900,
                color: '#0F172A',
                marginTop: 26,
                letterSpacing: '-0.02em',
              }}
            >
              {cfg.question}
            </div>
          </div>

          {/* Two poll bars */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
            {[
              { opt: cfg.optionA, pct: curA, isWin: false },
              { opt: cfg.optionB, pct: curB, isWin: true },
            ].map((row, ri) => {
              const dim = row.isWin ? 1 : 1 - lockPhase * 0.35;
              const barColor = row.isWin ? '#10B981' : '#94A3B8';
              const bgFill = row.isWin
                ? 'rgba(16, 185, 129, 0.14)'
                : 'rgba(148, 163, 184, 0.16)';

              return (
                <div
                  key={`pb-${ri}`}
                  style={{
                    position: 'relative',
                    height: 152,
                    borderRadius: 22,
                    background: '#F8FAFC',
                    border: row.isWin
                      ? `3px solid rgba(16, 185, 129, ${0.35 + lockPhase * 0.65})`
                      : '2px solid #E2E8F0',
                    overflow: 'hidden',
                    opacity: dim,
                  }}
                >
                  {/* Progress bar fill */}
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: `${(row.opt.pct * fillProg).toFixed(1)}%`,
                      background: bgFill,
                      borderRight:
                        fillProg > 0.05 ? `4px solid ${barColor}` : 'none',
                    }}
                  />

                  <div
                    style={{
                      position: 'relative',
                      zIndex: 2,
                      height: '100%',
                      padding: '0 40px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
                      <span
                        style={{
                          padding: '8px 18px',
                          borderRadius: 12,
                          background: row.isWin ? '#059669' : '#E2E8F0',
                          color: row.isWin ? '#FFFFFF' : '#475569',
                          fontSize: 22,
                          fontWeight: 900,
                        }}
                      >
                        {row.opt.badge}
                      </span>
                      <span
                        style={{
                          fontSize: 32,
                          fontWeight: 900,
                          color: '#0F172A',
                        }}
                      >
                        {row.opt.label}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                      {row.isWin && lockPhase > 0.3 && (
                        <span
                          style={{
                            padding: '6px 18px',
                            borderRadius: 999,
                            background: '#059669',
                            color: '#FFFFFF',
                            fontSize: 21,
                            fontWeight: 900,
                            opacity: lockPhase,
                          }}
                        >
                          ✓ 压倒性共识
                        </span>
                      )}
                      <span
                        style={{
                          fontFamily: cfg.monoFontFamily,
                          fontSize: 56,
                          fontWeight: 900,
                          color: row.isWin ? '#059669' : '#64748B',
                        }}
                      >
                        {row.pct}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 24,
              fontWeight: 700,
              color: '#64748B',
            }}
          >
            <span>💬 {cfg.footerHint}</span>
            <span style={{ color: '#059669', fontWeight: 900 }}>
              82% 实战派选了全自动复购
            </span>
          </div>
        </div>

        {/* Click cursor animation */}
        {frame >= 10 && frame <= 34 && (
          <svg
            width={44}
            height={44}
            viewBox="0 0 24 24"
            style={{
              position: 'absolute',
              left: cursorX,
              top: cursorY,
              zIndex: 30,
              filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.4))',
              opacity: interpolate(frame, [24, 34], [1, 0], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            <path
              d="M4 2 L20 11 L13 13 L10 20 Z"
              fill="#FFFFFF"
              stroke="#0F172A"
              strokeWidth={1.8}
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
