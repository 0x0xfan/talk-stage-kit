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
};

export type ChatBubbleMsg = {
  side: 'buyer' | 'bot';
  text: string;
  tag?: string;
};

export type OrderCardEv = {
  step: string;
  title: string;
  detail: string;
  amount: string;
  accent: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_MSGS: ChatBubbleMsg[] = [
  { side: 'buyer', text: '在吗？标准年卡现在拍下多久能用？' },
  {
    side: 'bot',
    tag: 'AI 自动秒回',
    text: '24 小时全自动发货！拍下 3 秒直发兑换凭证，直接点下面链接即可 👇',
  },
  { side: 'buyer', text: '收到！已经付好了，秒到账真快 👍' },
];

const DEFAULT_ORDERS: OrderCardEv[] = [
  {
    step: '14:22:01',
    title: '买家拍下并完成实付',
    detail: '订单号 #88241 · 旗舰数字年卡',
    amount: '+¥168.00',
    accent: '#38BDF8',
  },
  {
    step: '14:22:02',
    title: 'API 自动校验并下发凭证',
    detail: '直充接口响应 0.8s · 扣成本 ¥38.00',
    amount: '已自动发货',
    accent: '#FBBF24',
  },
  {
    step: '14:22:04',
    title: '买家核销确认 · 净利落袋',
    detail: '零人工客服介入 · 自动记账归档',
    amount: '纯赚 ¥130.00',
    accent: '#10B981',
  },
];

export const CONFIG = {
  title: '顾客刚发一句咨询，后台 3 秒把单自动成交了',
  messages: DEFAULT_MSGS,
  orders: DEFAULT_ORDERS,
  footerStat: '全程 0 人工打字 · 耗时 3.0 秒',
  background: '#0B1120',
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
  msg_bubble: {"dur":0.13,"f0":523.25,"f1":784,"wave":"sine","toneVol":0.48,"toneDecay":22,"f2":1046.5,"f2Vol":0.16,"f2Delay":0.015,"f2Decay":28,"gain":0.68},
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'msg_bubble', frame: 14, vol: 0.56, rate: 0.96 }, // 顾客发起私聊咨询气泡弹出
  { name: 'msg_bubble', frame: 36, vol: 0.58, rate: 1.04 }, // 自动秒回并抛出拍单链接
  { name: 'toast_notify', frame: 44, vol: 0.52 }, // 右侧下单通知弹出
  { name: 'toast_notify', frame: 58, vol: 0.54, rate: 1.06 }, // 自动发码凭证送达
  { name: 'coin_cash', frame: 82, vol: 0.7 }, // 入账收款三连流达成印章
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

export default function OrderBubbleStream(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const panelPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const bridgeDraw = interpolate(frame, [38, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const stampPop = spring({
    frame: Math.max(0, frame - 82),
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
            'radial-gradient(ellipse 85% 75% at 50% 45%, #162238 0%, #0B1120 78%)',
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

        {/* Left panel: Chat dialogue */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            top: 204,
            width: 790,
            height: 756,
            borderRadius: 26,
            background: '#111827',
            border: '1.5px solid rgba(148,163,184,0.22)',
            boxShadow: '0 22px 54px rgba(0,0,0,0.48)',
            overflow: 'hidden',
            opacity: panelPop,
            transform: `translateY(${(1 - panelPop) * 20}px)`,
          }}
        >
          <div
            style={{
              height: 78,
              background: '#1E293B',
              borderBottom: '1px solid rgba(148,163,184,0.16)',
              padding: '0 32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: '50%',
                  background: '#10B981',
                  boxShadow: '0 0 10px #10B981',
                }}
              />
              <span style={{ fontSize: 27, fontWeight: 900, color: '#F8FAFC' }}>
                买家私聊窗口
              </span>
            </div>
            <span
              style={{
                padding: '5px 14px',
                borderRadius: 999,
                background: 'rgba(16,185,129,0.16)',
                color: '#34D399',
                fontSize: 19,
                fontWeight: 800,
              }}
            >
              自动托管中
            </span>
          </div>

          <div
            style={{
              padding: '34px 32px',
              display: 'flex',
              flexDirection: 'column',
              gap: 28,
            }}
          >
            {cfg.messages.map((m, mi) => {
              const mp = spring({
                frame: Math.max(0, frame - (14 + mi * 22)),
                fps,
                config: { damping: 14, stiffness: 175 },
              });
              const isBot = m.side === 'bot';
              return (
                <div
                  key={`cm-${mi}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isBot ? 'flex-end' : 'flex-start',
                    opacity: mp,
                    transform: `translateY(${(1 - mp) * 18}px)`,
                  }}
                >
                  {m.tag && (
                    <span
                      style={{
                        fontSize: 17,
                        fontWeight: 900,
                        color: '#34D399',
                        marginBottom: 8,
                      }}
                    >
                      ⚡ {m.tag}
                    </span>
                  )}
                  <div
                    style={{
                      maxWidth: '84%',
                      padding: '22px 26px',
                      borderRadius: isBot ? '22px 6px 22px 22px' : '6px 22px 22px 22px',
                      background: isBot ? '#059669' : '#1F2937',
                      border: isBot
                        ? '1px solid #34D399'
                        : '1px solid rgba(148,163,184,0.2)',
                      color: '#F8FAFC',
                      fontSize: 25,
                      fontWeight: 700,
                      lineHeight: 1.45,
                      boxShadow: '0 8px 20px rgba(0,0,0,0.25)',
                    }}
                  >
                    {m.text}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Center trigger beam */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <line
            x1={900}
            y1={560}
            x2={900 + 120 * bridgeDraw}
            y2={560}
            stroke="#34D399"
            strokeWidth={6}
            strokeDasharray="10 8"
          />
          {bridgeDraw > 0.8 && (
            <polygon points="1024,560 1002,546 1002,574" fill="#34D399" opacity={bridgeDraw} />
          )}
        </svg>

        {/* Right panel: Order stream */}
        <div
          style={{
            position: 'absolute',
            left: 1020,
            top: 204,
            width: 790,
            height: 756,
            borderRadius: 26,
            background: '#0F172A',
            border: '1.5px solid rgba(52,211,153,0.32)',
            boxShadow: '0 22px 54px rgba(0,0,0,0.48)',
            padding: '30px 32px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: panelPop,
            transform: `translateY(${(1 - panelPop) * 20}px)`,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 28, fontWeight: 900, color: '#F8FAFC' }}>
              实时成交订单气泡流
            </span>
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 20,
                fontWeight: 800,
                color: '#38BDF8',
              }}
            >
              LIVE STREAM
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {cfg.orders.map((ord, oi) => {
              const op = spring({
                frame: Math.max(0, frame - (42 + oi * 14)),
                fps,
                config: { damping: 14, stiffness: 180 },
              });
              const isLast = oi === cfg.orders.length - 1;
              return (
                <div
                  key={`ord-${oi}`}
                  style={{
                    borderRadius: 20,
                    background: isLast
                      ? 'linear-gradient(135deg, rgba(16,185,129,0.22) 0%, rgba(30,41,59,0.92) 75%)'
                      : 'rgba(30, 41, 59, 0.85)',
                    border: `2px solid ${ord.accent}66`,
                    padding: '22px 26px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    opacity: op,
                    transform: `translateX(${(1 - op) * 26}px)`,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: cfg.monoFontFamily,
                        fontSize: 18,
                        fontWeight: 800,
                        color: ord.accent,
                      }}
                    >
                      {ord.step}
                    </div>
                    <div
                      style={{
                        fontSize: 27,
                        fontWeight: 900,
                        color: '#F8FAFC',
                        marginTop: 4,
                      }}
                    >
                      {ord.title}
                    </div>
                    <div
                      style={{
                        fontSize: 20,
                        fontWeight: 600,
                        color: '#94A3B8',
                        marginTop: 4,
                      }}
                    >
                      {ord.detail}
                    </div>
                  </div>
                  <div
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: isLast ? 30 : 25,
                      fontWeight: 900,
                      color: ord.accent,
                      flexShrink: 0,
                    }}
                  >
                    {ord.amount}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom verdict strip */}
          <div
            style={{
              height: 70,
              borderRadius: 16,
              background: '#059669',
              color: '#FFFFFF',
              fontSize: 26,
              fontWeight: 900,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 10px 28px rgba(5,150,105,0.4)',
              opacity: stampPop,
              transform: `scale(${0.86 + 0.14 * stampPop})`,
            }}
          >
            ✓ {cfg.footerStat}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
