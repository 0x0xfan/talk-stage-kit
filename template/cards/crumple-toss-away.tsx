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
};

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
    </AbsoluteFill>
  );
}
