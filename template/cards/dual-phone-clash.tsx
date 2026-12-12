import React, { useMemo } from 'react';
import {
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
  durationInFrames: 165,
};

export const CONFIG = {
  bgTop: '#F7F9FC',
  bgMid: '#EEF2F7',
  bgBot: '#E3EAF3',
  ink: '#18181B',
  muted: '#64748B',
  red: '#D9481E',
  circleRed: '#DC2626',
  green: '#15803D',
  leftTitle: '基础版方案',
  rightTitle: '企业版方案',
  rightEnterFrame: 68,
  strikeLeftOnRightEnter: true,
  showArrow: true,

  sfxVolume: 0.72,
  sfxOverrides: {} as Record<string, string>,
};

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const TitaniumPhone: React.FC<{
  left: number;
  top: number;
  screenW: number;
  screenH: number;
  scale: number;
  opacity: number;
  children: React.ReactNode;
}> = ({ left, top, screenW, screenH, scale, opacity, children }) => {
  const statusH = 22;
  const homeH = 12;
  const pad = 7;
  const totalW = screenW + pad * 2;
  const totalH = screenH + statusH + homeH + pad * 2;

  return (
    <div
      style={{
        position: 'absolute',
        left,
        top,
        width: totalW,
        height: totalH,
        borderRadius: 28,
        padding: 2.5,
        background: 'linear-gradient(145deg, #E2DFD7 0%, #ABA79F 36%, #ECEAE4 68%, #8F8B83 100%)',
        boxShadow: '0 18px 40px rgba(15, 23, 42, 0.2), 0 5px 12px rgba(15, 23, 42, 0.1), inset 0 1px 1px rgba(255,255,255,0.75)',
        transform: `scale(${scale.toFixed(4)})`,
        transformOrigin: 'center center',
        opacity,
        zIndex: 12,
      }}
    >
      {/* 侧边物理按键 */}
      <div style={{ position: 'absolute', left: -2, top: 68, width: 2, height: 14, borderRadius: '2px 0 0 2px', backgroundColor: '#949088' }} />
      <div style={{ position: 'absolute', left: -2, top: 92, width: 2, height: 24, borderRadius: '2px 0 0 2px', backgroundColor: '#949088' }} />
      <div style={{ position: 'absolute', right: -2, top: 102, width: 2, height: 34, borderRadius: '0 2px 2px 0', backgroundColor: '#949088' }} />

      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 25,
          backgroundColor: '#121215',
          padding: 4.5,
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            borderRadius: 21,
            backgroundColor: '#FFFFFF',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* 状态栏 + 灵动岛 */}
          <div
            style={{
              height: statusH,
              padding: '0 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              position: 'relative',
              flexShrink: 0,
            }}
          >
            <span style={{ fontSize: 9, fontWeight: 800, color: '#18181B' }}>09:41</span>
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: 5,
                transform: 'translateX(-50%)',
                width: 56,
                height: 12,
                borderRadius: 999,
                backgroundColor: '#0B0B0D',
              }}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <div style={{ width: 12, height: 7, borderRadius: 2, border: '1px solid #18181B', padding: 1, display: 'flex', alignItems: 'center' }}>
                <div style={{ width: '80%', height: '100%', backgroundColor: '#18181B', borderRadius: 1 }} />
              </div>
            </div>
          </div>

          {/* 屏幕主体 */}
          <div style={{ position: 'relative', width: screenW, height: screenH, overflow: 'hidden' }}>
            {children}
          </div>

          {/* 底部 Home 指示条 */}
          <div style={{ height: homeH, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <div style={{ width: 64, height: 3, borderRadius: 999, backgroundColor: '#18181B', opacity: 0.25 }} />
          </div>
        </div>
      </div>
    </div>
  );
};

