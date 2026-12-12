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

export type DiffRow = {
  num: number;
  oldText: string;
  newText: string;
  changed?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_LINES: DiffRow[] = [
  { num: 1, oldText: '{', newText: '{' },
  { num: 2, oldText: '  "mode": "manual_poll",', newText: '  "mode": "webhook_push",', changed: true },
  { num: 3, oldText: '  "retryLimit": 0,', newText: '  "retryLimit": 3,', changed: true },
  { num: 4, oldText: '  "timeoutMs": 1200,', newText: '  "timeoutMs": 3500,' },
  { num: 5, oldText: '  "riskGuard": false,', newText: '  "riskGuard": "strict_ai",', changed: true },
  { num: 6, oldText: '}' , newText: '}' },
];

export const CONFIG = {
  title: '只改了这 3 行核心配置，整条链路稳了十倍',
  leftFile: 'legacy-config.json · 易漏单',
  rightFile: 'v2-autopilot.json · 稳态版',
  badge: '丢单率 14% → 0.0%',
  lines: DEFAULT_LINES,
  background: '#0B0F19',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.64,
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
  scan_laser: {"dur":0.28,"f0":540,"f1":1280,"wave":"sine","toneVol":0.28,"toneDecay":8,"noiseF0":520,"noiseF1":2600,"noiseQ":3.2,"noiseVol":0.42,"noiseDecay":9,"gain":0.66},
  key_mech: {"dur":0.048,"f0":620,"f1":190,"wave":"triangle","toneVol":0.34,"toneDecay":58,"noiseF0":2800,"noiseF1":1400,"noiseQ":1.5,"noiseVol":0.48,"noiseDecay":72,"gain":0.72},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'scan_laser', frame: 20, vol: 0.48 }, // Diff 对比激光扫线划出旧参数
  { name: 'key_mech', frame: 34, vol: 0.34, rate: 0.96 }, // 绿标自动化规则第 1 行高亮
  { name: 'key_mech', frame: 44, vol: 0.34, rate: 1.02 }, // 绿标自动化规则第 2 行高亮
  { name: 'key_mech', frame: 54, vol: 0.34, rate: 1.08 }, // 绿标自动化规则第 3 行高亮
  { name: 'check_ok', frame: 66, vol: 0.62 }, // 优化收益胶囊弹出定格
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
}> = ({ volume = 0.64, overrides }) => {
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

export default function CodeDiffInspector(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const editorPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const diffSweep = interpolate(frame, [20, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 66),
    fps,
    config: { damping: 13, stiffness: 190 },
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
          background:
            'radial-gradient(ellipse 85% 75% at 50% 45%, #161F33 0%, #0B0F19 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 110,
            right: 520,
            fontSize: 54,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        <div
          style={{
            position: 'absolute',
            top: 80,
            right: 110,
            padding: '12px 26px',
            borderRadius: 999,
            background: '#059669',
            color: '#FFFFFF',
            fontFamily: cfg.monoFontFamily,
            fontSize: 24,
            fontWeight: 900,
            boxShadow: '0 8px 24px rgba(5,150,105,0.38)',
            opacity: badgePop,
            transform: `scale(${badgePop})`,
          }}
        >
          {cfg.badge}
        </div>

        {/* Dual pane editor */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 204,
            width: 1700,
            height: 756,
            borderRadius: 24,
            background: '#0F172A',
            border: '1.5px solid rgba(148,163,184,0.24)',
            boxShadow: '0 28px 70px rgba(0,0,0,0.55)',
            display: 'flex',
            overflow: 'hidden',
            opacity: editorPop,
            transform: `translateY(${(1 - editorPop) * 20}px)`,
          }}
        >
          {[false, true].map((isRight, pi) => (
            <div
              key={`pane-${pi}`}
              style={{
                flex: 1,
                borderRight: !isRight ? '1.5px solid rgba(148,163,184,0.2)' : 'none',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                style={{
                  height: 74,
                  background: '#1E293B',
                  borderBottom: '1px solid rgba(148,163,184,0.16)',
                  padding: '0 32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 22,
                    fontWeight: 800,
                    color: isRight ? '#6EE7B7' : '#FDA4AF',
                  }}
                >
                  {isRight ? cfg.rightFile : cfg.leftFile}
                </span>
                <span
                  style={{
                    padding: '4px 14px',
                    borderRadius: 999,
                    background: isRight
                      ? 'rgba(16,185,129,0.16)'
                      : 'rgba(239,68,68,0.16)',
                    color: isRight ? '#34D399' : '#F87171',
                    fontSize: 18,
                    fontWeight: 900,
                  }}
                >
                  {isRight ? 'AFTER (+3)' : 'BEFORE (-3)'}
                </span>
              </div>

              <div
                style={{
                  padding: '32px 0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                {cfg.lines.map((ln, li) => {
                  const rowGate = interpolate(
                    diffSweep,
                    [li / cfg.lines.length, (li + 0.8) / cfg.lines.length],
                    [0, 1],
                    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
                  );
                  const isCh = Boolean(ln.changed);
                  const bg = isCh
                    ? isRight
                      ? `rgba(16, 185, 129, ${0.22 * rowGate})`
                      : `rgba(239, 68, 68, ${0.18 * rowGate})`
                    : 'transparent';
                  const barCol = isCh
                    ? isRight
                      ? '#10B981'
                      : '#EF4444'
                    : 'transparent';

                  return (
                    <div
                      key={`ln-${pi}-${li}`}
                      style={{
                        height: 92,
                        padding: '0 32px',
                        background: bg,
                        borderLeft: `6px solid ${rowGate > 0.2 ? barCol : 'transparent'}`,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 22,
                        fontFamily: cfg.monoFontFamily,
                        fontSize: 27,
                        fontWeight: isCh ? 800 : 600,
                        color: isCh
                          ? isRight
                            ? '#A7F3D0'
                            : '#FECACA'
                          : '#94A3B8',
                      }}
                    >
                      <span style={{ width: 32, color: '#475569', fontSize: 22 }}>
                        {ln.num}
                      </span>
                      <span
                        style={{
                          width: 24,
                          fontWeight: 900,
                          color: isCh ? (isRight ? '#34D399' : '#F87171') : '#475569',
                        }}
                      >
                        {isCh ? (isRight ? '+' : '-') : ' '}
                      </span>
                      <span>{isRight ? ln.newText : ln.oldText}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
