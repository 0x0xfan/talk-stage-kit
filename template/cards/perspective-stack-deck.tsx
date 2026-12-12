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

export type DeckCard = {
  step: string;
  title: string;
  metric: string;
  note: string;
  color: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_CARDS: DeckCard[] = [
  {
    step: 'STAGE 01',
    title: '锁定高频标品',
    metric: '选品降维',
    note: '只做用户每月自然复购的标准化数字刚需品',
    color: '#38BDF8',
  },
  {
    step: 'STAGE 02',
    title: '接入直采接口',
    metric: '成本砍半',
    note: '绕开二级代理加价，直接拿源头 API 结算底价',
    color: '#A78BFA',
  },
  {
    step: 'STAGE 03',
    title: '配置自动履约',
    metric: '1.8s 发码',
    note: '买家拍下秒级回调完成交付，彻底解放双手',
    color: '#34D399',
  },
  {
    step: 'STAGE 04',
    title: '复购矩阵放大',
    metric: '净利 4.2×',
    note: '单店跑通即一键复制到多平台多店放大收益',
    color: '#F59E0B',
  },
];

export const CONFIG = {
  title: '四层纵深进化，把小副业做成自动赚钱系统',
  subtitle: '每推开一层，利润率和省心程度就跃升一个台阶',
  cards: DEFAULT_CARDS,
  background: '#080C17',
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
  paper_rustle: {"dur":0.16,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1500,"noiseF1":3100,"noiseQ":0.9,"noiseVol":0.52,"noiseDecay":18,"gain":0.66},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 20, vol: 0.54, rate: 0.96 }, // 第 1 张纵深卡翻飞退场换位
  { name: 'paper_rustle', frame: 44, vol: 0.56, rate: 1.02 }, // 第 2 张纵深卡翻飞退场换位
  { name: 'paper_rustle', frame: 68, vol: 0.58, rate: 1.08 }, // 第 3 张纵深卡翻飞退场换位
  { name: 'check_ok', frame: 86, vol: 0.62 }, // 终卡向前推近定格聚焦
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

export default function PerspectiveStackDeck(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const cards = (cfg.cards.length >= 4 ? cfg.cards : DEFAULT_CARDS).slice(0, 4);

  const leftPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  // Continuous deck advance: 0 -> 3 across frames 20..88
  const p1 = interpolate(frame, [20, 38], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const p2 = interpolate(frame, [44, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const p3 = interpolate(frame, [68, 86], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const progressIdx = p1 + p2 + p3; // 0..3
  const activeStep = Math.min(3, Math.round(progressIdx));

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
            'radial-gradient(ellipse 80% 75% at 68% 50%, #17233C 0%, #080C17 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Left editorial anchor column */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 210,
            width: 590,
            opacity: leftPop,
            transform: `translateY(${(1 - leftPop) * 18}px)`,
          }}
        >
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 21,
              fontWeight: 900,
              color: cards[activeStep].color,
              letterSpacing: '0.06em',
            }}
          >
            3D DECK SEQUENCE · 0{activeStep + 1} / 04
          </div>
          <div
            style={{
              fontSize: 58,
              fontWeight: 900,
              color: '#F8FAFC',
              lineHeight: 1.2,
              marginTop: 18,
            }}
          >
            {cfg.title}
          </div>
          <div
            style={{
              fontSize: 27,
              fontWeight: 600,
              color: '#94A3B8',
              lineHeight: 1.5,
              marginTop: 24,
            }}
          >
            {cfg.subtitle}
          </div>

          {/* Step progress dots */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 44 }}>
            {cards.map((c, ci) => {
              const isAct = ci === activeStep;
              return (
                <div
                  key={`ind-${ci}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    opacity: isAct ? 1 : ci < activeStep ? 0.35 : 0.55,
                  }}
                >
                  <span
                    style={{
                      width: isAct ? 38 : 14,
                      height: 14,
                      borderRadius: 7,
                      background: isAct ? c.color : '#475569',
                    }}
                  />
                  <span
                    style={{
                      fontSize: 24,
                      fontWeight: isAct ? 900 : 700,
                      color: isAct ? '#F8FAFC' : '#94A3B8',
                    }}
                  >
                    {c.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 3D perspective card stack */}
        <div
          style={{
            position: 'absolute',
            left: 800,
            top: 190,
            width: 980,
            height: 700,
            perspective: 1800,
          }}
        >
          {cards.map((c, ci) => {
            const rel = ci - progressIdx; // < 0 means dismissed, 0 = front, >0 = behind
            const isDismissed = rel < -0.02;
            const flyOut = isDismissed ? Math.min(1, -rel) : 0;

            const tx = isDismissed
              ? flyOut * 220
              : rel * 92;
            const ty = isDismissed
              ? flyOut * -340
              : -rel * 38;
            const sc = isDismissed
              ? 1 + flyOut * 0.08
              : Math.max(0.68, 1 - rel * 0.09);
            const rotY = isDismissed ? flyOut * 14 : -rel * 5;
            const rotZ = isDismissed ? flyOut * 8 : 0;
            const op = isDismissed
              ? Math.max(0, 1 - flyOut * 1.45)
              : Math.max(0.25, 1 - rel * 0.24);
            const zIndex = isDismissed ? 30 - ci : 20 - ci;

            const isFront = Math.abs(rel) < 0.25;

            return (
              <div
                key={`dkc-${ci}`}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 90,
                  width: 820,
                  height: 540,
                  borderRadius: 30,
                  background: isFront
                    ? `linear-gradient(145deg, ${c.color}26 0%, #0F172A 72%)`
                    : '#0F172A',
                  border: isFront
                    ? `3px solid ${c.color}`
                    : '1.5px solid rgba(148,163,184,0.28)',
                  boxShadow: isFront
                    ? `0 32px 72px rgba(0,0,0,0.65), 0 0 36px ${c.color}30`
                    : '0 18px 40px rgba(0,0,0,0.45)',
                  padding: '48px 54px',
                  boxSizing: 'border-box',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  zIndex,
                  opacity: op * leftPop,
                  transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(4)}) rotateY(${rotY.toFixed(1)}deg) rotateZ(${rotZ.toFixed(1)}deg)`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 22,
                      fontWeight: 900,
                      padding: '6px 18px',
                      borderRadius: 999,
                      background: `${c.color}26`,
                      color: c.color,
                    }}
                  >
                    {c.step}
                  </span>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 42,
                      fontWeight: 900,
                      color: c.color,
                    }}
                  >
                    {c.metric}
                  </span>
                </div>

                <div>
                  <div style={{ fontSize: 54, fontWeight: 900, color: '#F8FAFC' }}>
                    {c.title}
                  </div>
                  <div
                    style={{
                      fontSize: 28,
                      fontWeight: 600,
                      color: '#CBD5E1',
                      marginTop: 18,
                      lineHeight: 1.5,
                    }}
                  >
                    {c.note}
                  </div>
                </div>

                <div
                  style={{
                    borderTop: '1px solid rgba(148,163,184,0.18)',
                    paddingTop: 20,
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 21,
                    fontWeight: 700,
                    color: '#94A3B8',
                  }}
                >
                  <span>核心能力节点</span>
                  <span style={{ color: c.color }}>第 {ci + 1} / 4 阶</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
