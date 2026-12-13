#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const EXPECTED_SLUGS = [
  'funnel-tiers',
  'vs-split-verdict',
  'checklist-stamps',
  'left-verdict-rows',
  'horizontal-flow-chain',
  'crosshair-quadrant',
  'hazard-redline-board',
  'minimal-equation',
  'tactile-calculator',
  'balance-scale-lever',
  'full-bleed-number',
  'counter-compare-bars',
  'triple-charge-overlay',
  'visual-collage-beat',
  'spotlight-zoom-split',
  'vox-paper-clash',
  'dual-phone-clash',
  'phone-scroll-callout',
  'optical-loupe-inspect',
  'dropdown-formula-split',
  'chapter-slate-minimal',
  'perspective-plane-3d',
  'parallax-layer-stack',
  'split-blade-wipe',
  'whip-pan-transition',
  'mask-reveal-headline',
  'hand-drawn-markers',
  'kinetic-caption-styles',
  // 新增 22 张（28 -> 50）
  'echo-blur-bed',
  'gallery-wall-dolly',
  'card-fan-spread',
  'rack-focus-pair',
  'split-compare-slider',
  'xray-scan-reveal',
  'paper-tear-split',
  'polaroid-toss-desk',
  'search-dropdown-demo',
  'carousel-3d-ring',
  'cube-flip-90',
  'mosaic-grid-reframe',
  'fly-through-words',
  'slot-machine-price',
  'gauge-meter-surge',
  'rolodex-flip-cards',
  'diagonal-split-vs',
  'redact-reveal-bars',
  'spotlight-tv-off',
  'split-flap-board',
  'chat-flow-dialogue',
  'crumple-toss-away',
  // 新增第二批 10 张（50 -> 60）
  'screen-zoom-cursor',
  'text-rewrite-diff',
  'phone-stack-showcase',
  'title-demote-stage',
  'agent-workflow-steps',
  'bezier-converge',
  'bar-chart-race',
  'chip-select-price',
  'heatmap-calendar',
  'clock-peak-wheel',
  // 新增第三批 40 张（60 -> 100）
  'bento-grid-build',
  'venn-merge-insight',
  'branch-decision-tree',
  'roadmap-timeline-rail',
  'domino-chain-reaction',
  'accordion-focus-stack',
  'waterfall-profit-bridge',
  'sankey-flow-split',
  'radar-six-dimension',
  'dumbbell-before-after',
  'slope-trend-shock',
  'donut-share-breakdown',
  'treemap-budget-blocks',
  'tally-marks-volume',
  'unit-grid-proportion',
  'browser-tab-switch',
  'receipt-invoice-print',
  'table-filter-narrow',
  'terminal-command-trace',
  'wireframe-to-live-ui',
  'pip-corner-commentary',
  'exploded-layer-stack',
  'drone-dive-target',
  'orbit-ring-ecosystem',
  'iris-aperture-focus',
  'fluted-glass-reveal',
  'quad-montage-grid',
  'word-slot-cycle',
  'slab-impact-stack',
  'bracket-reticle-callout',
  'typewriter-error-fix',
  'text-as-window-mask',
  'neon-marquee-ribbon',
  'countdown-arc-burst',
  'notification-toast-stack',
  'danmu-consensus-stream',
  'live-status-pulse',
  'coupon-checkout-stamp',
  'voice-waveform-callout',
  'lower-third-id-bar',
  // 新增第四批 50 张（100 -> 150）
  'feature-matrix-pk',
  'leaderboard-podium-pk',
  'flywheel-closed-loop',
  'iceberg-hidden-cost',
  'pricing-tier-anchor',
  'kanban-stage-flow',
  'apple-bento-spotlight',
  'swimlane-role-handoff',
  'gantt-parallel-tracks',
  'cashflow-ledger-loop',
  'cohort-retention-matrix',
  'bullet-target-gauge',
  'scatter-quadrant-bubbles',
  'compound-snowball-curve',
  'sparkline-kpi-strip',
  'stacked-bar-cost-split',
  'conversion-dropoff-bars',
  'break-even-cross-chart',
  'multi-window-cascade',
  'browser-search-zoom',
  'order-bubble-stream',
  'code-diff-inspector',
  'context-menu-action',
  'cli-pipeline-stream',
  'file-tree-reveal',
  'macos-dock-magnify',
  'logistics-tracking-timeline',
  'tilt-3d-hero-card',
  'perspective-stack-deck',
  'origami-fold-reveal',
  'louver-blinds-wipe',
  'dual-beam-bridge',
  'depth-blur-rack-shelf',
  'holo-prism-badge',
  'curtain-split-stage',
  'strikethrough-price-drop',
  'kinetic-word-bounce',
  'editorial-pull-quote',
  'glossy-tag-cloud',
  'chapter-index-toc',
  'vertical-ticker-facts',
  'stamp-verdict-seal',
  'poll-bar-vote',
  'comment-reply-pin',
  'warning-modal-confirm',
  'payment-success-ripple',
  'battery-drain-meter',
  'signal-strength-bars',
  'bookmark-folder-save',
  'countdown-deadline-banner',
  // 新增第五批 50 张（150 -> 200，五大破圈无人出镜赛道）
  // 纸媒桌面 (10)
  'corkboard-red-string',
  'manila-dossier-pull',
  'newspaper-frontpage-zoom',
  'whiteboard-sketch-flow',
  'desk-calendar-flip',
  'sticky-note-cluster',
  'blueprint-index-cards',
  'cash-stack-comparison',
  'book-page-turn-reveal',
  'vinyl-cassette-rewind',
  // 人物博弈 (10)
  'isotype-crowd-ratio',
  'persona-profile-card',
  'stakeholder-web-graph',
  'social-pyramid-climb',
  'debate-duel-avatars',
  'team-org-handoff',
  'crowd-funnel-filter',
  'trust-bridge-handshake',
  'viral-word-of-mouth',
  'audience-attention-drop',
  // 机械原理 (10)
  'conveyor-factory-line',
  'interlocking-gears-drive',
  'blueprint-cross-section',
  'pipe-valve-routing',
  'blackbox-neural-pulse',
  'hydraulic-press-compress',
  'pendulum-momentum-cradle',
  'circuit-breaker-fuse',
  'ratchet-lock-growth',
  'prism-light-refraction',
  // 地理版图 (10)
  'geo-flight-arcs',
  'radar-territory-expand',
  'map-pin-cluster-drop',
  'route-detour-vs-direct',
  'regional-heat-spread',
  'timezone-global-relay',
  'border-arbitrage-bridge',
  'elevation-contour-peak',
  'hub-spoke-logistics',
  'city-tier-migration',
  // 电影叙事 (10)
  'film-rewind-hook',
  'year-odometer-jump',
  'freeze-frame-redpen',
  'documentary-act-title',
  'spotlight-stage-reveal',
  'cliffhanger-blur-unlock',
  'heartbeat-tension-flatline',
  'split-screen-parallel-day',
  'flashback-vignette-quote',
  'plot-twist-shatter-flip',
];

