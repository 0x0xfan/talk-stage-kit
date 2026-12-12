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
  durationInFrames: 138,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '为什么越来越多人放弃扩招，改用「一人 + 智能节点」架构？',
  leftHeader: '传统层级架构（10 人团队）',
  leftCost: '固定人力损耗 ¥8.5 万 / 月 · 传话内耗高',
  rightHeader: '轻资产杠杆架构（1 人 + 3 代理）',
  rightCost: '单人可控 · 7×24 全自动同步执行',
  agents: ['接单筛选代理', '标准化交付代理', '复购回访代理'],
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
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
  paper_rustle: {"dur":0.16,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1500,"noiseF1":3100,"noiseQ":0.9,"noiseVol":0.52,"noiseDecay":18,"gain":0.66},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'toast_notify', frame: 42, vol: 0.52 }, // 右侧「1 人 + 3 智能代理」节点亮起
  { name: 'paper_rustle', frame: 54, vol: 0.44 }, // 左侧 11 节点臃肿架构灰化退暗
  { name: 'check_ok', frame: 84, vol: 0.62 }, // 高效协同人效对比结论定格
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

export default function TeamOrgHandoff(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const leftP = spring({
    frame: Math.max(0, frame - 12),
    fps,
    config: { damping: 18, stiffness: 160 },
  });

  const dimLeft = interpolate(frame, [52, 74], [1, 0.48], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const rightP = spring({
    frame: Math.max(0, frame - 42),
    fps,
    config: { damping: 16, stiffness: 165 },
  });

  const badgeP = spring({
    frame: Math.max(0, frame - 84),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const pulse = (frame % 40) / 40;

  return (
    <AbsoluteFill style={{ background: '#0B1018', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 72% 45%, #16243D 0%, #090D15 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 56,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 44,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left Card: Heavy Traditional Org Tree */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 166,
            width: 820,
            height: 750,
            borderRadius: 28,
            background: 'rgba(15, 23, 42, 0.78)',
            border: '2px solid rgba(148, 163, 184, 0.24)',
            padding: '38px 42px',
            boxSizing: 'border-box',
            opacity: leftP * dimLeft,
            transform: `translateX(${(1 - leftP) * -28}px)`,
          }}
        >
          <div style={{ fontSize: 30, fontWeight: 900, color: '#CBD5E1', textAlign: 'center', marginBottom: 10 }}>
            {cfg.leftHeader}
          </div>
          <div style={{ fontSize: 23, fontWeight: 800, color: '#F87171', textAlign: 'center', marginBottom: 24 }}>
            {cfg.leftCost}
          </div>

          <svg width="736" height="530" viewBox="0 0 736 530">
            {/* Level 1 -> Level 2 lines */}
            <path d="M 368 85 L 368 140 L 140 140 L 140 190" fill="none" stroke="#475569" strokeWidth="3" />
            <path d="M 368 85 L 368 190" fill="none" stroke="#475569" strokeWidth="3" />
            <path d="M 368 140 L 596 140 L 596 190" fill="none" stroke="#475569" strokeWidth="3" />
            {/* Level 2 -> Level 3 lines */}
            {[74, 206].map((tx, i) => (
              <path key={i} d={`M 140 250 L 140 310 L ${tx} 310 L ${tx} 375`} fill="none" stroke="#475569" strokeWidth="3" />
            ))}
            {[312, 424].map((tx, i) => (
              <path key={i} d={`M 368 250 L 368 310 L ${tx} 310 L ${tx} 375`} fill="none" stroke="#475569" strokeWidth="3" />
            ))}
            {[540, 652].map((tx, i) => (
              <path key={i} d={`M 596 250 L 596 310 L ${tx} 310 L ${tx} 375`} fill="none" stroke="#475569" strokeWidth="3" />
            ))}

            {/* Boss */}
            <circle cx="368" cy="56" r="32" fill="#475569" stroke="#94A3B8" strokeWidth="3" />
            <text x="368" y="64" textAnchor="middle" fill="#F8FAFC" fontSize="20" fontWeight="900">老板</text>

            {/* 3 Managers */}
            {[
              { x: 140, lbl: '运营组' },
              { x: 368, lbl: '客服组' },
              { x: 596, lbl: '交付组' },
            ].map((m, i) => (
              <g key={i}>
                <rect x={m.x - 62} y="190" width="124" height="56" rx="14" fill="#334155" stroke="#64748B" strokeWidth="2" />
                <text x={m.x} y="226" textAnchor="middle" fill="#E2E8F0" fontSize="20" fontWeight="800">{m.lbl}</text>
              </g>
            ))}

            {/* 6 Staff circles */}
            {[74, 206, 312, 424, 540, 652].map((sx, i) => (
              <g key={i}>
                <circle cx={sx} cy="405" r="30" fill="#1E293B" stroke="#64748B" strokeWidth="2.5" />
                <text x={sx} y="413" textAnchor="middle" fill="#94A3B8" fontSize="18" fontWeight="800">人</text>
              </g>
            ))}
          </svg>
        </div>

        {/* Right Card: 1 Person + 3 Automated Agents */}
        <div
          style={{
            position: 'absolute',
            right: 110,
            top: 166,
            width: 820,
            height: 750,
            borderRadius: 28,
            background: 'linear-gradient(155deg, rgba(14, 165, 233, 0.14) 0%, rgba(15, 23, 42, 0.94) 100%)',
            border: '2.5px solid #38BDF8',
            boxShadow: '0 26px 64px rgba(14, 165, 233, 0.22)',
            padding: '38px 42px',
            boxSizing: 'border-box',
            opacity: rightP,
            transform: `translateX(${(1 - rightP) * 28}px)`,
          }}
        >
          <div style={{ fontSize: 30, fontWeight: 900, color: '#F8FAFC', textAlign: 'center', marginBottom: 10 }}>
            {cfg.rightHeader}
          </div>
          <div style={{ fontSize: 23, fontWeight: 900, color: '#34D399', textAlign: 'center', marginBottom: 24 }}>
            {cfg.rightCost}
          </div>

          <svg width="736" height="530" viewBox="0 0 736 530">
            {/* Direct laser rays from 1 core person to 3 AI agents */}
            {[125, 368, 611].map((ax, i) => {
              const px = interpolate(pulse, [0, 1], [368, ax]);
              const py = interpolate(pulse, [0, 1], [122, 340]);
              return (
                <g key={i}>
                  <line x1="368" y1="122" x2={ax} y2="340" stroke="#38BDF8" strokeWidth="4" strokeDasharray="10 8" />
                  <circle cx={px} cy={py} r="7" fill="#34D399" />
                </g>
              );
            })}

            {/* Core operator */}
            <circle cx="368" cy="108" r="56" fill="#0EA5E9" stroke="#E0F2FE" strokeWidth="4" />
            <text x="368" y="102" textAnchor="middle" fill="#FFFFFF" fontSize="24" fontWeight="900">1 人</text>
            <text x="368" y="132" textAnchor="middle" fill="#E0F2FE" fontSize="18" fontWeight="800">核心操盘</text>

            {/* 3 Automated Nodes */}
            {[125, 368, 611].map((ax, i) => (
              <g key={i}>
                <rect
                  x={ax - 104}
                  y="336"
                  width="208"
                  height="112"
                  rx="18"
                  fill="#0F172A"
                  stroke="#34D399"
                  strokeWidth="3"
                />
                <text x={ax} y="382" textAnchor="middle" fill="#34D399" fontSize="22" fontWeight="900">
                  {cfg.agents[i]}
                </text>
                <text x={ax} y="420" textAnchor="middle" fill="#CBD5E1" fontSize="18" fontWeight="700">
                  自动并行中
                </text>
              </g>
            ))}
          </svg>
        </div>

        {/* Bottom Efficiency Badge */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 48,
            transform: `translateX(-50%) scale(${0.86 + badgeP * 0.14})`,
            opacity: badgeP,
            padding: '16px 46px',
            borderRadius: 999,
            background: '#10B981',
            color: '#022C22',
            fontSize: 30,
            fontWeight: 900,
            boxShadow: '0 14px 36px rgba(16, 185, 129, 0.38)',
          }}
        >
          人员减少 90% · 沟通损耗归零 · 净利留存翻 3 倍
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
