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
  beforeTag: 'BEFORE · 表面苦力玩法',
  beforeTitle: '盲目铺货打价格战，累死一天赚几十',
  beforeMetric: '毛利 11%',
  afterTag: 'AFTER · 自动化标准品',
  afterTitle: '卡住刚需高频词 + API 秒发，躺着稳收复购',
  afterMetric: '毛利 64%',
  afterNote: '单单自动回执 · 零囤货零客服扯皮',
  background: '#090D16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.68,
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
  receipt_feed: {"dur":0.075,"f0":950,"f1":320,"wave":"triangle","toneVol":0.24,"toneDecay":46,"noiseF0":3200,"noiseF1":1800,"noiseQ":1.6,"noiseVol":0.45,"noiseDecay":38,"gain":0.68},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'receipt_feed', frame: 24, vol: 0.42, rate: 0.94 }, // 百叶窗条带波浪翻转波次 #1
  { name: 'receipt_feed', frame: 30, vol: 0.42, rate: 0.99 }, // 百叶窗条带波浪翻转波次 #2
  { name: 'receipt_feed', frame: 36, vol: 0.42, rate: 1.04 }, // 百叶窗条带波浪翻转波次 #3
  { name: 'receipt_feed', frame: 42, vol: 0.42, rate: 1.09 }, // 百叶窗条带波浪翻转波次 #4
  { name: 'check_ok', frame: 72, vol: 0.62 }, // 新解法大舞台完全翻转到位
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
}> = ({ volume = 0.68, overrides }) => {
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

export default function LouverBlindsWipe(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const strips = 8;
  const stripW = 1920 / strips;

  const badgePop = spring({
    frame: Math.max(0, frame - 72),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  const renderBeforeScene = () => (
    <div
      style={{
        width: 1920,
        height: 1080,
        background: 'radial-gradient(ellipse 80% 70% at 50% 45%, #272226 0%, #111319 80%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 220px',
        boxSizing: 'border-box',
        fontFamily: cfg.fontFamily,
      }}
    >
      <span
        style={{
          padding: '8px 24px',
          borderRadius: 999,
          background: 'rgba(239,68,68,0.18)',
          border: '1.5px solid rgba(248,113,113,0.5)',
          color: '#FCA5A5',
          fontFamily: cfg.monoFontFamily,
          fontSize: 22,
          fontWeight: 900,
        }}
      >
        {cfg.beforeTag}
      </span>
      <div
        style={{
          fontSize: 64,
          fontWeight: 900,
          color: '#E2E8F0',
          textAlign: 'center',
          marginTop: 32,
          lineHeight: 1.24,
        }}
      >
        {cfg.beforeTitle}
      </div>
      <div
        style={{
          fontFamily: cfg.monoFontFamily,
          fontSize: 132,
          fontWeight: 900,
          color: '#F87171',
          marginTop: 40,
          lineHeight: 1,
        }}
      >
        {cfg.beforeMetric}
      </div>
    </div>
  );

  const renderAfterScene = () => (
    <div
      style={{
        width: 1920,
        height: 1080,
        background: 'radial-gradient(ellipse 80% 70% at 50% 45%, #0F2B28 0%, #07131A 80%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 200px',
        boxSizing: 'border-box',
        fontFamily: cfg.fontFamily,
      }}
    >
      <span
        style={{
          padding: '10px 28px',
          borderRadius: 999,
          background: 'rgba(16,185,129,0.2)',
          border: '2px solid #34D399',
          color: '#34D399',
          fontFamily: cfg.monoFontFamily,
          fontSize: 24,
          fontWeight: 900,
        }}
      >
        {cfg.afterTag}
      </span>
      <div
        style={{
          fontSize: 66,
          fontWeight: 900,
          color: '#F8FAFC',
          textAlign: 'center',
          marginTop: 34,
          lineHeight: 1.24,
        }}
      >
        {cfg.afterTitle}
      </div>
      <div
        style={{
          fontFamily: cfg.monoFontFamily,
          fontSize: 146,
          fontWeight: 900,
          color: '#34D399',
          marginTop: 36,
          lineHeight: 1,
          textShadow: '0 12px 44px rgba(16,185,129,0.35)',
        }}
      >
        {cfg.afterMetric}
      </div>
      <div
        style={{
          marginTop: 36,
          padding: '12px 32px',
          borderRadius: 999,
          background: '#10B981',
          color: '#062018',
          fontSize: 26,
          fontWeight: 900,
          opacity: frame >= 72 ? badgePop : 1,
          transform: `scale(${frame >= 72 ? 0.88 + 0.12 * badgePop : 1})`,
        }}
      >
        ✓ {cfg.afterNote}
      </div>
    </div>
  );

  // Once all strips complete flipping (>= 76), render seamless whole scene
  const allFlipped = frame >= 76;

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
          background: '#090D16',
          overflow: 'hidden',
        }}
      >
        {allFlipped ? (
          renderAfterScene()
        ) : (
          <div style={{ position: 'absolute', inset: 0, perspective: 2000 }}>
            {Array.from({ length: strips }).map((_, i) => {
              const st = 24 + i * 4;
              const flip = interpolate(frame, [st, st + 22], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: Easing.inOut(Easing.cubic),
              });
              const deg = flip * 180;
              const isBack = deg >= 90;
              // Keep text upright when flipped past 90deg
              const displayRot = isBack ? deg - 180 : deg;

              return (
                <div
                  key={`lb-${i}`}
                  style={{
                    position: 'absolute',
                    left: i * stripW,
                    top: 0,
                    width: stripW + 1,
                    height: 1080,
                    overflow: 'hidden',
                    transform: `rotateY(${displayRot.toFixed(2)}deg)`,
                    boxShadow:
                      flip > 0.05 && flip < 0.95
                        ? '0 0 24px rgba(0,0,0,0.65)'
                        : 'none',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      left: -i * stripW,
                      top: 0,
                      width: 1920,
                      height: 1080,
                    }}
                  >
                    {isBack ? renderAfterScene() : renderBeforeScene()}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
