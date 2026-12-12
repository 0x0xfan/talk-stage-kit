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

type GraphNode = { x: number; y: number; ring: 0 | 1 | 2 | 3; parent: number };

const NODES: GraphNode[] = (() => {
  const cx = 960;
  const cy = 535;
  const list: GraphNode[] = [{ x: cx, y: cy, ring: 0, parent: -1 }];
  const r1 = 185;
  const r2 = 345;
  const r3 = 465;

  for (let i = 0; i < 3; i++) {
    const a1 = -Math.PI / 2 + i * ((2 * Math.PI) / 3);
    const p1Idx = list.length;
    list.push({ x: cx + Math.cos(a1) * r1, y: cy + Math.sin(a1) * r1 * 0.78, ring: 1, parent: 0 });
    for (let j = -1; j <= 1; j++) {
      const a2 = a1 + j * 0.42;
      const p2Idx = list.length;
      list.push({ x: cx + Math.cos(a2) * r2, y: cy + Math.sin(a2) * r2 * 0.72, ring: 2, parent: p1Idx });
      for (let k = -1; k <= 1; k += 2) {
        const a3 = a2 + k * 0.16;
        list.push({ x: cx + Math.cos(a3) * r3 * 1.15, y: cy + Math.sin(a3) * r3 * 0.68, ring: 3, parent: p2Idx });
      }
    }
  }
  return list;
})();

