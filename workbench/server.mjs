#!/usr/bin/env node
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SAMPLE_SRT, autoScheduleFromSrt } from './scheduler.mjs';
import { detectTools, startExportJob, getExportJob } from './exporter.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(__dirname, 'data');
const PROJECTS_DIR = path.join(DATA_DIR, 'projects');
const EXPORTS_DIR = path.join(__dirname, 'exports');
const PREFS_FILE = path.join(DATA_DIR, 'preferences.json');

const MIME = {
  '.html': 'text/html;charset=utf-8',
  '.js': 'application/javascript;charset=utf-8',
  '.mjs': 'application/javascript;charset=utf-8',
  '.css': 'text/css;charset=utf-8',
  '.json': 'application/json;charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.wav': 'audio/wav',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
  '.md': 'text/markdown;charset=utf-8',
};

const DEFAULT_PREFS = {
  defaultAspect: '16:9',
  defaultSkinId: 'S01',
  defaultSubtitleStyleId: 'SUB03',
  defaultSfxVolume: 0.56,
  defaultMuted: false,
  favoriteCards: [],
  blockedCards: [],
};

function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(PROJECTS_DIR, { recursive: true });
  fs.mkdirSync(EXPORTS_DIR, { recursive: true });
}

function loadCatalog() {
  const fp = path.join(ROOT, 'gallery', 'catalog.json');
  if (!fs.existsSync(fp)) {
    throw new Error('缺少 gallery/catalog.json，请先运行 npm run build:gallery');
  }
  return JSON.parse(fs.readFileSync(fp, 'utf8'));
}

function readPreferences() {
  ensureDirs();
  if (!fs.existsSync(PREFS_FILE)) {
    return { ...DEFAULT_PREFS };
  }
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(fs.readFileSync(PREFS_FILE, 'utf8')) };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function writePreferences(next) {
  ensureDirs();
  const merged = { ...DEFAULT_PREFS, ...next };
  fs.writeFileSync(PREFS_FILE, JSON.stringify(merged, null, 2), 'utf8');
  return merged;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 10 * 1024 * 1024) reject(new Error('Body too large'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json;charset=utf-8' });
  res.end(JSON.stringify(data));
}

function safeResolveStatic(urlPath) {
  let clean = decodeURIComponent(urlPath.split('?')[0]);
  if (clean === '/' || clean === '/workbench' || clean === '/workbench/') {
    clean = '/workbench/index.html';
  }
  const fp = path.resolve(ROOT, clean.replace(/^\/+/, ''));
  if (!fp.startsWith(ROOT)) return null;
  if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) {
    const idx = path.join(fp, 'index.html');
    return fs.existsSync(idx) ? idx : null;
  }
  return fs.existsSync(fp) ? fp : null;
}

