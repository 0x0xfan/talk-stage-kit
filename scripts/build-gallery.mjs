#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const CARDS_MD_DIR = path.join(ROOT, 'references', 'cards');
const CARDS_TSX_DIR = path.join(ROOT, 'template', 'cards');
const DEMOS_DIR = path.join(ROOT, 'demos');
const GALLERY_DIR = path.join(ROOT, 'gallery');

const CATEGORY_ORDER = [
  '逻辑版式',
  '数据算账',
  '证据推拉',
  '空间光学',
  '标题标注',
  '警示互动',
  '纸媒桌面',
  '人物博弈',
  '机械原理',
  '地理版图',
  '电影叙事',
];

const STYLE_ORDER = [
  '科技界面',
  '数据图表',
  '实体纸媒',
  '人物群像',
  '工业原理',
  '电影叙事',
];

function inferStyle(slug, category, explicitStyle) {
  if (explicitStyle && STYLE_ORDER.includes(explicitStyle)) return explicitStyle;
  if (
    category === '纸媒桌面' ||
    /paper|polaroid|crumple|receipt|editorial|stamp|hand-drawn|vox-paper|redact/.test(slug)
  ) {
    return '实体纸媒';
  }
  if (
    category === '人物博弈' ||
    /chat-flow|danmu|comment-reply|poll-bar|triple-charge/.test(slug)
  ) {
    return '人物群像';
  }
  if (
    category === '机械原理' ||
    category === '地理版图' ||
    /exploded|orbit|bezier|flywheel|balance-scale|domino|dual-beam|xray|optical-loupe|iris-aperture/.test(slug)
  ) {
    return '工业原理';
  }
  if (category === '电影叙事' || category === '标题标注' || category === '空间光学') {
    return '电影叙事';
  }
  if (category === '数据算账') {
    return '数据图表';
  }
  return '科技界面';
}

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    throw new Error('Missing YAML frontmatter');
  }
  const yamlBlock = match[1];
  const body = match[2].trim();
  const meta = {};
  for (const line of yamlBlock.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;
    const key = trimmed.slice(0, colonIdx).trim();
    let val = trimmed.slice(colonIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    meta[key] = val;
  }
  return { meta, body };
}

function main() {
  if (!fs.existsSync(CARDS_MD_DIR)) {
    throw new Error(`Missing directory: ${CARDS_MD_DIR}`);
  }
  const mdFiles = fs
    .readdirSync(CARDS_MD_DIR)
    .filter((f) => f.endsWith('.md'))
    .sort();

  const items = [];
  for (const file of mdFiles) {
    const slug = file.replace(/\.md$/, '');
    const mdPath = path.join(CARDS_MD_DIR, file);
    const tsxPath = path.join(CARDS_TSX_DIR, `${slug}.tsx`);
    const rawMd = fs.readFileSync(mdPath, 'utf8');
    const { meta, body } = parseFrontmatter(rawMd);
    const tsxSource = fs.existsSync(tsxPath) ? fs.readFileSync(tsxPath, 'utf8') : '';
    const semantics = (meta['语义'] || '')
      .split(/[,，、]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const itemSlug = meta.name || slug;
    const itemCat = meta['类别'] || '逻辑版式';
    const demoFullPath = path.join(DEMOS_DIR, slug, 'index.html');
    const demoRaw = fs.existsSync(demoFullPath) ? fs.readFileSync(demoFullPath, 'utf8') : '';
    const volMatch = tsxSource.match(/\bsfxVolume:\s*([\d.]+)/);
    const sfxVolume = volMatch ? Number(volMatch[1]) : 0;
    const cuesMatch = demoRaw.match(/cues\s*:\s*\[([\s\S]*?)\]/);
    const sfxPresets = [];
    let sfxCueCount = 0;
    if (cuesMatch) {
      for (const m of cuesMatch[1].matchAll(/name\s*:\s*['"]([^'"]+)['"]/g)) {
        sfxCueCount++;
        if (!sfxPresets.includes(m[1])) sfxPresets.push(m[1]);
      }
    }
    items.push({
      slug: itemSlug,
      title: meta['标题'] || slug,
      priority: meta['优先级'] || 'P1',
      category: itemCat,
      style: inferStyle(itemSlug, itemCat, meta['画风']),
      semantics,
      input: meta['输入'] || '文',
      duration: meta['时长'] || '4.0s',
      energy: meta['能量'] || '中',
      sfx: meta['音效'] || (sfxCueCount === 0 ? '克制留白（无主动音效）' : ''),
      sfxVolume,
      sfxCueCount,
      sfxPresets,
      codePath: meta['代码'] || `template/cards/${slug}.tsx`,
      demoPath: meta['demo'] || `demos/${slug}/index.html`,
      summary: meta['一句话'] || '',
      markdown: body,
      tsxSource,
    });
  }

  items.sort((a, b) => {
    const ca = CATEGORY_ORDER.indexOf(a.category);
    const cb = CATEGORY_ORDER.indexOf(b.category);
    const catDiff = (ca === -1 ? 99 : ca) - (cb === -1 ? 99 : cb);
    if (catDiff !== 0) return catDiff;
    if (a.priority !== b.priority) return a.priority.localeCompare(b.priority);
    return a.slug.localeCompare(b.slug);
  });

  const payload = {
    generatedAt: 'static-build',
    total: items.length,
    categories: CATEGORY_ORDER,
    styles: STYLE_ORDER,
    cards: items,
  };

  fs.mkdirSync(GALLERY_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(GALLERY_DIR, 'catalog.json'),
    JSON.stringify(payload, null, 2),
    'utf8',
  );
  fs.writeFileSync(
    path.join(GALLERY_DIR, 'catalog.js'),
    `window.TALK_STAGE_CATALOG = ${JSON.stringify(payload)};\n`,
    'utf8',
  );

  console.log(`[build-gallery] Built catalog with ${items.length} cards -> gallery/catalog.{json,js}`);
}

main();
