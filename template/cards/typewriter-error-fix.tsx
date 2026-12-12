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

export const CONFIG = {
  eyebrow: '先纠偏一个最常见的误区',
  prefix: '决定长期能不能赚到钱的，从来不是',
  wrongWord: '一味压低售价',
  rightWord: '自动化复购闭环',
  subNote: '靠低价只能换来一锤子买卖，靠复利结构才越做越轻松',
  wrongColor: '#DC2626',
  rightColor: '#15803D',
  background: '#FAF9F4',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,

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
  key_mech: {"dur":0.048,"f0":620,"f1":190,"wave":"triangle","toneVol":0.34,"toneDecay":58,"noiseF0":2800,"noiseF1":1400,"noiseQ":1.5,"noiseVol":0.48,"noiseDecay":72,"gain":0.72},
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
  type_backspace: {"dur":0.042,"f0":460,"f1":150,"wave":"sine","toneVol":0.32,"toneDecay":65,"noiseF0":1800,"noiseF1":900,"noiseQ":1.8,"noiseVol":0.34,"noiseDecay":80,"gain":0.65},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'key_mech', frame: 8, vol: 0.36, rate: 0.95 }, // 误区词逐字键入 #1
  { name: 'key_mech', frame: 12, vol: 0.36, rate: 1.01 }, // 误区词逐字键入 #2
  { name: 'key_mech', frame: 16, vol: 0.36, rate: 0.98 }, // 误区词逐字键入 #3
  { name: 'key_mech', frame: 20, vol: 0.36, rate: 1.04 }, // 误区词逐字键入 #4
  { name: 'key_mech', frame: 24, vol: 0.36, rate: 0.96 }, // 误区词逐字键入 #5
  { name: 'key_mech', frame: 28, vol: 0.36, rate: 1.02 }, // 误区词逐字键入 #6
  { name: 'pen_scribble', frame: 34, vol: 0.56 }, // 红色斜线划掉误区词
  { name: 'type_backspace', frame: 46, vol: 0.42, rate: 1.02 }, // 退格键连续删改清空 #1
  { name: 'type_backspace', frame: 50, vol: 0.42, rate: 0.98 }, // 退格键连续删改清空 #2
  { name: 'type_backspace', frame: 54, vol: 0.42, rate: 0.94 }, // 退格键连续删改清空 #3
  { name: 'key_mech', frame: 60, vol: 0.4, rate: 0.98 }, // 正解结论高速重新键入 #1
  { name: 'key_mech', frame: 64, vol: 0.4, rate: 1.04 }, // 正解结论高速重新键入 #2
  { name: 'key_mech', frame: 68, vol: 0.4, rate: 1.01 }, // 正解结论高速重新键入 #3
  { name: 'key_mech', frame: 72, vol: 0.4, rate: 1.07 }, // 正解结论高速重新键入 #4
  { name: 'key_mech', frame: 76, vol: 0.4, rate: 0.99 }, // 正解结论高速重新键入 #5
  { name: 'key_mech', frame: 80, vol: 0.4, rate: 1.06 }, // 正解结论高速重新键入 #6
  { name: 'check_ok', frame: 83, vol: 0.66 }, // 正解金句打字落定亮起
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

export default function TypewriterErrorFix(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const enterPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const wrongChars = Array.from(cfg.wrongWord);
  const rightChars = Array.from(cfg.rightWord);

  // Timeline:
  // 8..30: type wrongWord
  // 34..42: red strike across wrongWord
  // 46..58: backspace delete wrongWord
  // 60..84: type rightWord
  let displayWord = '';
  let isWrongPhase = true;
  let strikeP = 0;

  if (frame < 46) {
    const cnt = Math.floor(
      interpolate(frame, [8, 30], [0, wrongChars.length], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }),
    );
    displayWord = wrongChars.slice(0, cnt).join('');
    strikeP = interpolate(frame, [34, 42], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else if (frame < 58) {
    const rem = Math.ceil(
      interpolate(frame, [46, 57], [wrongChars.length, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }),
    );
    displayWord = wrongChars.slice(0, rem).join('');
  } else {
    isWrongPhase = false;
    const cnt = Math.floor(
      interpolate(frame, [60, 82], [0, rightChars.length], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }),
    );
    displayWord = rightChars.slice(0, cnt).join('');
  }

  const caretOn = frame >= 8 && frame < 94 && frame % 12 < 7;
  const donePop = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 14, stiffness: 180 },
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
          background: 'radial-gradient(ellipse 86% 76% at 50% 42%, #FAF9F4 0%, #EAE4D7 88%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 180px 60px',
          boxSizing: 'border-box',
          gap: 36,
        }}
      >
        <div
          style={{
            padding: '8px 24px',
            borderRadius: 999,
            background: '#18181B',
            color: '#FACC15',
            fontSize: 28,
            fontWeight: 900,
            opacity: enterPop,
          }}
        >
          {cfg.eyebrow}
        </div>

        <div
          style={{
            fontSize: 56,
            fontWeight: 900,
            color: '#3F3F46',
            textAlign: 'center',
            opacity: enterPop,
          }}
        >
          {cfg.prefix}
        </div>

        {/* Inline Typing & Correction Stage */}
        <div
          style={{
            minWidth: 820,
            height: 176,
            padding: '0 56px',
            borderRadius: 28,
            background: isWrongPhase ? '#FFFFFF' : '#18181B',
            border: isWrongPhase
              ? `3.5px solid ${cfg.wrongColor}`
              : `4px solid ${cfg.rightColor}`,
            boxShadow: isWrongPhase
              ? '0 16px 40px rgba(220, 38, 38, 0.14)'
              : '0 26px 64px rgba(21, 128, 61, 0.28)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            opacity: enterPop,
            transform: `scale(${!isWrongPhase ? 1 + 0.03 * donePop : 1})`,
          }}
        >
          <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
            <span
              style={{
                fontSize: 84,
                fontWeight: 900,
                color: isWrongPhase ? cfg.wrongColor : '#FACC15',
                letterSpacing: '0.02em',
                whiteSpace: 'nowrap',
              }}
            >
              {displayWord}
            </span>
            {caretOn && (
              <span
                style={{
                  display: 'inline-block',
                  width: 8,
                  height: 78,
                  background: isWrongPhase ? cfg.wrongColor : '#34D399',
                  marginLeft: 8,
                }}
              />
            )}

            {/* Strikethrough Bar */}
            {strikeP > 0 && (
              <div
                style={{
                  position: 'absolute',
                  left: -12,
                  right: -12,
                  top: '50%',
                  height: 10,
                  marginTop: -5,
                  borderRadius: 6,
                  background: cfg.wrongColor,
                  transformOrigin: 'left center',
                  transform: `scaleX(${strikeP}) rotate(-2deg)`,
                }}
              />
            )}
          </div>
        </div>

        <div
          style={{
            fontSize: 34,
            fontWeight: 800,
            color: '#18181B',
            textAlign: 'center',
            opacity: donePop,
            transform: `translateY(${(1 - donePop) * 14}px)`,
          }}
        >
          {cfg.subNote}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
