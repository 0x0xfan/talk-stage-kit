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

export type TickerFact = {
  tag: string;
  text: string;
  metric: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_FACTS: TickerFact[] = [
  { tag: '实测 01', text: '单笔订单从付款到自动回执', metric: '1.8 秒' },
  { tag: '实测 02', text: '跳过二级代理后的真实进货价', metric: '降 73%' },
  { tag: '实测 03', text: '30 天自然复购老客贡献占比', metric: '52.0%' },
  { tag: '实测 04', text: '人工客服日均介入处理耗时', metric: '< 10 分' },
  { tag: '实测 05', text: '单月实收综合净利润率稳态', metric: '64.8%' },
];

export const CONFIG = {
  eyebrow: 'FACT CHECK TICKER',
  title: '五组实盘核验数据，一条比一条实在',
  subtitle: '不是拍脑袋画饼，每一条都是后台跑出来的真实数字。',
  facts: DEFAULT_FACTS,
  background: '#080C17',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.62,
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
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 14, vol: 0.44, rate: 0.94 }, // 第 1 条实证事实进框定停放大
  { name: 'num_tick', frame: 34, vol: 0.44, rate: 0.98 }, // 第 2 条实证事实进框定停放大
  { name: 'num_tick', frame: 54, vol: 0.44, rate: 1.02 }, // 第 3 条实证事实进框定停放大
  { name: 'num_tick', frame: 74, vol: 0.44, rate: 1.06 }, // 第 4 条实证事实进框定停放大
  { name: 'num_tick', frame: 94, vol: 0.44, rate: 1.1 }, // 第 5 条实证事实进框定停放大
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
}> = ({ volume = 0.62, overrides }) => {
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

export default function VerticalTickerFacts(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const facts = (cfg.facts.length >= 4 ? cfg.facts : DEFAULT_FACTS).slice(0, 5);

  const leftPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  // Scroll focus from index 0 -> 4 over frames 14..94
  const focusIdx = interpolate(frame, [14, 94], [0, facts.length - 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const itemH = 190;
  const itemGap = 24;
  const stepH = itemH + itemGap;
  const viewportCenterY = 440;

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
            'radial-gradient(ellipse 80% 75% at 65% 50%, #15213B 0%, #080C17 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Left editorial anchor */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 260,
            width: 560,
            opacity: leftPop,
            transform: `translateY(${(1 - leftPop) * 18}px)`,
          }}
        >
          <span
            style={{
              display: 'inline-block',
              padding: '7px 20px',
              borderRadius: 999,
              background: 'rgba(250, 204, 21, 0.16)',
              border: '1px solid rgba(250, 204, 21, 0.45)',
              color: '#FACC15',
              fontFamily: cfg.monoFontFamily,
              fontSize: 20,
              fontWeight: 900,
              letterSpacing: '0.06em',
            }}
          >
            {cfg.eyebrow}
          </span>
          <div
            style={{
              fontSize: 60,
              fontWeight: 900,
              color: '#F8FAFC',
              lineHeight: 1.2,
              marginTop: 24,
            }}
          >
            {cfg.title}
          </div>
          <div
            style={{
              fontSize: 27,
              fontWeight: 600,
              color: '#94A3B8',
              lineHeight: 1.55,
              marginTop: 26,
            }}
          >
            {cfg.subtitle}
          </div>
          <div
            style={{
              marginTop: 48,
              fontFamily: cfg.monoFontFamily,
              fontSize: 24,
              fontWeight: 800,
              color: '#34D399',
            }}
          >
            ✓ 已核验 {Math.min(facts.length, Math.round(focusIdx) + 1)} / {facts.length} 项
          </div>
        </div>

        {/* Right scrolling ticker viewport */}
        <div
          style={{
            position: 'absolute',
            left: 740,
            top: 100,
            width: 1070,
            height: 880,
            overflow: 'hidden',
            opacity: leftPop,
          }}
        >
          {/* Center highlight focus frame */}
          <div
            style={{
              position: 'absolute',
              left: 16,
              right: 16,
              top: viewportCenterY - itemH / 2 - 8,
              height: itemH + 16,
              borderRadius: 26,
              border: '3px solid #FACC15',
              background: 'rgba(250, 204, 21, 0.06)',
              boxShadow: '0 0 40px rgba(250, 204, 21, 0.14)',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          />

          {/* Scrolling items */}
          {facts.map((fact, idx) => {
            const delta = idx - focusIdx;
            const cy = viewportCenterY + delta * stepH;
            const dist = Math.abs(delta);
            const isFocus = dist < 0.45;
            const sc = Math.max(0.88, 1.02 - dist * 0.08);
            const op = Math.max(0.14, 1 - dist * 0.42);

            return (
              <div
                key={`vt-${idx}`}
                style={{
                  position: 'absolute',
                  left: 36,
                  right: 36,
                  top: cy - itemH / 2,
                  height: itemH,
                  borderRadius: 22,
                  background: isFocus ? '#0F172A' : 'rgba(15, 23, 42, 0.72)',
                  border: isFocus
                    ? '1.5px solid rgba(250, 204, 21, 0.4)'
                    : '1px solid rgba(148, 163, 184, 0.16)',
                  padding: '0 40px',
                  boxSizing: 'border-box',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  opacity: op,
                  transform: `scale(${sc.toFixed(4)})`,
                  zIndex: isFocus ? 5 : 2,
                }}
              >
                <div>
                  <span
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: 19,
                      fontWeight: 900,
                      color: isFocus ? '#FACC15' : '#64748B',
                    }}
                  >
                    {fact.tag}
                  </span>
                  <div
                    style={{
                      fontSize: isFocus ? 34 : 29,
                      fontWeight: 900,
                      color: isFocus ? '#F8FAFC' : '#94A3B8',
                      marginTop: 8,
                    }}
                  >
                    {fact.text}
                  </div>
                </div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: isFocus ? 54 : 42,
                    fontWeight: 900,
                    color: isFocus ? '#34D399' : '#64748B',
                    flexShrink: 0,
                  }}
                >
                  {fact.metric}
                </div>
              </div>
            );
          })}

          {/* Top & Bottom edge fade masks */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              height: 150,
              background: 'linear-gradient(180deg, #080C17 0%, transparent 100%)',
              pointerEvents: 'none',
              zIndex: 10,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 150,
              background: 'linear-gradient(0deg, #080C17 0%, transparent 100%)',
              pointerEvents: 'none',
              zIndex: 10,
            }}
          />
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
