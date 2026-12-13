/**
 * 确定性 SRT 字幕解析器与透明动效层调度协议（纯 TypeScript，零外部依赖）
 *
 * 为 Phase 2「SRT 读稿自动排卡 + 透明通道直出剪映（MOV/WebM）」提供统一的数据契约。
 */

export interface SrtCue {
  index: number;
  startMs: number;
  endMs: number;
  text: string;
}

export interface SubtitleWordToken {
  text: string;
  startFrame: number;
  endFrame: number;
  isKey?: boolean;
}

export interface OverlayCueItem {
  id: string;
  cardSlug: string;
  startMs: number;
  endMs: number;
  skinId?: string;
  subtitleStyleId?: string;
  carryId?: string;
  sfxVolume?: number;
  configOverrides?: Record<string, unknown>;
}

export interface OverlayPlan {
  version: '2.5.0';
  aspect: '16:9' | '9:16';
  fps: number;
  skinId: string;
  subtitleStyleId: string;
  alphaBackground: boolean;
  items: OverlayCueItem[];
}

function parseSrtTimestamp(raw: string): number {
  const m = raw.trim().match(/^(\d{2}):(\d{2}):(\d{2})[,.](\d{3})$/);
  if (!m) return 0;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  const ss = Number(m[3]);
  const ms = Number(m[4]);
  return ((hh * 3600 + mm * 60 + ss) * 1000) + ms;
}

export function parseSrt(raw: string): SrtCue[] {
  const normalized = String(raw || '').replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];
  const blocks = normalized.split(/\n{2,}/);
  const cues: SrtCue[] = [];
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) continue;
    const timeLineIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeLineIdx === -1) continue;
    const parts = lines[timeLineIdx].split('-->');
    if (parts.length !== 2) continue;
    const startMs = parseSrtTimestamp(parts[0]);
    const endMs = parseSrtTimestamp(parts[1]);
    const idxVal = timeLineIdx > 0 ? Number(lines[0]) : cues.length + 1;
    const text = lines.slice(timeLineIdx + 1).join('\n').trim();
    if (!text) continue;
    cues.push({
      index: Number.isFinite(idxVal) && idxVal > 0 ? idxVal : cues.length + 1,
      startMs,
      endMs: Math.max(startMs + 200, endMs),
      text,
    });
  }
  return cues;
}

/**
 * 按字符/空格确定性均匀切分一句 SRT 为词级时间帧列表，供所有 12 套动态字幕组件直接消费
 */
export function expandCueToWordTokens(
  cue: SrtCue,
  fps = 30,
  keywords: string[] = [],
): SubtitleWordToken[] {
  const startF = Math.round((cue.startMs / 1000) * fps);
  const endF = Math.max(startF + 6, Math.round((cue.endMs / 1000) * fps));
  const clean = cue.text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];

  // 若包含空格分词则按词切，否则按 2~3 字汉语意群切分
  const chunks: string[] = clean.includes(' ')
    ? clean.split(' ').filter(Boolean)
    : (clean.match(/.{1,2}/g) || [clean]);

  const totalFrames = Math.max(chunks.length * 2, endF - startF);
  const step = totalFrames / chunks.length;

  return chunks.map((text, idx) => {
    const wStart = Math.round(startF + idx * step);
    const wEnd = idx === chunks.length - 1 ? endF : Math.round(startF + (idx + 1) * step);
    const isKey = keywords.some((kw) => kw && text.includes(kw));
    return {
      text,
      startFrame: wStart,
      endFrame: Math.max(wStart + 2, wEnd),
      isKey,
    };
  });
}