export async function startWorkbenchServer(port = Number(process.env.PORT || 5177)) {
  ensureDirs();
  const catalog = loadCatalog();

  const server = http.createServer(async (req, res) => {
    const method = req.method || 'GET';
    const rawUrl = req.url || '/';
    const urlPath = rawUrl.split('?')[0];

    try {
      if (method === 'GET' && (urlPath === '/' || urlPath === '/workbench' || urlPath === '/workbench/')) {
        res.writeHead(302, { Location: '/workbench/index.html' });
        return res.end();
      }

      if (method === 'GET' && urlPath === '/api/health') {
        const tools = await detectTools();
        return sendJson(res, 200, {
          ok: true,
          version: '2.5.0',
          cards: (catalog.cards || []).length,
          skins: (catalog.skins || []).length,
          carries: (catalog.carries || []).length,
          subtitles: (catalog.subtitles || []).length,
          tools,
        });
      }

      if (method === 'GET' && urlPath === '/api/sample-srt') {
        return sendJson(res, 200, { srt: SAMPLE_SRT });
      }

      if (method === 'GET' && urlPath === '/api/preferences') {
        return sendJson(res, 200, readPreferences());
      }

      if (method === 'POST' && urlPath === '/api/preferences') {
        const body = await readJsonBody(req);
        return sendJson(res, 200, writePreferences(body));
      }

      if (method === 'POST' && urlPath === '/api/auto-schedule') {
        const body = await readJsonBody(req);
        const prefs = readPreferences();
        const plan = autoScheduleFromSrt({
          srtText: body.srtText || SAMPLE_SRT,
          catalog,
          aspect: body.aspect || prefs.defaultAspect,
          skinId: body.skinId || prefs.defaultSkinId,
          subtitleStyleId: body.subtitleStyleId || prefs.defaultSubtitleStyleId,
          preferences: prefs,
        });
        return sendJson(res, 200, plan);
      }

      if (method === 'GET' && urlPath === '/api/projects') {
        ensureDirs();
        const list = fs
          .readdirSync(PROJECTS_DIR)
          .filter((f) => f.endsWith('.json'))
          .map((f) => {
            try {
              const p = JSON.parse(fs.readFileSync(path.join(PROJECTS_DIR, f), 'utf8'));
              return { id: f.replace(/\.json$/, ''), title: p.title || f, aspect: p.aspect, itemCount: (p.items || []).length };
            } catch {
              return null;
            }
          })
          .filter(Boolean);
        return sendJson(res, 200, { projects: list });
      }

      if (method === 'POST' && urlPath === '/api/projects') {
        ensureDirs();
        const body = await readJsonBody(req);
        const safeId = String(body.id || `proj-${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '');
        const filePath = path.join(PROJECTS_DIR, `${safeId}.json`);
        fs.writeFileSync(filePath, JSON.stringify(body.plan || body, null, 2), 'utf8');
        return sendJson(res, 200, { ok: true, id: safeId });
      }

      if (method === 'POST' && urlPath === '/api/export') {
        const body = await readJsonBody(req);
        if (!body || !body.plan) return sendJson(res, 400, { error: 'Missing plan' });
        const addr = server.address();
        const baseUrl = `http://127.0.0.1:${addr.port}`;
        const job = startExportJob({
          plan: body.plan,
          format: body.format === 'webm' ? 'webm' : 'mov',
          resolution: body.resolution || '1080p',
          fps: Number(body.fps || body.plan.fps || 30),
          scope: body.scope === 'single' ? 'single' : 'full',
          singleItemId: body.singleItemId || '',
          includeSfx: body.includeSfx !== false,
          serverBaseUrl: baseUrl,
          exportsDir: EXPORTS_DIR,
          rootDir: ROOT,
          catalog,
        });
        return sendJson(res, 200, { jobId: job.id });
      }

      if (method === 'GET' && urlPath.startsWith('/api/export/')) {
        const jobId = urlPath.slice('/api/export/'.length);
        const job = getExportJob(jobId);
        if (!job) return sendJson(res, 404, { error: 'Job not found' });
        return sendJson(res, 200, job);
      }

      if (method === 'GET' && urlPath.startsWith('/exports/')) {
        const fileName = path.basename(decodeURIComponent(urlPath.slice('/exports/'.length)));
        const fp = path.join(EXPORTS_DIR, fileName);
        if (!fs.existsSync(fp)) {
          res.writeHead(404);
          return res.end('Export file not found');
        }
        const ext = path.extname(fp).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME[ext] || 'application/octet-stream',
          'Content-Disposition': `attachment; filename="${fileName}"`,
        });
        return fs.createReadStream(fp).pipe(res);
      }

      const staticFile = safeResolveStatic(urlPath);
      if (!staticFile) {
        if (urlPath === '/favicon.ico') {
          res.writeHead(204);
          return res.end();
        }
        res.writeHead(404);
        return res.end('Not found');
      }
      const ext = path.extname(staticFile).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(staticFile).pipe(res);
    } catch (err) {
      return sendJson(res, 500, { error: err.message || String(err) });
    }
  });

  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  const actualPort = server.address().port;
  return { server, port: actualPort, url: `http://127.0.0.1:${actualPort}` };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  startWorkbenchServer().then(({ url }) => {
    console.log(`[workbench] talk-stage-kit 透明动效工作台已启动: ${url}`);
    console.log('[workbench] 导出的 ProRes 4444 MOV / VP9 WebM 可直接拖入剪映专业版叠在口播原片上！');
  });
}
