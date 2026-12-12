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
  riskCode: 'RISK-ALERT · #403',
  alertTitle: '高危动作警示：检测到非官方无限制并发脚本',
  riskDesc: '强行继续将直接触发平台风控限流、通道封禁，甚至扣罚店铺保证金。',
  safeBtn: '✓ 立即拦截 · 切合规限流通道',
  dangerBtn: '强行继续高危脚本',
  safeResultTitle: '✓ 高危隐患已拦截，已切换至官方合规通道',
  safeResultSub: '单日稳定安全跑单 · 零封控零扣罚风险',
  background: '#080C16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.74,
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
  alert_warn: {"dur":0.26,"f0":620,"f1":520,"wave":"triangle","toneVol":0.44,"toneDecay":12,"f2":310,"f2Vol":0.22,"f2Delay":0,"f2Decay":14,"pulseHz":11,"gain":0.74},
  mouse_click: {"dur":0.038,"f0":1100,"f1":340,"wave":"triangle","toneVol":0.32,"toneDecay":74,"noiseF0":2500,"noiseF1":1100,"noiseQ":1.7,"noiseVol":0.44,"noiseDecay":86,"gain":0.68},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'alert_warn', frame: 6, vol: 0.74 }, // 红色高危操作确认弹窗弹出告警
  { name: 'mouse_click', frame: 56, vol: 0.68 }, // 光标急转点击「立即拦截风险」
  { name: 'check_ok', frame: 64, vol: 0.66 }, // 系统瞬间切换回安全绿色状态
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
}> = ({ volume = 0.74, overrides }) => {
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

export default function WarningModalConfirm(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const modalPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 14, stiffness: 175 },
  });

  // Cursor moves to danger button (f14..30), hesitates & pivots to safe button (f34..56), clicks at f58
  const toDanger = interpolate(frame, [14, 30], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const toSafe = interpolate(frame, [34, 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const cx = 960 + toDanger * 280 - toSafe * 530;
  const cy = 780 - toDanger * 95 - Math.sin(toSafe * Math.PI) * 56;

  const clickRipple = interpolate(frame, [56, 72], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const safePhase = interpolate(frame, [60, 78], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const isSafe = frame >= 64;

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
          background: isSafe
            ? 'radial-gradient(ellipse 80% 70% at 50% 48%, #0E2B24 0%, #080C16 80%)'
            : 'radial-gradient(ellipse 80% 70% at 50% 48%, #2E131B 0%, #080C16 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Center Modal */}
        <div
          style={{
            position: 'absolute',
            left: 330,
            top: 190,
            width: 1260,
            height: 690,
            borderRadius: 32,
            background: '#0F172A',
            border: isSafe
              ? '3px solid #10B981'
              : '3px solid #EF4444',
            boxShadow: isSafe
              ? '0 32px 84px rgba(16, 185, 129, 0.25)'
              : '0 32px 84px rgba(239, 68, 68, 0.28)',
            padding: '54px 62px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: modalPop,
            transform: `scale(${0.86 + 0.14 * modalPop})`,
          }}
        >
          {/* Modal header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
            <div
              style={{
                width: 96,
                height: 96,
                borderRadius: 24,
                background: isSafe
                  ? 'rgba(16, 185, 129, 0.18)'
                  : 'rgba(239, 68, 68, 0.18)',
                border: isSafe ? '2px solid #34D399' : '2px solid #F87171',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 48,
                fontWeight: 900,
                color: isSafe ? '#34D399' : '#F87171',
                flexShrink: 0,
              }}
            >
              {isSafe ? '✓' : '⚠'}
            </div>

            <div>
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 20,
                  fontWeight: 900,
                  color: isSafe ? '#34D399' : '#F87171',
                  letterSpacing: '0.06em',
                }}
              >
                {isSafe ? 'SAFEGUARD ACTIVE · 已阻断' : cfg.riskCode}
              </span>
              <div
                style={{
                  fontSize: 42,
                  fontWeight: 900,
                  color: '#F8FAFC',
                  marginTop: 8,
                  lineHeight: 1.25,
                }}
              >
                {isSafe ? cfg.safeResultTitle : cfg.alertTitle}
              </div>
            </div>
          </div>

          {/* Description / Status box */}
          <div
            style={{
              padding: '32px 36px',
              borderRadius: 20,
              background: isSafe
                ? 'rgba(16, 185, 129, 0.1)'
                : 'rgba(239, 68, 68, 0.1)',
              border: isSafe
                ? '1.5px solid rgba(52, 211, 153, 0.35)'
                : '1.5px solid rgba(248, 113, 113, 0.35)',
              fontSize: 30,
              fontWeight: 700,
              color: isSafe ? '#A7F3D0' : '#FECACA',
              lineHeight: 1.5,
            }}
          >
            {isSafe ? cfg.safeResultSub : cfg.riskDesc}
          </div>

          {/* Two action buttons */}
          <div style={{ display: 'flex', gap: 28 }}>
            <div
              style={{
                flex: 1.3,
                height: 102,
                borderRadius: 20,
                background: isSafe
                  ? '#10B981'
                  : toSafe > 0.7
                    ? '#059669'
                    : 'rgba(16, 185, 129, 0.18)',
                border: '2.5px solid #34D399',
                color: '#FFFFFF',
                fontSize: 29,
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow:
                  toSafe > 0.7
                    ? '0 14px 34px rgba(16, 185, 129, 0.4)'
                    : 'none',
                transform: `scale(${frame >= 56 && frame <= 62 ? 0.96 : 1})`,
              }}
            >
              {cfg.safeBtn}
            </div>

            <div
              style={{
                flex: 0.9,
                height: 102,
                borderRadius: 20,
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1.5px solid rgba(248, 113, 113, 0.35)',
                color: '#FCA5A5',
                fontSize: 25,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: 1 - safePhase * 0.65,
                textDecoration: isSafe ? 'line-through' : 'none',
              }}
            >
              {cfg.dangerBtn}
            </div>
          </div>
        </div>

        {/* Click ripple & cursor */}
        {frame >= 14 && frame <= 78 && (
          <>
            {clickRipple > 0 && clickRipple < 1 && (
              <div
                style={{
                  position: 'absolute',
                  left: cx - 42,
                  top: cy - 42,
                  width: 84,
                  height: 84,
                  borderRadius: '50%',
                  border: '4px solid #34D399',
                  transform: `scale(${0.4 + clickRipple * 1.4})`,
                  opacity: 1 - clickRipple,
                  zIndex: 25,
                }}
              />
            )}
            <svg
              width={46}
              height={46}
              viewBox="0 0 24 24"
              style={{
                position: 'absolute',
                left: cx,
                top: cy,
                zIndex: 30,
                filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.65))',
              }}
            >
              <path
                d="M4 2 L20 11 L13 13 L10 20 Z"
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth={1.8}
              />
            </svg>
          </>
        )}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
