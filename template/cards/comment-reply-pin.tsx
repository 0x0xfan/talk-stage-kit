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

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '评论区被问爆的一个问题，今天直接置顶讲清楚',
  userName: '实战观察员_阿杰',
  userMeta: '2 小时前 · 热评第 1',
  userLikes: 428,
  userText: '讲得很透！但普通人不懂写代码，这套自动履约工具到底能不能直接上手用？',
  authorName: '圣矾笔记',
  authorBadge: '作者置顶回复',
  replyText: '完全不用自己从零写代码！我已经把现成参数模板和对照表整理好了，新手按 3 步填好就能直接跑通。',
  pinLinkText: '📌 置顶链接 · 《全自动履约模板 & 选品核对清单》',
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
  msg_bubble: {"dur":0.13,"f0":523.25,"f1":784,"wave":"sine","toneVol":0.48,"toneDecay":22,"f2":1046.5,"f2Vol":0.16,"f2Delay":0.015,"f2Decay":28,"gain":0.68},
  mouse_click: {"dur":0.038,"f0":1100,"f1":340,"wave":"triangle","toneVol":0.32,"toneDecay":74,"noiseF0":2500,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.44,"noiseDecay":86,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'msg_bubble', frame: 12, vol: 0.54 }, // 高赞质疑评论气泡弹出
  { name: 'msg_bubble', frame: 36, vol: 0.56, rate: 1.06 }, // 作者硬核解答回复滑出
  { name: 'mouse_click', frame: 64, vol: 0.62 }, // 点亮「置顶作者回复」红标锁定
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

export default function CommentReplyPin(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const commentPop = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  const replyPop = spring({
    frame: Math.max(0, frame - 36),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  const pinPop = spring({
    frame: Math.max(0, frame - 64),
    fps,
    config: { damping: 13, stiffness: 190 },
  });

  const likeCount = Math.round(
    interpolate(frame, [14, 44], [380, cfg.userLikes], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    }),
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
          background: '#EEF2F7',
          backgroundImage:
            'linear-gradient(rgba(15,23,42,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.045) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 160,
            right: 160,
            fontSize: 54,
            fontWeight: 900,
            color: '#0F172A',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Main comment thread card */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            top: 198,
            width: 1600,
            borderRadius: 28,
            background: '#FFFFFF',
            border: '1.5px solid #DCE3EE',
            boxShadow: '0 24px 60px rgba(15, 23, 42, 0.08)',
            padding: '48px 56px',
            boxSizing: 'border-box',
            opacity: commentPop,
            transform: `translateY(${(1 - commentPop) * 22}px)`,
          }}
        >
          {/* User comment block */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 26 }}>
            <div
              style={{
                width: 82,
                height: 82,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #38BDF8, #2563EB)',
                color: '#FFFFFF',
                fontSize: 34,
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              杰
            </div>

            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <span style={{ fontSize: 30, fontWeight: 900, color: '#0F172A' }}>
                    {cfg.userName}
                  </span>
                  <span
                    style={{
                      padding: '4px 14px',
                      borderRadius: 999,
                      background: '#FEF3C7',
                      color: '#B45309',
                      fontSize: 19,
                      fontWeight: 900,
                    }}
                  >
                    {cfg.userMeta}
                  </span>
                </div>

                <div
                  style={{
                    padding: '6px 18px',
                    borderRadius: 999,
                    background: '#FEF2F2',
                    color: '#EF4444',
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 23,
                    fontWeight: 900,
                  }}
                >
                  ♥ {likeCount}
                </div>
              </div>

              <div
                style={{
                  fontSize: 36,
                  fontWeight: 800,
                  color: '#1E293B',
                  lineHeight: 1.48,
                  marginTop: 16,
                }}
              >
                {cfg.userText}
              </div>
            </div>
          </div>

          {/* Indented Author Pinned Reply */}
          <div
            style={{
              marginTop: 38,
              marginLeft: 108,
              padding: '34px 40px',
              borderRadius: 22,
              background: '#F8FAFC',
              borderLeft: '6px solid #D9481E',
              borderTop: '1.5px solid #E2E8F0',
              borderRight: '1.5px solid #E2E8F0',
              borderBottom: '1.5px solid #E2E8F0',
              opacity: replyPop,
              transform: `translateY(${(1 - replyPop) * 20}px)`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: '50%',
                  background: '#0F172A',
                  color: '#FACC15',
                  fontSize: 22,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                答
              </div>
              <span style={{ fontSize: 28, fontWeight: 900, color: '#0F172A' }}>
                {cfg.authorName}
              </span>
              <span
                style={{
                  padding: '5px 16px',
                  borderRadius: 999,
                  background: '#D9481E',
                  color: '#FFFFFF',
                  fontSize: 19,
                  fontWeight: 900,
                }}
              >
                {cfg.authorBadge}
              </span>
            </div>

            <div
              style={{
                fontSize: 32,
                fontWeight: 700,
                color: '#0F172A',
                lineHeight: 1.5,
                marginTop: 18,
              }}
            >
              {cfg.replyText}
            </div>

            {/* Pinned resource link strip */}
            <div
              style={{
                marginTop: 24,
                padding: '16px 26px',
                borderRadius: 14,
                background: 'rgba(37, 99, 235, 0.08)',
                border: '1.5px solid rgba(37, 99, 235, 0.35)',
                color: '#1D4ED8',
                fontSize: 25,
                fontWeight: 900,
                opacity: pinPop,
                transform: `scale(${0.92 + 0.08 * pinPop})`,
              }}
            >
              {cfg.pinLinkText}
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
