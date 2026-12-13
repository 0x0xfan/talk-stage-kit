import React from 'react';
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
} as const;

export const CONFIG = {
  underBg: '#0F172A',
  paperColor: '#FAF6EE',
  accent: '#F97316',
  oldClaimLeft: '表面公式：只要投流够猛',
  oldClaimRight: '成交自然滚雪球越做越大',
  truthTag: 'CARRY 20 · 手撕锯齿中缝裂幕',
  truthTitle: '撕开表面伪命题：没有复购的规模只是虚胖',
  truthSub: '锯齿纸片沿中缝物理扯碎退场，高对比真相底座原地承接定锤',
  muted: false,
  sfxVolume: 0.58,
  sfxOverrides: {} as Record<string, string>,
};

export type PaperRipBridgeProps = Partial<typeof CONFIG>;

const JAG_LEFT = 'polygon(0% 0%, 100% 0%, 96% 12%, 100% 24%, 95% 38%, 100% 52%, 96% 68%, 100% 84%, 97% 100%, 0% 100%)';
const JAG_RIGHT = 'polygon(4% 0%, 100% 0%, 100% 100%, 3% 100%, 6% 84%, 0% 68%, 5% 52%, 0% 38%, 6% 24%, 1% 12%)';

const CARRY_SFX_URIS: Record<string, string> = {
  paper_tear: 'data:audio/mpeg;base64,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',
  heavy_press: 'data:audio/mpeg;base64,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',
};

const CARRY_SFX_DURATIONS: Record<string, number> = {
  paper_tear: 0.260,
  heavy_press: 0.360,
};

const CARRY_SFX_CUES: Array<{ name: string; frame: number; vol: number }> = [
  { name: 'paper_tear', frame: 28, vol: 0.6 },
  { name: 'heavy_press', frame: 64, vol: 0.54 },
];

const CarrySfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.58, overrides }) => {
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

export default function PaperRipBridge(props: PaperRipBridgeProps) {
  const frame = useCurrentFrame();
  const cfg = { ...CONFIG, ...props };

  const rip = interpolate(frame, [28, 66], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const punch = interpolate(frame, [58, 78], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const gap = interpolate(rip, [0, 1], [0, 520]);
  const tilt = interpolate(rip, [0, 1], [0, 4.2]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: cfg.underBg,
        fontFamily: '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
        overflow: 'hidden',
      }}
    >
      {!cfg.muted && <CarrySfxLayer volume={cfg.sfxVolume} overrides={cfg.sfxOverrides} />}

      {/* 底层真相层（中缝撕开后直接暴露） */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          padding: '84px 96px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          color: '#F8FAFC',
          transform: `scale(${(0.94 + punch * 0.06).toFixed(3)})`,
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 900, color: cfg.accent, letterSpacing: 1 }}>{cfg.truthTag}</div>
        <div style={{ fontSize: 40, fontWeight: 900, marginTop: 14, lineHeight: 1.25 }}>{cfg.truthTitle}</div>
        <div style={{ fontSize: 19, fontWeight: 700, color: '#94A3B8', marginTop: 16, opacity: punch }}>{cfg.truthSub}</div>
      </div>

      {/* 左半撕裂纸片 */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 492,
          height: 540,
          backgroundColor: cfg.paperColor,
          color: '#18181B',
          clipPath: JAG_LEFT,
          WebkitClipPath: JAG_LEFT,
          transform: `translate3d(${(-gap).toFixed(1)}px, 0, 0) rotate(${(-tilt).toFixed(2)}deg)`,
          transformOrigin: 'left bottom',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          paddingRight: 28,
          boxSizing: 'border-box',
          boxShadow: '8px 0 28px rgba(0,0,0,0.45)',
        }}
      >
        <div style={{ fontSize: 28, fontWeight: 900, textAlign: 'right' }}>{cfg.oldClaimLeft}</div>
      </div>

      {/* 右半撕裂纸片 */}
      <div
        style={{
          position: 'absolute',
          left: 468,
          top: 0,
          width: 492,
          height: 540,
          backgroundColor: cfg.paperColor,
          color: '#18181B',
          clipPath: JAG_RIGHT,
          WebkitClipPath: JAG_RIGHT,
          transform: `translate3d(${gap.toFixed(1)}px, 0, 0) rotate(${tilt.toFixed(2)}deg)`,
          transformOrigin: 'right bottom',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-start',
          paddingLeft: 28,
          boxSizing: 'border-box',
          boxShadow: '-8px 0 28px rgba(0,0,0,0.45)',
        }}
      >
        <div style={{ fontSize: 28, fontWeight: 900, color: '#DC2626' }}>{cfg.oldClaimRight}</div>
      </div>
    </AbsoluteFill>
  );
}