export const CONFIG = {
  title: '一次极致的售后体验，到底能裂变出多大的自然口碑网？',
  formulaTag: '自然裂变级数：1 → 3 → 9 → 27',
  bottomBar: '新增 30 位精准客户 · 广告投放费用 ¥0 · 转介绍成交率 68%',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.68,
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
  radar_ping: {"dur":0.34,"f0":1046.5,"f1":1040,"wave":"sine","toneVol":0.46,"toneDecay":8,"f2":2093,"f2Vol":0.14,"f2Delay":0,"f2Decay":12,"gain":0.68},
  msg_bubble: {"dur":0.13,"f0":523.25,"f1":784,"wave":"sine","toneVol":0.48,"toneDecay":22,"f2":1046.5,"f2Vol":0.16,"f2Delay":0.015,"f2Decay":28,"gain":0.68},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'radar_ping', frame: 12, vol: 0.54, rate: 0.92 }, // 中心种子用户节点首亮
  { name: 'msg_bubble', frame: 30, vol: 0.48, rate: 0.98 }, // 第 1 圈 3 人扩散点亮
  { name: 'msg_bubble', frame: 50, vol: 0.52, rate: 1.05 }, // 第 2 圈 9 人级联点亮
  { name: 'msg_bubble', frame: 70, vol: 0.56, rate: 1.12 }, // 第 3 圈 27 人全屏图谱裂变
  { name: 'coin_cash', frame: 90, vol: 0.66 }, // 累计裂变客户总数亮起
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
}> = ({ volume = 0.68, overrides }) => {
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

export default function ViralWordOfMouth(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const bottomP = spring({
    frame: Math.max(0, frame - 90),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const ringTime: Record<number, number> = { 0: 10, 1: 24, 2: 48, 3: 70 };

  const activeCount = NODES.filter((n) => frame >= ringTime[n.ring] + 4).length;

  return (
    <AbsoluteFill style={{ background: '#090D16', overflow: 'hidden' }}>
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
          background: 'radial-gradient(circle at 50% 50%, #1C2541 0%, #070B14 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 52,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Left & Right HUD Counters */}
        <div
          style={{
            position: 'absolute',
            left: 100,
            top: 158,
            padding: '16px 28px',
            borderRadius: 16,
            background: 'rgba(15, 23, 42, 0.88)',
            border: '2px solid rgba(251, 191, 36, 0.5)',
            opacity: hdrP,
          }}
        >
          <div style={{ fontSize: 20, fontWeight: 800, color: '#94A3B8', marginBottom: 4 }}>
            口碑触达累计人数
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 48,
              fontWeight: 900,
              color: '#FBBF24',
            }}
          >
            {activeCount} <span style={{ fontSize: 24, color: '#E2E8F0' }}>位精准客户</span>
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            right: 100,
            top: 158,
            padding: '16px 28px',
            borderRadius: 16,
            background: 'rgba(16, 185, 129, 0.14)',
            border: '2px solid rgba(52, 211, 153, 0.5)',
            fontFamily: cfg.monoFontFamily,
            fontSize: 24,
            fontWeight: 900,
            color: '#6EE7B7',
            opacity: hdrP,
          }}
        >
          {cfg.formulaTag}
        </div>

        {/* Network Graph SVG */}
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0 }}
        >
          {/* Ambient guide rings */}
          {[175, 315, 440].map((r, ri) => (
            <ellipse
              key={ri}
              cx={960}
              cy={535}
              rx={r * 1.18}
              ry={r * 0.72}
              fill="none"
              stroke="rgba(148, 163, 184, 0.12)"
              strokeWidth={2}
              strokeDasharray="8 8"
            />
          ))}

          {/* Edges */}
          {NODES.map((node, idx) => {
            if (node.parent === -1) return null;
            const par = NODES[node.parent];
            const start = ringTime[node.ring] - 6;
            const ep = interpolate(frame, [start, start + 14], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const strokeColor =
              node.ring === 1 ? '#FBBF24' : node.ring === 2 ? '#38BDF8' : '#34D399';
            const len = Math.hypot(node.x - par.x, node.y - par.y);
            return (
              <line
                key={`e-${idx}`}
                x1={par.x}
                y1={par.y}
                x2={node.x}
                y2={node.y}
                stroke={strokeColor}
                strokeWidth={node.ring === 1 ? 5 : node.ring === 2 ? 3.5 : 2.5}
                strokeOpacity={0.78}
                strokeDasharray={len}
                strokeDashoffset={(1 - ep) * len}
              />
            );
          })}

          {/* Nodes */}
          {NODES.map((node, idx) => {
            const p = spring({
              frame: Math.max(0, frame - ringTime[node.ring]),
              fps,
              config: { damping: 14, stiffness: 190 },
            });
            const r = node.ring === 0 ? 44 : node.ring === 1 ? 30 : node.ring === 2 ? 22 : 16;
            const fill =
              node.ring === 0
                ? '#F59E0B'
                : node.ring === 1
                  ? '#FBBF24'
                  : node.ring === 2
                    ? '#38BDF8'
                    : '#10B981';

            return (
              <g
                key={`n-${idx}`}
                transform={`translate(${node.x}, ${node.y}) scale(${p})`}
                opacity={p}
              >
                {node.ring <= 1 && (
                  <circle r={r + 12} fill={`${fill}28`} />
                )}
                <circle r={r} fill={fill} stroke="#F8FAFC" strokeWidth={node.ring === 0 ? 4 : 2} />
                {/* Inner human silhouette */}
                <circle cx={0} cy={-r * 0.22} r={r * 0.28} fill="#0F172A" />
                <path
                  d={`M ${-r * 0.48} ${r * 0.54} C ${-r * 0.48} ${r * 0.1}, ${r * 0.48} ${r * 0.1}, ${r * 0.48} ${r * 0.54} Z`}
                  fill="#0F172A"
                />
                {node.ring === 0 && (
                  <text
                    y={72}
                    textAnchor="middle"
                    fill="#FDE047"
                    fontSize="24"
                    fontWeight="900"
                  >
                    1 名种子老客
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Bottom Viral Summary */}
        <div
          style={{
            position: 'absolute',
            left: 240,
            right: 240,
            bottom: 52,
            padding: '20px 42px',
            borderRadius: 18,
            background: 'rgba(16, 185, 129, 0.18)',
            border: '2px solid #34D399',
            textAlign: 'center',
            fontSize: 30,
            fontWeight: 900,
            color: '#ECFDF5',
            opacity: bottomP,
            transform: `translateY(${(1 - bottomP) * 18}px)`,
          }}
        >
          {cfg.bottomBar}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
