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
  durationInFrames: 132,
};

export type DossierRow = {
  label: string;
  value: string;
  highlight?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  folderLabel: '内部核查档案 · 编号 XJ-204',
  docTitle: '真实履约成本结构拆解单',
  rows: [
    { label: '对外公开引流报价', value: '¥99.00 / 单' },
    { label: '实际源头拿货底价', value: '¥14.20 / 单' },
    { label: '隐性高毛利后端留存', value: '74.5% 净利', highlight: true },
  ] as DossierRow[],
  stampText: '实盘核实',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.74,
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
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 26, vol: 0.66 }, // 牛皮纸档案袋解扣平稳抽出打印报告
  { name: 'pen_scribble', frame: 66, vol: 0.54 }, // 高亮红框荧光扫出关键数据
  { name: 'stamp_thud', frame: 84, vol: 0.84 }, // 机密核实印章重砸报告定格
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

export default function ManilaDossierPull(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const envIn = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const pullP = interpolate(frame, [26, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const hlP = interpolate(frame, [66, 86], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const stampPop = spring({
    frame: Math.max(0, frame - 84),
    fps,
    config: { damping: 12, stiffness: 260 },
  });

  const envY = interpolate(pullP, [0, 1], [320, 600]) + (1 - envIn) * 180;
  const docY = interpolate(pullP, [0, 1], [420, 92]) + (1 - envIn) * 180;

  return (
    <AbsoluteFill style={{ background: '#16241E', overflow: 'hidden' }}>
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
            'radial-gradient(ellipse at 50% 35%, #23382F 0%, #13201A 72%, #0C1511 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Subtle cutting-mat grid */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.09,
            backgroundImage:
              'linear-gradient(#A7F3D0 1px, transparent 1px), linear-gradient(90deg, #A7F3D0 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        {/* Back flap of manila folder */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: envY - 90,
            width: 1060,
            height: 220,
            marginLeft: -530,
            background: '#C49558',
            borderRadius: '20px 20px 0 0',
            boxShadow: '0 -6px 24px rgba(0,0,0,0.35)',
            opacity: envIn,
          }}
        />

        {/* Extracted classified document */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: docY,
            width: 960,
            height: 620,
            marginLeft: -480,
            background: '#FBFBF7',
            borderRadius: 10,
            border: '2px solid #D6D3CD',
            boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
            padding: '54px 68px',
            boxSizing: 'border-box',
            opacity: envIn,
          }}
        >
          {/* Paper ruled lines */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: 0.25,
              backgroundImage: 'linear-gradient(transparent 39px, #93C5FD 40px)',
              backgroundSize: '100% 40px',
              pointerEvents: 'none',
            }}
          />

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '4px solid #1E293B',
              paddingBottom: 20,
              marginBottom: 34,
              position: 'relative',
            }}
          >
            <div style={{ fontSize: 42, fontWeight: 900, color: '#0F172A' }}>
              {cfg.docTitle}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 24, position: 'relative' }}>
            {cfg.rows.slice(0, 3).map((row, idx) => (
              <div
                key={idx}
                style={{
                  position: 'relative',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '22px 26px',
                  borderRadius: 10,
                  background: row.highlight ? 'transparent' : 'rgba(241, 245, 249, 0.85)',
                  border: row.highlight ? '3px solid #DC2626' : '1px solid #CBD5E1',
                  overflow: 'hidden',
                }}
              >
                {row.highlight && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: `${hlP * 100}%`,
                      background: 'rgba(254, 240, 138, 0.85)',
                      zIndex: 0,
                    }}
                  />
                )}
                <span
                  style={{
                    fontSize: 30,
                    fontWeight: 800,
                    color: '#1E293B',
                    position: 'relative',
                    zIndex: 1,
                  }}
                >
                  {row.label}
                </span>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 38,
                    fontWeight: 900,
                    color: row.highlight ? '#B91C1C' : '#0F172A',
                    position: 'relative',
                    zIndex: 1,
                  }}
                >
                  {row.value}
                </span>
              </div>
            ))}
          </div>

          {/* Red verification stamp */}
          <div
            style={{
              position: 'absolute',
              right: 66,
              top: 38,
              padding: '8px 26px',
              border: '5px solid #DC2626',
              borderRadius: 10,
              color: '#DC2626',
              fontSize: 32,
              fontWeight: 900,
              letterSpacing: '0.08em',
              background: 'rgba(254, 226, 226, 0.25)',
              transform: `rotate(-8deg) scale(${1.4 - stampPop * 0.4})`,
              opacity: stampPop,
              zIndex: 4,
            }}
          >
            {cfg.stampText}
          </div>
        </div>

        {/* Front pocket of manila folder */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: envY,
            width: 1060,
            height: 540,
            marginLeft: -530,
            background: 'linear-gradient(180deg, #E2B679 0%, #CFA05E 100%)',
            borderTop: '4px solid #F1CF9B',
            borderRadius: '0 0 20px 20px',
            boxShadow: '0 -14px 38px rgba(0,0,0,0.42)',
            padding: '54px 64px',
            boxSizing: 'border-box',
            opacity: envIn,
            zIndex: 5,
          }}
        >
          {/* Red string & clasp button */}
          <div
            style={{
              position: 'absolute',
              top: 26,
              left: '50%',
              marginLeft: -22,
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: 'radial-gradient(circle at 35% 35%, #FCA5A5 0%, #B91C1C 80%)',
              border: '4px solid #FDE68A',
              boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
            }}
          />
          <div
            style={{
              marginTop: 58,
              padding: '20px 30px',
              border: '3px dashed rgba(92, 57, 22, 0.45)',
              borderRadius: 10,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span
              style={{
                fontSize: 32,
                fontWeight: 900,
                color: '#432810',
                letterSpacing: '0.04em',
              }}
            >
              {cfg.folderLabel}
            </span>
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 22,
                fontWeight: 800,
                color: '#7C4D1E',
              }}
            >
              CONFIDENTIAL
            </span>
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
