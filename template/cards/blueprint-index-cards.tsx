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
  durationInFrames: 132,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '翻完整个档案盒，真正跑出稳定现金流的只有这一张',
  tabs: ['铺货杂牌', '纯人工代办', '低价引流品', '★ 垂直高频权益', '定制重资产'],
  heroTag: '命中档案 #04 · 最佳模型',
  heroTitle: '垂直高频权益 · 自动履约模型',
  heroLines: [
    '客单区间：¥19.9 ~ ¥59（免纠结秒决策）',
    '月均复购：3.2 次 / 客（自带老客回流）',
    '单人上限：日处理 400+ 单（零售后扯皮）',
  ],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.66,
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
  paper_rustle: {"dur":0.16,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1500,"noiseF1":3100,"noiseQ":0.9,"noiseVol":0.52,"noiseDecay":18,"gain":0.66},
  stamp_thud: {"dur":0.22,"f0":175,"f1":46,"wave":"triangle","toneVol":0.72,"toneDecay":16,"noiseF0":950,"noiseF1":210,"noiseQ":0.9,"noiseVol":0.46,"noiseDecay":24,"gain":0.88},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_rustle', frame: 18, vol: 0.44, rate: 0.95 }, // 索引卡盒第 1 张耳标翻检
  { name: 'paper_rustle', frame: 28, vol: 0.44 }, // 索引卡盒第 2 张耳标翻检
  { name: 'paper_rustle', frame: 38, vol: 0.44, rate: 1.05 }, // 索引卡盒第 3 张耳标翻检
  { name: 'paper_rustle', frame: 48, vol: 0.44, rate: 1.1 }, // 索引卡盒第 4 张耳标翻检
  { name: 'stamp_thud', frame: 68, vol: 0.72 }, // 命中档案卡抽出居中放大红边定格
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

export default function BlueprintIndexCards(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const boxP = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const extractP = spring({
    frame: Math.max(0, frame - 68),
    fps,
    config: { damping: 15, stiffness: 155 },
  });

  const tabColors = ['#E2E8F0', '#E2E8F0', '#E2E8F0', '#FEF3C7', '#E2E8F0'];

  return (
    <AbsoluteFill style={{ background: '#0F1B24', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 50% 35%, #193142 0%, #0B151D 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 58,
            left: 120,
            right: 120,
            textAlign: 'center',
            fontSize: 46,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Archive box back & layered tabs */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 470,
            width: 1120,
            height: 460,
            marginLeft: -560,
            opacity: boxP,
            transform: `translateY(${(1 - boxP) * 60}px)`,
          }}
        >
          {/* Back slate tray */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: '#1E293B',
              borderRadius: '20px 20px 14px 14px',
              border: '3px solid #334155',
              boxShadow: '0 32px 72px rgba(0,0,0,0.55)',
            }}
          />

          {/* 5 stacked index cards */}
          {cfg.tabs.map((tab, idx) => {
            const isHero = idx === 3;
            const peekStart = 18 + idx * 11;
            const peekPeak =
              idx < 3
                ? Math.sin(
                    interpolate(frame, [peekStart, peekStart + 18], [0, Math.PI], {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    }),
                  ) * 44
                : 0;

            const baseTop = 26 + idx * 44;
            const heroRise = isHero ? extractP * 290 : 0;
            const cardScale = isHero ? 1 + extractP * 0.14 : 1;
            const tabLeft = 44 + idx * 198;

            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left: 36,
                  right: 36,
                  top: baseTop - peekPeak - heroRise,
                  height: 360,
                  background: isHero ? '#FFFDF7' : tabColors[idx],
                  borderRadius: 12,
                  border: isHero && extractP > 0.2 ? '4px solid #DC2626' : '2px solid #94A3B8',
                  boxShadow: isHero
                    ? '0 26px 64px rgba(0, 0, 0, 0.55)'
                    : '0 -4px 12px rgba(0,0,0,0.18)',
                  transform: `scale(${cardScale})`,
                  zIndex: isHero && extractP > 0.15 ? 20 : idx + 2,
                  padding: '44px 48px',
                  boxSizing: 'border-box',
                }}
              >
                {/* Index ear tab sticking up */}
                <div
                  style={{
                    position: 'absolute',
                    top: -40,
                    left: tabLeft,
                    padding: '8px 22px',
                    height: 40,
                    boxSizing: 'border-box',
                    background: isHero ? '#DC2626' : '#E2E8F0',
                    color: isHero ? '#FFFFFF' : '#334155',
                    borderRadius: '10px 10px 0 0',
                    fontSize: 21,
                    fontWeight: 900,
                    whiteSpace: 'nowrap',
                    border: isHero ? '2px solid #DC2626' : '2px solid #94A3B8',
                    borderBottom: 'none',
                  }}
                >
                  {tab}
                </div>

                {/* Ruled card lines inside */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    opacity: 0.3,
                    backgroundImage: 'linear-gradient(transparent 43px, #93C5FD 44px)',
                    backgroundSize: '100% 44px',
                    pointerEvents: 'none',
                  }}
                />

                {isHero && (
                  <div style={{ position: 'relative' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        borderBottom: '3px solid #DC2626',
                        paddingBottom: 14,
                        marginBottom: 22,
                      }}
                    >
                      <span style={{ fontSize: 36, fontWeight: 900, color: '#0F172A' }}>
                        {cfg.heroTitle}
                      </span>
                      <span
                        style={{
                          padding: '6px 16px',
                          borderRadius: 8,
                          background: '#FEE2E2',
                          color: '#B91C1C',
                          fontSize: 20,
                          fontWeight: 900,
                          fontFamily: cfg.monoFontFamily,
                        }}
                      >
                        {cfg.heroTag}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      {cfg.heroLines.map((line, li) => (
                        <div
                          key={li}
                          style={{
                            fontSize: 28,
                            fontWeight: 800,
                            color: '#1E293B',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 14,
                          }}
                        >
                          <span style={{ color: '#DC2626', fontWeight: 900 }}>▸</span>
                          <span>{line}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Front metal box lip */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 225,
              background: 'linear-gradient(180deg, #334155 0%, #1E293B 100%)',
              borderRadius: '0 0 14px 14px',
              borderTop: '4px solid #64748B',
              zIndex: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                padding: '12px 42px',
                borderRadius: 8,
                background: '#0F172A',
                border: '2px solid #94A3B8',
                color: '#E2E8F0',
                fontSize: 24,
                fontWeight: 800,
                letterSpacing: '0.12em',
              }}
            >
              案例选型归档柜 · ARCHIVE BOX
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
