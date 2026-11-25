import React from 'react';
import { interpolateColors, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { findActiveCaption, type CaptionSegment, type WordTiming } from '../motion-systems/word-anchor';

const FONT_DISPLAY = '"HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const FONT_MONO = '"JetBrains Mono", "SF Mono", "Consolas", monospace';

export type KineticCaptionStyle =
  | 'brush-stroke'
  | 'word-pop-karaoke'
  | 'editorial-underline'
  | 'typewriter-stamp';

type Chunk = {
  text: string;
  isKey: boolean;
  startFrame: number;
  endFrame: number;
};

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function buildChunks(
  words: WordTiming[],
  keywords: string[],
  maxChars: number = Number.POSITIVE_INFINITY,
): Chunk[] {
  if (words.length === 0) return [];
  const owner: number[] = [];
  let text = '';
  for (let w = 0; w < words.length; w += 1) {
    text += words[w].text;
    for (let i = 0; i < words[w].text.length; i += 1) owner.push(w);
  }
  if (text.length === 0) return [];

  const keyMask: boolean[] = new Array(text.length).fill(false);
  for (const keyword of keywords) {
    if (!keyword) continue;
    let from = 0;
    for (;;) {
      const at = text.indexOf(keyword, from);
      if (at < 0) break;
      let free = true;
      for (let i = at; i < at + keyword.length; i += 1) {
        if (keyMask[i]) free = false;
      }
      if (free) {
        for (let i = at; i < at + keyword.length; i += 1) keyMask[i] = true;
      }
      from = at + keyword.length;
    }
  }

  const chunks: Chunk[] = [];
  let cursor = 0;
  while (cursor < text.length) {
    const isKey = keyMask[cursor];
    let end = cursor;
    while (end < text.length && keyMask[end] === isKey) end += 1;
    if (!isKey && Number.isFinite(maxChars)) {
      end = Math.min(end, cursor + Math.max(1, Math.floor(maxChars)));
    }
    chunks.push({
      text: text.slice(cursor, end),
      isKey,
      startFrame: words[owner[cursor]].startFrame,
      endFrame: words[owner[Math.max(cursor, end - 1)]].endFrame,
    });
    cursor = end;
  }
  return chunks;
}

/**
 * 四式无框动态字幕（马克笔涂抹 / KTV 逐词弹跳 / 编辑部下划线 / 打字印章）
 */
export const KineticCaptions: React.FC<{
  captions: CaptionSegment[];
  captionStyle?: KineticCaptionStyle;
  keywords?: string[];
  accent?: string;
  bottom?: number;
  fontSize?: number;
}> = ({
  captions,
  captionStyle = 'brush-stroke',
  keywords = [],
  accent = '#FFB800',
  bottom,
  fontSize = 48,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const resolvedBottom = bottom ?? (height > width ? 360 : 84);

  const segment = findActiveCaption(captions, frame);
  if (!segment || segment.text.trim().length === 0) return null;

  const words: WordTiming[] =
    segment.words && segment.words.length > 0
      ? segment.words
      : [{ text: segment.text, startFrame: segment.startFrame, endFrame: segment.endFrame }];
  const k = fontSize / 52;

  if (captionStyle === 'word-pop-karaoke') {
    return (
      <div
        style={{
          position: 'absolute',
          left: 40,
          right: 40,
          bottom: resolvedBottom,
          zIndex: 120,
          pointerEvents: 'none',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          justifyContent: 'center',
          gap: `0 ${18 * k}px`,
          fontFamily: FONT_DISPLAY,
          fontSize,
          fontWeight: 900,
        }}
      >
        {words.map((word, idx) => {
          const local = frame - word.startFrame;
          if (local < 0) {
            return (
              <span key={idx} style={{ display: 'inline-block', opacity: 0 }}>
                {word.text}
              </span>
            );
          }
          const pop = spring({ frame: local, fps, config: { damping: 11, stiffness: 210, mass: 0.7 } });
          const activeMix =
            frame < word.endFrame ? clamp01(local / 3) : 1 - clamp01((frame - word.endFrame) / 3);
          const scale = (0.72 + 0.28 * pop) * (1 + 0.24 * activeMix);
          const color = interpolateColors(activeMix, [0, 1], ['#FFFFFF', accent]);
          return (
            <span
              key={idx}
              style={{
                display: 'inline-block',
                padding: '0 3px',
                transform: `scale(${scale})`,
                transformOrigin: 'center bottom',
                color,
                opacity: clamp01(pop * 1.2),
                textShadow: `0 ${4 * k}px 0 #000000, ${3 * k}px 0 0 #000000, ${-3 * k}px 0 0 #000000, 0 ${12 * k}px ${26 * k}px rgba(0,0,0,0.85)`,
              }}
            >
              {word.text}
            </span>
          );
        })}
      </div>
    );
  }

  if (captionStyle === 'typewriter-stamp') {
    const chunks = buildChunks(words, keywords, 4);
    return (
      <div
        style={{
          position: 'absolute',
          left: 48,
          right: 48,
          bottom: resolvedBottom,
          zIndex: 120,
          pointerEvents: 'none',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'baseline',
          justifyContent: 'center',
          rowGap: `${10 * k}px`,
          fontFamily: `${FONT_MONO}, ${FONT_DISPLAY}`,
          fontSize: fontSize * 0.96,
          fontWeight: 800,
          lineHeight: 1.28,
        }}
      >
        {chunks.map((chunk, idx) => {
          const local = frame - chunk.startFrame;
          if (local < 0) return null;
          if (!chunk.isKey) {
            const strike = clamp01((local + 1) / 4);
            return (
              <span
                key={idx}
                style={{
                  display: 'inline-block',
                  opacity: strike,
                  color: '#FFFFFF',
                  transform: `translate3d(0, ${((1 - strike) * 5 * k).toFixed(2)}px, 0)`,
                  textShadow: `0 ${3 * k}px 0 #111111, 0 ${10 * k}px ${20 * k}px rgba(0,0,0,0.8)`,
                }}
              >
                {chunk.text}
              </span>
            );
          }
          const stampPop = spring({ frame: local, fps, config: { damping: 10, stiffness: 250, mass: 0.65 } });
          const scale = 1.22 - 0.22 * stampPop;
          return (
            <span
              key={idx}
              style={{
                display: 'inline-block',
                padding: `${1 * k}px ${10 * k}px ${2 * k}px`,
                margin: `0 ${5 * k}px`,
                color: '#FFFFFF',
                backgroundColor: 'rgba(18,16,15,0.58)',
                border: `${Math.max(2, 2.5 * k)}px solid ${accent}`,
                borderRadius: 4 * k,
                transform: `rotate(${idx % 2 === 0 ? -1.4 : 1.2}deg) scale(${scale})`,
                opacity: clamp01(stampPop * 1.3),
                boxShadow: `${2.5 * k}px ${3.5 * k}px 0 ${accent}`,
              }}
            >
              {chunk.text}
            </span>
          );
        })}
      </div>
    );
  }

  const chunks = buildChunks(words, keywords);
  const isUnderline = captionStyle === 'editorial-underline';

  return (
    <div
      style={{
        position: 'absolute',
        left: 48,
        right: 48,
        bottom: resolvedBottom,
        zIndex: 120,
        pointerEvents: 'none',
        textAlign: 'center',
        fontFamily: FONT_DISPLAY,
        fontSize,
        fontWeight: 900,
        lineHeight: 1.3,
        letterSpacing: 1,
        color: '#FFFFFF',
        textShadow: `0 ${4 * k}px 0 #000000, 0 ${-2 * k}px 0 #000000, ${3 * k}px 0 0 #000000, ${-3 * k}px 0 0 #000000, 0 ${14 * k}px ${32 * k}px rgba(0,0,0,0.85)`,
      }}
    >
      {chunks.map((chunk, idx) => {
        const appear = clamp01((frame - chunk.startFrame + 2) / 6);
        if (!chunk.isKey) {
          return (
            <span key={idx} style={{ opacity: appear }}>
              {chunk.text}
            </span>
          );
        }
        const smear = clamp01((frame - chunk.startFrame) / 11);
        return (
          <span
            key={idx}
            style={{
              position: 'relative',
              display: 'inline-block',
              padding: `0 ${5 * k}px`,
              opacity: appear,
            }}
          >
            <span
              style={{
                position: 'absolute',
                left: 0,
                bottom: isUnderline ? 0 : 2 * k,
                width: `${smear * 100}%`,
                height: isUnderline ? Math.max(4, 6 * k) : 18 * k,
                backgroundColor: accent,
                borderRadius: isUnderline ? 2 * k : 6 * k,
                transform: isUnderline ? 'none' : 'skewX(-12deg)',
                opacity: 0.92,
                zIndex: 0,
              }}
            />
            <span style={{ position: 'relative', zIndex: 1 }}>{chunk.text}</span>
          </span>
        );
      })}
    </div>
  );
};
