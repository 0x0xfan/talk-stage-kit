import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 120,
} as const;

export interface WordItem {
  text: string;
  startFrame: number;
  endFrame: number;
  isKey?: boolean;
}

export type SubtitleMode =
  | 'karaoke'
  | 'wordpop'
  | 'highlighter'
  | 'pill'
  | 'underline'
  | 'typewriter'
  | 'slam'
  | 'bilingual'
  | 'blurfocus'
  | 'reel3'
  | 'speaker'
  | 'lowerthird';

export const CONFIG = {
  mode: 'karaoke' as SubtitleMode,
  title: 'SUB01 · 逐词流光填色',
  enTitle: 'Karaoke Sweep Fill',
  aspectFit: '16:9 / 9:16',
  transparentBg: false,
  accent: '#F59E0B',
  highlight: '#FACC15',
  speaker: '',
  newsBadge: '',
  subLine: '',
  words: [
  {
    "text": "高毛利",
    "startFrame": 8,
    "endFrame": 24,
    "isKey": false
  },
  {
    "text": "的生意",
    "startFrame": 24,
    "endFrame": 40,
    "isKey": false
  },
  {
    "text": "核心看",
    "startFrame": 40,
    "endFrame": 56,
    "isKey": false
  },
  {
    "text": "复购留存",
    "startFrame": 56,
    "endFrame": 72,
    "isKey": true
  },
  {
    "text": "而不是",
    "startFrame": 72,
    "endFrame": 88,
    "isKey": false
  },
  {
    "text": "一次性买量",
    "startFrame": 88,
    "endFrame": 104,
    "isKey": false
  }
] as WordItem[],
  muted: false,
  sfxVolume: 0,
  sfxOverrides: {} as Record<string, string>,
};

export type SubKaraokeFillProps = Partial<typeof CONFIG>;

