import React, { useMemo } from 'react';
import {
  Easing,
  interpolate,
  useCurrentFrame,
  Audio,
  Sequence,
  useVideoConfig,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 135,
};

export const CONFIG = {
  enterFrames: 8,
  exitFrames: 6,
  overlapFrames: 3,
  acts: [
    {
      id: 'act-1',
      direction: 'left' as const,
      from: 0,
      duration: 46,
      disableEnter: true,
      bg: '#EEF2F7',
      ink: '#18181B',
      accent: '#DC2626',
      tag: 'ACT 01 · 传统切镜痛点',
      headline: '硬切停顿半秒 · 完播立掉 18%',
      metric: '0.5s 死帧空白',
      sub: '旧画面静止归零再淡入，观众注意力瞬间断流',
    },
    {
      id: 'act-2',
      direction: 'left' as const,
      from: 43,
      duration: 47,
      disableEnter: false,
      bg: '#141720',
      ink: '#F8FAFC',
      accent: '#F59E0B',
      tag: 'ACT 02 · 横向甩镜加速推入',
      headline: '8 帧高速甩入 · 惯性顺势咬合',
      metric: '135px → 0px',
      sub: '前幕退场末尾 6 帧起势，后幕重叠 3 帧丝滑接棒',
    },
    {
      id: 'act-3',
      direction: 'zoom' as const,
      from: 87,
      duration: 48,
      disableEnter: false,
      bg: '#ECFDF5',
      ink: '#064E3B',
      accent: '#15803D',
      tag: 'ACT 03 · 尾帧微缩出接下一幕',
      headline: '纵深微推落定 · 节奏全程不断流',
      metric: '0 死帧停顿',
      sub: '适用于高密度拆解片与前 13 秒连续三连击',
    },
  ],

  muted: false as boolean,
  sfxVolume: 0.76 as number,
  sfxOverrides: {} as Record<string, string>,
} as const;

type WhipDirection = 'left' | 'right' | 'up' | 'zoom';

const WhipTransitionWrap: React.FC<{
  localFrame: number;
  actDuration: number;
  direction: WhipDirection;
  disableEnter?: boolean;
  children: React.ReactNode;
}> = ({ localFrame, actDuration, direction, disableEnter = false, children }) => {
  const enterP = disableEnter
    ? 1
    : interpolate(localFrame, [0, CONFIG.enterFrames], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      });

  const exitStart = Math.max(12, actDuration - CONFIG.exitFrames);
  const exitP =
    actDuration > 24
      ? interpolate(localFrame, [exitStart, actDuration], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.in(Easing.cubic),
        })
      : 0;

  let tx = 0;
  let ty = 0;
  let scale = 1;
  if (enterP < 1) {
    const inv = 1 - enterP;
    if (direction === 'left') tx = inv * 110;
    else if (direction === 'right') tx = -inv * 110;
    else if (direction === 'up') ty = inv * 80;
    else scale = 1 - inv * 0.08;
  }
  if (exitP > 0) {
    if (direction === 'right') tx += exitP * 26;
    else tx -= exitP * 26;
    scale *= 1 + exitP * 0.018;
  }

  const opacity = disableEnter ? 1 : 0.35 + 0.65 * enterP;
  const streakOpacity = !disableEnter && enterP < 0.92 ? (1 - enterP) * 0.65 : 0;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity,
        transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`,
      }}
    >
      {children}
      {streakOpacity > 0.02 && direction !== 'zoom' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            opacity: streakOpacity,
            background:
              'repeating-linear-gradient(90deg, rgba(255,255,255,0) 0px, rgba(255,255,255,0) 48px, rgba(255,255,255,0.12) 64px, rgba(255,255,255,0) 80px)',
          }}
        />
      )}
    </div>
  );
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
  curtain_whoosh: {"dur":0.26,"f0":140,"f1":72,"wave":"sine","toneVol":0.3,"toneDecay":12,"noiseF0":260,"noiseF1":1550,"noiseQ":1.1,"noiseVol":0.56,"noiseDecay":11,"gain":0.74},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'curtain_whoosh', frame: 4, vol: 0.7 }, // 高速横向甩镜推入第 1 幕
  { name: 'curtain_whoosh', frame: 44, vol: 0.68, rate: 1.08 }, // 中段无停顿甩镜横切第 2 幕
  { name: 'curtain_whoosh', frame: 88, vol: 0.64, rate: 0.94 }, // 尾段甩镜衔接切出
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

export default function WhipPanTransition(props?: Partial<typeof CONFIG>) {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        overflow: 'hidden',
        backgroundColor: '#0F172A',
        fontFamily: '"HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
      }}
    >
      {CONFIG.acts.map((act, idx) => {
        const local = frame - act.from;
        if (local < 0 || local > act.duration) return null;

        const isLast = idx === CONFIG.acts.length - 1;
        const effectiveDuration = isLast ? act.duration + 999 : act.duration;

        return (
          <WhipTransitionWrap
            key={act.id}
            localFrame={local}
            actDuration={effectiveDuration}
            direction={act.direction}
            disableEnter={act.disableEnter}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: act.bg,
                color: act.ink,
                padding: '64px 72px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 800,
                    letterSpacing: 1.6,
                    color: act.accent,
                    padding: '6px 14px',
                    borderRadius: 999,
                    border: `1.5px solid ${act.accent}`,
                  }}
                >
                  {act.tag}
                </span>
                <span
                  style={{
                    fontSize: 14,
                    fontWeight: 800,
                    opacity: 0.72,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  DIRECTION: {act.direction.toUpperCase()}
                </span>
              </div>

              <div>
                <div
                  style={{
                    fontSize: 64,
                    fontWeight: 900,
                    color: act.accent,
                    lineHeight: 1.05,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {act.metric}
                </div>
                <div style={{ fontSize: 36, fontWeight: 900, marginTop: 14, lineHeight: 1.25 }}>
                  {act.headline}
                </div>
                <div style={{ fontSize: 19, fontWeight: 600, opacity: 0.75, marginTop: 12 }}>
                  {act.sub}
                </div>
              </div>

              {/* 底部三幕连续咬合轨道示意 */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {CONFIG.acts.map((bar, bi) => {
                  const active = bi === idx;
                  return (
                    <div
                      key={bar.id}
                      style={{
                        flex: active ? 2 : 1,
                        height: 8,
                        borderRadius: 999,
                        backgroundColor: active ? act.accent : 'rgba(128, 128, 128, 0.28)',
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </WhipTransitionWrap>
        );
      })}
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
