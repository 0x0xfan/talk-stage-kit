import React, { useMemo } from 'react';
import {
  AbsoluteFill,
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

const DEFAULT_DIGIT_SCRAMBLE = ['8', '3', '9', '5', '2', '7', '4', '6', '1', '0'];
const DEFAULT_CJK_SCRAMBLE = ['价', '差', '成', '本', '利', '润', '爆', '单', '溢', '实'];

export const CONFIG = {
  title: '看懂这套模式之后，核心利润来源一句话定性',
  text: '复购毛利44%',
  scrambleChars: [] as string[],
  startFrame: 6,
  flipsPerCell: 4,
  staggerFrames: 4,
  accentColor: '#FACC15',
  background: '#111827',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.76,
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
  reel_stop: {"dur":0.095,"f0":320,"f1":92,"wave":"triangle","toneVol":0.56,"toneDecay":30,"f2":1480,"f2End":740,"f2Vol":0.26,"f2Decay":48,"noiseF0":1900,"noiseF1":700,"noiseQ":1.4,"noiseVol":0.28,"noiseDecay":52,"gain":0.8},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'receipt_feed', frame: 8, vol: 0.46, rate: 0.92 }, // 机械翻牌牌面错峰翻折 #1
  { name: 'receipt_feed', frame: 14, vol: 0.46, rate: 0.97 }, // 机械翻牌牌面错峰翻折 #2
  { name: 'receipt_feed', frame: 20, vol: 0.46, rate: 1.02 }, // 机械翻牌牌面错峰翻折 #3
  { name: 'receipt_feed', frame: 26, vol: 0.46, rate: 1.06 }, // 机械翻牌牌面错峰翻折 #4
  { name: 'receipt_feed', frame: 32, vol: 0.46, rate: 0.95 }, // 机械翻牌牌面错峰翻折 #5
  { name: 'receipt_feed', frame: 38, vol: 0.46, rate: 1.04 }, // 机械翻牌牌面错峰翻折 #6
  { name: 'reel_stop', frame: 44, vol: 0.78 }, // 所有字格齐刷刷拍停亮出结论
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

export default function SplitFlapBoard(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const chars = Array.from(cfg.text || '核心结论');
  const len = Math.max(1, chars.length);

  const tileW = len <= 5 ? 196 : len <= 8 ? 156 : Math.max(108, Math.floor(1440 / len));
  const tileH = Math.round(tileW * 1.28);
  const charFontSize = Math.round(tileW * 0.64);
  const framesPerFlip = 6;

  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const getScrambleChar = (target: string, stepIdx: number, cellIdx: number): string => {
    if (cfg.scrambleChars && cfg.scrambleChars.length > 0) {
      return cfg.scrambleChars[(stepIdx + cellIdx * 3) % cfg.scrambleChars.length];
    }
    if (/[\d¥$%.,+-]/.test(target)) {
      return DEFAULT_DIGIT_SCRAMBLE[(stepIdx + cellIdx * 3) % DEFAULT_DIGIT_SCRAMBLE.length];
    }
    return DEFAULT_CJK_SCRAMBLE[(stepIdx + cellIdx * 2) % DEFAULT_CJK_SCRAMBLE.length];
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
              fontSize: 54,
              fontWeight: 900,
              color: '#F8FAFC',
              letterSpacing: '0.03em',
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
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: cfg.title ? 50 : 0,
            paddingBottom: 60,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: len > 8 ? 10 : 16,
              padding: '36px 44px',
              borderRadius: 24,
              background: '#090D16',
              border: '2px solid rgba(255, 255, 255, 0.10)',
              boxShadow: '0 36px 90px rgba(0, 0, 0, 0.62)',
              transform: `scale(${0.94 + enterProgress * 0.06})`,
              opacity: enterProgress,
            }}
          >
            {chars.map((targetChar, cellIdx) => {
              if (targetChar === ' ') {
                return (
                  <div key={`space-${cellIdx}`} style={{ width: Math.round(tileW * 0.4) }} />
                );
              }

              const cellStart = cfg.startFrame + cellIdx * cfg.staggerFrames;
              const localFrame = Math.max(0, frame - cellStart);
              const totalCellFrames = cfg.flipsPerCell * framesPerFlip;
              const isSettled = localFrame >= totalCellFrames;

              const step = isSettled
                ? cfg.flipsPerCell
                : Math.floor(localFrame / framesPerFlip);
              const stepFrac = isSettled
                ? 1
                : (localFrame % framesPerFlip) / framesPerFlip;

              const prevChar =
                step === 0
                  ? getScrambleChar(targetChar, 0, cellIdx)
                  : step >= cfg.flipsPerCell
                    ? targetChar
                    : getScrambleChar(targetChar, step - 1, cellIdx);

              const nextChar =
                step >= cfg.flipsPerCell - 1
                  ? targetChar
                  : getScrambleChar(targetChar, step, cellIdx);

              const isNumeric = /[\d¥$%.,+-]/.test(targetChar);
              const cellFont = isNumeric ? cfg.monoFontFamily : cfg.fontFamily;
              const settledColor = isNumeric ? cfg.accentColor : '#F8FAFC';
              const activeColor = isSettled ? settledColor : '#F8FAFC';

              const topFlapAngle =
                stepFrac < 0.5 ? interpolate(stepFrac, [0, 0.5], [0, -90]) : -90;
              const bottomFlapAngle =
                stepFrac >= 0.5 ? interpolate(stepFrac, [0.5, 1], [90, 0]) : 90;
              const halfH = tileH / 2;

              return (
                <div
                  key={`flap-${cellIdx}`}
                  style={{
                    width: tileW,
                    height: tileH,
                    position: 'relative',
                    borderRadius: 14,
                    perspective: '700px',
                    boxShadow: '0 10px 24px rgba(0, 0, 0, 0.45)',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 0,
                      height: halfH,
                      overflow: 'hidden',
                      background: '#232A38',
                      borderTopLeftRadius: 14,
                      borderTopRightRadius: 14,
                      borderTop: '1px solid rgba(255, 255, 255, 0.14)',
                    }}
                  >
                    <div
                      style={{
                        width: tileW,
                        height: tileH,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: cellFont,
                        fontSize: charFontSize,
                        fontWeight: 900,
                        color: activeColor,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {isSettled ? targetChar : nextChar}
                    </div>
                  </div>

                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      bottom: 0,
                      height: halfH,
                      overflow: 'hidden',
                      background: '#1E2430',
                      borderBottomLeftRadius: 14,
                      borderBottomRightRadius: 14,
                      borderBottom: '1px solid rgba(0, 0, 0, 0.6)',
                    }}
                  >
                    <div
                      style={{
                        width: tileW,
                        height: tileH,
                        marginTop: -halfH,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: cellFont,
                        fontSize: charFontSize,
                        fontWeight: 900,
                        color: activeColor,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {isSettled ? targetChar : prevChar}
                    </div>
                  </div>

                  {!isSettled && stepFrac < 0.5 ? (
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        top: 0,
                        height: halfH,
                        overflow: 'hidden',
                        background: '#262E3E',
                        borderTopLeftRadius: 14,
                        borderTopRightRadius: 14,
                        transformOrigin: 'bottom center',
                        transform: `rotateX(${topFlapAngle}deg)`,
                        backfaceVisibility: 'hidden',
                        zIndex: 5,
                      }}
                    >
                      <div
                        style={{
                          width: tileW,
                          height: tileH,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontFamily: cellFont,
                          fontSize: charFontSize,
                          fontWeight: 900,
                          color: '#F8FAFC',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {prevChar}
                      </div>
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background: '#000',
                          opacity: (stepFrac / 0.5) * 0.45,
                        }}
                      />
                    </div>
                  ) : null}

                  {!isSettled && stepFrac >= 0.5 ? (
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        bottom: 0,
                        height: halfH,
                        overflow: 'hidden',
                        background: '#1E2430',
                        borderBottomLeftRadius: 14,
                        borderBottomRightRadius: 14,
                        transformOrigin: 'top center',
                        transform: `rotateX(${bottomFlapAngle}deg)`,
                        backfaceVisibility: 'hidden',
                        zIndex: 5,
                      }}
                    >
                      <div
                        style={{
                          width: tileW,
                          height: tileH,
                          marginTop: -halfH,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontFamily: cellFont,
                          fontSize: charFontSize,
                          fontWeight: 900,
                          color: activeColor,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {nextChar}
                      </div>
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background: '#FFF',
                          opacity: (1 - (stepFrac - 0.5) / 0.5) * 0.16,
                        }}
                      />
                    </div>
                  ) : null}

                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: '50%',
                      height: 3,
                      marginTop: -1.5,
                      background: '#06090F',
                      boxShadow: '0 1px 0 rgba(255,255,255,0.08)',
                      zIndex: 10,
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      left: 6,
                      top: '50%',
                      width: 6,
                      height: 16,
                      marginTop: -8,
                      borderRadius: 3,
                      background: '#334155',
                      zIndex: 11,
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      right: 6,
                      top: '50%',
                      width: 6,
                      height: 16,
                      marginTop: -8,
                      borderRadius: 3,
                      background: '#334155',
                      zIndex: 11,
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
