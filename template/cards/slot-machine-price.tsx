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

const DIGIT_STRIP = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
];

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export const CONFIG = {
  title: '把隐形通道费全剥掉，真实结算底价惊人',
  value: '0.58',
  prefix: '¥',
  suffix: '元 / 天',
  subtitle: '对照前台 ¥38.00/月，单日真实拿货成本不到六毛钱',
  startFrame: 6,
  baseStopFrame: 32,
  staggerFrames: 8,
  accentColor: '#D9481E',
  background: '#0F172A',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.78,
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
  reel_stop: {"dur":0.095,"f0":320,"f1":92,"wave":"triangle","toneVol":0.56,"toneDecay":30,"f2":1480,"f2End":740,"f2Vol":0.26,"f2Decay":48,"noiseF0":1900,"noiseF1":700,"noiseQ":1.4,"noiseVol":0.28,"noiseDecay":52,"gain":0.8},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'num_tick', frame: 10, vol: 0.36, rate: 0.94 }, // 数字滚筒高速飞转 #1
  { name: 'num_tick', frame: 14, vol: 0.36, rate: 0.98 }, // 数字滚筒高速飞转 #2
  { name: 'num_tick', frame: 18, vol: 0.36, rate: 1.02 }, // 数字滚筒高速飞转 #3
  { name: 'num_tick', frame: 22, vol: 0.36, rate: 1.06 }, // 数字滚筒高速飞转 #4
  { name: 'num_tick', frame: 26, vol: 0.36, rate: 1.1 }, // 数字滚筒高速飞转 #5
  { name: 'reel_stop', frame: 32, vol: 0.72, rate: 0.95 }, // 第 1 位数字滚轮急停锁死
  { name: 'reel_stop', frame: 40, vol: 0.76, rate: 1.02 }, // 第 2 位数字滚轮急停锁死
  { name: 'reel_stop', frame: 48, vol: 0.8, rate: 1.08 }, // 第 3 位数字滚轮急停锁死
  { name: 'coin_cash', frame: 56, vol: 0.78 }, // 底价全部锁定亮出结论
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
}> = ({ volume = 0.78, overrides }) => {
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

export default function SlotMachinePrice(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const chars = String(cfg.value).split('');
  const digitIndices = chars
    .map((c, idx) => (/\d/.test(c) ? idx : -1))
    .filter((idx) => idx >= 0);

  const lastStopFrame =
    cfg.baseStopFrame + Math.max(0, digitIndices.length - 1) * cfg.staggerFrames;

  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const slamImpact = spring({
    frame: Math.max(0, frame - (lastStopFrame + 4)),
    fps,
    config: { damping: 11, stiffness: 260 },
  });

  const subtitleProgress = spring({
    frame: Math.max(0, frame - (lastStopFrame + 10)),
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  const digitCount = Math.max(1, chars.length);
  const cellHeight = digitCount > 6 ? 180 : 216;
  const cellWidth = digitCount > 6 ? 116 : 148;
  const fontSize = digitCount > 6 ? 128 : 156;

  const housingScale =
    frame >= lastStopFrame + 4
      ? 1 + Math.sin(clamp01(slamImpact) * Math.PI) * 0.035
      : 0.94 + enterProgress * 0.06;

  let digitRank = 0;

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
          background: cfg.background,
          overflow: 'hidden',
          fontFamily: cfg.fontFamily,
        }}
      >
        {cfg.title ? (
          <div
            style={{
              position: 'absolute',
              top: 96,
              left: 120,
              right: 120,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 56,
              fontWeight: 900,
              color: '#F8FAFC',
              letterSpacing: '0.02em',
              opacity: enterProgress,
              transform: `translateY(${(1 - enterProgress) * 18}px)`,
            }}
          >
            {cfg.title}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: cfg.title ? 40 : 0,
            paddingBottom: 70,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              padding: '38px 54px',
              borderRadius: 34,
              background: '#182234',
              border: `3px solid ${
                frame >= lastStopFrame ? cfg.accentColor : 'rgba(248, 250, 252, 0.14)'
              }`,
              boxShadow:
                frame >= lastStopFrame
                  ? `0 32px 84px rgba(0, 0, 0, 0.55), 0 0 60px ${cfg.accentColor}38`
                  : '0 28px 72px rgba(0, 0, 0, 0.45)',
              transform: `scale(${housingScale})`,
              opacity: enterProgress,
            }}
          >
            {cfg.prefix ? (
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: Math.round(fontSize * 0.68),
                  fontWeight: 900,
                  color: '#FACC15',
                  marginRight: 6,
                  lineHeight: 1,
                }}
              >
                {cfg.prefix}
              </div>
            ) : null}

            {chars.map((char, idx) => {
              const isDigit = /\d/.test(char);
              if (!isDigit) {
                return (
                  <div
                    key={`sep-${idx}`}
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: Math.round(fontSize * 0.85),
                      fontWeight: 900,
                      color: '#F8FAFC',
                      lineHeight: 1,
                      padding: '0 4px',
                      alignSelf: 'flex-end',
                      marginBottom: 24,
                    }}
                  >
                    {char}
                  </div>
                );
              }

              const rank = digitRank;
              digitRank += 1;
              const targetDigit = Number(char);
              const stopFrame = cfg.baseStopFrame + rank * cfg.staggerFrames;
              const targetRow = 20 + targetDigit;

              const spinProgress = interpolate(
                frame,
                [cfg.startFrame, stopFrame],
                [0, 1],
                {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                  easing: Easing.out(Easing.cubic),
                },
              );

              const bounceSpring = spring({
                frame: Math.max(0, frame - stopFrame),
                fps,
                config: { damping: 10, stiffness: 320 },
              });

              const overshootOffset =
                frame >= stopFrame
                  ? (1 - bounceSpring) *
                    18 *
                    Math.sin(clamp01((frame - stopFrame) / 8) * Math.PI)
                  : 0;

              const translateY = -(spinProgress * targetRow * cellHeight) + overshootOffset;
              const isLocked = frame >= stopFrame;
              const lockFlash = isLocked
                ? interpolate(frame, [stopFrame, stopFrame + 10], [0.55, 0], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  })
                : 0;

              return (
                <div
                  key={`reel-${idx}`}
                  style={{
                    width: cellWidth,
                    height: cellHeight,
                    borderRadius: 20,
                    background: '#0B1220',
                    border: isLocked
                      ? `2.5px solid ${cfg.accentColor}`
                      : '2px solid rgba(255, 255, 255, 0.12)',
                    position: 'relative',
                    overflow: 'hidden',
                    boxShadow:
                      'inset 0 14px 24px rgba(0,0,0,0.65), inset 0 -14px 24px rgba(0,0,0,0.65)',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 0,
                      transform: `translateY(${translateY}px)`,
                    }}
                  >
                    {DIGIT_STRIP.map((d, dIdx) => (
                      <div
                        key={`d-${dIdx}`}
                        style={{
                          height: cellHeight,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontFamily: cfg.monoFontFamily,
                          fontSize,
                          fontWeight: 900,
                          fontVariantNumeric: 'tabular-nums',
                          color: isLocked ? '#FACC15' : '#F8FAFC',
                        }}
                      >
                        {d}
                      </div>
                    ))}
                  </div>

                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(180deg, rgba(11,18,32,0.78) 0%, rgba(11,18,32,0) 24%, rgba(11,18,32,0) 76%, rgba(11,18,32,0.78) 100%)',
                      pointerEvents: 'none',
                    }}
                  />

                  {lockFlash > 0.01 ? (
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background: cfg.accentColor,
                        opacity: lockFlash * 0.35,
                        pointerEvents: 'none',
                      }}
                    />
                  ) : null}
                </div>
              );
            })}

            {cfg.suffix ? (
              <div
                style={{
                  fontFamily: cfg.fontFamily,
                  fontSize: Math.round(fontSize * 0.44),
                  fontWeight: 800,
                  color: '#F8FAFC',
                  marginLeft: 6,
                  alignSelf: 'flex-end',
                  marginBottom: 22,
                }}
              >
                {cfg.suffix}
              </div>
            ) : null}
          </div>

          {cfg.subtitle ? (
            <div
              style={{
                marginTop: 44,
                fontFamily: cfg.fontFamily,
                fontSize: 38,
                fontWeight: 700,
                color: '#F8FAFC',
                opacity: subtitleProgress,
                transform: `translateY(${(1 - subtitleProgress) * 20}px)`,
                letterSpacing: '0.02em',
              }}
            >
              {cfg.subtitle}
            </div>
          ) : null}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
