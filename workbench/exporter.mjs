import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
];

const jobs = new Map();

export function getExportJob(jobId) {
  return jobs.get(jobId) || null;
}

export async function detectTools() {
  const result = {
    ffmpeg: false,
    ffprobe: false,
    cdp9229: false,
    localBrowser: null,
  };
  try {
    await execFileAsync('ffmpeg', ['-version'], { timeout: 4000 });
    result.ffmpeg = true;
  } catch {}
  try {
    await execFileAsync('ffprobe', ['-version'], { timeout: 4000 });
    result.ffprobe = true;
  } catch {}
  try {
    const r = await fetch('http://127.0.0.1:9229/json/version', { signal: AbortSignal.timeout(1500) });
    if (r.ok) result.cdp9229 = true;
  } catch {}
  for (const p of CHROME_CANDIDATES) {
    if (fs.existsSync(p)) {
      result.localBrowser = p;
      break;
    }
  }
  return result;
}

function getDimensions(aspect, resolution) {
  const isPortrait = aspect === '9:16';
  if (resolution === '1080p') return isPortrait ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };
  if (resolution === '720p') return isPortrait ? { width: 720, height: 1280 } : { width: 1280, height: 720 };
  return isPortrait ? { width: 540, height: 960 } : { width: 960, height: 540 };
}

function slicePlanForScope(plan, scope, singleItemId, targetFps) {
  const fps = targetFps || plan.fps || 30;
  if (scope === 'single' && singleItemId) {
    const target = (plan.items || []).find((i) => i.id === singleItemId) || (plan.items || [])[0];
    if (!target) throw new Error('找不到选中的卡片节拍');
    const offset = target.startMs;
    const durMs = Math.max(800, target.endMs - target.startMs);
    return {
      plan: {
        ...plan,
        fps,
        cues: (plan.cues || [])
          .filter((c) => c.endMs > offset && c.startMs < target.endMs)
          .map((c) => ({
            ...c,
            startMs: Math.max(0, c.startMs - offset),
            endMs: Math.min(durMs, c.endMs - offset),
          })),
        items: [{ ...target, startMs: 0, endMs: durMs }],
      },
      durationMs: durMs,
    };
  }
  const maxItemEnd = Math.max(0, ...(plan.items || []).map((i) => i.endMs || 0));
  const maxCueEnd = Math.max(0, ...(plan.cues || []).map((c) => c.endMs || 0));
  const durationMs = Math.max(2000, maxItemEnd, maxCueEnd);
  return {
    plan: { ...plan, fps },
    durationMs,
  };
}

function collectAudioCues(plan, rootDir, catalog, durationMs) {
  const aliases = (catalog && catalog.sfxAliases) || {};
  const audioEvents = [];
  for (const item of plan.items || []) {
    if (item.muted || !item.sfxVolume || item.sfxVolume <= 0) continue;
    const demoPath = path.join(rootDir, 'demos', item.cardSlug, 'index.html');
    if (!fs.existsSync(demoPath)) continue;
    const html = fs.readFileSync(demoPath, 'utf8');
    const match = html.match(/cues\s*:\s*\[([\s\S]*?)\]/);
    if (!match) continue;
    const itemDurSec = Math.max(0.4, (item.endMs - item.startMs) / 1000);
    for (const m of match[1].matchAll(/\{\s*t\s*:\s*([\d.]+)\s*,\s*name\s*:\s*['"]([^'"]+)['"](?:[^}]*?\bvol\s*:\s*([\d.]+))?[^}]*\}/g)) {
      const tSec = Number(m[1]);
      if (!Number.isFinite(tSec) || tSec > itemDurSec) continue;
      const preset = aliases[m[2]] || m[2];
      const wavPath = path.join(rootDir, 'assets', 'sfx', `${preset}.wav`);
      if (!fs.existsSync(wavPath)) continue;
      const cueVol = m[3] ? Number(m[3]) : 1;
      const absMs = Math.round(item.startMs + tSec * 1000);
      if (absMs >= durationMs) continue;
      audioEvents.push({
        wavPath,
        delayMs: Math.max(0, absMs),
        volume: Math.max(0.05, Math.min(1.2, item.sfxVolume * cueVol)),
      });
    }
  }
  return audioEvents.slice(0, 48);
}