export default function SubKaraokeFill(props: SubKaraokeFillProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cfg = { ...CONFIG, ...props };
  const isLight = cfg.mode === 'highlighter' || cfg.mode === 'underline';
  const bgStyle = cfg.transparentBg
    ? 'transparent'
    : isLight
      ? '#EEF2F7'
      : '#0E121B';

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bgStyle,
        fontFamily: 'Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif',
        overflow: 'hidden',
      }}
    >
      {/* 舞台语境示意底框 */}
      {!cfg.transparentBg && (
        <div
          style={{
            position: 'absolute',
            left: 56,
            right: 56,
            top: 42,
            bottom: 184,
            borderRadius: 16,
            border: isLight ? '1px solid #CBD5E1' : '1px solid #262E40',
            backgroundColor: isLight ? 'rgba(255,255,255,0.72)' : 'rgba(22,27,39,0.72)',
            padding: '26px 32px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, fontWeight: 900, color: cfg.accent, letterSpacing: 1 }}>
              {cfg.title} · {cfg.enTitle}
            </span>
            <span style={{ fontSize: 12, fontWeight: 700, color: isLight ? '#64748B' : '#94A3B8' }}>
              适配比例：{cfg.aspectFit}（支持 Alpha 透明导出）
            </span>
          </div>
          <div style={{ fontSize: 22, fontWeight: 900, color: isLight ? '#1E293B' : '#E2E8F0' }}>
            知识科普、商业观点长口播，平滑引导视线跟读每个词
          </div>
          <div style={{ fontSize: 13.5, fontWeight: 600, color: isLight ? '#64748B' : '#94A3B8' }}>
            视觉特征：无框半透明深底文字 + 左至右金橙流光填充，关键词放大 1.06x
          </div>
        </div>
      )}

      {/* 底部安全区字幕舞台 */}
      <div
        style={{
          position: 'absolute',
          left: 48,
          right: 48,
          bottom: 48,
          display: 'flex',
          flexDirection: 'column',
          alignItems: cfg.mode === 'lowerthird' || cfg.mode === 'speaker' ? 'flex-start' : 'center',
          gap: 8,
        }}
      >
        {cfg.mode === 'speaker' && (
          <div style={{ padding: '3px 12px', borderRadius: 6, backgroundColor: cfg.accent, color: '#111827', fontSize: 13, fontWeight: 900 }}>
            {cfg.speaker}
          </div>
        )}
        {cfg.mode === 'lowerthird' && (
          <div style={{ padding: '4px 12px', borderRadius: 4, backgroundColor: '#1E40AF', color: '#FFFFFF', fontSize: 12, fontWeight: 900, letterSpacing: 0.8 }}>
            {cfg.newsBadge}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: cfg.mode === 'lowerthird' || cfg.mode === 'speaker' ? 'flex-start' : 'center',
            gap: cfg.mode === 'reel3' ? 14 : 10,
            padding: cfg.mode === 'karaoke' || cfg.mode === 'pill' || cfg.mode === 'lowerthird' ? '12px 22px' : '8px 14px',
            borderRadius: 12,
            backgroundColor: isLight ? 'transparent' : (cfg.mode === 'typewriter' ? '#090D16' : 'rgba(12,15,24,0.86)'),
            border: cfg.mode === 'typewriter' ? '1px solid #22C55E' : (cfg.mode === 'speaker' ? `3px solid ${cfg.accent}` : 'none'),
          }}
        >
          {cfg.words.map((w, idx) => {
            const p = interpolate(frame, [w.startFrame, w.startFrame + 10], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const active = frame >= w.startFrame && frame <= w.endFrame + 4;
            const past = frame > w.startFrame;
            const sp = spring({ frame: Math.max(0, frame - w.startFrame), fps, config: { damping: 12, stiffness: 210 } });

            let color = isLight ? '#18181B' : '#F8FAFC';
            let bg = 'transparent';
            let transform = 'none';
            let filter = 'none';

            if (cfg.mode === 'karaoke') {
              color = past ? (w.isKey ? '#FACC15' : cfg.accent) : '#64748B';
              if (w.isKey && active) transform = 'scale(1.08)';
            } else if (cfg.mode === 'wordpop') {
              transform = `scale(${(0.55 + sp * 0.45).toFixed(3)})`;
              color = active && w.isKey ? '#FACC15' : (past ? '#FFFFFF' : '#475569');
            } else if (cfg.mode === 'pill') {
              if (active) {
                bg = cfg.accent;
                color = '#111827';
              } else {
                color = past ? '#F8FAFC' : '#64748B';
              }
            } else if (cfg.mode === 'slam' && w.isKey) {
              const slamScale = interpolate(p, [0, 1], [1.45, 1]);
              transform = `scale(${slamScale.toFixed(3)})`;
              color = '#FF5338';
            } else if (cfg.mode === 'blurfocus') {
              const blurPx = (1 - p) * 8;
              filter = `blur(${blurPx.toFixed(1)}px)`;
            } else if (cfg.mode === 'reel3') {
              color = w.isKey ? '#FACC15' : '#FFFFFF';
              transform = `scale(${(0.8 + sp * 0.2).toFixed(3)})`;
            }

            return (
              <span
                key={idx}
                style={{
                  position: 'relative',
                  display: 'inline-block',
                  fontSize: cfg.mode === 'reel3' ? 40 : (cfg.mode === 'typewriter' ? 24 : 28),
                  fontWeight: 900,
                  fontFamily: cfg.mode === 'typewriter' ? 'JetBrains Mono, Consolas, monospace' : 'inherit',
                  color: cfg.mode === 'typewriter' ? (past ? '#22C55E' : '#334155') : color,
                  backgroundColor: bg,
                  padding: cfg.mode === 'pill' ? '3px 10px' : '2px 4px',
                  borderRadius: 8,
                  opacity: cfg.mode === 'blurfocus' || cfg.mode === 'typewriter' ? (past ? p : 0.15) : 1,
                  transform,
                  filter,
                  whiteSpace: 'nowrap',
                }}
              >
                {cfg.mode === 'highlighter' && w.isKey && (
                  <span
                    style={{
                      position: 'absolute',
                      left: -2,
                      right: -2,
                      bottom: 2,
                      height: 12,
                      backgroundColor: cfg.highlight,
                      opacity: 0.85,
                      borderRadius: 3,
                      transform: `scaleX(${p.toFixed(3)})`,
                      transformOrigin: 'left center',
                      zIndex: -1,
                    }}
                  />
                )}
                {cfg.mode === 'underline' && w.isKey && (
                  <span
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      bottom: -2,
                      height: 4,
                      backgroundColor: '#D9481E',
                      transform: `scaleX(${p.toFixed(3)})`,
                      transformOrigin: 'left center',
                    }}
                  />
                )}
                {w.text}
              </span>
            );
          })}
          {cfg.mode === 'typewriter' && (
            <span style={{ display: 'inline-block', width: 12, height: 24, backgroundColor: '#22C55E', opacity: Math.floor(frame / 10) % 2 === 0 ? 1 : 0.15 }} />
          )}
        </div>

        {cfg.mode === 'bilingual' && cfg.subLine && (
          <div style={{ fontSize: 14, fontWeight: 700, color: '#94A3B8', fontStyle: 'italic' }}>
            {cfg.subLine}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}
