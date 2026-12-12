import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  random,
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
  durationInFrames: 150,
};

export type TactileTheme = 'paper' | 'darkroom';

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

function resolveMediaSrc(src: string): string {
  if (!src) return '';
  if (
    src.startsWith('data:') ||
    src.startsWith('blob:') ||
    src.startsWith('/') ||
    src.indexOf('://') !== -1
  ) {
    return src;
  }
  return staticFile(src);
}

type CrumplePiece = {
  clip: string;
  origin: string;
  dx: number;
  dy: number;
  scale: number;
  rotate: number;
  shade: string;
};

function buildCrumplePieces(width: number, height: number, seed: string): CrumplePiece[] {
  const count = 9;
  const halfW = width / 2;
  const halfH = height / 2;
  const wad = Math.min(width, height) * 0.34;
  const rayToEdge = (angle: number): [number, number] => {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const k = Math.min(halfW / (Math.abs(c) || 1e-9), halfH / (Math.abs(s) || 1e-9));
    return [c * k, s * k];
  };
  const corners: [number, number][] = [
    [halfW, halfH],
    [-halfW, halfH],
    [-halfW, -halfH],
    [halfW, -halfH],
  ];
  const norm = (a: number) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const toPct = ([x, y]: [number, number]) =>
    `${(((x + halfW) / width) * 100).toFixed(1)}% ${(((y + halfH) / height) * 100).toFixed(1)}%`;

  const angles = Array.from(
    { length: count },
    (_, i) => (i / count) * Math.PI * 2 + (random(`${seed}-a-${i}`) - 0.5) * 0.28,
  );
  const shades = [
    'rgba(255,255,255,0.42)',
    'rgba(24,24,27,0.14)',
    'rgba(24,24,27,0.24)',
    'rgba(255,255,255,0.20)',
  ];

  return angles.map((angle, i) => {
    const nextAngle = angles[(i + 1) % count] + (i === count - 1 ? Math.PI * 2 : 0);
    const from = rayToEdge(angle);
    const to = rayToEdge(nextAngle);
    const span = norm(nextAngle - angle);
    const between = corners
      .map((c): [[number, number], number] => [c, norm(Math.atan2(c[1], c[0]) - angle)])
      .filter(([, s]) => s > 0 && s < span)
      .sort((a, b) => a[1] - b[1])
      .map(([c]) => c);
    const shape: [number, number][] = [[0, 0], from, ...between, to];
    const cx = shape.reduce((s, p) => s + p[0], 0) / shape.length;
    const cy = shape.reduce((s, p) => s + p[1], 0) / shape.length;
    const heading = Math.atan2(cy, cx);
    const reach = wad * (0.26 + (random(`${seed}-r-${i}`) - 0.5) * 0.1);
    return {
      clip: `polygon(${shape.map(toPct).join(', ')})`,
      origin: toPct([cx, cy]),
      dx: Math.cos(heading) * reach - cx,
      dy: Math.sin(heading) * reach - cy,
      scale: 0.42 + random(`${seed}-s-${i}`) * 0.16,
      rotate: (random(`${seed}-rot-${i}`) - 0.5) * 76,
      shade: shades[i % shades.length],
    };
  });
}

