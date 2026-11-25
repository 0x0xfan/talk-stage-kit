import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { findActiveCaption, type CaptionSegment } from '../motion-systems/word-anchor';

const FONT_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif';

const EXTERNAL_URL_REGEX =
  /(?:https?:\/\/|www\.)\S+|[a-z0-9-]+\.(?:com|cn|net|org|io|tv|me|top|xyz)(?:\/\S*)?/gi;

export type EditorialCaptionsProps = {
  captions: CaptionSegment[];
  keywords?: string[];
  bottom?: number;
  fontSize?: number;
  highlightColor?: string;
};

function buildCaptionChunks(
  rawText: string,
  keywords: string[] = [],
): Array<{ text: string; isKey: boolean }> | null {
  const cleaned = String(rawText ?? '')
    .replace(EXTERNAL_URL_REGEX, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!cleaned) return null;

  const sortedKws = [...keywords]
    .map((k) => String(k ?? '').trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

  const keyMask = new Array<boolean>(cleaned.length).fill(false);
  for (const kw of sortedKws) {
    let from = 0;
    for (;;) {
      const at = cleaned.indexOf(kw, from);
      if (at < 0) break;
      let free = true;
      for (let i = at; i < at + kw.length; i += 1) {
        if (keyMask[i]) {
          free = false;
          break;
        }
      }
      if (free) {
        for (let i = at; i < at + kw.length; i += 1) keyMask[i] = true;
      }
      from = at + kw.length;
    }
  }

  const chunks: Array<{ text: string; isKey: boolean }> = [];
  let cursor = 0;
  while (cursor < cleaned.length) {
    const isKey = keyMask[cursor];
    let end = cursor;
    while (end < cleaned.length && keyMask[end] === isKey) end += 1;
    chunks.push({ text: cleaned.slice(cursor, end), isKey });
    cursor = end;
  }
  return chunks;
}

/**
 * 大屏高对比底部黑条字幕（自动过滤外部 URL 文本 + #FACC15 关键词高亮）
 */
export const EditorialCaptions: React.FC<EditorialCaptionsProps> = ({
  captions,
  keywords = [],
  bottom = 42,
  fontSize = 46,
  highlightColor = '#FACC15',
}) => {
  const frame = useCurrentFrame();
  const segment = findActiveCaption(captions, frame);
  if (!segment) return null;

  const chunks = buildCaptionChunks(segment.text, keywords);
  if (!chunks || chunks.length === 0) return null;

  const localFrame = Math.max(0, frame - segment.startFrame);
  const pop = interpolate(localFrame, [0, 4], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom,
        zIndex: 50,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          backgroundColor: 'rgba(24, 24, 27, 0.94)',
          color: '#FFFFFF',
          fontFamily: FONT_SANS,
          fontSize,
          fontWeight: 800,
          lineHeight: 1.28,
          letterSpacing: '0.6px',
          padding: '13px 34px',
          borderRadius: 6,
          maxWidth: '90%',
          whiteSpace: 'pre-wrap',
          textAlign: 'center',
          boxShadow: '0 14px 36px rgba(15, 23, 42, 0.22)',
          opacity: 0.96 + 0.04 * pop,
          transform: `translate3d(0, ${((1 - pop) * 5).toFixed(2)}px, 0)`,
        }}
      >
        {chunks.map((chunk, i) =>
          chunk.isKey ? (
            <span key={i} style={{ color: highlightColor }}>
              {chunk.text}
            </span>
          ) : (
            <React.Fragment key={i}>{chunk.text}</React.Fragment>
          ),
        )}
      </div>
    </div>
  );
};
