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
  durationInFrames: 150,
};

export const CONFIG = {
  captionLabel: '拆解笔记干货满满，顺手三连防走丢',
  likeFrame: 12,
  followFrame: 34,
  tripleFrame: 58,
  chargeEndFrame: 88,
  fadeOutTail: true,
  palette: {
    ink: '#18181B',
    like: '#2563EB',
    follow: '#FB7299',
    triple: '#D9481E',
    gold: '#F59E0B',
    yellow: '#FACC15',
  },
  fontFamily:
    '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif',

  muted: false,
  sfxVolume: 0.66,
  sfxOverrides: {} as Record<string, string>,
};

export type TripleChargeOverlayProps = Partial<typeof CONFIG>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);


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
  meter_rise: {"dur":0.26,"f0":280,"f1":920,"wave":"triangle","toneVol":0.34,"toneDecay":10,"noiseF0":700,"noiseF1":2100,"noiseQ":1.8,"noiseVol":0.22,"noiseDecay":13,"gain":0.64},
  coin_cash: {"dur":0.28,"f0":1318.5,"f1":1318.5,"wave":"sine","toneVol":0.38,"toneDecay":12,"f2":1760,"f2Vol":0.42,"f2Delay":0.055,"f2Decay":10,"f3":3520,"f3Vol":0.14,"f3Delay":0.055,"f3Decay":18,"gain":0.72},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'mouse_click', frame: 12, vol: 0.56, rate: 0.96 }, // 光标点击点赞圆钮亮起
  { name: 'mouse_click', frame: 34, vol: 0.6, rate: 1.02 }, // 光标点击投币圆钮亮起
  { name: 'meter_rise', frame: 58, vol: 0.56 }, // 长按三连蓄力条充能
  { name: 'coin_cash', frame: 87, vol: 0.74 }, // 蓄力满格三连粒子爆散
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