export const CONFIG = {
  wrongTitle: '靠低价硬拼单量',
  wrongDetail: '一味补贴价格只换来一次性薅羊毛流量，毛利跌破履约成本线',
  src: '',
  revealAfter: '把高毛利升级服务接在前端流量后面',
  theme: 'paper' as TactileTheme,
  accentColor: '#DC2626',
  fontFamily: SYSTEM_SANS,
  startFrame: 0,

  muted: false,
  sfxVolume: 0.78,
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
  pen_scribble: {"dur":0.17,"f0":0,"f1":0,"wave":"sine","toneVol":0,"toneDecay":10,"noiseF0":1400,"noiseF1":2400,"noiseQ":2.2,"noiseVol":0.46,"noiseDecay":16,"gain":0.6},
  paper_tear: {"dur":0.22,"f0":240,"f1":120,"wave":"triangle","toneVol":0.15,"toneDecay":20,"noiseF0":1100,"noiseF1":2900,"noiseQ":1.5,"noiseVol":0.58,"noiseDecay":15,"pulseHz":26,"gain":0.74},
  check_ok: {"dur":0.2,"f0":659.25,"f1":659.25,"wave":"sine","toneVol":0.38,"toneDecay":18,"f2":987.77,"f2Vol":0.4,"f2Delay":0.055,"f2Decay":13,"gain":0.7},
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'pen_scribble', frame: 36, vol: 0.58 }, // 第 1 笔粗红叉划掉错误玩法
  { name: 'pen_scribble', frame: 46, vol: 0.6, rate: 1.06 }, // 第 2 笔粗红叉交叉划死
  { name: 'paper_tear', frame: 69, vol: 0.76 }, // 错误卡片揉皱成纸团抛飞出画
  { name: 'check_ok', frame: 92, vol: 0.66 }, // 浮现高亮正解结论卡片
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
}> = ({ volume = 0.78, overrides }) => {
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

export default function CrumpleTossAway(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);

  const isDark = cfg.theme === 'darkroom';
  const palette = isDark
    ? {
        bgGradient:
          'radial-gradient(ellipse 82% 70% at 50% 42%, #1C202A 0%, #0A0C10 80%)',
        ink: '#F5F5F7',
        danger: cfg.accentColor || '#EF4444',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 85% 75% at 50% 38%, #FAF9F4 0%, #E9E5DB 84%)',
        ink: '#18181B',
        danger: cfg.accentColor || '#DC2626',
      };

  const cardW = 780;
  const cardH = 440;
  const pieces = useMemo(
    () => buildCrumplePieces(cardW, cardH, cfg.wrongTitle),
    [cfg.wrongTitle],
  );

  const crossStart = Math.round(total * 0.24);
  const crossDur = Math.max(10, Math.round(fps * 0.42));
  const crumpleStart = Math.round(total * 0.46);
  const crumpleDur = Math.max(10, Math.round(fps * 0.45));
  const tossStart = crumpleStart + crumpleDur;
  const tossDur = Math.max(12, Math.round(fps * 0.58));

  const cross1 = interpolate(t, [crossStart, crossStart + crossDur * 0.55], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });
  const cross2 = interpolate(
    t,
    [crossStart + crossDur * 0.4, crossStart + crossDur],
    [0, 1],
    { ...CLAMP, easing: Easing.out(Easing.cubic) },
  );

  const rawCrush = clamp01((t - crumpleStart) / Math.max(1, crumpleDur));
  const crush = rawCrush >= 1 ? 1 : Math.floor(rawCrush * 6) / 6;

  const tossP = clamp01((t - tossStart) / Math.max(1, tossDur));
  const tossEase = Easing.in(Easing.quad)(tossP);
  const tossX = tossEase * 1080;
  const tossY = -Math.sin(tossP * Math.PI) * 320 + tossEase * 680;
  const tossRot = tossEase * 320;
  const tossScale = 1 - tossEase * 0.55;
  const wadOpacity = tossP >= 1 ? 0 : interpolate(tossP, [0.72, 1], [1, 0], CLAMP);

  const revealEnter = spring({
    frame: Math.max(0, t - (tossStart + Math.round(tossDur * 0.45))),
    fps,
    config: { damping: 18, stiffness: 145, mass: 0.9 },
  });

  const renderCardBody = () => (
    <div
      style={{
        width: cardW,
        height: cardH,
        backgroundColor: '#FDFCF8',
        border: '1.5px solid rgba(24,24,27,0.14)',
        borderRadius: 18,
        boxShadow: '0 18px 50px rgba(0,0,0,0.18)',
        padding: '44px 52px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: cfg.src ? 'row' : 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 28,
        position: 'relative',
      }}
    >
      {cfg.src ? (
        <div
          style={{
            width: 240,
            height: 340,
            borderRadius: 10,
            overflow: 'hidden',
            backgroundColor: '#18181B',
            flexShrink: 0,
          }}
        >
          <Img
            src={resolveMediaSrc(cfg.src)}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>
      ) : null}

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: cfg.src ? 'flex-start' : 'center',
          textAlign: cfg.src ? 'left' : 'center',
          gap: 16,
        }}
      >
        <div
          style={{
            fontSize: 52,
            fontWeight: 900,
            color: '#18181B',
            lineHeight: 1.24,
          }}
        >
          {cfg.wrongTitle}
        </div>
        {cfg.wrongDetail ? (
          <div
            style={{
              fontSize: 28,
              fontWeight: 500,
              color: '#52525B',
              lineHeight: 1.48,
            }}
          >
            {cfg.wrongDetail}
          </div>
        ) : null}
      </div>

      {cross1 > 0 ? (
        <svg
          width={cardW}
          height={cardH}
          viewBox={`0 0 ${cardW} ${cardH}`}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <line
            x1={110}
            y1={70}
            x2={110 + (cardW - 220) * cross1}
            y2={70 + (cardH - 140) * cross1}
            stroke={palette.danger}
            strokeWidth={22}
            strokeLinecap="round"
          />
          {cross2 > 0 ? (
            <line
              x1={cardW - 110}
              y1={70}
              x2={cardW - 110 - (cardW - 220) * cross2}
              y2={70 + (cardH - 140) * cross2}
              stroke={palette.danger}
              strokeWidth={22}
              strokeLinecap="round"
            />
          ) : null}
        </svg>
      ) : null}
    </div>
  );

  return (
    <AbsoluteFill style={{ background: palette.bgGradient, overflow: 'hidden' }}>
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
          fontFamily: cfg.fontFamily,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          paddingBottom: 96,
          boxSizing: 'border-box',
        }}
      >
        {cfg.revealAfter && t >= tossStart + Math.round(tossDur * 0.35) ? (
          <div
            style={{
              position: 'absolute',
              maxWidth: 1320,
              padding: '0 100px',
              textAlign: 'center',
              fontSize: 64,
              fontWeight: 900,
              lineHeight: 1.26,
              color: palette.ink,
              opacity: revealEnter,
              transform: `scale(${(0.92 + 0.08 * revealEnter).toFixed(4)})`,
            }}
          >
            {cfg.revealAfter}
          </div>
        ) : null}

        {wadOpacity > 0.005 ? (
          <div
            style={{
              position: 'relative',
              width: cardW,
              height: cardH,
              opacity: wadOpacity,
              transform: `translate3d(${tossX.toFixed(1)}px, ${tossY.toFixed(1)}px, 0) rotate(${tossRot.toFixed(1)}deg) scale(${tossScale.toFixed(4)})`,
            }}
          >
            {crush <= 0
              ? renderCardBody()
              : pieces.map((piece, idx) => (
                  <div
                    key={idx}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      clipPath: piece.clip,
                      transformOrigin: piece.origin,
                      transform: `translate3d(${(piece.dx * crush).toFixed(1)}px, ${(
                        piece.dy * crush
                      ).toFixed(1)}px, 0) rotate(${(piece.rotate * crush).toFixed(
                        1,
                      )}deg) scale(${(1 - (1 - piece.scale) * crush).toFixed(4)})`,
                    }}
                  >
                    {renderCardBody()}
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background: `linear-gradient(135deg, ${piece.shade}, transparent 60%)`,
                        opacity: crush,
                        pointerEvents: 'none',
                      }}
                    />
                  </div>
                ))}
          </div>
        ) : null}
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