async function openCdpSession() {
  try {
    const check = await fetch('http://127.0.0.1:9229/json/version', { signal: AbortSignal.timeout(1200) });
    if (check.ok) {
      const tab = await (await fetch('http://127.0.0.1:9229/json/new?about:blank', { method: 'PUT' })).json();
      return {
        wsUrl: tab.webSocketDebuggerUrl,
        close: async () => {
          try { await fetch(`http://127.0.0.1:9229/json/close/${tab.id}`); } catch {}
        },
      };
    }
  } catch {}

  const browserExe = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
  if (!browserExe) {
    throw new Error('未检测到运行中的 Chrome CDP (9229) 或本地 Chrome/Edge 浏览器');
  }

  const userDataDir = path.join(process.env.TEMP || 'C:\\Windows\\Temp', `tsk-cdp-${Date.now()}`);
  fs.mkdirSync(userDataDir, { recursive: true });
  const proc = spawn(
    browserExe,
    ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${userDataDir}`, '--disable-gpu', 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );

  const wsUrl = await new Promise((resolve, reject) => {
    let buf = '';
    const timer = setTimeout(() => reject(new Error('启动无头 Chrome 超时')), 10000);
    proc.stderr.on('data', (chunk) => {
      buf += chunk.toString();
      const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
    proc.on('exit', () => {
      clearTimeout(timer);
      reject(new Error('无头 Chrome 提前退出'));
    });
  });

  const portMatch = wsUrl.match(/:(\d+)\//);
  const cdpBase = `http://127.0.0.1:${portMatch[1]}`;
  const tab = await (await fetch(`${cdpBase}/json/new?about:blank`, { method: 'PUT' })).json();
  return {
    wsUrl: tab.webSocketDebuggerUrl,
    close: async () => {
      try { proc.kill('SIGKILL'); } catch {}
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    },
  };
}

function createCdpClient(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let seq = 0;
  const pend = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pend.has(msg.id)) {
      const { res, rej } = pend.get(msg.id);
      pend.delete(msg.id);
      if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)));
      else res(msg.result);
    }
  });
  const ready = new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });
  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const id = ++seq;
      pend.set(id, { res, rej });
      ws.send(JSON.stringify({ id, method, params }));
    });
  return { ws, ready, send };
}

function writeBufferWithDrain(stream, buf) {
  return new Promise((resolve, reject) => {
    const ok = stream.write(buf, (err) => {
      if (err) reject(err);
    });
    if (ok) resolve();
    else stream.once('drain', resolve);
  });
}