const PlanPhoneUI: React.FC<{
  variant: 'basic' | 'enterprise';
  zoom: number;
  boxDraw: number;
}> = ({ variant, zoom, boxDraw }) => {
  const isEnt = variant === 'enterprise';
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        padding: '10px 14px',
        boxSizing: 'border-box',
        backgroundColor: isEnt ? '#FFFBF9' : '#FFFFFF',
        transformOrigin: '50% 42%',
        transform: `scale(${zoom.toFixed(4)})`,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 10, fontWeight: 800, color: '#64748B' }}>云效订阅方案</span>
        <span
          style={{
            fontSize: 9,
            fontWeight: 800,
            padding: '2px 7px',
            borderRadius: 999,
            backgroundColor: isEnt ? '#DCFCE7' : '#F1F5F9',
            color: isEnt ? '#15803D' : '#64748B',
          }}
        >
          {isEnt ? '推荐升级' : '个人试用'}
        </span>
      </div>

      <div style={{ fontSize: 16, fontWeight: 900, color: '#0F172A', marginTop: 8 }}>
        {isEnt ? '企业全量旗舰版' : '基础入门标准版'}
      </div>

      {/* 价格区 */}
      <div style={{ position: 'relative', marginTop: 10, padding: '10px 10px', borderRadius: 8, backgroundColor: isEnt ? '#FEF2F2' : '#F8FAFC', border: isEnt ? '1px solid #FECACA' : '1px solid #E2E8F0' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
          <span style={{ fontSize: 28, fontWeight: 900, color: isEnt ? '#D9481E' : '#18181B', fontVariantNumeric: 'tabular-nums' }}>
            {isEnt ? '¥299' : '¥99'}
          </span>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#64748B' }}>/ 月</span>
        </div>
        <div style={{ fontSize: 10, fontWeight: 700, color: isEnt ? '#B91C1C' : '#64748B', marginTop: 3 }}>
          {isEnt ? '支持全员协同 + API 实时同步' : '仅含单点基础权限'}
        </div>

        {boxDraw > 0.01 ? (
          <svg
            width={186}
            height={66}
            viewBox="0 0 186 66"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none' }}
          >
            <rect
              x={1}
              y={1}
              width={184}
              height={64}
              rx={8}
              fill="none"
              stroke={isEnt ? '#DC2626' : '#F59E0B'}
              strokeWidth={2.5}
              pathLength={100}
              strokeDasharray="100"
              strokeDashoffset={100 * (1 - boxDraw)}
            />
          </svg>
        ) : null}
      </div>

      {/* 权益清单 */}
      <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 9 }}>
        {(isEnt
          ? [
              { ok: true, txt: '不限空间存储与版本回溯' },
              { ok: true, txt: '全员席位协同 + SSO 单点登录' },
              { ok: true, txt: '开放全量 Webhook & API' },
              { ok: true, txt: '专属安全审计日志导出' },
            ]
          : [
              { ok: true, txt: '50 GB 标准文件存储空间' },
              { ok: false, txt: '最多仅限 3 个协作席位' },
              { ok: false, txt: '不支持外部 API 数据同步' },
              { ok: false, txt: '无审计日志与自动备份' },
            ]
        ).map((item, idx) => (
          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 10.5, fontWeight: 700, color: item.ok ? '#1E293B' : '#94A3B8' }}>
            <span
              style={{
                width: 14,
                height: 14,
                borderRadius: '50%',
                backgroundColor: item.ok ? '#DCFCE7' : '#FEE2E2',
                color: item.ok ? '#15803D' : '#DC2626',
                fontSize: 9,
                fontWeight: 900,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {item.ok ? '✓' : '✕'}
            </span>
            <span>{item.txt}</span>
          </div>
        ))}
      </div>

      {/* 底部按钮 */}
      <div
        style={{
          marginTop: 18,
          height: 30,
          borderRadius: 8,
          backgroundColor: isEnt ? '#D9481E' : '#E2E8F0',
          color: isEnt ? '#FFFFFF' : '#475569',
          fontSize: 11,
          fontWeight: 900,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {isEnt ? '立即启用企业版' : '当前基础配置'}
      </div>
    </div>
  );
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
  toast_notify: {"dur":0.22,"f0":880,"f1":880,"wave":"sine","toneVol":0.38,"toneDecay":14,"f2":1318.5,"f2Vol":0.34,"f2Delay":0.032,"f2Decay":12,"gain":0.68},
  curtain_whoosh: {"dur":0.26,"f0":140,"f1":72,"wave":"sine","toneVol":0.3,"toneDecay":12,"noiseF0":260,"noiseF1":1550,"noiseQ":1.1,"noiseVol":0.56,"noiseDecay":11,"gain":0.74},
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'toast_notify', frame: 10, vol: 0.48 }, // 左机基础版亮点框出
  { name: 'curtain_whoosh', frame: 68, vol: 0.56 }, // 视觉焦点切换至右机企业版
  { name: 'pen_scribble', frame: 74, vol: 0.58 }, // 对左机顶标干脆划出否定红斜线
  { name: 'stamp_thud', frame: 84, vol: 0.74 }, // 右机对比胜出定调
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
}> = ({ volume = 0.72, overrides }) => {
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

export default function DualPhoneClash(props?: Omit<Partial<typeof CONFIG>, 'muted'> & { muted?: boolean; sfxVolume?: number; sfxOverrides?: Record<string, string> }) {
  const { muted: _sfxMuted, ..._restProps } = props ?? {};
  const cfg = { ...CONFIG, ..._restProps };
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const rightStart = cfg.rightEnterFrame;
  const leftEnter = spring({ frame, fps, config: { damping: 16, stiffness: 165, mass: 0.85 } });
  const rightVisible = frame >= rightStart;
  const rightEnter = rightVisible
    ? spring({ frame: Math.max(0, frame - rightStart), fps, config: { damping: 15, stiffness: 165, mass: 0.85 } })
    : 0;
  const rightPhase = rightVisible
    ? interpolate(frame, [rightStart, rightStart + 16], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
    : 0;

  const leftBoxDraw = interpolate(frame, [6, 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const rightBoxDraw = rightVisible
    ? interpolate(frame, [rightStart + 6, rightStart + 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
    : 0;

  const leftZoom = interpolate(frame, [0, 24], [1.02, 1.09], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }) * (1 - 0.08 * rightPhase);
  const rightZoom = rightVisible
    ? interpolate(frame, [rightStart, rightStart + 24], [1.0, 1.07], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
    : 1.0;

  const leftScale = (0.94 + 0.08 * leftEnter) * (1 - 0.085 * rightPhase);
  const leftOpacity = clamp01(leftEnter * 1.35) * (1 - 0.14 * rightPhase);
  const rightScale = 0.92 + 0.1 * rightEnter;
  const rightOpacity = clamp01(rightEnter * 1.35);

  const strikeP =
    cfg.strikeLeftOnRightEnter && rightVisible
      ? interpolate(frame, [rightStart + 2, rightStart + 16], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
      : 0;
  const arrowDraw =
    cfg.showArrow && rightVisible
      ? interpolate(frame, [rightStart, rightStart + 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
      : 0;

  const screenW = 216;
  const screenH = 342;
  const shellW = screenW + 14;
  const leftX = 166;
  const rightX = 564;
  const phoneY = 104;

  return (
    <div
      style={{
        position: 'relative',
        width: meta.width,
        height: meta.height,
        overflow: 'hidden',
        background: `radial-gradient(circle at 50% 42%, ${cfg.bgTop} 0%, ${cfg.bgMid} 60%, ${cfg.bgBot} 100%)`,
        fontFamily: '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", sans-serif',
      }}
    >
      <svg width={meta.width} height={meta.height} style={{ position: 'absolute', inset: 0, opacity: 0.36, pointerEvents: 'none' }}>
        <defs>
          <pattern id="tsk-grid-dpc" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(100,116,139,0.16)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#tsk-grid-dpc)" />
      </svg>

      {/* 左机顶部纯裸大字 + 红斜线划掉 */}
      <div
        style={{
          position: 'absolute',
          left: leftX,
          top: 40,
          width: shellW,
          display: 'flex',
          justifyContent: 'center',
          opacity: clamp01(leftEnter * 1.3),
          transform: `translate3d(0, ${((1 - leftEnter) * 10).toFixed(2)}px, 0)`,
          zIndex: 14,
        }}
      >
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <span style={{ fontSize: 34, fontWeight: 900, color: cfg.ink, opacity: 1 - rightPhase, whiteSpace: 'nowrap', display: 'block' }}>
            {cfg.leftTitle}
          </span>
          {rightPhase > 0.01 ? (
            <span style={{ position: 'absolute', inset: 0, fontSize: 34, fontWeight: 900, color: cfg.muted, opacity: rightPhase, whiteSpace: 'nowrap' }}>
              {cfg.leftTitle}
            </span>
          ) : null}
          {strikeP > 0.01 ? (
            <svg viewBox="0 0 100 40" preserveAspectRatio="none" style={{ position: 'absolute', left: -6, top: 4, width: 'calc(100% + 12px)', height: 'calc(100% - 8px)', overflow: 'visible' }}>
              <line
                x1="0"
                y1="32"
                x2="100"
                y2="8"
                pathLength={100}
                stroke={cfg.circleRed}
                strokeWidth={4.5}
                strokeLinecap="round"
                strokeDasharray="100"
                strokeDashoffset={(1 - strikeP) * 100}
              />
            </svg>
          ) : null}
        </div>
      </div>

      {/* 左钛金属手机 */}
      <TitaniumPhone left={leftX} top={phoneY} screenW={screenW} screenH={screenH} scale={leftScale} opacity={leftOpacity}>
        <PlanPhoneUI variant="basic" zoom={leftZoom} boxDraw={leftBoxDraw} />
      </TitaniumPhone>

      {/* 中间手绘碳素弯箭头 */}
      {arrowDraw > 0.01 ? (
        <svg width={120} height={68} viewBox="0 0 120 68" fill="none" style={{ position: 'absolute', left: 420, top: 248, zIndex: 15, overflow: 'visible' }}>
          <path
            d="M 6 38 C 40 16, 78 16, 112 34"
            pathLength={100}
            stroke={cfg.ink}
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeDasharray="100"
            strokeDashoffset={(1 - arrowDraw) * 100}
          />
          <path
            d="M 98 22 L 114 35 L 96 44"
            pathLength={100}
            stroke={cfg.ink}
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="100"
            strokeDashoffset={(1 - clamp01((arrowDraw - 0.62) / 0.38)) * 100}
          />
        </svg>
      ) : null}

      {/* 右机顶部纯裸大字 */}
      {rightVisible ? (
        <div
          style={{
            position: 'absolute',
            left: rightX,
            top: 40,
            width: shellW,
            display: 'flex',
            justifyContent: 'center',
            opacity: rightOpacity,
            transform: `translate3d(0, ${((1 - rightEnter) * 10).toFixed(2)}px, 0) scale(${(0.95 + 0.05 * rightEnter).toFixed(4)})`,
            zIndex: 14,
          }}
        >
          <span style={{ fontSize: 34, fontWeight: 900, color: cfg.red, whiteSpace: 'nowrap' }}>{cfg.rightTitle}</span>
        </div>
      ) : null}

      {/* 右钛金属手机 */}
      {rightVisible ? (
        <TitaniumPhone left={rightX} top={phoneY} screenW={screenW} screenH={screenH} scale={rightScale} opacity={rightOpacity}>
          <PlanPhoneUI variant="enterprise" zoom={rightZoom} boxDraw={rightBoxDraw} />
        </TitaniumPhone>
      ) : null}
      {!(props?.muted ?? false) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
