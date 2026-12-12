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
  durationInFrames: 126,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  rewLabel: '◀◀ 倒带回溯 · REWIND',
  playLabel: '▶ 定格起点 · 揭秘时刻',
  hookTitle: '半年净赚 35 万的转折点\n竟始于最初那次彻底重来',
  hookSub: '所有后来者居上的逆袭，都藏在第一天的那三个反常识动作里',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.8,
  sfxOverrides: {} as Record<string, string>,
};

function formatTC(pctRemaining: number): string {
  const totalSec = Math.round(pctRemaining * 13518); // ~03:45:18
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const f = Math.round((pctRemaining * 999) % 30);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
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
  heavy_press: {"dur":0.28,"f0":120,"f1":36,"wave":"sine","toneVol":0.78,"toneDecay":12,"noiseF0":620,"noiseF1":140,"noiseQ":0.85,"noiseVol":0.44,"noiseDecay":18,"gain":0.9},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'tape_rewind', frame: 6, vol: 0.74 }, // 35mm 胶片齿孔疾速倒带时间码归零
  { name: 'heavy_press', frame: 56, vol: 0.84 }, // 闪白急停炸出全片悬念钩子大标题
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
}> = ({ volume = 0.8, overrides }) => {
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

export default function FilmRewindHook(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const rewP = interpolate(frame, [8, 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const isStopped = frame >= 56;
  const sprocketShift = interpolate(frame, [0, 56], [0, 720], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const flashOp = interpolate(frame, [54, 58, 68], [0, 0.42, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const titleP = spring({
    frame: Math.max(0, frame - 60),
    fps,
    config: { damping: 16, stiffness: 175 },
  });

  const tcStr = isStopped ? '00:00:00:00' : formatTC(1 - rewP);

  return (
    <AbsoluteFill style={{ background: '#070709', overflow: 'hidden' }}>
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
          background: 'radial-gradient(circle at 50% 50%, #1F171A 0%, #060608 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Top & Bottom 35mm Film Sprocket Strips */}
        {[0, 960].map((yPos, si) => (
          <div
            key={si}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: yPos,
              height: 120,
              background: '#0C0C0E',
              borderTop: si === 1 ? '3px solid #27272A' : 'none',
              borderBottom: si === 0 ? '3px solid #27272A' : 'none',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                display: 'flex',
                gap: 44,
                transform: `translateX(${(sprocketShift % 94) - 94}px)`,
              }}
            >
              {Array.from({ length: 24 }).map((_, hi) => (
                <div
                  key={hi}
                  style={{
                    width: 50,
                    height: 36,
                    borderRadius: 7,
                    background: '#27272A',
                    border: '2px solid #3F3F46',
                    flexShrink: 0,
                  }}
                />
              ))}
            </div>
          </div>
        ))}

        {/* Viewfinder corner reticles */}
        <div style={{ position: 'absolute', left: 96, top: 170, width: 54, height: 54, borderTop: '4px solid #71717A', borderLeft: '4px solid #71717A' }} />
        <div style={{ position: 'absolute', right: 96, top: 170, width: 54, height: 54, borderTop: '4px solid #71717A', borderRight: '4px solid #71717A' }} />
        <div style={{ position: 'absolute', left: 96, bottom: 170, width: 54, height: 54, borderBottom: '4px solid #71717A', borderLeft: '4px solid #71717A' }} />
        <div style={{ position: 'absolute', right: 96, bottom: 170, width: 54, height: 54, borderBottom: '4px solid #71717A', borderRight: '4px solid #71717A' }} />

        {/* HUD Bar (Top) */}
        <div
          style={{
            position: 'absolute',
            left: 140,
            right: 140,
            top: 196,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div
            style={{
              padding: '12px 28px',
              borderRadius: 10,
              background: isStopped ? 'rgba(250, 204, 21, 0.16)' : 'rgba(220, 38, 38, 0.24)',
              border: `2px solid ${isStopped ? '#FACC15' : '#EF4444'}`,
              color: isStopped ? '#FEF08A' : '#FCA5A5',
              fontFamily: cfg.monoFontFamily,
              fontSize: 28,
              fontWeight: 900,
              letterSpacing: '0.08em',
            }}
          >
            {isStopped ? cfg.playLabel : cfg.rewLabel}
          </div>

          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 42,
              fontWeight: 900,
              color: isStopped ? '#FACC15' : '#F8FAFC',
              letterSpacing: '0.12em',
            }}
          >
            {tcStr}
          </div>
        </div>

        {/* During rewind: large streaking timecode silhouette */}
        {!isStopped && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: '50%',
              transform: 'translateY(-50%)',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 164,
                fontWeight: 900,
                color: '#EF4444',
                letterSpacing: '0.08em',
                opacity: 0.9,
              }}
            >
              {tcStr}
            </div>
            <div style={{ fontSize: 34, fontWeight: 800, color: '#A1A1AA', marginTop: 14 }}>
              正在回溯关键决策现场…
            </div>
          </div>
        )}

        {/* After Rewind Flash: Cinematic Story Hook Title */}
        {isStopped && (
          <div
            style={{
              position: 'absolute',
              left: 150,
              right: 150,
              top: '51%',
              transform: `translateY(-50%) scale(${0.92 + titleP * 0.08})`,
              opacity: titleP,
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontSize: 78,
                fontWeight: 900,
                color: '#FEFCE8',
                lineHeight: 1.24,
                whiteSpace: 'pre-line',
                letterSpacing: '-0.02em',
                marginBottom: 34,
                textShadow: '0 14px 40px rgba(0,0,0,0.65)',
              }}
            >
              {cfg.hookTitle}
            </div>
            <div
              style={{
                display: 'inline-block',
                padding: '16px 38px',
                borderRadius: 12,
                background: 'rgba(255, 255, 255, 0.08)',
                borderLeft: '6px solid #FACC15',
                fontSize: 32,
                fontWeight: 700,
                color: '#E4E4E7',
              }}
            >
              {cfg.hookSub}
            </div>
          </div>
        )}

        {/* Gentle white flash overlay */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: '#FFFFFF',
            opacity: flashOp,
            pointerEvents: 'none',
          }}
        />
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
