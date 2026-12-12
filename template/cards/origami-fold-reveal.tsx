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

export type OrigamiPanel = {
  tag: string;
  title: string;
  metric: string;
  note: string;
  accent: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_PANELS: OrigamiPanel[] = [
  {
    tag: '第 1 折 · 流量端',
    title: '高频低门槛破冰',
    metric: '¥19.9',
    note: '用刚需小单吃进搜索自然流，获客零广告费',
    accent: '#38BDF8',
  },
  {
    tag: '第 2 折 · 交付端',
    title: 'API 秒级自动履约',
    metric: '1.8 秒',
    note: '不囤货、不雇客服，系统 24h 自动发码回执',
    accent: '#A78BFA',
  },
  {
    tag: '第 3 折 · 利润端',
    title: '高客单复购落袋',
    metric: '+¥138',
    note: '老客自然转化年卡与企业包，净利率稳在 62%',
    accent: '#10B981',
  },
];

export const CONFIG = {
  title: '摊开这张商业三折页，整条利润链路就通了',
  panels: DEFAULT_PANELS,
  background: '#090E19',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.66,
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
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 20, vol: 0.58 }, // 左侧折页沿中缝铰链 3D 翻开
  { name: 'paper_rustle', frame: 36, vol: 0.6, rate: 1.06 }, // 右侧折页沿中缝铰链翻开摊平
  { name: 'check_ok', frame: 68, vol: 0.6 }, // 完整三栏对比白板摊平定格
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
}> = ({ volume = 0.66, overrides }) => {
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

export default function OrigamiFoldReveal(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const panels = (cfg.panels.length >= 3 ? cfg.panels : DEFAULT_PANELS).slice(0, 3);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const centerPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 155 },
  });

  // Left wing unfolds f20..52, Right wing unfolds f34..66
  const leftUnfold = interpolate(frame, [20, 52], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const rightUnfold = interpolate(frame, [34, 66], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const lockPhase = interpolate(frame, [68, 86], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const leftAngle = interpolate(leftUnfold, [0, 1], [88, 0]);
  const rightAngle = interpolate(rightUnfold, [0, 1], [-88, 0]);

  const panelW = 540;
  const panelH = 660;
  const centerX = (1920 - panelW) / 2;
  const panelY = 230;

  const renderPanelContent = (p: OrigamiPanel, isRightHero: boolean) => (
    <div
      style={{
        height: '100%',
        padding: '44px 40px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div>
        <span
          style={{
            display: 'inline-block',
            padding: '6px 18px',
            borderRadius: 999,
            background: `${p.accent}22`,
            border: `1px solid ${p.accent}66`,
            color: p.accent,
            fontSize: 21,
            fontWeight: 900,
          }}
        >
          {p.tag}
        </span>
        <div
          style={{
            fontSize: 42,
            fontWeight: 900,
            color: '#F8FAFC',
            marginTop: 22,
            lineHeight: 1.2,
          }}
        >
          {p.title}
        </div>
      </div>

      <div
        style={{
          fontFamily: cfg.monoFontFamily,
          fontSize: 82,
          fontWeight: 900,
          color: p.accent,
          lineHeight: 1,
        }}
      >
        {p.metric}
      </div>

      <div
        style={{
          borderTop: '1px solid rgba(148,163,184,0.18)',
          paddingTop: 22,
          fontSize: 24,
          fontWeight: 600,
          color: isRightHero ? '#E2E8F0' : '#CBD5E1',
          lineHeight: 1.5,
        }}
      >
        {p.note}
      </div>
    </div>
  );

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
            'radial-gradient(ellipse 85% 75% at 50% 45%, #16223A 0%, #090E19 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 120,
            right: 120,
            textAlign: 'center',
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

        {/* 3D Origami Perspective Wrapper */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            perspective: 2200,
          }}
        >
          {/* Left folded wing */}
          <div
            style={{
              position: 'absolute',
              left: centerX - panelW,
              top: panelY,
              width: panelW,
              height: panelH,
              borderTopLeftRadius: 26,
              borderBottomLeftRadius: 26,
              background: 'linear-gradient(155deg, #162238 0%, #0F172A 100%)',
              border: '1.5px solid rgba(148,163,184,0.28)',
              borderRight: '2px solid rgba(255,255,255,0.12)',
              boxShadow: '0 26px 60px rgba(0,0,0,0.5)',
              transformOrigin: 'right center',
              transform: `rotateY(${leftAngle.toFixed(2)}deg)`,
              backfaceVisibility: 'hidden',
              opacity: centerPop * (leftUnfold > 0.02 ? 1 : 0),
              overflow: 'hidden',
            }}
          >
            {renderPanelContent(panels[0], false)}
            {/* Fold crease shadow */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: `rgba(0,0,0,${(1 - leftUnfold) * 0.65})`,
                pointerEvents: 'none',
              }}
            />
          </div>

          {/* Center anchor panel */}
          <div
            style={{
              position: 'absolute',
              left: centerX,
              top: panelY,
              width: panelW,
              height: panelH,
              background: 'linear-gradient(180deg, #1B2842 0%, #0F172A 100%)',
              borderTop: '1.5px solid rgba(148,163,184,0.32)',
              borderBottom: '1.5px solid rgba(148,163,184,0.32)',
              boxShadow: '0 30px 70px rgba(0,0,0,0.55)',
              opacity: centerPop,
              transform: `scale(${0.88 + 0.12 * centerPop})`,
              zIndex: 5,
            }}
          >
            {renderPanelContent(panels[1], false)}
          </div>

          {/* Right folded wing */}
          <div
            style={{
              position: 'absolute',
              left: centerX + panelW,
              top: panelY,
              width: panelW,
              height: panelH,
              borderTopRightRadius: 26,
              borderBottomRightRadius: 26,
              background: `linear-gradient(155deg, rgba(16,185,129,${0.12 + lockPhase * 0.16}) 0%, #0F172A 78%)`,
              border: `2px solid rgba(52, 211, 153, ${0.28 + lockPhase * 0.72})`,
              boxShadow: `0 26px 64px rgba(16,185,129,${0.08 + lockPhase * 0.2})`,
              transformOrigin: 'left center',
              transform: `rotateY(${rightAngle.toFixed(2)}deg)`,
              backfaceVisibility: 'hidden',
              opacity: centerPop * (rightUnfold > 0.02 ? 1 : 0),
              overflow: 'hidden',
            }}
          >
            {renderPanelContent(panels[2], true)}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: `rgba(0,0,0,${(1 - rightUnfold) * 0.65})`,
                pointerEvents: 'none',
              }}
            />
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
