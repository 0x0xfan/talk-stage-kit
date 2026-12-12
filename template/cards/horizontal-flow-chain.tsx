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
} as const;

export const CONFIG = {
  question: '为什么这套自动化服务能秒级响应？',
  nodes: [
    {
      title: '用户触发请求',
      subtitle: '前端埋点一键发起',
      icon: 'bolt' as const,
    },
    {
      title: '网关鉴权路由',
      subtitle: '校验签名并智能分发',
      icon: 'link' as const,
    },
    {
      title: '毫秒级返回',
      subtitle: '结果已送达',
      icon: 'phone' as const,
      phoneHeader: '实时回执',
      phoneCode: '28ms',
      phoneStatus: '● 服务状态正常',
    },
  ],
  connectors: ['加密透传', '并发直连'],
  triggerFrames: [8, 40, 74],
  palette: {
    ink: '#18181B',
    muted: '#64748B',
    red: '#D9481E',
    green: '#15803D',
  },

  muted: false,
  sfxVolume: 0.68,
  sfxOverrides: {} as Record<string, string>,
};

export type HorizontalFlowChainProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function renderFlowIcon(
  icon: 'bolt' | 'link',
  active: boolean,
  palette: typeof CONFIG.palette,
): React.ReactNode {
  const stroke = palette.ink;
  const accent = active ? palette.red : '#94A3B8';

  if (icon === 'bolt') {
    return (
      <svg width={62} height={62} viewBox="0 0 112 112" fill="none" style={{ margin: '0 auto', display: 'block' }}>
        <circle cx={56} cy={56} r={44} stroke={stroke} strokeWidth={4.5} fill="#FFFFFF" />
        <polygon
          points="62,22 34,60 54,60 48,90 78,50 58,50"
          fill={accent}
          stroke={stroke}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg width={62} height={62} viewBox="0 0 112 112" fill="none" style={{ margin: '0 auto', display: 'block' }}>
      <circle cx={56} cy={56} r={44} stroke={stroke} strokeWidth={4.5} fill="#FFFFFF" />
      <path
        d="M 46 66 L 66 46 M 38 56 L 48 46 C 54 40, 64 40, 70 46 C 76 52, 76 62, 70 68 L 60 78 M 74 56 L 64 66 C 58 72, 48 72, 42 66 C 36 60, 36 50, 42 44 L 52 34"
        stroke={accent}
        strokeWidth={4.5}
        strokeLinecap="round"
      />
    </svg>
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
  calc_press: {"dur":0.055,"f0":760,"f1":240,"wave":"sine","toneVol":0.46,"toneDecay":52,"noiseF0":1500,"noiseF1":850,"noiseQ":1.4,"noiseVol":0.26,"noiseDecay":68,"gain":0.7},
  data_flow: {"dur":0.24,"f0":420,"f1":880,"wave":"sine","toneVol":0.26,"toneDecay":11,"noiseF0":420,"noiseF1":1750,"noiseQ":2,"noiseVol":0.38,"noiseDecay":12,"gain":0.66},
  msg_bubble: {"dur":0.13,"f0":523.25,"f1":784,"wave":"sine","toneVol":0.48,"toneDecay":22,"f2":1046.5,"f2Vol":0.16,"f2Delay":0.015,"f2Decay":28,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'calc_press', frame: 12, vol: 0.44 }, // 第 1 步动作节点激活
  { name: 'data_flow', frame: 32, vol: 0.46 }, // 虚线弧形箭头向第 2 步描边推进
  { name: 'calc_press', frame: 42, vol: 0.48, rate: 1.06 }, // 第 2 步动作节点激活
  { name: 'data_flow', frame: 66, vol: 0.48 }, // 动作链路向终点手机推进
  { name: 'msg_bubble', frame: 78, vol: 0.66 }, // 终点手机实时亮出毫秒级结果回执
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

export default function HorizontalFlowChain(props?: HorizontalFlowChainProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const question = props?.question ?? CONFIG.question;
  const nodes = props?.nodes ?? CONFIG.nodes;
  const connectors = props?.connectors ?? CONFIG.connectors;
  const triggerFrames = props?.triggerFrames ?? CONFIG.triggerFrames;
  const palette = props?.palette ?? CONFIG.palette;

  const titleP = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const nodeLayouts = [
    { left: 74, top: 186, width: 152 },
    { left: 360, top: 186, width: 170 },
    { left: 682, top: 132, width: 156 },
  ];

  const arrowLayouts = [
    { left: 234, top: 190 },
    { left: 540, top: 190 },
  ];

  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(180deg, #F7F9FC 0%, #EEF2F7 65%, #E3EAF3 100%)',
        fontFamily:
          '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif',
        overflow: 'hidden',
      }}
    >
      <svg
        width={960}
        height={540}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <defs>
          <pattern id="tsk-grid-flow" width={24} height={24} patternUnits="userSpaceOnUse">
            <path
              d="M 10 12 H 14 M 12 10 V 14"
              stroke="rgba(37, 99, 235, 0.11)"
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect width={960} height={540} fill="url(#tsk-grid-flow)" />
      </svg>

      {/* 顶部左对齐标题 */}
      <div
        style={{
          position: 'absolute',
          left: 70,
          top: 56,
          fontSize: 24,
          fontWeight: 900,
          color: palette.ink,
          letterSpacing: '-0.3px',
          opacity: titleP,
          transform: `translate3d(0, ${((1 - titleP) * 10).toFixed(2)}px, 0)`,
        }}
      >
        {question}
      </div>

      {/* 三个动作节点 */}
      {nodes.slice(0, 3).map((node, idx) => {
        const triggerF = triggerFrames[idx] ?? idx * 32;
        const reached = frame >= triggerF;
        const pop = reached
          ? spring({
              frame: frame - triggerF,
              fps,
              config: { damping: 16, stiffness: 170, mass: 0.85 },
            })
          : 0;

        const opacity = reached ? 0.24 + 0.76 * clamp01(pop * 1.2) : 0.24;
        const scale = reached ? 0.96 + 0.04 * pop : 0.96;
        const pos = nodeLayouts[idx];

        if (node.icon === 'phone') {
          const latencyMs = reached
            ? Math.round(
                interpolate(frame, [triggerF, triggerF + 18], [180, 28], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                  easing: Easing.out(Easing.cubic),
                }),
              )
            : 180;

          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: pos.left,
                top: pos.top,
                width: pos.width,
                height: 250,
                backgroundColor: '#FFFFFF',
                border: `4.5px solid ${palette.ink}`,
                borderRadius: 22,
                boxShadow: reached ? '0 16px 34px rgba(24, 24, 27, 0.16)' : 'none',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 14,
                opacity,
                transform: `scale(${scale.toFixed(4)})`,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: 10,
                  width: 44,
                  height: 7,
                  backgroundColor: palette.ink,
                  borderRadius: 999,
                }}
              />
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 800,
                  color: palette.muted,
                  letterSpacing: '0.8px',
                }}
              >
                {node.phoneHeader || node.title}
              </div>
              <div
                style={{
                  marginTop: 10,
                  fontSize: 38,
                  fontWeight: 900,
                  color: palette.red,
                  lineHeight: 1,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {reached ? `${latencyMs}ms` : node.phoneCode}
              </div>
              <div
                style={{
                  marginTop: 18,
                  padding: '4px 10px',
                  borderRadius: 999,
                  backgroundColor: reached ? '#F0FDF4' : '#F1F5F9',
                  fontSize: 11,
                  fontWeight: 800,
                  color: reached ? palette.green : '#64748B',
                  whiteSpace: 'nowrap',
                }}
              >
                {node.phoneStatus || node.subtitle}
              </div>
            </div>
          );
        }

        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: pos.left,
              top: pos.top,
              width: pos.width,
              textAlign: 'center',
              opacity,
              transform: `scale(${scale.toFixed(4)})`,
            }}
          >
            {renderFlowIcon(node.icon, reached, palette)}
            <div
              style={{
                marginTop: 14,
                fontSize: 17,
                fontWeight: 900,
                color: palette.ink,
                whiteSpace: 'nowrap',
              }}
            >
              {node.title}
            </div>
            <div
              style={{
                marginTop: 5,
                fontSize: 12,
                fontWeight: 600,
                color: palette.muted,
                whiteSpace: 'nowrap',
              }}
            >
              {node.subtitle}
            </div>
          </div>
        );
      })}

      {/* 两条虚线弧形箭头 */}
      {connectors.slice(0, 2).map((label, cIdx) => {
        const startC = Math.max(4, (triggerFrames[cIdx + 1] ?? 40) - 10);
        const grow = interpolate(frame, [startC, startC + 16], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.cubic),
        });
        const pos = arrowLayouts[cIdx];
        const alpha = 0.24 + 0.76 * grow;

        return (
          <div
            key={cIdx}
            style={{
              position: 'absolute',
              left: pos.left,
              top: pos.top,
              width: 122,
              height: 62,
              opacity: alpha,
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: 2,
                width: 122,
                textAlign: 'center',
                fontSize: 12.5,
                fontWeight: 900,
                color: palette.red,
              }}
            >
              {label}
            </div>
            <svg
              width={122}
              height={44}
              viewBox="0 0 230 80"
              fill="none"
              style={{ marginTop: 18, overflow: 'visible' }}
            >
              <path
                d="M 12 36 Q 115 10 212 36"
                pathLength={100}
                stroke={palette.ink}
                strokeWidth={4.5}
                strokeDasharray="10 8"
                strokeLinecap="round"
                opacity={grow > 0.02 ? 1 : 0.25}
              />
              <path
                d="M 12 36 Q 115 10 212 36"
                pathLength={100}
                stroke={palette.red}
                strokeWidth={4.5}
                strokeDasharray="100"
                strokeDashoffset={100 * (1 - grow)}
                strokeLinecap="round"
                opacity={0.75}
              />
              <path
                d="M 192 22 L 216 37 L 190 48"
                stroke={palette.ink}
                strokeWidth={4.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={clamp01((grow - 0.55) / 0.45)}
              />
            </svg>
          </div>
        );
      })}
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
