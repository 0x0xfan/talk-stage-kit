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
  docTag: 'AUDIT REPORT · 终审评估单',
  docTitle: '纯低价搬砖模式 · 实测可行性复核',
  evidence: [
    '01 · 利润率不足 10%，退换一单赔穿十单利润',
    '02 · 毫无差异化护城河，同行压价 1 毛立刻失单',
    '03 · 全程靠人工回复盯盘，时间时薪低于端盘子',
  ],
  verdict: 'reject' as 'reject' | 'pass',
  stampMain: '直接避雷',
  stampSub: '2026 实盘终审结论',
  background: '#E8ECF2',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.84,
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
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 16, vol: 0.34, rate: 0.96 }, // 审查依据第 1 行铺开审阅
  { name: 'paper_rustle', frame: 27, vol: 0.34 }, // 审查依据第 2 行铺开审阅
  { name: 'paper_rustle', frame: 38, vol: 0.34, rate: 1.04 }, // 审查依据第 3 行铺开审阅
  { name: 'stamp_thud', frame: 59, vol: 0.92 }, // 巨大实体印章重砸纸面一锤定音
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
}> = ({ volume = 0.84, overrides }) => {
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

export default function StampVerdictSeal(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const docPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 16, stiffness: 155 },
  });

  // Stamp slam starts at f52, hits paper at f60
  const stampHit = interpolate(frame, [52, 60], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });
  const stampBounce = spring({
    frame: Math.max(0, frame - 58),
    fps,
    config: { damping: 12, stiffness: 240, mass: 0.7 },
  });

  // Micro paper impact shake f60..68
  const shakeDecay = interpolate(frame, [60, 70], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shakeX = frame >= 60 && frame <= 70 ? Math.sin(frame * 2.7) * 9 * shakeDecay : 0;
  const shakeY = frame >= 60 && frame <= 70 ? Math.cos(frame * 3.1) * 7 * shakeDecay : 0;

  const isPass = cfg.verdict === 'pass';
  const sealColor = isPass ? '#059669' : '#DC2626';

  const stampScale =
    frame < 52
      ? 2.8
      : frame < 60
        ? interpolate(stampHit, [0, 1], [2.8, 0.94])
        : 0.94 + 0.06 * stampBounce;

  const stampOpacity = frame < 52 ? 0 : Math.min(1, stampHit * 1.4);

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
          background: '#E8ECF2',
          backgroundImage:
            'linear-gradient(rgba(15,23,42,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.05) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Audit report sheet */}
        <div
          style={{
            position: 'absolute',
            left: 170,
            top: 120,
            width: 1580,
            height: 840,
            borderRadius: 28,
            background: '#FAF8F3',
            border: '2px solid #D5DCE6',
            boxShadow: '0 28px 70px rgba(15, 23, 42, 0.14)',
            padding: '62px 72px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: docPop,
            transform: `translate(${shakeX.toFixed(1)}px, ${((1 - docPop) * 28 + shakeY).toFixed(1)}px)`,
          }}
        >
          {/* Sheet Header */}
          <div style={{ borderBottom: '2.5px dashed #CBD5E1', paddingBottom: 30 }}>
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 22,
                fontWeight: 900,
                color: '#64748B',
                letterSpacing: '0.08em',
              }}
            >
              {cfg.docTag}
            </div>
            <div
              style={{
                fontSize: 56,
                fontWeight: 900,
                color: '#0F172A',
                marginTop: 12,
                letterSpacing: '-0.02em',
              }}
            >
              {cfg.docTitle}
            </div>
          </div>

          {/* 3 evidence checklist lines on left */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 32,
              paddingRight: 440,
            }}
          >
            {cfg.evidence.map((ev, ei) => {
              const ep = spring({
                frame: Math.max(0, frame - (16 + ei * 11)),
                fps,
                config: { damping: 16, stiffness: 170 },
              });
              return (
                <div
                  key={`ev-${ei}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 18,
                    padding: '22px 28px',
                    borderRadius: 16,
                    background: '#FFFFFF',
                    border: '1.5px solid #E2E8F0',
                    boxShadow: '0 6px 16px rgba(15,23,42,0.04)',
                    opacity: ep,
                    transform: `translateX(${(1 - ep) * -22}px)`,
                  }}
                >
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: '50%',
                      background: sealColor,
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ fontSize: 30, fontWeight: 800, color: '#1E293B' }}>
                    {ev}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Footer rule */}
          <div
            style={{
              borderTop: '2px solid #E2E8F0',
              paddingTop: 22,
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 22,
              fontWeight: 700,
              color: '#64748B',
            }}
          >
            <span>核验依据：近 30 天实盘对照统计</span>
            <span style={{ fontFamily: cfg.monoFontFamily }}>STATUS: SEALED</span>
          </div>

          {/* Giant Physical Verdict Stamp */}
          <div
            style={{
              position: 'absolute',
              right: 84,
              bottom: 148,
              width: 390,
              height: 230,
              borderRadius: 24,
              border: `10px solid ${sealColor}`,
              background: isPass
                ? 'rgba(236, 253, 245, 0.92)'
                : 'rgba(254, 242, 242, 0.92)',
              boxShadow: `0 18px 46px ${sealColor}38`,
              padding: 12,
              boxSizing: 'border-box',
              opacity: stampOpacity,
              transform: `rotate(-12deg) scale(${stampScale.toFixed(4)})`,
              zIndex: 20,
            }}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 14,
                border: `3px dashed ${sealColor}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  fontSize: 78,
                  fontWeight: 900,
                  color: sealColor,
                  letterSpacing: '0.06em',
                  lineHeight: 1.05,
                }}
              >
                {cfg.stampMain}
              </div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 20,
                  fontWeight: 900,
                  color: sealColor,
                  marginTop: 10,
                }}
              >
                {cfg.stampSub}
              </div>
            </div>
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
