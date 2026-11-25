/**
 * 词级时间轴与「开口即亮」锚点解析器（纯 TypeScript，零外部依赖）
 *
 * 规范要点：
 * 1. anchor.word 必须取该分句前半句（前 4 字）内的核心实词，避免绑在句尾总结词导致卡片前半段发灰。
 * 2. 默认 leadFrames = -6（开口前 0.2 秒预滑入），让视觉节奏与听觉自然咬合。
 */

export type WordTiming = {
  text: string;
  startFrame: number;
  endFrame: number;
};

export type CaptionSegment = {
  id: number;
  sentence: number;
  clause: number;
  text: string;
  startMs: number;
  endMs: number;
  startFrame: number;
  endFrame: number;
  words: WordTiming[];
};

export type WordAnchor = {
  /** 可选分句序号（对应 CaptionSegment.sentence）；省略则在当前幕时间窗内检索 */
  sentence?: number;
  /** 口播正文关键词（建议取前半句前 4 字内实词） */
  word: string;
  /** 提前/延后帧数偏移（默认 -6 帧） */
  leadFrames?: number;
};

const PUNCT_SPACE_RE =
  /[\s，。！？、；：“”‘’（）【】《》—…·,;:!?'"()\[\]{}]/g;

function normalizeText(raw: string): string {
  return String(raw ?? '').replace(PUNCT_SPACE_RE, '').toLowerCase();
}

export const CAPTION_TAIL_FRAMES = 4;

export function msToFrame(ms: number, fps: number): number {
  if (!Number.isFinite(ms) || !Number.isFinite(fps) || fps <= 0) return 0;
  return Math.round((ms / 1000) * fps);
}

export function findActiveCaption(
  captions: CaptionSegment[],
  frame: number,
  tail: number = CAPTION_TAIL_FRAMES,
): CaptionSegment | null {
  let hit: CaptionSegment | null = null;
  for (const seg of captions) {
    if (frame >= seg.startFrame && frame <= seg.endFrame + tail) {
      if (hit === null || seg.startFrame >= hit.startFrame) hit = seg;
    }
  }
  return hit;
}

/**
 * 将词级锚点解析为当前分幕内的局部帧号（确定性算法，永远返回有效区间内帧号）
 */
export function resolveAnchorLocalFrame(
  anchor: WordAnchor | undefined,
  captions: CaptionSegment[] | undefined,
  actFrom = 0,
  actDuration = 180,
  fallbackLocal = 0,
): number {
  const safeDuration = Math.max(0, Math.round(actDuration));
  const maxLocal = Math.max(0, safeDuration - 12);
  const clampLocal = (v: number): number => {
    const safe = Number.isFinite(v) ? Math.round(v) : 0;
    return Math.max(0, Math.min(maxLocal, safe));
  };

  if (
    !anchor ||
    typeof anchor.word !== 'string' ||
    !anchor.word.trim() ||
    !captions ||
    captions.length === 0
  ) {
    return clampLocal(fallbackLocal);
  }

  const queryRaw = anchor.word.trim();
  const winStart = actFrom - 15;
  const winEnd = actFrom + safeDuration;

  const candidates = (
    typeof anchor.sentence === 'number' && Number.isFinite(anchor.sentence)
      ? captions.filter((seg) => seg.sentence === anchor.sentence)
      : captions.filter(
          (seg) => seg.endFrame >= winStart && seg.startFrame <= winEnd,
        )
  )
    .slice()
    .sort((a, b) => a.startFrame - b.startFrame || a.id - b.id);

  if (candidates.length === 0) {
    return clampLocal(fallbackLocal);
  }

  let rawFull = '';
  const rawCharFrames: number[] = [];
  for (const seg of candidates) {
    const words: WordTiming[] =
      seg.words && seg.words.length > 0
        ? seg.words
        : [{ text: seg.text, startFrame: seg.startFrame, endFrame: seg.endFrame }];
    for (const word of words) {
      const text = String(word.text ?? '');
      if (!text) continue;
      const startF = Number.isFinite(word.startFrame)
        ? word.startFrame
        : seg.startFrame;
      for (let i = 0; i < text.length; i += 1) {
        rawFull += text[i];
        rawCharFrames.push(startF);
      }
    }
  }

  if (rawFull.length === 0) {
    return clampLocal(fallbackLocal);
  }

  let matchedWordStartFrame: number | null = null;
  const exactAt = rawFull.indexOf(queryRaw);
  if (exactAt >= 0) {
    matchedWordStartFrame = rawCharFrames[exactAt];
  } else {
    const queryNorm = normalizeText(queryRaw);
    if (queryNorm.length > 0) {
      let normFull = '';
      const normCharFrames: number[] = [];
      for (let i = 0; i < rawFull.length; i += 1) {
        const chNorm = normalizeText(rawFull[i]);
        if (!chNorm) continue;
        for (let k = 0; k < chNorm.length; k += 1) {
          normFull += chNorm[k];
          normCharFrames.push(rawCharFrames[i]);
        }
      }
      const normAt = normFull.indexOf(queryNorm);
      if (normAt >= 0) {
        matchedWordStartFrame = normCharFrames[normAt];
      }
    }
  }

  if (matchedWordStartFrame === null || !Number.isFinite(matchedWordStartFrame)) {
    return clampLocal(fallbackLocal);
  }

  const leadFrames =
    typeof anchor.leadFrames === 'number' && Number.isFinite(anchor.leadFrames)
      ? anchor.leadFrames
      : -6;
  return clampLocal(matchedWordStartFrame + leadFrames - actFrom);
}
