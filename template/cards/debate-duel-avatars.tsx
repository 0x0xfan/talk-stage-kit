import React, { useMemo } from 'react';
import {
  AbsoluteFill,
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

export const CONFIG = {
  title: '两种截然不同的思维，直接决定了你能不能赚到钱',
  leftName: '跟风玩家 · 表层直觉',
  leftQuote: '“同行卖 39，那我就标 19 块 9，\n薄利多销肯定能抢光订单！”',
  leftTag: '越卖越亏',
  rightName: '操盘高手 · 算总账思维',
  rightQuote: '“把 19 块当筛选器，\n真正靠后端自动化复购连赚半年！”',
  rightTag: '稳拿复利',
  verdict: '决定胜负的从来不是首单低价，而是后端有没有留存结构',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,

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
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'msg_bubble', frame: 16, vol: 0.56, rate: 0.94 }, // 左侧匿名头像抛出外行直觉观点
  { name: 'msg_bubble', frame: 52, vol: 0.58, rate: 1.06 }, // 右侧实战头像针锋相对反驳
  { name: 'pen_scribble', frame: 68, vol: 0.56 }, // 红叉否决左侧直觉误区
  { name: 'stamp_thud', frame: 88, vol: 0.74 }, // 底部金边结论卡定音压阵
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

export default function DebateDuelAvatars(props?: Partial<typeof CONFIG>) {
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
    frame: Math.max(0, frame - 16),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  const rightP = spring({
    frame: Math.max(0, frame - 52),
    fps,
    config: { damping: 15, stiffness: 170 },
  });

  const refuteP = interpolate(frame, [66, 84], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const verdictP = spring({
    frame: Math.max(0, frame - 88),
    fps,
    config: { damping: 17, stiffness: 165 },
  });

  return (
    <AbsoluteFill style={{ background: '#0E121B', overflow: 'hidden' }}>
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
            'radial-gradient(circle at 22% 50%, rgba(239,68,68,0.12) 0%, transparent 45%), radial-gradient(circle at 78% 50%, rgba(16,185,129,0.14) 0%, transparent 45%), #0D111A',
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
            fontSize: 46,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Center VS divider */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 230,
            bottom: 240,
            width: 2,
            background: 'rgba(148, 163, 184, 0.2)',
            transform: 'translateX(-50%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 470,
            transform: 'translate(-50%, -50%)',
            width: 82,
            height: 82,
            borderRadius: '50%',
            background: '#1E293B',
            border: '3px solid #475569',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 28,
            fontWeight: 900,
            color: '#F8FAFC',
            zIndex: 4,
          }}
        >
          VS
        </div>

        {/* Left Actor & Speech Bubble */}
        <div
          style={{
            position: 'absolute',
            left: 115,
            top: 200,
            width: 760,
            opacity: leftP * (1 - refuteP * 0.32),
            transform: `translateX(${(1 - leftP) * -40}px)`,
          }}
        >
          {/* Speech Bubble */}
            <div
            style={{
              position: 'relative',
              padding: '38px 44px 82px',
              borderRadius: 28,
              background: 'rgba(30, 41, 59, 0.88)',
              border: '3px solid rgba(248, 113, 113, 0.55)',
              boxShadow: '0 22px 50px rgba(0,0,0,0.4)',
              marginBottom: 42,
            }}
          >
            <div
              style={{
                fontSize: 38,
                fontWeight: 800,
                color: '#F1F5F9',
                lineHeight: 1.48,
                whiteSpace: 'pre-line',
              }}
            >
              {cfg.leftQuote}
            </div>
            {/* Bubble tail */}
            <div
              style={{
                position: 'absolute',
                left: 84,
                bottom: -22,
                width: 34,
                height: 34,
                background: 'rgba(30, 41, 59, 0.96)',
                borderRight: '3px solid rgba(248, 113, 113, 0.55)',
                borderBottom: '3px solid rgba(248, 113, 113, 0.55)',
                transform: 'rotate(45deg)',
              }}
            />
            {/* Refute stamp */}
            <div
              style={{
                position: 'absolute',
                right: 32,
                bottom: 24,
                padding: '6px 18px',
                borderRadius: 10,
                background: '#DC2626',
                color: '#FFFFFF',
                fontSize: 24,
                fontWeight: 900,
                opacity: refuteP,
                transform: `scale(${0.8 + refuteP * 0.2})`,
              }}
            >
              ✕ {cfg.leftTag}
            </div>
          </div>

          {/* Left Avatar Row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 24, paddingLeft: 28 }}>
            <div
              style={{
                width: 112,
                height: 112,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #EF4444 0%, #991B1B 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '4px solid #FCA5A5',
                overflow: 'hidden',
              }}
            >
              <svg width="88" height="88" viewBox="0 0 100 100">
                <circle cx="50" cy="36" r="19" fill="#FEF2F2" />
                <path d="M 16 98 C 16 68, 28 58, 50 58 C 72 58, 84 68, 84 98 Z" fill="#FECACA" />
              </svg>
            </div>
            <div>
              <div style={{ fontSize: 32, fontWeight: 900, color: '#FCA5A5' }}>
                {cfg.leftName}
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#94A3B8', marginTop: 4 }}>
                只盯眼前一单毛利
              </div>
            </div>
          </div>
        </div>

        {/* Right Actor & Counter-Speech Bubble */}
        <div
          style={{
            position: 'absolute',
            right: 115,
            top: 200,
            width: 760,
            opacity: rightP,
            transform: `translateX(${(1 - rightP) * 40}px)`,
          }}
        >
          <div
            style={{
              position: 'relative',
              padding: '38px 44px 82px',
              borderRadius: 28,
              background: 'linear-gradient(145deg, rgba(6, 78, 59, 0.92) 0%, rgba(15, 23, 42, 0.96) 100%)',
              border: '3px solid #34D399',
              boxShadow: '0 24px 60px rgba(16, 185, 129, 0.25)',
              marginBottom: 42,
            }}
          >
            <div
              style={{
                fontSize: 38,
                fontWeight: 900,
                color: '#ECFDF5',
                lineHeight: 1.48,
                whiteSpace: 'pre-line',
              }}
            >
              {cfg.rightQuote}
            </div>
            <div
              style={{
                position: 'absolute',
                right: 84,
                bottom: -22,
                width: 34,
                height: 34,
                background: '#0F172A',
                borderRight: '3px solid #34D399',
                borderBottom: '3px solid #34D399',
                transform: 'rotate(45deg)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                right: 32,
                bottom: 24,
                padding: '6px 18px',
                borderRadius: 10,
                background: '#10B981',
                color: '#022C22',
                fontSize: 24,
                fontWeight: 900,
              }}
            >
              ✓ {cfg.rightTag}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 24,
              paddingRight: 28,
            }}
          >
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 32, fontWeight: 900, color: '#6EE7B7' }}>
                {cfg.rightName}
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#94A3B8', marginTop: 4 }}>
                布局高频复购全周期
              </div>
            </div>
            <div
              style={{
                width: 112,
                height: 112,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #10B981 0%, #047857 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '4px solid #A7F3D0',
                overflow: 'hidden',
              }}
            >
              <svg width="88" height="88" viewBox="0 0 100 100">
                <circle cx="50" cy="36" r="19" fill="#ECFDF5" />
                <path d="M 16 98 C 16 68, 28 58, 50 58 C 72 58, 84 68, 84 98 Z" fill="#A7F3D0" />
              </svg>
            </div>
          </div>
        </div>

        {/* Bottom Verdict Strip */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            right: 160,
            bottom: 72,
            padding: '24px 44px',
            borderRadius: 18,
            background: 'rgba(250, 204, 21, 0.14)',
            border: '2.5px solid #FACC15',
            textAlign: 'center',
            fontSize: 34,
            fontWeight: 900,
            color: '#FEFCE8',
            opacity: verdictP,
            transform: `translateY(${(1 - verdictP) * 20}px)`,
          }}
        >
          {cfg.verdict}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
