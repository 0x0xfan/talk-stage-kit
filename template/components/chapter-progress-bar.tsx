import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';

export type ChapterItem = {
  index?: string;
  label: string;
  startFrame: number;
  endFrame: number;
};

export type ChapterProgressBarProps = {
  brandTag: string;
  chapters: ChapterItem[];
  accentColor?: string;
};

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * 顶部全宽分段章节进度条（让中长片观众随时看清全局结构位置）
 */
export const ChapterProgressBar: React.FC<ChapterProgressBarProps> = ({
  brandTag,
  chapters,
  accentColor = '#D9481E',
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const totalFrames = Math.max(
    1,
    chapters.reduce((acc, c) => acc + Math.max(1, c.endFrame - c.startFrame), 0),
  );
  const formatClock = (totalSec: number): string => {
    const safeSec = Math.max(0, Math.floor(totalSec));
    const mm = String(Math.floor(safeSec / 60)).padStart(2, '0');
    const ss = String(safeSec % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        right: 0,
        height: 56,
        zIndex: 42,
        pointerEvents: 'none',
        backgroundColor: 'rgba(255, 255, 255, 0.94)',
        borderBottom: '1px solid rgba(15, 23, 42, 0.10)',
        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)',
        display: 'flex',
        alignItems: 'stretch',
        fontFamily: '"Noto Sans SC", "PingFang SC", sans-serif',
      }}
    >
      <div
        style={{
          padding: '0 22px 0 28px',
          borderRight: '1.5px solid rgba(15, 23, 42, 0.10)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flexShrink: 0,
        }}
      >
        <div
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            backgroundColor: accentColor,
          }}
        />
        <span style={{ fontSize: 20, fontWeight: 900, color: '#18181B', whiteSpace: 'nowrap' }}>
          {brandTag}
        </span>
      </div>

      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'stretch',
          gap: 4,
          padding: '0 14px',
          minWidth: 0,
        }}
      >
        {chapters.map((c, idx) => {
          const span = Math.max(1, c.endFrame - c.startFrame);
          const progress = clamp01((frame - c.startFrame) / span);
          const isDone = frame >= c.endFrame;
          const isLast = idx === chapters.length - 1;
          const isActive =
            (frame >= c.startFrame && frame < c.endFrame) || (isLast && frame >= c.endFrame);
          const chip = c.index ?? String(idx + 1).padStart(2, '0');
          return (
            <div
              key={`${chip}-${idx}`}
              style={{
                position: 'relative',
                flexGrow: Math.max(0.14, span / totalFrames),
                flexBasis: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                padding: '0 8px',
                overflow: 'hidden',
              }}
            >
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 800,
                  color: isActive ? accentColor : isDone ? '#475569' : '#94A3B8',
                }}
              >
                {chip}
              </span>
              <span
                style={{
                  fontSize: 16,
                  fontWeight: isActive ? 900 : 700,
                  color: isActive ? '#18181B' : isDone ? '#475569' : '#94A3B8',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {c.label}
              </span>
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: 3.5,
                  backgroundColor: 'rgba(15, 23, 42, 0.08)',
                }}
              >
                <div
                  style={{
                    width: `${(progress * 100).toFixed(2)}%`,
                    height: '100%',
                    backgroundColor: isActive ? accentColor : isDone ? '#2563EB' : 'transparent',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          padding: '0 22px',
          borderLeft: '1.5px solid rgba(15, 23, 42, 0.10)',
          display: 'flex',
          alignItems: 'center',
          fontSize: 15,
          fontWeight: 700,
          color: '#475569',
          fontVariantNumeric: 'tabular-nums',
          flexShrink: 0,
        }}
      >
        {formatClock(Math.min(frame, durationInFrames) / Math.max(1, fps))} /{' '}
        {formatClock(durationInFrames / Math.max(1, fps))}
      </div>
    </div>
  );
};
