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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  tapeLabel: 'A 面归档 · 回到第一天看真相',
  startCounter: 486,
  verdictBadge: '回溯终点 · 关键拐点',
  verdictText: '真正拉爆后期利润的动作，早在第 14 天就埋下了伏笔',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.72,
  sfxOverrides: {} as Record<string, string>,
};

function SpoolWheel({ rot }: { rot: number }) {
  return (
    <div
      style={{
        width: 148,
        height: 148,
        borderRadius: '50%',
        background: '#1E293B',
        border: '10px solid #E2E8F0',
        position: 'relative',
        transform: `rotate(${rot}deg)`,
        boxShadow: 'inset 0 6px 14px rgba(0,0,0,0.6)',
      }}
    >
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <div
          key={deg}
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: 18,
            height: 30,
            marginLeft: -9,
            marginTop: -64,
            background: '#F8FAFC',
            borderRadius: 4,
            transformOrigin: '9px 64px',
            transform: `rotate(${deg}deg)`,
          }}
        />
      ))}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 44,
          height: 44,
          marginLeft: -22,
          marginTop: -22,
          borderRadius: '50%',
          background: '#0F172A',
          border: '4px solid #94A3B8',
        }}
      />
    </div>
  );
}


// === TALK-STAGE-KIT SFX ENGINE ===
type _SfxSpec = {
  dur: number; f0: number; f1: number; wave: string; toneVol: number; toneDecay: number;
  f2?: number; f2End?: number; f2Vol?: number; f2Delay?: number; f2Decay?: number;
  f3?: number; f3Vol?: number; f3Delay?: number; f3Decay?: number;
  noiseF0?: number; noiseF1?: number; noiseQ?: number; noiseVol?: number; noiseDecay?: number;
  pulseHz?: number; gain?: number;
};

