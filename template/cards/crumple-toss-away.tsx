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
  sfxVolume: 0.68,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  pen_scribble: 'data:audio/mpeg;base64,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',
  paper_tear: 'data:audio/mpeg;base64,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',
  check_ok: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA9dTOIjAAAAAAD/+zDEAAAHJE86VMeAARoMqkM1QAAACQpTtuvXr155U7M2gkAADwOwMgYB4N6jjsCsmYHms+kCJl5E1EARBDDAkOVDQQ5Q5zn/z69cP8vEmzS2t8264WBCEWlq5IQCDCJrULSjSQGiGRlAKdBRgQCSJAMViXG8OEnkErZqRUvIq/l0yWYnPhcExJ+HwGaf+kyFVN/4qrWQCAnEom7/+zLEA4AIcClpvPMAMQ4GqnTMINwA1KRDDoiJM/y3oeTgcCgep9XzooLkGOYUBAEwfKBgu4Tg/KAg7LqEAIOg+H8Qep3y4fUsH3bvicH8HHE5WAABAAk5AAXjISgSEJBEExlyNwAG0RQZd0DPCKUVhFQSRpJNKBkFQVBUFQaBrEKgaDsSgqCrtJUNVA0elQ18qC2IqYZmpmaeFD4M//syxAQDx2A1Hg37bAErDiiBvTFIAhGGGWlQFhj26wWqxItDgYKiQABPMG1TI18RuTIq8/c6MeCy1ymrvPzKhgwE2C39H//r1hyV00tbkYMKGODxoaqbrGnAoYEaAqwY86RGjGSjwngjBAro1mr/pAYOjmB83KhMiWRNv5Sfm8zOMGDjaxwHxAXfg+D40HxAv9RyDZAgDn/SB/5f9P/7MsQFAAhcm1+NME2xCxkm9Z61ELXgSwmiDJqI4OchUcClS2nznz1t6bHQhDslCkRYjKi6OtZt87XtW9Y6MnAxpWNL5n1DGeJLfgrYLgAAAsR13EADes6krbgFeT+bYIY55lx0J3eJIGERA9mjrv5Gx7lxP7H6k0Aqw2Psl7+v0hBdf/9tEnAeZsv//9Z//1UAAEjS0QAN6u0EFqz/+zDEBgAIXPExTXmowRgTZrWetRiEvEyj0CiDVhjEsFLJqVxoJUiAeTxalB0vldTevU+o6DCj6HoN1+wuP//r86P3//+dV///nP/UAQABBLrqAAP7y/JnuC25o0m6QeNBl9XB8GHhEMocBbSIFgeHGsO3c56l6zYDMDWaL1toI+vWpIFGtWpup/bugG6c/5L/2A4QBcItKwABocP/+zLEBQBIIJtPoOijuQcRYkG/FVALvflL5kg8MN/kOumGQplEw8BCggHCl8smcmWwF6MkqB4WXGAYRKLHY3msYaHgCOVHLo//iQeWyvSeDmzo+l6gw4OfvjD4AZYzJ2Yw2hUzgVpTNJ4MUwswJgcDyPARpLohKqsiIn/b8Lf//1X14r99F7c/d/4x1fUikAAJAoBCjn7/4g6bAHTW//syxAeACDhTF09oTEECEWIBr1FAoYA4AZgUATGEmF6bJi3JlDhYnuWGnImMDFsEV2cO2X6e34N91O57bGgf/+5Vue6O5H+jn8/5O5qfRb0wA8EsBF7GBxjLX1KMQ0VIAzOBBMAKLCysHAA8Qop9Nde39ssn+vtb//ZZsUVq2sG9hLxurRMsSyr//vyl0lopDGCAZhZ10GEAGKaLbP/7MsQKAAc4wRIM+KqA5wpird0JiKZliA0mDaAgHAeoRrzZk4Lpd//vYLf/p2+3477/+tKfG//yH2ZNQAAABSRz/59SJvpE34QBmCQIGK43n/HUm0I1nAKGRAloFAF3v5Gy/dLPN8G912s2vdEf/92sU2de6t8eidZlqVIqAQMAWkIaBijs4GE2EwFgJSQARW912zPnIf/8nCzOUPv/+zDEFAPGpFUSAXilQNIYIkGOlVD/UsOp7KPllfv+Q/mE65391Yk+rlLDIKmkRhoLJyfjpskCYOFomA1k8BwZKZqnt0T8Tduyf99afDM/r//+J//oZN2wAAiCACID2ugcAHCNbLcGFxufe95n8cgIOJhsMfyH6S2vqvr+D8v9Onb8X//O9tv6nf9EAyAQCYJtXjTS1/WZDgAiMQD/+zLEIoAGdIsVQfBIwM8KYlwelKDJuRDIcJi7rpUI8VHl1+17r4W7X8W6tlX+z1KW+gUcW5H9KpEAABUw2G1BU3IxCsxZUps4pFYDNQ/cVUHNquv6HL01lf2/mvfbxT/00jAAAAB/NXQwU26AhATdocwgFcCN0go7a92a9fdAtumn676vrj9PsqdOtsxojT796LyIvkbLqjAAAAAB//syxDKABTwnG6DpiEDVmCGgPZUQIgMnTWrVRYHR0BzoJOjNAVcSqeHTrSIKkRN8qd/SJfLDn5YOkLQVkvU8RbPssQEaIA+ADA5YtFlFXG5REGEiQI8y+7FllB7//8CgyKC1QsKmauAhYV/itUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsRGgAZYIQlAowEApodYpDMYoFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  pen_scribble: 0.26,
  paper_tear: 0.26,
  check_ok: 0.28,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'pen_scribble', frame: 36, vol: 0.5 }, // 第 1 笔粗红叉划掉错误玩法
  { name: 'pen_scribble', frame: 46, vol: 0.52, rate: 1.06 }, // 第 2 笔粗红叉交叉划死
  { name: 'paper_tear', frame: 69, vol: 0.68 }, // 错误卡片揉皱成纸团抛飞出画
  { name: 'check_ok', frame: 92, vol: 0.58 }, // 浮现高亮正解结论卡片
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.68, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (volume <= 0 || CARD_SFX_CUES.length === 0) return null;
  return (
    <>
      {CARD_SFX_CUES.map((c, idx) => {
        const src = overrides?.[c.name] ?? CARD_SFX_URIS[c.name];
        if (!src) return null;
        const durFrames = Math.min(
          Math.max(4, Math.ceil(((CARD_SFX_DURATIONS[c.name] ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        );
        return (
          <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={durFrames} layout="none">
            <Audio src={src} volume={Math.max(0, Math.min(1, c.vol * volume))} playbackRate={c.rate ?? 1} />
          </Sequence>
        );
      })}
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
