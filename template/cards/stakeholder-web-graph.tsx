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
  durationInFrames: 144,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '一笔 ¥100 成交背后，四方利益链条怎么切分这块蛋糕？',
  nodes: [
    { role: '终端买家', sub: '实付 ¥100', pos: 'left', color: '#38BDF8', badge: '资金源头' },
    { role: '公域平台', sub: '抽走 ¥28 投流/佣金', pos: 'top', color: '#F87171', badge: '刚性抽水' },
    { role: '多层中间商', sub: '加价剥掉 ¥38', pos: 'bottom', color: '#FB923C', badge: '信息摩擦' },
    { role: '直连操盘方', sub: '传统仅剩 ¥14', pos: 'right', color: '#34D399', badge: '整合破局点' },
  ],
  centerTag: '砍掉中间摩擦',
  centerBig: '净利 ¥14 → ¥58',
  centerSub: '直接掌控直连通道，利润翻 4 倍',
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
  msg_bubble: {"dur":0.13,"f0":523.25,"f1":784,"wave":"sine","toneVol":0.48,"toneDecay":22,"f2":1046.5,"f2Vol":0.16,"f2Delay":0.015,"f2Decay":28,"gain":0.68},
  data_flow: {"dur":0.24,"f0":420,"f1":880,"wave":"sine","toneVol":0.26,"toneDecay":11,"noiseF0":420,"noiseF1":1750,"noiseQ":2,"noiseVol":0.38,"noiseDecay":12,"gain":0.66},
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'msg_bubble', frame: 12, vol: 0.38, rate: 0.95 }, // 第 1 方利益节点入场
  { name: 'msg_bubble', frame: 20, vol: 0.38 }, // 第 2 方利益节点入场
  { name: 'msg_bubble', frame: 28, vol: 0.38, rate: 1.04 }, // 第 3 方利益节点入场
  { name: 'msg_bubble', frame: 36, vol: 0.38, rate: 1.08 }, // 第 4 方利益节点入场
  { name: 'data_flow', frame: 42, vol: 0.54 }, // 绿红抽佣流向线织成利益蜘蛛网
  { name: 'stamp_thud', frame: 70, vol: 0.7 }, // 中心资金池抽佣真相定论砸落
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

export default function StakeholderWebGraph(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const lineP = interpolate(frame, [30, 68], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const centerP = spring({
    frame: Math.max(0, frame - 70),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const pulse = (frame % 45) / 45;

  const coords: Record<string, { x: number; y: number }> = {
    left: { x: 110, y: 455 },
    top: { x: 740, y: 178 },
    bottom: { x: 740, y: 805 },
    right: { x: 1370, y: 455 },
  };

  return (
    <AbsoluteFill style={{ background: '#0A0F1A', overflow: 'hidden' }}>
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
          background: 'radial-gradient(circle at 50% 52%, #19243B 0%, #090D16 100%)',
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
            fontSize: 44,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Network Edge Layer */}
        <svg
          width="1920"
          height="1080"
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {/* Left -> Top (Commission) */}
          <path
            d="M 330 455 Q 480 250 740 258"
            fill="none"
            stroke="#EF4444"
            strokeWidth={4}
            strokeDasharray={600}
            strokeDashoffset={(1 - lineP) * 600}
          />
          {/* Left -> Bottom (Middleman) */}
          <path
            d="M 330 625 Q 480 865 740 875"
            fill="none"
            stroke="#F97316"
            strokeWidth={4}
            strokeDasharray={600}
            strokeDashoffset={(1 - lineP) * 600}
          />
          {/* Top -> Right */}
          <path
            d="M 1180 258 Q 1420 265 1560 455"
            fill="none"
            stroke="#EF4444"
            strokeWidth={4}
            strokeDasharray={600}
            strokeDashoffset={(1 - lineP) * 600}
          />
          {/* Bottom -> Right */}
          <path
            d="M 1180 875 Q 1420 865 1560 625"
            fill="none"
            stroke="#F97316"
            strokeWidth={4}
            strokeDasharray={600}
            strokeDashoffset={(1 - lineP) * 600}
          />
          {/* Direct bypass line across center */}
          <path
            d="M 550 540 L 1370 540"
            fill="none"
            stroke="#10B981"
            strokeWidth={6}
            strokeDasharray="16 10"
            opacity={centerP}
          />
          {/* Moving money pulse along direct green line */}
          {centerP > 0.5 && (
            <circle
              cx={interpolate(pulse, [0, 1], [560, 1360])}
              cy={540}
              r={10}
              fill="#34D399"
            />
          )}
        </svg>

        {/* 4 Stakeholder Cards */}
        {cfg.nodes.map((node, idx) => {
          const c = coords[node.pos];
          const p = spring({
            frame: Math.max(0, frame - (10 + idx * 6)),
            fps,
            config: { damping: 16, stiffness: 165 },
          });
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: c.x,
                top: c.y,
                width: 440,
                height: 170,
                borderRadius: 20,
                background: 'rgba(15, 23, 42, 0.92)',
                border: `2.5px solid ${node.color}`,
                boxShadow: `0 18px 42px rgba(0, 0, 0, 0.45)`,
                padding: '24px 30px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: p,
                transform: `scale(${0.88 + p * 0.12})`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC' }}>{node.role}</span>
                <span
                  style={{
                    padding: '5px 14px',
                    borderRadius: 999,
                    background: `${node.color}28`,
                    color: node.color,
                    fontSize: 19,
                    fontWeight: 900,
                  }}
                >
                  {node.badge}
                </span>
              </div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 30,
                  fontWeight: 900,
                  color: node.color,
                }}
              >
                {node.sub}
              </div>
            </div>
          );
        })}

        {/* Central Arbitrage Core Card */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 540,
            width: 560,
            padding: '32px 38px',
            borderRadius: 24,
            background: 'linear-gradient(145deg, #064E3B 0%, #022C22 100%)',
            border: '3px solid #34D399',
            boxShadow: '0 26px 64px rgba(16, 185, 129, 0.35)',
            transform: `translate(-50%, -50%) scale(${0.84 + centerP * 0.16})`,
            opacity: centerP,
            textAlign: 'center',
            zIndex: 5,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '6px 18px',
              borderRadius: 999,
              background: '#10B981',
              color: '#022C22',
              fontSize: 22,
              fontWeight: 900,
              marginBottom: 14,
            }}
          >
            {cfg.centerTag}
          </div>
          <div
            style={{
              fontFamily: cfg.monoFontFamily,
              fontSize: 50,
              fontWeight: 900,
              color: '#ECFDF5',
              marginBottom: 10,
            }}
          >
            {cfg.centerBig}
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, color: '#A7F3D0' }}>
            {cfg.centerSub}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
