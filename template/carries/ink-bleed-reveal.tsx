import React from 'react';
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
} as const;

export const CONFIG = {
  lightBg: '#F4EFE4',
  darkBg: '#0D1117',
  accent: '#F59E0B',
  surfaceTitle: '日常表象：所有人都以为生意靠风口红利',
  surfaceSub: '暖调日常叙事顺畅铺垫，毫无切镜防备',
  truthTitle: '水墨吞噬切幕：风口退潮后只剩留存基本功',
  truthBullets: ['多核有机墨迹沿纸纹渗入扩张', '代替机械圆圈与生硬黑白淡出'],
  muted: false,
  sfxVolume: 0.56,
  sfxOverrides: {} as Record<string, string>,
};

export type InkBleedRevealProps = Partial<typeof CONFIG>;

const INK_BLOBS = [
  { cx: 480, cy: 270, maxR: 620, delay: 0.0 },
  { cx: 290, cy: 210, maxR: 480, delay: 0.08 },
  { cx: 680, cy: 320, maxR: 500, delay: 0.12 },
  { cx: 180, cy: 390, maxR: 420, delay: 0.18 },
  { cx: 790, cy: 140, maxR: 430, delay: 0.2 },
  { cx: 480, cy: 460, maxR: 460, delay: 0.15 },
];

const CARRY_SFX_URIS: Record<string, string> = {
  curtain_whoosh: 'data:audio/mpeg;base64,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',
};

const CARRY_SFX_DURATIONS: Record<string, number> = {
  curtain_whoosh: 0.240,
};

const CARRY_SFX_CUES: Array<{ name: string; frame: number; vol: number }> = [
  { name: 'curtain_whoosh', frame: 28, vol: 0.56 },
];

const CarrySfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.56, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (volume <= 0 || CARRY_SFX_CUES.length === 0) return null;
  return (
    <>
      {CARRY_SFX_CUES.map((c, idx) => {
        const src = overrides?.[c.name] ?? CARRY_SFX_URIS[c.name] ?? staticFile('sfx/' + c.name + '.wav');
        if (!src) return null;
        const durFrames = Math.min(
          Math.max(4, Math.ceil(((CARRY_SFX_DURATIONS[c.name] ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        );
        return (
          <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={durFrames} layout="none">
            <Audio src={src} volume={Math.max(0, Math.min(1, c.vol * volume))} />
          </Sequence>
        );
      })}
    </>
  );
};

export default function InkBleedReveal(props: InkBleedRevealProps) {
  const frame = useCurrentFrame();
  const cfg = { ...CONFIG, ...props };

  const bleed = interpolate(frame, [26, 74], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const revealTextP = interpolate(frame, [52, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: cfg.lightBg,
        fontFamily: '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
        overflow: 'hidden',
      }}
    >
      {!cfg.muted && <CarrySfxLayer volume={cfg.sfxVolume} overrides={cfg.sfxOverrides} />}

      {/* 底层浅色表象幕 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          padding: '84px 96px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          color: '#1C1917',
        }}
      >
        <div style={{ fontSize: 14, fontWeight: 900, color: '#B45309', marginBottom: 10 }}>前置日常叙事</div>
        <div style={{ fontSize: 36, fontWeight: 900, lineHeight: 1.3 }}>{cfg.surfaceTitle}</div>
        <div style={{ fontSize: 18, fontWeight: 700, color: '#57534E', marginTop: 14 }}>{cfg.surfaceSub}</div>
      </div>

      {/* SVG 复合墨迹遮罩切出深暗叙事幕 */}
      <svg width={960} height={540} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <defs>
          <mask id="ink-bleed-mask">
            <rect width={960} height={540} fill="black" />
            {INK_BLOBS.map((b, i) => {
              const localP = Math.max(0, Math.min(1, (bleed - b.delay) / (1 - b.delay)));
              const eased = 1 - Math.pow(1 - localP, 3);
              return <circle key={i} cx={b.cx} cy={b.cy} r={b.maxR * eased} fill="white" />;
            })}
          </mask>
        </defs>
        <g mask="url(#ink-bleed-mask)">
          <rect width={960} height={540} fill={cfg.darkBg} />
        </g>
      </svg>

      {/* 深场真相文案 */}
      {bleed > 0.25 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '84px 96px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            color: '#F8FAFC',
            opacity: revealTextP,
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 900, color: cfg.accent, letterSpacing: 1 }}>
            CARRY 18 · 水墨扩散吞噬切幕
          </div>
          <div style={{ fontSize: 38, fontWeight: 900, marginTop: 12, lineHeight: 1.28 }}>{cfg.truthTitle}</div>
          <div style={{ marginTop: 22, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {cfg.truthBullets.map((b, i) => (
              <div key={i} style={{ fontSize: 19, fontWeight: 700, color: '#CBD5E1' }}>• {b}</div>
            ))}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
}