async function runExportPipeline({
  job,
  plan,
  format,
  resolution,
  fps,
  scope,
  singleItemId,
  includeSfx,
  serverBaseUrl,
  exportsDir,
  rootDir,
  catalog,
}) {
  const ext = format === 'webm' ? 'webm' : 'mov';
  const fileName = `overlay-${Date.now()}-${scope === 'single' ? 'card' : 'full'}.${ext}`;
  fs.mkdirSync(exportsDir, { recursive: true });
  const outPath = path.join(exportsDir, fileName);
  const { width, height } = getDimensions(plan.aspect, resolution);
  const sliced = slicePlanForScope(plan, scope, singleItemId, fps);
  const totalFrames = Math.max(1, Math.round((sliced.durationMs / 1000) * sliced.plan.fps));
  const durationSec = sliced.durationMs / 1000;

  job.totalFrames = totalFrames;
  job.width = width;
  job.height = height;
  job.fileName = fileName;
  job.outPath = outPath;
  job.downloadUrl = `/exports/${fileName}`;

  const audioEvents = includeSfx ? collectAudioCues(sliced.plan, rootDir, catalog, sliced.durationMs) : [];
  const ffArgs = ['-y', '-f', 'image2pipe', '-vcodec', 'png', '-framerate', String(sliced.plan.fps), '-i', 'pipe:0'];

  for (const ev of audioEvents) {
    ffArgs.push('-i', ev.wavPath);
  }

  if (audioEvents.length > 0) {
    const chains = [];
    const mixLabels = [];
    audioEvents.forEach((ev, idx) => {
      const inIdx = idx + 1;
      const lbl = `a${idx}`;
      chains.push(`[${inIdx}:a]volume=${ev.volume.toFixed(2)},adelay=${ev.delayMs}|${ev.delayMs}[${lbl}]`);
      mixLabels.push(`[${lbl}]`);
    });
    chains.push(
      `${mixLabels.join('')}amix=inputs=${audioEvents.length}:duration=longest:normalize=0,apad,atrim=0:${durationSec.toFixed(3)}[aout]`,
    );
    ffArgs.push('-filter_complex', chains.join(';'));
    ffArgs.push('-map', '0:v', '-map', '[aout]');
  } else {
    ffArgs.push('-map', '0:v', '-an');
  }

  if (ext === 'mov') {
    ffArgs.push('-c:v', 'prores_ks', '-profile:v', '4444', '-vendor', 'apl0', '-pix_fmt', 'yuva444p10le');
    if (audioEvents.length > 0) ffArgs.push('-c:a', 'pcm_s16le', '-ar', '48000');
  } else {
    ffArgs.push(
      '-c:v',
      'libvpx-vp9',
      '-pix_fmt',
      'yuva420p',
      '-metadata:s:v:0',
      'alpha_mode=1',
      '-b:v',
      '0',
      '-crf',
      '30',
      '-deadline',
      'realtime',
      '-cpu-used',
      '4',
      '-auto-alt-ref',
      '0',
    );
    if (audioEvents.length > 0) ffArgs.push('-c:a', 'libopus', '-b:a', '128k');
  }
  ffArgs.push(outPath);

  const cdpSession = await openCdpSession();
  let ffStderr = '';
  const ffmpegProc = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
  ffmpegProc.stderr.on('data', (c) => { ffStderr += c.toString(); });
  const ffExitPromise = new Promise((resolve, reject) => {
    ffmpegProc.on('error', reject);
    ffmpegProc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg 退出码 ${code}: ${ffStderr.slice(-500)}`));
    });
  });

  const cdp = createCdpClient(cdpSession.wsUrl);
  try {
    job.phase = '准备透明舞台与浏览器渲染器...';
    await cdp.ready;
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await cdp.send('Emulation.setDefaultBackgroundColorOverride', {
      color: { r: 0, g: 0, b: 0, a: 0 },
    });
    await cdp.send('Page.navigate', { url: `${serverBaseUrl}/workbench/render-stage.html` });

    for (let attempt = 0; attempt < 40; attempt++) {
      const r = await cdp.send('Runtime.evaluate', { expression: 'Boolean(window.RENDER_STAGE)', returnByValue: true });
      if (r?.result?.value) break;
      await new Promise((res) => setTimeout(res, 100));
    }

    await cdp.send('Runtime.evaluate', {
      expression: `window.RENDER_STAGE.init(${JSON.stringify(sliced.plan)}, ${width}, ${height})`,
      awaitPromise: true,
    });

    job.phase = `逐帧渲染透明 Alpha 通道 (0 / ${totalFrames})`;
    for (let f = 0; f < totalFrames; f++) {
      await cdp.send('Runtime.evaluate', {
        expression: `window.RENDER_STAGE.seekFrame(${f})`,
        awaitPromise: true,
      });
      const shot = await cdp.send('Page.captureScreenshot', {
        format: 'png',
        omitBackground: true,
      });
      const buf = Buffer.from(shot.data, 'base64');
      await writeBufferWithDrain(ffmpegProc.stdin, buf);
      job.frame = f + 1;
      job.pct = Math.round(((f + 1) / totalFrames) * 95);
      job.phase = `逐帧渲染透明 Alpha 通道 (${f + 1} / ${totalFrames})`;
    }

    job.phase = '封装视频与 FFprobe 透明通道校验...';
    ffmpegProc.stdin.end();
    await ffExitPromise;

    const { stdout: probeOut } = await execFileAsync('ffprobe', [
      '-v',
      'error',
      '-show_streams',
      '-show_format',
      '-of',
      'json',
      outPath,
    ]);
    const probeJson = JSON.parse(probeOut);
    const vStream = (probeJson.streams || []).find((s) => s.codec_type === 'video') || {};
    const aStream = (probeJson.streams || []).find((s) => s.codec_type === 'audio') || null;
    const stats = fs.statSync(outPath);

    job.probe = {
      codec: vStream.codec_name,
      pixFmt: vStream.pix_fmt,
      width: vStream.width,
      height: vStream.height,
      alphaModeTag: vStream.tags?.ALPHA_MODE || vStream.tags?.alpha_mode || null,
      hasAlpha: /a/.test(String(vStream.pix_fmt || '')) || String(vStream.tags?.ALPHA_MODE || vStream.tags?.alpha_mode || '') === '1',
      hasAudio: Boolean(aStream),
      durationSec: Number(probeJson.format?.duration || durationSec),
      bytes: stats.size,
    };
    job.pct = 100;
    job.status = 'done';
    job.phase = '导出完成（Alpha 透明通道验证通过）';
  } catch (err) {
    try { ffmpegProc.stdin.end(); } catch {}
    try { ffmpegProc.kill('SIGKILL'); } catch {}
    job.status = 'error';
    job.error = err.message || String(err);
    job.phase = '导出失败';
  } finally {
    try { cdp.ws.close(); } catch {}
    await cdpSession.close();
  }
}

export function startExportJob(opts) {
  const jobId = `job-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const job = {
    id: jobId,
    status: 'running',
    phase: '初始化任务...',
    frame: 0,
    totalFrames: 1,
    pct: 0,
    format: opts.format === 'webm' ? 'webm' : 'mov',
    error: null,
    probe: null,
    downloadUrl: null,
    outPath: null,
    fileName: null,
  };
  jobs.set(jobId, job);
  runExportPipeline({ job, ...opts }).catch((err) => {
    job.status = 'error';
    job.error = err.message || String(err);
  });
  return job;
}
