/**
 * Deterministic SRT parser & Mode A Semantic Auto-Scheduler (ESM, zero deps)
 */

export const SAMPLE_SRT = `1
00:00:00,000 --> 00:00:02,200
很多人做知识付费或 SaaS 门店

2
00:00:02,200 --> 00:00:04,300
前端靠低价引流看似成交热闹

3
00:00:04,300 --> 00:00:06,600
可账本翻开一看净利只剩百分之八

4
00:00:06,600 --> 00:00:09,000
真正隐性成本藏在售后退单和人工里

5
00:00:09,000 --> 00:00:11,600
对比两套流程其实只需要加一条自动化规则

6
00:00:11,600 --> 00:00:14,400
第一步先把核心页面截图放大圈出关键指标

7
00:00:14,400 --> 00:00:18,000
最后一步用复利飞轮把复购锁死在闭环里
`;

const SIGNATURE_CAPS = new Set([
  'funnel-tiers',
  'balance-scale-lever',
  'crosshair-quadrant',
  'checklist-stamps',
]);

function parseSrtTs(raw) {
  const m = String(raw || '')
    .trim()
    .match(/^(\d{2}):(\d{2}):(\d{2})[,.](\d{3})$/);
  if (!m) return 0;
  return ((Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])) * 1000) + Number(m[4]);
}

export function parseSrt(rawText) {
  const normalized = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];
  const blocks = normalized.split(/\n{2,}/);
  const cues = [];
  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) continue;
    const tIdx = lines.findIndex((l) => l.includes('-->'));
    if (tIdx === -1) continue;
    const parts = lines[tIdx].split('-->');
    if (parts.length !== 2) continue;
    const startMs = parseSrtTs(parts[0]);
    const endMs = Math.max(startMs + 250, parseSrtTs(parts[1]));
    const idxNum = tIdx > 0 ? Number(lines[0]) : cues.length + 1;
    const text = lines.slice(tIdx + 1).join(' ').trim();
    if (!text) continue;
    cues.push({
      index: Number.isFinite(idxNum) && idxNum > 0 ? idxNum : cues.length + 1,
      startMs,
      endMs,
      text,
    });
  }
  return cues;
}