const VALID_CATEGORIES = new Set([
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
]);

const REQUIRED_FRONTMATTER = [
  'name',
  '标题',
  '优先级',
  '类别',
  '语义',
  '输入',
  '时长',
  '能量',
  '代码',
  'demo',
  '一句话',
];

const FORBIDDEN_TERMS = [
  '闲鱼',
  '咸鱼',
  '108计',
  '阿奇索',
  '闲管家',
  '瑞幸代下单',
  '鱼小铺',
  '拼豆',
  '小红书引流',
  '卡券甄选',
  '卡卡西',
];

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;
  const map = {};
  for (const line of match[1].split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const idx = t.indexOf(':');
    if (idx === -1) continue;
    const k = t.slice(0, idx).trim();
    let v = t.slice(idx + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    map[k] = v;
  }
  return map;
}

function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (/\.(md|ts|tsx|html|js|mjs|css|json|svg)$/i.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

const errors = [];

// 1. 100 卡三件套完整性与合约检查
for (const slug of EXPECTED_SLUGS) {
  const mdPath = path.join(ROOT, 'references', 'cards', `${slug}.md`);
  const tsxPath = path.join(ROOT, 'template', 'cards', `${slug}.tsx`);
  const htmlPath = path.join(ROOT, 'demos', slug, 'index.html');

  if (!fs.existsSync(mdPath)) {
    errors.push(`[MISSING] references/cards/${slug}.md`);
  } else {
    const mdRaw = fs.readFileSync(mdPath, 'utf8');
    const fm = parseFrontmatter(mdRaw);
    if (!fm) {
      errors.push(`[FRONTMATTER] ${slug}.md 缺少 YAML Frontmatter`);
    } else {
      for (const k of REQUIRED_FRONTMATTER) {
        if (!fm[k]) errors.push(`[FRONTMATTER] ${slug}.md 缺少字段: ${k}`);
      }
      if (fm.name && fm.name !== slug) {
        errors.push(`[FRONTMATTER] ${slug}.md name=${fm.name} 与文件名不一致`);
      }
      if (fm['类别'] && !VALID_CATEGORIES.has(fm['类别'])) {
        errors.push(`[FRONTMATTER] ${slug}.md 类别="${fm['类别']}" 不在枚举内`);
      }
      if (!fm['音效']) {
        errors.push(`[FRONTMATTER] ${slug}.md 缺少字段: 音效`);
      }
    }
    if (!mdRaw.includes('## 音效设计与混音建议')) {
      errors.push(`[MD-SFX] references/cards/${slug}.md 缺少 "## 音效设计与混音建议" 章节`);
    }
  }

  if (!fs.existsSync(tsxPath)) {
    errors.push(`[MISSING] template/cards/${slug}.tsx`);
  } else {
    const tsxRaw = fs.readFileSync(tsxPath, 'utf8');
    const imports = [...tsxRaw.matchAll(/import\s+[\s\S]*?from\s+['"]([^'"]+)['"]/g)].map(
      (m) => m[1],
    );
    for (const imp of imports) {
      if (imp !== 'react' && imp !== 'remotion') {
        errors.push(`[TSX-IMPORT] ${slug}.tsx 禁止外部依赖 import "${imp}"`);
      }
    }
    if (!/export\s+const\s+meta\s*=/.test(tsxRaw)) {
      errors.push(`[TSX-CONTRACT] ${slug}.tsx 缺少 export const meta`);
    }
    if (!/export\s+default\s+function\s+/.test(tsxRaw)) {
      errors.push(`[TSX-CONTRACT] ${slug}.tsx 缺少 export default function`);
    }
    if (!/\bsfxVolume\s*:/.test(tsxRaw)) {
      errors.push(`[TSX-SFX] ${slug}.tsx CONFIG 缺少 sfxVolume`);
    }
    const volMatch = tsxRaw.match(/\bsfxVolume:\s*([\d.]+)/);
    const isSilentCard = volMatch && Number(volMatch[1]) === 0;
    if (!isSilentCard) {
      if (!tsxRaw.includes('StageSfxLayer') || !tsxRaw.includes('<Audio')) {
        errors.push(`[TSX-SFX] ${slug}.tsx 缺少 StageSfxLayer / <Audio> 音效挂载`);
      }
    }
    if (/Math\.random\s*\(|Date\.now\s*\(|new\s+Date\s*\(/.test(tsxRaw)) {
      errors.push(`[TSX-DETERMINISM] ${slug}.tsx 严禁使用 Math.random / Date.now / new Date`);
    }
    if (/https?:\/\//i.test(tsxRaw)) {
      errors.push(`[TSX-OFFLINE] ${slug}.tsx 禁止出现外网 URL`);
    }
  }

  if (!fs.existsSync(htmlPath)) {
    errors.push(`[MISSING] demos/${slug}/index.html`);
  } else {
    const htmlRaw = fs.readFileSync(htmlPath, 'utf8');
    if (/https?:\/\//i.test(htmlRaw)) {
      errors.push(`[DEMO-OFFLINE] demos/${slug}/index.html 禁止外网 CDN/URL`);
    }
    if (!htmlRaw.includes('../_lib/demo-shell.js')) {
      errors.push(`[DEMO-CONTRACT] demos/${slug}/index.html 缺少 ../_lib/demo-shell.js`);
    }
    if (!htmlRaw.includes('DemoShell.register')) {
      errors.push(`[DEMO-CONTRACT] demos/${slug}/index.html 缺少 DemoShell.register`);
    }
    const cuesBlock = htmlRaw.match(/cues\s*:\s*\[([\s\S]*?)\]/);
    if (!cuesBlock) {
      errors.push(`[DEMO-SFX] demos/${slug}/index.html 缺少标准 cues: [...] 数组`);
    } else if (/\bat\s*:|\bsfx\s*:/.test(cuesBlock[1])) {
      errors.push(`[DEMO-SFX] demos/${slug}/index.html 存在无效旧格式 cues 字段 (at/sfx)，必须使用 t/name`);
    }
  }
}

// 1b. 离线 WAV 音效库完整性校验
const sfxManifestPath = path.join(ROOT, 'assets', 'sfx', 'manifest.json');
const sfxBankPath = path.join(ROOT, 'assets', 'sfx', 'bank.json');
if (!fs.existsSync(sfxManifestPath)) {
  errors.push('[SFX-LIB] 缺少 assets/sfx/manifest.json，请运行 node scripts/build-sfx.mjs');
} else {
  const sfxManifest = JSON.parse(fs.readFileSync(sfxManifestPath, 'utf8'));
  for (const item of sfxManifest.items || []) {
    const wavPath = path.join(ROOT, item.file);
    if (!fs.existsSync(wavPath)) {
      errors.push(`[SFX-LIB] 缺少音效资源 ${item.file}`);
    }
  }
}
if (!fs.existsSync(sfxBankPath)) {
  errors.push('[SFX-LIB] 缺少 assets/sfx/bank.json，请运行 node scripts/build-sfx.mjs');
}

// 2. 全仓脱敏扫描（跳过 scripts/verify-repo.mjs 自身词表）
const allFiles = walkFiles(ROOT);
for (const fp of allFiles) {
  const rel = path.relative(ROOT, fp).replace(/\\/g, '/');
  if (rel === 'scripts/verify-repo.mjs') continue;
  const txt = fs.readFileSync(fp, 'utf8');
  for (const term of FORBIDDEN_TERMS) {
    if (txt.includes(term)) {
      errors.push(`[SANITIZE] ${rel} 包含内部敏感词 "${term}"`);
    }
  }
}

// 3. v2.5 新增全维资产契约校验（皮肤 / 衔接 / 动态字幕 / 词表 / 自检 / 生态 / SRT 协议）
const VALID_CARD_SLUGS = new Set(EXPECTED_SLUGS);
const VALID_CARRY_GROUPS = new Set(['元素承接', '数据升维', '实体揭晓', '空间光学']);
const EXTRA_TSX_FILES = [
  'template/motion-systems/srt-parser.ts',
  'template/motion-systems/stage-transitions.tsx',
];

// 3a. skins.json
const skinsPath = path.join(ROOT, 'references', 'skins.json');
let skinItems = [];
if (!fs.existsSync(skinsPath)) {
  errors.push('[SKIN] 缺少 references/skins.json');
} else {
  const sd = JSON.parse(fs.readFileSync(skinsPath, 'utf8'));
  skinItems = sd.skins || [];
  if (skinItems.length !== 12) errors.push(`[SKIN] references/skins.json 应为 12 套皮肤，实际=${skinItems.length}`);
  for (const s of skinItems) {
    for (const cs of s.recommendedCards || []) {
      if (!VALID_CARD_SLUGS.has(cs)) errors.push(`[SKIN] ${s.id} recommendedCards 引用无效 slug="${cs}"`);
    }
  }
}

// 3b. carries.json + 24 套 TSX + 24 套 HTML
const validSfxNames = new Set(
  fs.existsSync(sfxManifestPath)
    ? (JSON.parse(fs.readFileSync(sfxManifestPath, 'utf8')).items || []).map((i) => i.name)
    : [],
);
const carriesPath = path.join(ROOT, 'references', 'carries.json');
let carryItems = [];
if (!fs.existsSync(carriesPath)) {
  errors.push('[CARRY] 缺少 references/carries.json');
} else {
  const cd = JSON.parse(fs.readFileSync(carriesPath, 'utf8'));
  carryItems = cd.carries || [];
  if (carryItems.length !== 24) errors.push(`[CARRY] references/carries.json 应为 24 套衔接，实际=${carryItems.length}`);
  for (const c of carryItems) {
    if (!VALID_CARRY_GROUPS.has(c.group)) {
      errors.push(`[CARRY] ${c.id} (${c.slug}) 缺少合法 group（实际="${c.group || ''}"）`);
    }
    for (const cs of c.relatedCards || []) {
      if (!VALID_CARD_SLUGS.has(cs)) errors.push(`[CARRY] ${c.id} relatedCards 引用无效 slug="${cs}"`);
    }
    for (const sfxName of c.sfx || []) {
      if (validSfxNames.size > 0 && !validSfxNames.has(sfxName)) {
        errors.push(`[CARRY] ${c.id} sfx 引用未知音效="${sfxName}"`);
      }
    }
    const tsxP = path.join(ROOT, c.codePath);
    const htmlP = path.join(ROOT, c.demoPath);
    if (!fs.existsSync(tsxP)) errors.push(`[MISSING] ${c.codePath}`);
    else {
      const raw = fs.readFileSync(tsxP, 'utf8');
      if (/https?:\/\//i.test(raw)) errors.push(`[CARRY-OFFLINE] ${c.codePath} 禁止外网 URL`);
      if (/Math\.random\s*\(|Date\.now\s*\(|new\s+Date\s*\(/.test(raw)) errors.push(`[CARRY-DET] ${c.codePath} 禁止随机或非确定时间`);
      if (!/export\s+default\s+function\s+/.test(raw)) errors.push(`[CARRY-CONTRACT] ${c.codePath} 缺少 export default function`);
    }
    if (!fs.existsSync(htmlP)) errors.push(`[MISSING] ${c.demoPath}`);
    else {
      const htmlRaw = fs.readFileSync(htmlP, 'utf8');
      if (/https?:\/\//i.test(htmlRaw)) errors.push(`[CARRY-DEMO-OFFLINE] ${c.demoPath} 禁止外网 URL`);
      if (!htmlRaw.includes('../../_lib/demo-shell.js')) errors.push(`[CARRY-DEMO-CONTRACT] ${c.demoPath} 缺少 ../../_lib/demo-shell.js`);
      if (!htmlRaw.includes('DemoShell.register')) errors.push(`[CARRY-DEMO-CONTRACT] ${c.demoPath} 缺少 DemoShell.register`);
    }
  }
}

// 3c. subtitles.json + 12 套 TSX + 12 套 HTML
const subsPath = path.join(ROOT, 'references', 'subtitles.json');
let subItems = [];
if (!fs.existsSync(subsPath)) {
  errors.push('[SUB] 缺少 references/subtitles.json');
} else {
  const subd = JSON.parse(fs.readFileSync(subsPath, 'utf8'));
  subItems = subd.subtitles || [];
  if (subItems.length !== 12) errors.push(`[SUB] references/subtitles.json 应为 12 套字幕，实际=${subItems.length}`);
  for (const s of subItems) {
    const tsxP = path.join(ROOT, s.codePath);
    const htmlP = path.join(ROOT, s.demoPath);
    if (!fs.existsSync(tsxP)) errors.push(`[MISSING] ${s.codePath}`);
    else {
      const raw = fs.readFileSync(tsxP, 'utf8');
      if (/https?:\/\//i.test(raw)) errors.push(`[SUB-OFFLINE] ${s.codePath} 禁止外网 URL`);
      if (/Math\.random\s*\(|Date\.now\s*\(|new\s+Date\s*\(/.test(raw)) errors.push(`[SUB-DET] ${s.codePath} 禁止随机或非确定时间`);
      if (!/export\s+default\s+function\s+/.test(raw)) errors.push(`[SUB-CONTRACT] ${s.codePath} 缺少 export default function`);
    }
    if (!fs.existsSync(htmlP)) errors.push(`[MISSING] ${s.demoPath}`);
    else {
      const htmlRaw = fs.readFileSync(htmlP, 'utf8');
      if (/https?:\/\//i.test(htmlRaw)) errors.push(`[SUB-DEMO-OFFLINE] ${s.demoPath} 禁止外网 URL`);
      if (!htmlRaw.includes('../../_lib/demo-shell.js')) errors.push(`[SUB-DEMO-CONTRACT] ${s.demoPath} 缺少 ../../_lib/demo-shell.js`);
    }
  }
}

// 3d. vocab / qaRules / resources / SOURCES.md / srt-overlay-spec.md / Phase 2 workbench
for (const rel of [
  ...EXTRA_TSX_FILES,
  'assets/sfx/SOURCES.md',
  'references/srt-overlay-spec.md',
  'start-workbench.bat',
  'workbench/server.mjs',
  'workbench/scheduler.mjs',
  'workbench/exporter.mjs',
  'workbench/render-stage.html',
  'workbench/index.html',
  'workbench/app.css',
  'workbench/app.js',
]) {
  const relPath = path.join(ROOT, rel);
  if (!fs.existsSync(relPath)) errors.push(`[MISSING] ${rel}`);
  else if (rel.endsWith('.ts') || rel.endsWith('.tsx')) {
    const raw = fs.readFileSync(relPath, 'utf8');
    if (/https?:\/\//i.test(raw)) errors.push(`[EXTRA-OFFLINE] ${rel} 禁止外网 URL`);
    if (/Math\.random\s*\(|Date\.now\s*\(|new\s+Date\s*\(/.test(raw)) errors.push(`[EXTRA-DET] ${rel} 禁止随机或非确定时间`);
  }
}
const vocabPath = path.join(ROOT, 'references', 'motion-vocab.json');
let vocabItems = [];
if (!fs.existsSync(vocabPath)) errors.push('[VOCAB] 缺少 references/motion-vocab.json');
else {
  vocabItems = JSON.parse(fs.readFileSync(vocabPath, 'utf8')).vocab || [];
  if (vocabItems.length !== 60) errors.push(`[VOCAB] references/motion-vocab.json 应为 60 条，实际=${vocabItems.length}`);
}
const qaPath = path.join(ROOT, 'references', 'qa-rules.json');
let qaCount = 0;
if (!fs.existsSync(qaPath)) errors.push('[QA] 缺少 references/qa-rules.json');
else {
  const qg = JSON.parse(fs.readFileSync(qaPath, 'utf8')).rules || [];
  qaCount = qg.reduce((acc, g) => acc + (g.rules ? g.rules.length : 0), 0);
  if (qaCount !== 22) errors.push(`[QA] references/qa-rules.json 应为 22 条，实际=${qaCount}`);
}
const resPath = path.join(ROOT, 'references', 'resources.json');
if (!fs.existsSync(resPath)) errors.push('[RES] 缺少 references/resources.json');

// 4. 画廊 catalog.js 同步校验
const catalogJsPath = path.join(ROOT, 'gallery', 'catalog.js');
if (!fs.existsSync(catalogJsPath)) {
  errors.push('[GALLERY] 缺少 gallery/catalog.js，请先运行 npm run build:gallery');
} else {
  const catText = fs.readFileSync(catalogJsPath, 'utf8');
  for (const slug of EXPECTED_SLUGS) {
    if (!catText.includes(`"slug":"${slug}"`)) {
      errors.push(`[GALLERY] gallery/catalog.js 缺少卡片 "${slug}"，请重跑 build-gallery.mjs`);
    }
  }
  for (const c of carryItems) {
    if (!catText.includes(`"slug":"${c.slug}"`)) errors.push(`[GALLERY] catalog.js 缺少衔接 "${c.slug}"`);
  }
  for (const s of subItems) {
    if (!catText.includes(`"slug":"${s.slug}"`)) errors.push(`[GALLERY] catalog.js 缺少字幕 "${s.slug}"`);
  }
}

if (errors.length > 0) {
  console.error(`\n[verify-repo] FAILED with ${errors.length} error(s):\n`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(
  `[verify-repo] PASS: ${EXPECTED_SLUGS.length} cards, ${skinItems.length} skins, ${carryItems.length} carries, ${subItems.length} subtitles, ${vocabItems.length} vocab, ${qaCount} qaRules valid & synced, 0 forbidden terms.`,
);
