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

export type TreeNodeItem = {
  depth: number;
  name: string;
  kind: 'folder' | 'file';
  tag?: string;
  target?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_TREE: TreeNodeItem[] = [
  { depth: 0, name: 'auto-commerce-kit/', kind: 'folder' },
  { depth: 1, name: 'prompts/', kind: 'folder' },
  { depth: 2, name: 'customer-reply.md', kind: 'file', tag: '客服话术' },
  { depth: 1, name: 'workflows/', kind: 'folder' },
  { depth: 2, name: 'auto-pricing.yaml', kind: 'file', tag: '核心定价', target: true },
  { depth: 2, name: 'webhook-dispatch.ts', kind: 'file', tag: '秒级发货' },
  { depth: 1, name: 'ledger-template.csv', kind: 'file', tag: '利润台账' },
];

export const CONFIG = {
  title: '整套自动化工程包，核心就看这 1 个规则文件',
  tree: DEFAULT_TREE,
  previewPath: 'workflows/auto-pricing.yaml',
  previewHeadline: '智能毛利锁死与动态改价引擎',
  previewNotes: [
    ['最低净利率护城河', '低于 35% 自动拦截不下架'],
    ['竞品实时跟价策略', '保持比均价低 ¥1 且保底赚 ¥18'],
    ['上游断货熔断保护', '库存 < 5 自动切备用直采通道'],
  ],
  previewBadge: '复制即跑 · 零手动配置',
  background: '#0B101B',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.6,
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
  mouse_click: {"dur":0.038,"f0":1100,"f1":340,"wave":"triangle","toneVol":0.32,"toneDecay":74,"noiseF0":2500,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.44,"noiseDecay":86,"gain":0.68},
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'mouse_click', frame: 14, vol: 0.36, rate: 0.94 }, // IDE 目录节点 #1 展开
  { name: 'mouse_click', frame: 22, vol: 0.36, rate: 0.99 }, // IDE 目录节点 #2 展开
  { name: 'mouse_click', frame: 30, vol: 0.36, rate: 1.04 }, // IDE 目录节点 #3 展开
  { name: 'mouse_click', frame: 38, vol: 0.36, rate: 1.09 }, // IDE 目录节点 #4 展开
  { name: 'toast_notify', frame: 56, vol: 0.58 }, // 锁定核心配置文件并切出右侧摘要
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
}> = ({ volume = 0.6, overrides }) => {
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

export default function FileTreeReveal(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const idePop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const lockPhase = interpolate(frame, [52, 70], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const rightPop = spring({
    frame: Math.max(0, frame - 56),
    fps,
    config: { damping: 15, stiffness: 170 },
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
            'radial-gradient(ellipse 85% 75% at 50% 45%, #162038 0%, #0B101B 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 110,
            right: 110,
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

        {/* IDE window */}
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
            boxShadow: '0 28px 70px rgba(0,0,0,0.58)',
            display: 'flex',
            overflow: 'hidden',
            opacity: idePop,
            transform: `translateY(${(1 - idePop) * 20}px)`,
          }}
        >
          {/* Left Explorer tree */}
          <div
            style={{
              width: 720,
              background: '#0C1220',
              borderRight: '1.5px solid rgba(148,163,184,0.18)',
              padding: '28px 26px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 19,
                fontWeight: 800,
                color: '#64748B',
                letterSpacing: '0.06em',
                marginBottom: 20,
                paddingLeft: 12,
              }}
            >
              EXPLORER · PROJECT STRUCTURE
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {cfg.tree.map((node, ni) => {
                const np = spring({
                  frame: Math.max(0, frame - (12 + ni * 5)),
                  fps,
                  config: { damping: 16, stiffness: 175 },
                });
                const isTgt = Boolean(node.target);
                const activeBg = isTgt
                  ? `rgba(37, 99, 235, ${0.28 * lockPhase})`
                  : 'transparent';

                return (
                  <div
                    key={`tn-${ni}`}
                    style={{
                      height: 74,
                      borderRadius: 14,
                      background: activeBg,
                      border:
                        isTgt && lockPhase > 0.2
                          ? `2px solid rgba(96, 165, 250, ${lockPhase})`
                          : '1px solid transparent',
                      paddingLeft: 18 + node.depth * 42,
                      paddingRight: 18,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      opacity: np,
                      transform: `translateX(${(1 - np) * -16}px)`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <span style={{ fontSize: 24 }}>
                        {node.kind === 'folder' ? '📂' : isTgt ? '⚡' : '📄'}
                      </span>
                      <span
                        style={{
                          fontFamily: cfg.monoFontFamily,
                          fontSize: 25,
                          fontWeight: isTgt || node.kind === 'folder' ? 900 : 600,
                          color: isTgt
                            ? '#FFFFFF'
                            : node.kind === 'folder'
                              ? '#93C5FD'
                              : '#CBD5E1',
                        }}
                      >
                        {node.name}
                      </span>
                    </div>

                    {node.tag && (
                      <span
                        style={{
                          padding: '4px 12px',
                          borderRadius: 999,
                          background: isTgt
                            ? '#2563EB'
                            : 'rgba(148, 163, 184, 0.14)',
                          color: isTgt ? '#FFFFFF' : '#94A3B8',
                          fontSize: 18,
                          fontWeight: 800,
                        }}
                      >
                        {node.tag}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right File detail preview */}
          <div
            style={{
              flex: 1,
              padding: '40px 48px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              opacity: rightPop,
              transform: `translateX(${(1 - rightPop) * 24}px)`,
            }}
          >
            <div>
              <div
                style={{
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
                    color: '#60A5FA',
                  }}
                >
                  {cfg.previewPath}
                </span>
                <span
                  style={{
                    padding: '6px 18px',
                    borderRadius: 999,
                    background: 'rgba(16,185,129,0.18)',
                    border: '1px solid #34D399',
                    color: '#34D399',
                    fontSize: 20,
                    fontWeight: 900,
                  }}
                >
                  {cfg.previewBadge}
                </span>
              </div>

              <div
                style={{
                  fontSize: 42,
                  fontWeight: 900,
                  color: '#F8FAFC',
                  marginTop: 22,
                }}
              >
                {cfg.previewHeadline}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              {cfg.previewNotes.map(([nk, nv], nki) => {
                const itemPop = spring({
                  frame: Math.max(0, frame - (62 + nki * 8)),
                  fps,
                  config: { damping: 15, stiffness: 175 },
                });
                return (
                  <div
                    key={`pn-${nki}`}
                    style={{
                      borderRadius: 18,
                      background: 'rgba(30, 41, 59, 0.78)',
                      border: '1.5px solid rgba(96, 165, 250, 0.28)',
                      padding: '24px 30px',
                      opacity: itemPop,
                      transform: `translateY(${(1 - itemPop) * 14}px)`,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 24,
                        fontWeight: 900,
                        color: '#93C5FD',
                      }}
                    >
                      {nk}
                    </div>
                    <div
                      style={{
                        fontSize: 26,
                        fontWeight: 700,
                        color: '#F1F5F9',
                        marginTop: 8,
                      }}
                    >
                      {nv}
                    </div>
                  </div>
                );
              })}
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