export function expandWords(cue, fps = 30, keywords = []) {
  const startF = Math.round((cue.startMs / 1000) * fps);
  const endF = Math.max(startF + 6, Math.round((cue.endMs / 1000) * fps));
  const clean = String(cue.text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const chunks = clean.includes(' ')
    ? clean.split(' ').filter(Boolean)
    : clean.match(/.{1,3}/g) || [clean];
  const span = Math.max(chunks.length * 2, endF - startF);
  const step = span / chunks.length;
  return chunks.map((text, idx) => {
    const wStart = Math.round(startF + idx * step);
    const wEnd = idx === chunks.length - 1 ? endF : Math.round(startF + (idx + 1) * step);
    const isKey = (keywords || []).some((kw) => kw && text.includes(kw));
    return {
      text,
      startFrame: wStart,
      endFrame: Math.max(wStart + 2, wEnd),
      isKey,
    };
  });
}

function groupCuesIntoBeats(cues) {
  if (!cues.length) return [];
  const beats = [];
  let cur = {
    startMs: cues[0].startMs,
    endMs: cues[0].endMs,
    texts: [cues[0].text],
  };

  for (let i = 1; i < cues.length; i++) {
    const c = cues[i];
    const proposedDur = c.endMs - cur.startMs;
    const curDur = cur.endMs - cur.startMs;
    const gap = c.startMs - cur.endMs;
    if (curDur < 3000 && proposedDur <= 5600 && gap <= 800) {
      cur.endMs = c.endMs;
      cur.texts.push(c.text);
    } else {
      beats.push({
        startMs: cur.startMs,
        endMs: cur.endMs,
        text: cur.texts.join('，'),
      });
      cur = { startMs: c.startMs, endMs: c.endMs, texts: [c.text] };
    }
  }
  beats.push({
    startMs: cur.startMs,
    endMs: cur.endMs,
    text: cur.texts.join('，'),
  });
  return beats;
}

const HEURISTIC_RULES = [
  { re: /百分比|净利|毛利|利润|成本|营收|客单|钱|算账|\d+[%x倍元块万]/, cats: ['数据算账'], boost: 9 },
  { re: /对比|两套|区别|vs|普通人|高手|优劣|步骤|第[一二三四]步|漏斗|闭环|飞轮|矩阵/, cats: ['逻辑版式', '机械原理'], boost: 8 },
  { re: /截图|页面|后台|搜索|数据表|终端|命令|订单|聊天|细节|放大|圈出/, cats: ['证据推拉'], boost: 9 },
  { re: /警告|踩坑|风险|痛点|千万别|拦截|弹窗|投票|评论/, cats: ['警示互动', '人物博弈'], boost: 8 },
  { re: /隐性|冰山|揭秘|档案|报纸|白板|机制|齿轮|全国|城市|倒带|反转/, cats: ['纸媒桌面', '机械原理', '地理版图', '电影叙事', '空间光学'], boost: 7 },
];

function extractBeatKeywords(text) {
  const hits = [];
  const numMatches = text.match(/[¥￥]?\d+(?:\.\d+)?[%x倍元万]?|百分之[一二三四五六七八九十百]+/g);
  if (numMatches) {
    for (const m of numMatches.slice(0, 1)) hits.push(m);
  }
  const keyTerms = ['净利', '隐性成本', '自动化', '飞轮', '闭环', '复购', '低价', '关键指标', '截图', '毛利', '漏斗'];
  for (const kw of keyTerms) {
    if (text.includes(kw) && hits.length < 2 && !hits.includes(kw)) hits.push(kw);
  }
  if (!hits.length) {
    const clean = text.replace(/[，。！？、\s]/g, '');
    if (clean.length >= 2) hits.push(clean.slice(0, Math.min(4, clean.length)));
  }
  return hits;
}

function scoreCardForBeat(card, text, prefs) {
  let score = card.priority === 'P0' ? 4 : 1;
  const hay = [card.title, card.summary, ...(card.semantics || [])].join(' ');
  for (const sem of card.semantics || []) {
    if (sem && text.includes(sem)) score += 6;
  }
  for (let i = 0; i < text.length - 1; i++) {
    const bg = text.slice(i, i + 2);
    if (hay.includes(bg)) score += 1.5;
  }
  for (const rule of HEURISTIC_RULES) {
    if (rule.re.test(text) && rule.cats.includes(card.category)) {
      score += rule.boost;
    }
  }
  if ((prefs.favoriteCards || []).includes(card.slug)) score += 5;
  return score;
}

export function autoScheduleFromSrt({
  srtText,
  catalog,
  aspect = '16:9',
  skinId = 'S01',
  subtitleStyleId = 'SUB03',
  preferences = {},
}) {
  const cues = parseSrt(srtText);
  const beats = groupCuesIntoBeats(cues);
  const cards = catalog?.cards || [];
  const carries = catalog?.carries || [];
  const blocked = new Set(preferences.blockedCards || []);
  const sigUsed = new Set();
  const usedCounts = new Map();

  let prevSlug = '';
  let prevCat = '';
  const recentStyles = [];
  const defaultVol = typeof preferences.defaultSfxVolume === 'number' ? preferences.defaultSfxVolume : 0.56;
  const defaultMuted = Boolean(preferences.defaultMuted);

  const items = beats.map((beat, idx) => {
    const ranked = cards
      .filter((c) => !blocked.has(c.slug))
      .map((c) => {
        let s = scoreCardForBeat(c, beat.text, preferences);
        if (c.slug === prevSlug) s -= 100;
        if (c.category === prevCat) s -= 18;
        if (recentStyles.slice(-2).every((st) => st === c.style) && recentStyles.length >= 2) {
          s -= 14;
        }
        if (SIGNATURE_CAPS.has(c.slug) && sigUsed.has(c.slug)) {
          s -= 60;
        }
        const already = usedCounts.get(c.slug) || 0;
        s -= already * 25;
        return { card: c, score: s };
      })
      .sort((a, b) => b.score - a.score || a.card.slug.localeCompare(b.card.slug));

    const chosen = (ranked[0] && ranked[0].card) || cards[idx % Math.max(1, cards.length)];
    prevSlug = chosen.slug;
    prevCat = chosen.category;
    recentStyles.push(chosen.style);
    if (SIGNATURE_CAPS.has(chosen.slug)) sigUsed.add(chosen.slug);
    usedCounts.set(chosen.slug, (usedCounts.get(chosen.slug) || 0) + 1);

    const isPortrait = aspect === '9:16';
    const keywords = extractBeatKeywords(beat.text);
    const autoCarry = idx > 0 && idx % 3 === 0 && carries.length ? carries[idx % carries.length].id : '';

    return {
      id: `beat-${String(idx + 1).padStart(2, '0')}`,
      cardSlug: chosen.slug,
      cardTitle: chosen.title,
      category: chosen.category,
      style: chosen.style,
      beatText: beat.text,
      startMs: beat.startMs,
      endMs: beat.endMs,
      overlayMode: 'overlay-card',
      x: 50,
      y: isPortrait ? 34 : 44,
      scale: isPortrait ? 0.88 : 0.72,
      opacity: 1,
      radius: 18,
      skinId: '',
      carryId: autoCarry,
      sfxVolume: chosen.sfxCueCount ? (chosen.sfxVolume || defaultVol) : 0,
      muted: defaultMuted,
      keywords,
      badgeLabel: '',
    };
  });

  return {
    version: '2.5.0',
    title: 'SRT 透明动效叠加工程',
    aspect: aspect === '9:16' ? '9:16' : '16:9',
    fps: 30,
    skinId: skinId || 'S01',
    subtitleStyleId: subtitleStyleId || 'SUB03',
    alphaBackground: true,
    cues,
    items,
  };
}
