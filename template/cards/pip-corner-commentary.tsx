import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  Audio,
  Sequence,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

function resolveSrc(src?: string): string {
  if (!src) return '';
  if (src.startsWith('data:') || src.startsWith('blob:') || src.startsWith('/')) return src;
  return staticFile(src);
}

export const CONFIG = {
  title: '前台一键触发，后台窗口实时联动响应',
  mainSrc: '',
  pipSrc: '',
  mainHead: '客户提交需求表单',
  mainSub: '订单号 #9042 · 标准套餐 ¥128',
  pipTitle: '后台自动履约回执',
  pipValue: '0.4s 完成',
  pipNote: '凭证已自动下发至用户端',
  accentColor: '#38BDF8',
  background: '#0B1120',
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
  data_flow: {"dur":0.24,"f0":420,"f1":880,"wave":"sine","toneVol":0.26,"toneDecay":11,"noiseF0":420,"noiseF1":1750,"noiseQ":2,"noiseVol":0.38,"noiseDecay":12,"gain":0.66},
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'data_flow', frame: 28, vol: 0.42 }, // 牵引连线从主窗伸向右下角
  { name: 'toast_notify', frame: 34, vol: 0.58 }, // 高对比画中画特写小窗弹出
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

export default function PipCornerCommentary(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const mainPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const slowZoom = interpolate(frame, [0, 120], [1, 1.045], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const pipPop = spring({
    frame: Math.max(0, frame - 32),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  const linkP = interpolate(frame, [26, 46], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const mainImg = resolveSrc(cfg.mainSrc);
  const pipImg = resolveSrc(cfg.pipSrc);
  const triggered = frame >= 48;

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
          background: 'radial-gradient(ellipse 85% 75% at 45% 45%, #162238 0%, #090E1A 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 76,
            left: 140,
            right: 140,
            fontSize: 56,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: mainPop,
            transform: `translateY(${(1 - mainPop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Main Viewport */}
        <div
          style={{
            position: 'absolute',
            left: 140,
            top: 190,
            width: 1280,
            height: 700,
            borderRadius: 24,
            background: '#111827',
            border: '1.5px solid rgba(148, 163, 184, 0.24)',
            boxShadow: '0 28px 72px rgba(0, 0, 0, 0.52)',
            overflow: 'hidden',
            opacity: mainPop,
            transform: `scale(${(0.95 + 0.05 * mainPop) * slowZoom})`,
          }}
        >
          {mainImg ? (
            <Img
              src={mainImg}
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          ) : (
            <div style={{ padding: '44px 54px', display: 'flex', flexDirection: 'column', gap: 28 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 36, fontWeight: 900, color: '#F8FAFC' }}>
                  {cfg.mainHead}
                </span>
                <span
                  style={{
                    padding: '8px 20px',
                    borderRadius: 999,
                    background: triggered ? 'rgba(16,185,129,0.2)' : 'rgba(56,189,248,0.16)',
                    border: `1.5px solid ${triggered ? '#34D399' : '#38BDF8'}`,
                    color: triggered ? '#34D399' : '#38BDF8',
                    fontSize: 24,
                    fontWeight: 800,
                  }}
                >
                  {triggered ? '✓ 回调已发出' : '等待触发'}
                </span>
              </div>
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 28,
                  fontWeight: 700,
                  color: '#94A3B8',
                }}
              >
                {cfg.mainSub}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginTop: 12 }}>
                <div
                  style={{
                    height: 220,
                    borderRadius: 18,
                    background: '#1E293B',
                    padding: 28,
                    boxSizing: 'border-box',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: 24, fontWeight: 700, color: '#94A3B8' }}>
                    订单核验状态
                  </span>
                  <span style={{ fontSize: 42, fontWeight: 900, color: '#F8FAFC' }}>
                    校验通过
                  </span>
                </div>
                <div
                  style={{
                    height: 220,
                    borderRadius: 18,
                    background: triggered ? 'rgba(16, 185, 129, 0.14)' : '#1E293B',
                    border: triggered
                      ? '2px solid #34D399'
                      : '1px solid rgba(148,163,184,0.16)',
                    padding: 28,
                    boxSizing: 'border-box',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: 24, fontWeight: 700, color: '#94A3B8' }}>
                    回调触发动作
                  </span>
                  <span
                    style={{
                      fontSize: 40,
                      fontWeight: 900,
                      color: triggered ? '#34D399' : '#38BDF8',
                    }}
                  >
                    {triggered ? '自动派单成功' : '准备发送指令'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Connecting Callout Line */}
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 15 }}
        >
          <path
            d="M 1050 530 L 1220 530 L 1220 595"
            fill="none"
            stroke="#FACC15"
            strokeWidth={4}
            strokeDasharray="10 8"
            opacity={linkP}
          />
          <circle cx={1050} cy={530} r={10 * linkP} fill="#FACC15" />
        </svg>

        {/* Corner PIP Window */}
        <div
          style={{
            position: 'absolute',
            right: 120,
            bottom: 125,
            width: 620,
            height: 360,
            borderRadius: 24,
            background: '#18181B',
            border: '3px solid #FACC15',
            boxShadow: '0 28px 72px rgba(0, 0, 0, 0.72)',
            padding: '34px 40px',
            boxSizing: 'border-box',
            zIndex: 25,
            opacity: pipPop,
            transform: `scale(${0.75 + 0.25 * pipPop}) translateY(${(1 - pipPop) * 24}px)`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          {pipImg ? (
            <Img src={pipImg} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 30, fontWeight: 900, color: '#FEF08A' }}>
                  {cfg.pipTitle}
                </span>
                <span
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: '50%',
                    background: triggered ? '#34D399' : '#F59E0B',
                    boxShadow: '0 0 14px #34D399',
                  }}
                />
              </div>

              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 82,
                  fontWeight: 900,
                  lineHeight: 1,
                  color: '#34D399',
                }}
              >
                {cfg.pipValue}
              </div>

              <div style={{ fontSize: 28, fontWeight: 700, color: '#CBD5E1' }}>
                {cfg.pipNote}
              </div>
            </>
          )}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
