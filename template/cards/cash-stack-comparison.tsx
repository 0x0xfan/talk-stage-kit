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
  durationInFrames: 132,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '同样干满一年，两种打法留下的真金白银差多少？',
  leftLabel: '传统拼低价走量',
  leftAmount: '¥4.2 万',
  leftCount: 3,
  rightLabel: '高复购自动模型',
  rightAmount: '¥35.8 万',
  rightCount: 11,
  ratioTag: '净留存相差 8.5 倍',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.74,
  sfxOverrides: {} as Record<string, string>,
};

function BillBundle({
  yOffset,
  accent,
  bandColor,
  opacity,
  dropOffset,
}: {
  yOffset: number;
  accent: 'green' | 'amber';
  bandColor: string;
  opacity: number;
  dropOffset: number;
}) {
  const faceBg =
    accent === 'green'
      ? 'linear-gradient(135deg, #22C55E 0%, #15803D 100%)'
      : 'linear-gradient(135deg, #94A3B8 0%, #64748B 100%)';
  const sideBg = accent === 'green' ? '#14532D' : '#334155';

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        bottom: yOffset + dropOffset,
        width: 380,
        height: 46,
        opacity,
      }}
    >
      {/* Stack side thickness */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 22,
          background: sideBg,
          borderRadius: '0 0 12px 12px',
          border: '2px solid rgba(0,0,0,0.28)',
        }}
      />
      {/* Top bill face */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: 30,
          background: faceBg,
          borderRadius: 10,
          border: '2px solid rgba(255,255,255,0.28)',
          boxShadow: '0 4px 10px rgba(0,0,0,0.25)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: 82,
            height: 30,
            background: bandColor,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 16,
            fontWeight: 900,
            color: '#1E293B',
          }}
        >
          ¥¥¥
        </div>
      </div>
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
  paper_rustle: {"dur":0.16,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1500,"noiseF1":3100,"noiseQ":0.9,"noiseVol":0.52,"noiseDecay":18,"gain":0.66},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 16, vol: 0.44, rate: 0.92 }, // 实体钞票第 1 沓叠高落位
  { name: 'paper_rustle', frame: 26, vol: 0.44, rate: 0.96 }, // 实体钞票第 2 沓叠高落位
  { name: 'paper_rustle', frame: 36, vol: 0.44 }, // 实体钞票第 3 沓叠高落位
  { name: 'paper_rustle', frame: 46, vol: 0.44, rate: 1.04 }, // 实体钞票第 4 沓叠高落位
  { name: 'paper_rustle', frame: 56, vol: 0.44, rate: 1.08 }, // 实体钞票第 5 沓叠高落位
  { name: 'paper_rustle', frame: 66, vol: 0.44, rate: 1.12 }, // 实体钞票第 6 沓叠高落位
  { name: 'paper_rustle', frame: 76, vol: 0.44, rate: 1.15 }, // 实体钞票第 7 沓叠高落位
  { name: 'coin_cash', frame: 88, vol: 0.78 }, // 右侧十倍净利高塔冲顶砸出差值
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
}> = ({ volume = 0.74, overrides }) => {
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

export default function CashStackComparison(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const leftValP = interpolate(frame, [16, 46], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const rightValP = interpolate(frame, [34, 90], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const badgeP = spring({
    frame: Math.max(0, frame - 88),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  return (
    <AbsoluteFill style={{ background: '#11161C', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 30%, #1E293B 0%, #0B0F15 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 62,
            left: 120,
            right: 120,
            textAlign: 'center',
            fontSize: 48,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Desk floor line */}
        <div
          style={{
            position: 'absolute',
            left: 180,
            right: 180,
            bottom: 165,
            height: 4,
            background: 'rgba(148, 163, 184, 0.3)',
            borderRadius: 2,
          }}
        />

        {/* Left stack (3 bundles) */}
        <div style={{ position: 'absolute', left: 320, bottom: 168, width: 380, height: 640 }}>
          {Array.from({ length: cfg.leftCount }).map((_, idx) => {
            const p = spring({
              frame: Math.max(0, frame - (14 + idx * 7)),
              fps,
              config: { damping: 16, stiffness: 200 },
            });
            return (
              <BillBundle
                key={idx}
                yOffset={idx * 34}
                accent="amber"
                bandColor="#E2E8F0"
                opacity={p}
                dropOffset={(1 - p) * 90}
              />
            );
          })}

          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: cfg.leftCount * 34 + 34,
              textAlign: 'center',
              opacity: leftValP,
            }}
          >
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 58,
                fontWeight: 900,
                color: '#CBD5E1',
              }}
            >
              {cfg.leftAmount}
            </div>
          </div>

          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: -76,
              textAlign: 'center',
              fontSize: 32,
              fontWeight: 800,
              color: '#94A3B8',
            }}
          >
            {cfg.leftLabel}
          </div>
        </div>

        {/* Dashed reference line from left top */}
        <div
          style={{
            position: 'absolute',
            left: 320,
            right: 320,
            bottom: 168 + cfg.leftCount * 34 + 10,
            borderTop: '3px dashed rgba(148, 163, 184, 0.45)',
            opacity: leftValP,
          }}
        />

        {/* Right stack (11 bundles) */}
        <div style={{ position: 'absolute', right: 320, bottom: 168, width: 380, height: 640 }}>
          {Array.from({ length: cfg.rightCount }).map((_, idx) => {
            const p = spring({
              frame: Math.max(0, frame - (32 + idx * 4)),
              fps,
              config: { damping: 16, stiffness: 220 },
            });
            return (
              <BillBundle
                key={idx}
                yOffset={idx * 34}
                accent="green"
                bandColor="#FDE047"
                opacity={p}
                dropOffset={(1 - p) * 110}
              />
            );
          })}

          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: cfg.rightCount * 34 + 34,
              textAlign: 'center',
              opacity: rightValP,
            }}
          >
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 66,
                fontWeight: 900,
                color: '#4ADE80',
                textShadow: '0 8px 24px rgba(34, 197, 94, 0.35)',
              }}
            >
              {cfg.rightAmount}
            </div>
          </div>

          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: -76,
              textAlign: 'center',
              fontSize: 34,
              fontWeight: 900,
              color: '#F8FAFC',
            }}
          >
            {cfg.rightLabel}
          </div>
        </div>

        {/* Center multiplier badge */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 470,
            transform: `translate(-50%, -50%) scale(${0.8 + badgeP * 0.2})`,
            opacity: badgeP,
            padding: '18px 36px',
            borderRadius: 16,
            background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
            color: '#111827',
            fontSize: 32,
            fontWeight: 900,
            boxShadow: '0 18px 42px rgba(245, 158, 11, 0.4)',
          }}
        >
          {cfg.ratioTag}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