export default function TripleChargeOverlay(props?: TripleChargeOverlayProps) {
  const cfg = {
    ...CONFIG,
    ...props,
    palette: { ...CONFIG.palette, ...(props?.palette ?? {}) },
  };

  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const t1 = cfg.likeFrame;
  const t2 = cfg.followFrame;
  const t3 = cfg.tripleFrame;
  const chargeEnd = cfg.chargeEndFrame;

  const enterSpring = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 185, mass: 0.85 },
  });
  const exitProgress = cfg.fadeOutTail
    ? clamp01((durationInFrames - frame) / 10)
    : 1;
  const overlayOpacity = Math.min(clamp01(enterSpring * 1.3), exitProgress);
  const scaleCard = 0.94 + 0.06 * enterSpring;

  const chargePct = clamp01((frame - t2) / Math.max(10, chargeEnd - t2));
  const burstSpring = spring({
    frame: Math.max(0, frame - chargeEnd + 3),
    fps,
    config: { damping: 12, stiffness: 210, mass: 0.75 },
  });

  const nodes = [
    {
      kind: 'like' as const,
      label: '点赞',
      at: t1,
      accent: cfg.palette.like,
      ringBg: 'rgba(37, 99, 235, 0.14)',
      cxRel: 108,
    },
    {
      kind: 'follow' as const,
      label: '关注',
      at: t2,
      accent: cfg.palette.follow,
      ringBg: 'rgba(251, 114, 153, 0.16)',
      cxRel: 266,
    },
    {
      kind: 'triple' as const,
      label: '一键三连',
      at: t3,
      accent: cfg.palette.triple,
      ringBg: 'rgba(217, 72, 30, 0.16)',
      cxRel: 424,
    },
  ];

  // 光标路径严格对齐三圆钮圆心
  const curX = interpolate(
    frame,
    [0, t1, t2, t3, chargeEnd],
    [60, 108, 266, 424, 424],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.cubic),
    },
  );
  const curY = interpolate(frame, [0, t1, t2, t3], [140, 62, 62, 62], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const isClicking =
    Math.abs(frame - t1) < 4 ||
    Math.abs(frame - t2) < 4 ||
    (frame >= t3 && frame <= chargeEnd + 2);
  const curScale = isClicking ? 0.88 : 1;

  const rRing = 42;
  const circ = 2 * Math.PI * rRing;
  const lineProgress = clamp01((frame - t1) / Math.max(12, t3 - t1));

  return (
    <div
      style={{
        position: 'relative',
        width: 960,
        height: 540,
        overflow: 'hidden',
        background: 'linear-gradient(160deg, #F7F9FC 0%, #E3EAF3 100%)',
        fontFamily: cfg.fontFamily,
      }}
    >
      {/* 模拟底层连续画面轮廓，凸显居中柔焦叠加效果 */}
      <div
        style={{
          position: 'absolute',
          inset: 34,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 24,
          opacity: 0.45,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            borderRadius: 18,
            backgroundColor: '#FFFFFF',
            border: '1.5px solid rgba(15, 23, 42, 0.08)',
            padding: 24,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ width: '58%', height: 22, borderRadius: 6, backgroundColor: '#CBD5E1' }} />
          <div style={{ width: '88%', height: 14, borderRadius: 4, backgroundColor: '#E2E8F0' }} />
          <div style={{ width: '76%', height: 14, borderRadius: 4, backgroundColor: '#E2E8F0' }} />
          <div style={{ marginTop: 18, height: 160, borderRadius: 12, backgroundColor: '#F1F5F9' }} />
        </div>
        <div
          style={{
            borderRadius: 18,
            backgroundColor: '#FFFFFF',
            border: '1.5px solid rgba(15, 23, 42, 0.08)',
            padding: 24,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <div style={{ width: '48%', height: 22, borderRadius: 6, backgroundColor: '#CBD5E1' }} />
          <div style={{ height: 64, borderRadius: 12, backgroundColor: '#FEE2E2' }} />
          <div style={{ height: 64, borderRadius: 12, backgroundColor: '#DBEAFE' }} />
          <div style={{ height: 64, borderRadius: 12, backgroundColor: '#DCFCE7' }} />
        </div>
      </div>

      {/* 柔焦暗底与居中磨砂白卡 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: `rgba(15, 23, 42, ${(0.28 * overlayOpacity).toFixed(3)})`,
          backdropFilter: 'blur(4px)',
          opacity: overlayOpacity,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: 590,
            backgroundColor: 'rgba(255, 255, 255, 0.97)',
            border: '2px solid rgba(251, 114, 153, 0.44)',
            borderRadius: 20,
            boxShadow: '0 22px 54px rgba(15, 23, 42, 0.28)',
            padding: '28px 28px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 18,
            transform: `scale(${scaleCard.toFixed(4)})`,
          }}
        >
          {/* 三钮与光标舞台区 */}
          <div style={{ position: 'relative', width: 532, height: 142 }}>
            <svg
              width={532}
              height={142}
              viewBox="0 0 532 142"
              style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
            >
              <line
                x1={108}
                y1={48}
                x2={424}
                y2={48}
                stroke="rgba(100,116,139,0.24)"
                strokeWidth={2.5}
                strokeDasharray="6 6"
              />
              <line
                x1={108}
                y1={48}
                x2={108 + 316 * lineProgress}
                y2={48}
                stroke={cfg.palette.follow}
                strokeWidth={3.5}
                strokeLinecap="round"
              />
            </svg>

            {nodes.map((node) => {
              const done = frame >= node.at;
              const pop = spring({
                frame: Math.max(0, frame - node.at),
                fps,
                config: { damping: 13, stiffness: 210, mass: 0.75 },
              });
              const s =
                node.kind === 'triple' && burstSpring > 0.1
                  ? 1 + Math.sin(burstSpring * Math.PI) * 0.14
                  : done
                    ? 0.92 + 0.08 * pop
                    : 0.94;

              return (
                <div
                  key={node.kind}
                  style={{
                    position: 'absolute',
                    left: node.cxRel - 64,
                    top: 0,
                    width: 128,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      position: 'relative',
                      width: 92,
                      height: 92,
                      borderRadius: '50%',
                      backgroundColor: done ? '#FFF7ED' : '#F8FAFC',
                      boxShadow: done
                        ? `0 12px 26px ${node.ringBg}`
                        : '0 4px 12px rgba(15, 23, 42, 0.06)',
                      border: `2.5px solid ${done ? node.accent : 'rgba(148, 163, 184, 0.42)'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: `scale(${s.toFixed(4)})`,
                    }}
                  >
                    {node.kind === 'triple' && (
                      <svg
                        width={106}
                        height={106}
                        viewBox="0 0 106 106"
                        style={{ position: 'absolute', left: -9, top: -9, pointerEvents: 'none' }}
                      >
                        <circle
                          cx={53}
                          cy={53}
                          r={rRing}
                          fill="none"
                          stroke="rgba(217, 72, 30, 0.18)"
                          strokeWidth={3.5}
                        />
                        <circle
                          cx={53}
                          cy={53}
                          r={rRing}
                          fill="none"
                          stroke={cfg.palette.triple}
                          strokeWidth={4}
                          strokeLinecap="round"
                          strokeDasharray={circ}
                          strokeDashoffset={circ * (1 - chargePct)}
                          transform="rotate(-90 53 53)"
                        />
                        {chargePct >= 0.96 &&
                          [0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                            const rad = (deg * Math.PI) / 180;
                            const r1 = 45 + burstSpring * 4;
                            const r2 = 50 + burstSpring * 8;
                            return (
                              <line
                                key={deg}
                                x1={53 + Math.cos(rad) * r1}
                                y1={53 + Math.sin(rad) * r1}
                                x2={53 + Math.cos(rad) * r2}
                                y2={53 + Math.sin(rad) * r2}
                                stroke={cfg.palette.follow}
                                strokeWidth={2.5}
                                strokeLinecap="round"
                                opacity={1 - burstSpring * 0.35}
                              />
                            );
                          })}
                      </svg>
                    )}

                    {node.kind === 'like' && (
                      <svg width={38} height={38} viewBox="0 0 64 64" fill="none">
                        <path
                          d="M22 28 L31 10 C34 10 38 14 36 22 L35 26 H50 C54 26 56 30 55 34 L51 50 C50 53 47 55 43 55 H22 Z"
                          fill={done ? node.accent : '#94A3B8'}
                        />
                        <rect
                          x={10}
                          y={28}
                          width={9}
                          height={27}
                          rx={3}
                          fill={done ? '#1E3A8A' : '#CBD5E1'}
                        />
                      </svg>
                    )}

                    {node.kind === 'follow' && (
                      <svg width={38} height={38} viewBox="0 0 64 64" fill="none">
                        <circle cx={26} cy={22} r={10} fill={done ? node.accent : '#94A3B8'} />
                        <path
                          d="M10 52 C10 40 18 35 26 35 C34 35 42 40 42 52 Z"
                          fill={done ? node.accent : '#94A3B8'}
                        />
                        <path
                          d="M49 22 V38 M41 30 H57"
                          stroke={done ? cfg.palette.triple : '#94A3B8'}
                          strokeWidth={6}
                          strokeLinecap="round"
                        />
                      </svg>
                    )}

                    {node.kind === 'triple' && (
                      <svg width={40} height={40} viewBox="0 0 64 64" fill="none">
                        <path
                          d="M32 8 L38.6 22.8 L54.6 24.6 L42.5 35.6 L45.8 51.6 L32 43.5 L18.2 51.6 L21.5 35.6 L9.4 24.6 L25.4 22.8 Z"
                          fill={chargePct > 0.2 ? cfg.palette.gold : '#94A3B8'}
                          stroke={done ? cfg.palette.triple : 'none'}
                          strokeWidth={2.5}
                          strokeLinejoin="round"
                        />
                        <circle cx={32} cy={31} r={6.5} fill="#FFFFFF" opacity={done ? 0.9 : 0.4} />
                      </svg>
                    )}
                  </div>

                  <div
                    style={{
                      fontSize: 21,
                      fontWeight: 900,
                      letterSpacing: '1px',
                      color: done ? node.accent : '#64748B',
                      lineHeight: 1.1,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {node.label}
                  </div>
                </div>
              );
            })}

            {/* 拟真光标 */}
            <svg
              width={22}
              height={28}
              viewBox="0 0 24 30"
              fill="none"
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                transform: `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) scale(${curScale})`,
                filter: 'drop-shadow(0 4px 8px rgba(15, 23, 42, 0.28))',
                pointerEvents: 'none',
              }}
            >
              <path
                d="M2 2 L2 24 L7.5 18.5 L12.2 27.5 L15.6 25.8 L11.0 16.8 L18.5 16.8 Z"
                fill={cfg.palette.ink}
                stroke="#FFFFFF"
                strokeWidth={2}
                strokeLinejoin="round"
              />
            </svg>
          </div>

          {cfg.captionLabel ? (
            <div
              style={{
                fontSize: 17.5,
                fontWeight: 900,
                color: cfg.palette.ink,
                backgroundColor: 'rgba(250, 204, 21, 0.34)',
                border: '1.5px solid rgba(250, 204, 21, 0.72)',
                padding: '7px 20px',
                borderRadius: 10,
                whiteSpace: 'nowrap',
              }}
            >
              {cfg.captionLabel}
            </div>
          ) : null}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </div>
  );
}
