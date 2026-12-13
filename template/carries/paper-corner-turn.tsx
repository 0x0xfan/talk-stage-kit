import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
} as const;

export const CONFIG = {
  surfaceColor: '#FAF8F3',
  underColor: '#111827',
  accent: '#F59E0B',
  surfaceTitle: '表层现象：为什么大家都在降价卷？',
  underTitle: '掀开底账：真正赚钱的是背后的履约差价',
  underBullets: ['表层纸张翻起掀开，不硬切镜头', '底层暗场真相在同一坐标系原地显露'],
  muted: false,
  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

export type PaperCornerTurnProps = Partial<typeof CONFIG>;

export default function PaperCornerTurn(props: PaperCornerTurnProps) {
  const frame = useCurrentFrame();
  const cfg = { ...CONFIG, ...props };

  const peel = interpolate(frame, [26, 70], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const revealP = interpolate(frame, [48, 76], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 上层白纸向右下方掀开露出底层暗面
  const clipPct = interpolate(peel, [0, 1], [100, 14]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: cfg.underColor,
        fontFamily: 'Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif',
        overflow: 'hidden',
      }}
    >
      {/* 底层真相层（一直存在，被表层掀起后露出） */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          padding: '76px 88px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          color: '#F8FAFC',
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 900, color: cfg.accent, letterSpacing: 1 }}>
          CARRY 10 · 纸张掀角露出底层真相
        </div>
        <div style={{ fontSize: 40, fontWeight: 900, marginTop: 14, color: '#FFFFFF' }}>{cfg.underTitle}</div>
        <div style={{ marginTop: 22, display: 'flex', flexDirection: 'column', gap: 12, opacity: revealP }}>
          {cfg.underBullets.map((b, i) => (
            <div key={i} style={{ fontSize: 20, fontWeight: 700, color: '#CBD5E1' }}>
              • {b}
            </div>
          ))}
        </div>
      </div>

      {/* 上层纸张层：对角斜切掀开 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: cfg.surfaceColor,
          color: '#18181B',
          padding: '76px 88px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          clipPath: `polygon(0 0, ${clipPct}% 0, 0 ${clipPct}%)`,
          borderBottomRightRadius: 24,
        }}
      >
        <div style={{ fontSize: 14, fontWeight: 900, color: '#DC2626', marginBottom: 12 }}>表层观察卡</div>
        <div style={{ fontSize: 38, fontWeight: 900 }}>{cfg.surfaceTitle}</div>
      </div>

      {/* 掀开折角高光阴影线 */}
      {peel > 0.04 && peel < 0.96 && (
        <div
          style={{
            position: 'absolute',
            left: `${clipPct * 0.5}%`,
            top: 0,
            width: 8,
            height: 760,
            background: 'linear-gradient(90deg, rgba(0,0,0,0.28), rgba(255,255,255,0.65), transparent)',
            transform: 'rotate(38deg)',
            transformOrigin: 'top left',
            pointerEvents: 'none',
          }}
        />
      )}
    </AbsoluteFill>
  );
}