const CARD_SFX_PRESETS: Record<string, _SfxSpec> = {
  tape_rewind: {"dur":0.3,"f0":920,"f1":340,"wave":"sawtooth","toneVol":0.22,"toneDecay":7,"noiseF0":2200,"noiseF1":950,"noiseQ":1.5,"noiseVol":0.38,"noiseDecay":9,"gain":0.68},
  reel_stop: {"dur":0.095,"f0":320,"f1":92,"wave":"triangle","toneVol":0.56,"toneDecay":30,"f2":1480,"f2End":740,"f2Vol":0.26,"f2Decay":48,"noiseF0":1900,"noiseF1":700,"noiseQ":1.4,"noiseVol":0.28,"noiseDecay":52,"gain":0.8},
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'tape_rewind', frame: 16, vol: 0.7 }, // 复古磁带双齿卷轴高速逆向倒带
  { name: 'reel_stop', frame: 78, vol: 0.72 }, // 机械计数器归零卡锁停止
  { name: 'toast_notify', frame: 84, vol: 0.58 }, // 弹出当年关键抉择标牌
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
}> = ({ volume = 0.72, overrides }) => {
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

export default function VinylCassetteRewind(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const casP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const rewP = interpolate(frame, [16, 78], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const verdictP = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const rotDeg = -rewP * 1140;
  const counterVal = Math.round(cfg.startCounter * (1 - rewP));
  const counterStr = String(counterVal).padStart(4, '0');
  const isRewinding = frame >= 16 && frame <= 78;

  return (
    <AbsoluteFill style={{ background: '#141117', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 42%, #292130 0%, #110E14 100%)',
          fontFamily: cfg.fontFamily,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 44,
        }}
      >
        {/* Top Rewind Status + Mechanical Counter */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 36,
            opacity: casP,
          }}
        >
          <div
            style={{
              padding: '12px 26px',
              borderRadius: 12,
              background: isRewinding ? 'rgba(239, 68, 68, 0.2)' : 'rgba(34, 197, 94, 0.18)',
              border: isRewinding ? '2px solid #EF4444' : '2px solid #22C55E',
              color: isRewinding ? '#FCA5A5' : '#86EFAC',
              fontFamily: cfg.monoFontFamily,
              fontSize: 28,
              fontWeight: 900,
              letterSpacing: '0.06em',
            }}
          >
            {isRewinding ? '◀◀ 正在倒带溯源 REW' : '■ 已回到初始节点 STOP'}
          </div>

          <div
            style={{
              padding: '12px 30px',
              borderRadius: 12,
              background: '#09090B',
              border: '3px solid #3F3F46',
              color: '#FACC15',
              fontFamily: cfg.monoFontFamily,
              fontSize: 40,
              fontWeight: 900,
              letterSpacing: '0.18em',
            }}
          >
            {counterStr}
          </div>
        </div>

        {/* Cassette Shell */}
        <div
          style={{
            width: 1120,
            height: 540,
            background: 'linear-gradient(160deg, #27272A 0%, #18181B 100%)',
            borderRadius: 34,
            border: '5px solid #52525B',
            boxShadow: '0 34px 80px rgba(0, 0, 0, 0.65)',
            padding: '44px 66px',
            boxSizing: 'border-box',
            position: 'relative',
            opacity: casP,
            transform: `scale(${0.9 + casP * 0.1})`,
          }}
        >
          {/* Paper Sticker */}
          <div
            style={{
              width: '100%',
              height: 340,
              background: '#FAF5E8',
              borderRadius: 20,
              border: '3px solid #E2D9C4',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Orange-Red Header Stripe */}
            <div
              style={{
                height: 92,
                background: 'linear-gradient(90deg, #EA580C 0%, #DC2626 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 40px',
              }}
            >
              <span style={{ fontSize: 34, fontWeight: 900, color: '#FFFFFF' }}>
                {cfg.tapeLabel}
              </span>
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 24,
                  fontWeight: 900,
                  color: '#FEF3C7',
                }}
              >
                SIDE A · 90 MIN
              </span>
            </div>

            {/* Spool Window */}
            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-around',
                padding: '0 90px',
                background: '#F3ECE0',
              }}
            >
              <SpoolWheel rot={rotDeg} />

              <div
                style={{
                  width: 300,
                  height: 82,
                  background: '#18181B',
                  borderRadius: 14,
                  border: '4px solid #D4D4D8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0 22px',
                  boxSizing: 'border-box',
                }}
              >
                <div
                  style={{
                    width: interpolate(rewP, [0, 1], [34, 140]),
                    height: 54,
                    background: '#3F3F46',
                    borderRadius: 8,
                  }}
                />
                <div
                  style={{
                    width: interpolate(rewP, [0, 1], [140, 34]),
                    height: 54,
                    background: '#3F3F46',
                    borderRadius: 8,
                  }}
                />
              </div>

              <SpoolWheel rot={rotDeg} />
            </div>
          </div>

          {/* Bottom Trapezoid Capstan Bar */}
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: '50%',
              marginLeft: -310,
              width: 620,
              height: 68,
              background: '#09090B',
              borderRadius: '20px 20px 0 0',
              borderTop: '4px solid #3F3F46',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-around',
              padding: '0 60px',
              boxSizing: 'border-box',
            }}
          >
            {[0, 1, 2, 3].map((h) => (
              <div
                key={h}
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  background: '#27272A',
                  border: '3px solid #52525B',
                }}
              />
            ))}
          </div>
        </div>

        {/* Verdict bar appearing after rewind completes */}
        <div
          style={{
            padding: '22px 46px',
            borderRadius: 18,
            background: 'rgba(254, 243, 199, 0.12)',
            border: '2px solid #F59E0B',
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            opacity: verdictP,
            transform: `translateY(${(1 - verdictP) * 24}px)`,
          }}
        >
          <span
            style={{
              padding: '6px 18px',
              borderRadius: 8,
              background: '#F59E0B',
              color: '#111827',
              fontSize: 22,
              fontWeight: 900,
            }}
          >
            {cfg.verdictBadge}
          </span>
          <span style={{ fontSize: 34, fontWeight: 900, color: '#FEFCE8' }}>
            {cfg.verdictText}
          </span>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
