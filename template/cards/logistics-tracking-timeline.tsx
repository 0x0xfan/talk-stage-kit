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

export type TrackingNode = {
  elapsed: string;
  title: string;
  desc: string;
  badge?: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_NODES: TrackingNode[] = [
  {
    elapsed: '0.0s',
    title: '买家付款成功 · 触发订单回调',
    desc: '系统瞬间接收规格与充值账号信息',
  },
  {
    elapsed: '0.4s',
    title: '智能风控校验通过',
    desc: '自动排查异常黑名单与重复拍单',
  },
  {
    elapsed: '1.2s',
    title: '源头直连通道发码回执',
    desc: 'API 自动下发官方兑换凭证并回传单号',
  },
  {
    elapsed: '1.8s',
    title: '自动标记发货 · 净利入账归档',
    desc: '全程零人工客服介入，自动完成台账登记',
    badge: '✓ 已履约完结',
  },
];

export const CONFIG = {
  eyebrow: 'REAL-TIME FULFILLMENT',
  title: '一笔订单从付款到交付，一共只要 1.8 秒',
  subtitle: '没有漫长等待，也不用半夜爬起来手动发卡密，全链路按毫秒自动闭环。',
  orderId: 'NO.2026-89041',
  amount: '实付 ¥168.00',
  nodes: DEFAULT_NODES,
  background: '#EEF2F7',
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
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'check_ok', frame: 16, vol: 0.46, rate: 0.94 }, // 节点 1 下单锁定亮灯
  { name: 'check_ok', frame: 32, vol: 0.48, rate: 0.99 }, // 节点 2 API 校验亮灯
  { name: 'check_ok', frame: 48, vol: 0.5, rate: 1.04 }, // 节点 3 凭证下发亮灯
  { name: 'coin_cash', frame: 64, vol: 0.66 }, // 节点 4 核销入账毫秒达成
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

export default function LogisticsTrackingTimeline(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const leftPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const cardPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const lineProg = interpolate(frame, [16, 74], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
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
          background: '#EEF2F7',
          backgroundImage:
            'linear-gradient(rgba(15,23,42,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.045) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Left editorial verdict */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 250,
            width: 650,
            opacity: leftPop,
            transform: `translateY(${(1 - leftPop) * 20}px)`,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '8px 20px',
              borderRadius: 999,
              background: 'rgba(5, 150, 105, 0.12)',
              color: '#047857',
              fontFamily: cfg.monoFontFamily,
              fontSize: 20,
              fontWeight: 900,
              marginBottom: 22,
            }}
          >
            实时履约轨迹追踪
          </div>

          <div
            style={{
              fontSize: 64,
              fontWeight: 900,
              color: '#0F172A',
              lineHeight: 1.18,
              letterSpacing: '-0.02em',
            }}
          >
            {cfg.title}
          </div>

          <div
            style={{
              fontSize: 28,
              fontWeight: 600,
              color: '#475569',
              lineHeight: 1.55,
              marginTop: 28,
            }}
          >
            {cfg.subtitle}
          </div>

          <div
            style={{
              marginTop: 46,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 18,
              padding: '18px 30px',
              borderRadius: 18,
              background: '#0F172A',
              color: '#F8FAFC',
              boxShadow: '0 14px 32px rgba(15,23,42,0.18)',
            }}
          >
            <span style={{ fontSize: 24, fontWeight: 700, color: '#94A3B8' }}>
              平均端到端耗时
            </span>
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 42,
                fontWeight: 900,
                color: '#34D399',
              }}
            >
              1.8 秒
            </span>
          </div>
        </div>

        {/* Right tracking detail card */}
        <div
          style={{
            position: 'absolute',
            left: 840,
            top: 108,
            width: 970,
            height: 864,
            borderRadius: 28,
            background: '#FFFFFF',
            border: '1.5px solid #DCE3EE',
            boxShadow: '0 24px 60px rgba(15, 23, 42, 0.08)',
            overflow: 'hidden',
            opacity: cardPop,
            transform: `translateX(${(1 - cardPop) * 24}px)`,
          }}
        >
          {/* Card top summary header */}
          <div
            style={{
              height: 112,
              background: '#0F172A',
              padding: '0 42px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 20,
                  fontWeight: 700,
                  color: '#94A3B8',
                }}
              >
                订单追踪号 · {cfg.orderId}
              </div>
              <div
                style={{
                  fontSize: 30,
                  fontWeight: 900,
                  color: '#F8FAFC',
                  marginTop: 4,
                }}
              >
                标准数字年卡 · 自动直充
              </div>
            </div>
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 34,
                fontWeight: 900,
                color: '#34D399',
              }}
            >
              {cfg.amount}
            </div>
          </div>

          {/* Timeline body */}
          <div style={{ position: 'relative', padding: '48px 48px 40px' }}>
            {/* Base track line */}
            <div
              style={{
                position: 'absolute',
                left: 196,
                top: 76,
                width: 5,
                height: 516,
                background: '#E2E8F0',
                borderRadius: 3,
              }}
            />
            {/* Active green line */}
            <div
              style={{
                position: 'absolute',
                left: 196,
                top: 76,
                width: 5,
                height: 516 * lineProg,
                background: 'linear-gradient(180deg, #38BDF8 0%, #10B981 100%)',
                borderRadius: 3,
              }}
            />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 58 }}>
              {cfg.nodes.map((nd, ni) => {
                const np = spring({
                  frame: Math.max(0, frame - (16 + ni * 16)),
                  fps,
                  config: { damping: 14, stiffness: 180 },
                });
                const isLast = ni === cfg.nodes.length - 1;
                const dotColor = isLast ? '#10B981' : '#2563EB';

                return (
                  <div
                    key={`tn-${ni}`}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 34,
                      opacity: np,
                      transform: `translateY(${(1 - np) * 14}px)`,
                    }}
                  >
                    <div
                      style={{
                        width: 112,
                        textAlign: 'right',
                        fontFamily: cfg.monoFontFamily,
                        fontSize: 25,
                        fontWeight: 900,
                        color: isLast ? '#059669' : '#475569',
                        paddingTop: 6,
                        flexShrink: 0,
                      }}
                    >
                      +{nd.elapsed}
                    </div>

                    <div
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: '50%',
                        background: isLast ? '#10B981' : '#FFFFFF',
                        border: `5px solid ${dotColor}`,
                        boxShadow: isLast
                          ? '0 0 0 8px rgba(16,185,129,0.18)'
                          : '0 4px 12px rgba(37,99,235,0.18)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 20,
                        fontWeight: 900,
                        color: isLast ? '#FFFFFF' : '#2563EB',
                        flexShrink: 0,
                        zIndex: 2,
                      }}
                    >
                      {isLast ? '✓' : ''}
                    </div>

                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <span
                          style={{
                            fontSize: 30,
                            fontWeight: 900,
                            color: isLast ? '#047857' : '#0F172A',
                          }}
                        >
                          {nd.title}
                        </span>
                        {nd.badge && (
                          <span
                            style={{
                              padding: '4px 14px',
                              borderRadius: 999,
                              background: '#059669',
                              color: '#FFFFFF',
                              fontSize: 18,
                              fontWeight: 900,
                            }}
                          >
                            {nd.badge}
                          </span>
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: 22,
                          fontWeight: 600,
                          color: '#64748B',
                          marginTop: 8,
                        }}
                      >
                        {nd.desc}
                      </div>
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
