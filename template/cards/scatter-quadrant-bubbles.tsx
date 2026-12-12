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

export type ScatterBubble = {
  x: number; // 0..1 (left=low competition, right=high)
  y: number; // 0..1 (bottom=low margin, top=high)
  r: number;
  label: string;
  sub: string;
  kind: 'red' | 'gray' | 'hero';
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_BUBBLES: ScatterBubble[] = [
  { x: 0.78, y: 0.18, r: 82, label: '低价通用日百', sub: '内卷极重', kind: 'red' },
  { x: 0.84, y: 0.42, r: 66, label: '铺货数码配件', sub: '比价严重', kind: 'red' },
  { x: 0.62, y: 0.28, r: 54, label: '低客单模板包', sub: '跑量累人', kind: 'gray' },
  { x: 0.52, y: 0.56, r: 58, label: '常规软件安装', sub: '毛利一般', kind: 'gray' },
  { x: 0.34, y: 0.36, r: 48, label: '小众冷门工具', sub: '体量偏小', kind: 'gray' },
  { x: 0.22, y: 0.78, r: 92, label: '垂直高频权益', sub: '低竞争 · 64% 毛利', kind: 'hero' },
  { x: 0.39, y: 0.70, r: 68, label: '细分自动化', sub: '高复购甜区', kind: 'hero' },
];

export const CONFIG = {
  title: '选品坐标图：别卷右下角红海，盯死左上角甜区',
  xAxisLabel: '同行内卷程度（越右越卷）→',
  yAxisLabel: '↑ 单笔综合毛利率（越高越赚）',
  sweetZoneLabel: '蓝海高毛利甜区',
  bubbles: DEFAULT_BUBBLES,
  background: '#0B1120',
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
  radar_ping: {"dur":0.34,"f0":1046.5,"f1":1040,"wave":"sine","toneVol":0.46,"toneDecay":8,"f2":2093,"f2Vol":0.14,"f2Delay":0,"f2Decay":12,"gain":0.68},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'msg_bubble', frame: 14, vol: 0.36, rate: 0.92 }, // 散点气泡 #1 弹入象限
  { name: 'msg_bubble', frame: 22, vol: 0.36, rate: 0.97 }, // 散点气泡 #2 弹入象限
  { name: 'msg_bubble', frame: 30, vol: 0.36, rate: 1.02 }, // 散点气泡 #3 弹入象限
  { name: 'msg_bubble', frame: 38, vol: 0.36, rate: 1.06 }, // 散点气泡 #4 弹入象限
  { name: 'msg_bubble', frame: 46, vol: 0.36, rate: 1.1 }, // 散点气泡 #5 弹入象限
  { name: 'radar_ping', frame: 74, vol: 0.66 }, // 低卷高利蓝海甜区脉冲锁定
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

export default function ScatterQuadrantBubbles(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const lockPhase = interpolate(frame, [72, 94], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const chartL = 220;
  const chartR = 1760;
  const chartT = 220;
  const chartB = 920;
  const chartW = chartR - chartL;
  const chartH = chartB - chartT;
  const midX = chartL + chartW * 0.5;
  const midY = chartT + chartH * 0.5;

  const pulse = 1 + Math.sin(frame * 0.14) * 0.06;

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
            'radial-gradient(ellipse 85% 75% at 35% 35%, #162238 0%, #0B1120 78%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 120,
            right: 120,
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

        {/* Sweet zone highlight quad (top-left) */}
        <div
          style={{
            position: 'absolute',
            left: chartL,
            top: chartT,
            width: chartW * 0.5,
            height: chartH * 0.5,
            background: `rgba(16, 185, 129, ${0.06 + lockPhase * 0.08})`,
            borderRight: '2px dashed rgba(148, 163, 184, 0.35)',
            borderBottom: '2px dashed rgba(148, 163, 184, 0.35)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 24,
              top: 20,
              padding: '6px 18px',
              borderRadius: 999,
              background: 'rgba(16, 185, 129, 0.2)',
              border: '1px solid rgba(52, 211, 153, 0.55)',
              color: '#34D399',
              fontSize: 22,
              fontWeight: 900,
              opacity: 0.4 + lockPhase * 0.6,
            }}
          >
            {cfg.sweetZoneLabel}
          </div>
        </div>

        {/* Red sea warning quad (bottom-right) */}
        <div
          style={{
            position: 'absolute',
            left: midX,
            top: midY,
            width: chartW * 0.5,
            height: chartH * 0.5,
            background: 'rgba(239, 68, 68, 0.05)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              right: 24,
              bottom: 20,
              fontSize: 22,
              fontWeight: 800,
              color: 'rgba(248, 113, 113, 0.6)',
            }}
          >
            低毛利内卷红海区
          </div>
        </div>

        {/* Axes */}
        <div
          style={{
            position: 'absolute',
            left: chartL,
            top: chartT,
            width: 3,
            height: chartH,
            background: 'rgba(148, 163, 184, 0.55)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: chartL,
            top: chartB,
            width: chartW,
            height: 3,
            background: 'rgba(148, 163, 184, 0.55)',
          }}
        />

        <div
          style={{
            position: 'absolute',
            left: chartL,
            top: chartT - 44,
            fontSize: 23,
            fontWeight: 800,
            color: '#94A3B8',
          }}
        >
          {cfg.yAxisLabel}
        </div>
        <div
          style={{
            position: 'absolute',
            right: 160,
            top: chartB + 24,
            fontSize: 23,
            fontWeight: 800,
            color: '#94A3B8',
          }}
        >
          {cfg.xAxisLabel}
        </div>

        {/* Bubbles */}
        {cfg.bubbles.map((b, idx) => {
          const cx = chartL + b.x * chartW;
          const cy = chartB - b.y * chartH;
          const pop = spring({
            frame: Math.max(0, frame - (12 + idx * 8)),
            fps,
            config: { damping: 13, stiffness: 175 },
          });
          const isHero = b.kind === 'hero';
          const isRed = b.kind === 'red';
          const dim = isHero ? 1 : 1 - lockPhase * 0.45;
          const fill = isHero
            ? 'radial-gradient(circle at 35% 30%, #34D399, #059669)'
            : isRed
              ? 'radial-gradient(circle at 35% 30%, #F87171, #DC2626)'
              : 'radial-gradient(circle at 35% 30%, #94A3B8, #475569)';

          return (
            <React.Fragment key={`sb-${idx}`}>
              {isHero && lockPhase > 0.1 && (
                <div
                  style={{
                    position: 'absolute',
                    left: cx - b.r * 1.45,
                    top: cy - b.r * 1.45,
                    width: b.r * 2.9,
                    height: b.r * 2.9,
                    borderRadius: '50%',
                    border: '2px solid rgba(52, 211, 153, 0.5)',
                    transform: `scale(${pulse})`,
                    opacity: lockPhase * 0.75,
                    pointerEvents: 'none',
                  }}
                />
              )}

              <div
                style={{
                  position: 'absolute',
                  left: cx - b.r,
                  top: cy - b.r,
                  width: b.r * 2,
                  height: b.r * 2,
                  borderRadius: '50%',
                  background: fill,
                  border: isHero
                    ? '3px solid #A7F3D0'
                    : '1.5px solid rgba(255,255,255,0.25)',
                  boxShadow: isHero
                    ? `0 16px 44px rgba(16, 185, 129, ${0.28 + lockPhase * 0.25})`
                    : '0 10px 24px rgba(0,0,0,0.35)',
                  opacity: pop * dim,
                  transform: `scale(${pop * (isHero ? 1 + lockPhase * 0.06 : 1)})`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  padding: 12,
                  boxSizing: 'border-box',
                }}
              >
                <span
                  style={{
                    fontSize: isHero ? 26 : 20,
                    fontWeight: 900,
                    color: '#FFFFFF',
                    lineHeight: 1.2,
                  }}
                >
                  {b.label}
                </span>
              </div>

              <div
                style={{
                  position: 'absolute',
                  left: cx - 150,
                  top: cy + b.r + 12,
                  width: 300,
                  textAlign: 'center',
                  fontSize: isHero ? 22 : 18,
                  fontWeight: isHero ? 900 : 700,
                  color: isHero ? '#6EE7B7' : '#94A3B8',
                  opacity: pop * dim,
                }}
              >
                {b.sub}
              </div>
            </React.Fragment>
          );
        })}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
