#!/usr/bin/env node
/**
 * Build 31-preset 44.1kHz situational SFX library:
 * - 30 real Foley WAVs from Mixkit Free Commercial License library (trimmed onset, voiceover-friendly EQ, normalized -3 dBFS)
 * - 1 warm 44.1kHz dual-pulse caution alert (alert_warn)
 * Outputs:
 * - assets/sfx/*.wav + assets/sfx/manifest.json + assets/sfx/bank.json
 * - demos/_lib/sfx.js (self-contained offline Web Audio + decoded MP3 Foley player)
 * - template/motion-systems/sfx-engine.tsx (Remotion TypeScript Foley engine)
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'assets', 'sfx');
const FOLEY_DIR = 'G:/视频素材整理/public/audio-lib/sfx';
const FOLEY_MANIFEST_PATH = 'G:/视频素材整理/public/audio-lib/manifest.json';

const SAMPLE_RATE = 44100;

export const SFX_SPECS = {
  key_mech: { label: '机械键盘敲击', family: '键入打印', foley: 'ld-key-soft.wav', maxDur: 0.095, fadeOut: 0.025, gain: 0.72 },
  key_enter: { label: '回车确认重键', family: '键入打印', foley: 'ld-key-hard.wav', maxDur: 0.12, fadeOut: 0.03, gain: 0.78 },
  type_backspace: { label: '退格删改轻敲', family: '键入打印', foley: 'sw-key-warm.wav', maxDur: 0.12, fadeOut: 0.03, gain: 0.68 },
  receipt_feed: { label: '热敏出纸/机械翻牌', family: '键入打印', foley: 'by2-clock-retract.wav', maxDur: 0.18, fadeOut: 0.04, gain: 0.70 },

  num_tick: { label: '数字跳动微点', family: '数字金融', foley: 'ld-click-classic.wav', maxDur: 0.065, fadeOut: 0.018, gain: 0.65 },
  reel_stop: { label: '滚轮急停卡锁', family: '数字金融', foley: 'by2-lock-clack.wav', maxDur: 0.125, fadeOut: 0.03, gain: 0.80 },
  coin_cash: { label: '真币碰撞/到账鸣响', family: '数字金融', foley: 'ld-coin-clink.wav', maxDur: 0.48, fadeOut: 0.08, gain: 0.75 },
  calc_press: { label: '计算器物理按键', family: '数字金融', foley: 'by2-switch-light.wav', maxDur: 0.115, fadeOut: 0.03, gain: 0.72 },

  msg_bubble: { label: '温润气泡消息弹出', family: '界面交互', foley: 'lc-water-bubble.wav', maxDur: 0.22, fadeOut: 0.045, gain: 0.72 },
  toast_notify: { label: '现代轻通知提示', family: '界面交互', foley: 'lc-popup-dry.wav', maxDur: 0.24, fadeOut: 0.05, gain: 0.72 },
  mouse_click: { label: '鼠标点击勾选', family: '界面交互', foley: 'ld-box-check.wav', maxDur: 0.09, fadeOut: 0.025, gain: 0.70 },
  check_ok: { label: '柔和完成确认音', family: '界面交互', foley: 'sw-tone-melodic.wav', maxDur: 0.28, fadeOut: 0.06, gain: 0.72 },
  reveal_chime: { label: '水晶通透高光揭晓', family: '界面交互', foley: 'lc-chime-crystal.wav', maxDur: 0.52, fadeOut: 0.10, gain: 0.72 },

  stamp_thud: { label: '实体印章/订书重砸', family: '重击警报', foley: 'ld-stapler.wav', maxDur: 0.17, fadeOut: 0.035, gain: 0.86 },
  heavy_press: { label: '电影沉重落定重击', family: '重击警报', foley: 'by2-hit-blow.wav', maxDur: 0.36, fadeOut: 0.08, gain: 0.88 },
  heartbeat_pulse: { label: '真实心电脉搏跳动', family: '重击警报', foley: 'sw-heartbeat.wav', maxDur: 0.38, fadeOut: 0.08, gain: 0.82 },
  alert_warn: { label: '温润双脉冲警示', family: '重击警报', foley: null, maxDur: 0.28, fadeOut: 0.03, gain: 0.74 },
  spark_zap: { label: '金属电弧熔断瞬态', family: '重击警报', foley: 'bp-metal-drop.wav', maxDur: 0.32, fadeOut: 0.06, gain: 0.78 },
  glass_shatter: { label: '晶裂爆发反转揭幕', family: '重击警报', foley: 'lc-sparkle-poof.wav', maxDur: 0.42, fadeOut: 0.09, gain: 0.80 },

  scan_laser: { label: 'X光/数据扫描仪', family: '科技扫描', foley: 'bp-scan.wav', maxDur: 0.52, fadeOut: 0.09, gain: 0.70 },
  radar_ping: { label: '温润雷达声呐回响', family: '科技扫描', foley: 'bp-bleep-water.wav', maxDur: 0.46, fadeOut: 0.09, gain: 0.70 },
  data_flow: { label: '科技滑流脉冲', family: '科技扫描', foley: 'bp-slide-tech.wav', maxDur: 0.42, fadeOut: 0.08, gain: 0.70 },
  meter_rise: { label: '科技上扬蓄能提示', family: '科技扫描', foley: 'bp-affirm.wav', maxDur: 0.48, fadeOut: 0.09, gain: 0.68 },

  paper_rustle: { label: '真实纸页翻动抽出', family: '纸媒机械', foley: 'by2-paper-flip.wav', maxDur: 0.28, fadeOut: 0.05, gain: 0.74 },
  paper_tear: { label: '锐利锯齿撕纸声', family: '纸媒机械', foley: 'by2-slice-quick.wav', maxDur: 0.26, fadeOut: 0.05, gain: 0.78 },
  pen_scribble: { label: '马克笔/粉笔运笔摩擦', family: '纸媒机械', foley: 'bp-chalk-line.wav', maxDur: 0.26, fadeOut: 0.05, gain: 0.68 },
  gear_ratchet: { label: '金属齿轮棘轮卡锁', family: '纸媒机械', foley: 'by2-gear-lock.wav', maxDur: 0.28, fadeOut: 0.06, gain: 0.76 },

  shutter_snap: { label: '机械快门/光圈咔嚓', family: '电影光学', foley: 'by2-switch-click.wav', maxDur: 0.14, fadeOut: 0.03, gain: 0.78 },
  tape_rewind: { label: '胶片/磁带倒带声', family: '电影光学', foley: 'by2-rise-tape.wav', maxDur: 0.58, fadeOut: 0.10, gain: 0.74 },
  tv_poweroff: { label: '电子锁断/CRT关机', family: '电影光学', foley: 'bp-lock-digital.wav', maxDur: 0.36, fadeOut: 0.07, gain: 0.76 },
  curtain_whoosh: { label: '干脆电影风切/甩镜', family: '电影光学', foley: 'by2-snap-swipe.wav', maxDur: 0.24, fadeOut: 0.05, gain: 0.76 },
};

function detectOnsetSec(wavPath) {
  const buf = fs.readFileSync(wavPath);
  let off = 12;
  let sr = 48000, ch = 1, bits = 16, dataOff = 44, dataSize = buf.length - 44;
  while (off < buf.length - 8) {
    const tag = buf.toString('ascii', off, off + 4);
    const sz = buf.readUInt32LE(off + 4);
    if (tag === 'fmt ') {
      ch = buf.readUInt16LE(off + 10);
      sr = buf.readUInt32LE(off + 12);
      bits = buf.readUInt16LE(off + 22);
    } else if (tag === 'data') {
      dataOff = off + 8;
      dataSize = sz;
      break;
    }
    off += 8 + sz;
  }
  const bytesPerSample = bits / 8;
  const frames = Math.floor(dataSize / (ch * bytesPerSample));
  let peak = 0;
  for (let i = 0; i < frames; i++) {
    const s = Math.abs(buf.readInt16LE(dataOff + i * ch * 2)) / 32768;
    if (s > peak) peak = s;
  }
  let onset = 0;
  for (let i = 0; i < frames; i++) {
    const s = Math.abs(buf.readInt16LE(dataOff + i * ch * 2)) / 32768;
    if (s > peak * 0.08) {
      onset = i;
      break;
    }
  }
  // Keep 2ms natural pre-roll
  return Math.max(0, onset / sr - 0.002);
}

function encodeWavBuffer(samples, sampleRate = SAMPLE_RATE) {
  const n = samples.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  return buf;
}

function synthAlertWarnWav(outWavPath, gain = 0.74) {
  const dur = 0.28;
  const n = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(n);
  let p1 = 0, p2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    // Two warm rounded pulses (0..105ms and 130..270ms) with smooth S-curve envelopes
    let env = 0;
    let freq = 440;
    if (t < 0.105) {
      const u = t / 0.105;
      env = Math.sin(Math.PI * u) * 0.88;
      freq = 490 - 40 * u;
    } else if (t >= 0.13 && t < 0.275) {
      const u = (t - 0.13) / 0.145;
      env = Math.sin(Math.PI * u) * Math.exp(-u * 1.4);
      freq = 392 - 42 * u;
    }
    p1 += (2 * Math.PI * freq) / SAMPLE_RATE;
    p2 += (2 * Math.PI * freq * 0.5) / SAMPLE_RATE;
    const tone = Math.sin(p1) * 0.72 + Math.sin(p2) * 0.28;
    out[i] = Math.tanh(tone * 1.1) * env * 0.707 * gain;
  }
  fs.writeFileSync(outWavPath, encodeWavBuffer(out, SAMPLE_RATE));
}

function normalizeWavFile(wavPath, gain) {
  const buf = fs.readFileSync(wavPath);
  let off = 12;
  let sr = SAMPLE_RATE, ch = 1, dataOff = 44, dataSize = buf.length - 44;
  while (off < buf.length - 8) {
    const tag = buf.toString('ascii', off, off + 4);
    const sz = buf.readUInt32LE(off + 4);
    if (tag === 'fmt ') {
      ch = buf.readUInt16LE(off + 10);
      sr = buf.readUInt32LE(off + 12);
    } else if (tag === 'data') {
      dataOff = off + 8;
      dataSize = sz;
      break;
    }
    off += 8 + sz;
  }
  const frames = Math.floor(dataSize / (ch * 2));
  const samples = new Float32Array(frames);
  let peak = 0;
  for (let i = 0; i < frames; i++) {
    const s = buf.readInt16LE(dataOff + i * ch * 2) / 32768;
    samples[i] = s;
    if (Math.abs(s) > peak) peak = Math.abs(s);
  }
  const targetPeak = 0.707 * gain;
  if (peak > 0.001) {
    const scale = targetPeak / peak;
    for (let i = 0; i < frames; i++) samples[i] *= scale;
  }
  fs.writeFileSync(wavPath, encodeWavBuffer(samples, sr));
  return { durationMs: Math.round((frames / sr) * 1000), sampleRate: sr };
}

function buildSfxJs(bank) {
  const bankSlim = {};
  for (const [k, v] of Object.entries(bank)) {
    bankSlim[k] = v.dataUri;
  }
  return `(function () {
  'use strict';

  var AudioCtx = window.AudioContext || window.webkitAudioContext;
  var ctx = null;
  var muted = true;
  var masterVolume = 1.0;
  var bufferCache = {};
  var decodingCache = {};

  var SFX_BANK = ${JSON.stringify(bankSlim)};

  var ALIASES = {
    pop: 'msg_bubble',
    click: 'mouse_click',
    tick: 'num_tick',
    stamp: 'stamp_thud',
    ding: 'check_ok',
    chime: 'reveal_chime',
    swipe: 'paper_rustle',
    whoosh: 'curtain_whoosh'
  };

  function resolvePresetName(name) {
    if (SFX_BANK[name]) return name;
    if (ALIASES[name]) return ALIASES[name];
    return 'toast_notify';
  }

  function base64ToArrayBuffer(dataUri) {
    var b64 = dataUri.split(',')[1] || '';
    var bin = atob(b64);
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  function ensureCtx() {
    if (muted || !AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
      } catch (e) {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function decodePreset(ac, name) {
    if (bufferCache[name]) return Promise.resolve(bufferCache[name]);
    if (decodingCache[name]) return decodingCache[name];
    var uri = SFX_BANK[name];
    if (!uri) return Promise.resolve(null);
    var ab = base64ToArrayBuffer(uri);
    var p = ac.decodeAudioData(ab).then(function (decoded) {
      bufferCache[name] = decoded;
      delete decodingCache[name];
      return decoded;
    }).catch(function () {
      delete decodingCache[name];
      return null;
    });
    decodingCache[name] = p;
    return p;
  }

  function warmAll(ac) {
    if (!ac) return;
    var keys = Object.keys(SFX_BANK);
    for (var i = 0; i < keys.length; i++) decodePreset(ac, keys[i]);
  }

  function playBuffer(ac, buf, opts) {
    if (!buf || muted || masterVolume <= 0) return;
    var src = ac.createBufferSource();
    src.buffer = buf;
    var rate = opts && typeof opts.rate === 'number' ? opts.rate : 1;
    src.playbackRate.setValueAtTime(Math.max(0.5, Math.min(2.0, rate)), ac.currentTime);
    var gain = ac.createGain();
    var volScale = opts && typeof opts.vol === 'number' ? opts.vol : 1;
    var finalGain = Math.max(0, Math.min(1.2, volScale * masterVolume));
    gain.gain.setValueAtTime(finalGain, ac.currentTime);
    src.connect(gain);
    gain.connect(ac.destination);
    src.start(ac.currentTime);
  }

  var SFX = {
    PRESETS: SFX_BANK,
    isMuted: function () { return muted; },
    getVolume: function () { return masterVolume; },
    setVolume: function (v) {
      if (typeof v === 'number' && !isNaN(v)) {
        masterVolume = Math.max(0, Math.min(1.5, v));
      }
    },
    isSuspended: function () {
      return Boolean(ctx && ctx.state === 'suspended');
    },
    setMuted: function (v) {
      muted = Boolean(v);
      if (!muted) {
        var ac = ensureCtx();
        warmAll(ac);
      }
    },
    unlock: function () {
      var ac = ensureCtx();
      warmAll(ac);
      return ac;
    },
    play: function (name, opts) {
      if (muted || masterVolume <= 0) return;
      var ac = ensureCtx();
      if (!ac) return;
      var presetName = resolvePresetName(name);
      if (bufferCache[presetName]) {
        playBuffer(ac, bufferCache[presetName], opts);
      } else {
        decodePreset(ac, presetName).then(function (buf) {
          if (buf) playBuffer(ac, buf, opts);
        });
      }
    }
  };

  window.SFX = SFX;
})();
`;
}

function buildMotionSystemsTsx(bank) {
  const uris = {};
  const durs = {};
  const specs = {};
  for (const [k, v] of Object.entries(bank)) {
    uris[k] = v.dataUri;
    durs[k] = Number((v.durationMs / 1000).toFixed(3));
    specs[k] = { label: v.label, family: v.family, dur: durs[k], source: v.source };
  }
  return `import React, { useMemo } from 'react';
import { Audio, Sequence, useVideoConfig } from 'remotion';

export const SFX_SPECS = ${JSON.stringify(specs, null, 2)} as const;

export type SfxCueName = keyof typeof SFX_SPECS;

export const SFX_DATA_URIS: Record<SfxCueName, string> = ${JSON.stringify(uris, null, 2)};

export type SfxCue = {
  name: SfxCueName;
  frame: number;
  vol: number;
  rate?: number;
};

export function buildSfxDataUri(name: SfxCueName): string {
  return SFX_DATA_URIS[name];
}

export const StageSfxTrack: React.FC<{
  cues: SfxCue[];
  muted?: boolean;
  sfxVolume?: number;
  totalFrames?: number;
  overrides?: Partial<Record<SfxCueName, string>>;
}> = ({ cues, muted = false, sfxVolume = 1, totalFrames, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const maxFrames = totalFrames ?? durationInFrames;

  const resolved = useMemo(
    () =>
      cues.map((cue) => ({
        ...cue,
        src: overrides?.[cue.name] ?? SFX_DATA_URIS[cue.name],
        durFrames: Math.min(
          Math.max(4, Math.ceil(((SFX_SPECS[cue.name].dur ?? 0.25) + 0.08) * fps)),
          Math.max(1, maxFrames - cue.frame),
        ),
      })),
    [cues, fps, maxFrames, overrides],
  );

  if (muted || sfxVolume <= 0 || resolved.length === 0) return null;

  return (
    <>
      {resolved.map((cue, idx) => (
        <Sequence key={\`\${cue.name}-\${cue.frame}-\${idx}\`} from={cue.frame} durationInFrames={cue.durFrames} layout="none">
          <Audio
            src={cue.src}
            volume={Math.max(0, Math.min(1, cue.vol * sfxVolume))}
            playbackRate={cue.rate ?? 1}
          />
        </Sequence>
      ))}
    </>
  );
};
`;
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tsk-sfx-'));
  const foleyMeta = fs.existsSync(FOLEY_MANIFEST_PATH)
    ? Object.fromEntries(JSON.parse(fs.readFileSync(FOLEY_MANIFEST_PATH, 'utf8')).sfx.map((s) => [`${s.id}.wav`, s]))
    : {};

  const manifest = [];
  const bank = {};

  for (const [name, spec] of Object.entries(SFX_SPECS)) {
    const outWav = path.join(OUT_DIR, `${name}.wav`);
    const outMp3 = path.join(tmpDir, `${name}.mp3`);
    let sourceDesc = '44.1kHz procedural warm pulse';

    if (spec.foley) {
      const srcWav = path.join(FOLEY_DIR, spec.foley);
      if (!fs.existsSync(srcWav)) {
        throw new Error(`Missing Foley WAV: ${srcWav}`);
      }
      const onsetSec = detectOnsetSec(srcWav);
      const fadeStart = Math.max(0.01, spec.maxDur - spec.fadeOut);
      const af = [
        `atrim=start=${onsetSec.toFixed(4)}:duration=${spec.maxDur.toFixed(4)}`,
        'asetpts=PTS-STARTPTS',
        'highpass=f=45',
        'treble=g=-3:f=6500',
        'lowpass=f=11500',
        `afade=t=in:st=0:d=0.002`,
        `afade=t=out:st=${fadeStart.toFixed(4)}:d=${spec.fadeOut.toFixed(4)}`,
      ].join(',');

      execFileSync('ffmpeg', [
        '-y', '-v', 'error',
        '-i', srcWav,
        '-af', af,
        '-ar', String(SAMPLE_RATE),
        '-ac', '1',
        '-c:a', 'pcm_s16le',
        outWav,
      ]);
      const meta = foleyMeta[spec.foley];
      sourceDesc = meta?.source?.originalName ? `Mixkit Foley (${meta.source.originalName})` : `Mixkit Foley (${spec.foley})`;
    } else {
      synthAlertWarnWav(outWav, spec.gain);
    }

    const stats = normalizeWavFile(outWav, spec.gain);
    execFileSync('ffmpeg', [
      '-y', '-v', 'error',
      '-i', outWav,
      '-ar', String(SAMPLE_RATE),
      '-ac', '1',
      '-c:a', 'libmp3lame',
      '-b:a', '48k',
      outMp3,
    ]);
    const mp3B64 = fs.readFileSync(outMp3).toString('base64');
    const wavBytes = fs.statSync(outWav).size;

    manifest.push({
      name,
      label: spec.label,
      family: spec.family,
      durationMs: stats.durationMs,
      bytes: wavBytes,
      source: sourceDesc,
      file: `assets/sfx/${name}.wav`,
    });

    bank[name] = {
      label: spec.label,
      family: spec.family,
      durationMs: stats.durationMs,
      source: sourceDesc,
      dataUri: `data:audio/mpeg;base64,${mp3B64}`,
    };
  }

  fs.rmSync(tmpDir, { recursive: true, force: true });

  fs.writeFileSync(
    path.join(OUT_DIR, 'manifest.json'),
    JSON.stringify({ sampleRate: SAMPLE_RATE, count: manifest.length, items: manifest }, null, 2),
    'utf8',
  );
  fs.writeFileSync(path.join(OUT_DIR, 'bank.json'), JSON.stringify(bank, null, 2), 'utf8');
  fs.writeFileSync(path.join(ROOT, 'demos', '_lib', 'sfx.js'), buildSfxJs(bank), 'utf8');
  fs.writeFileSync(path.join(ROOT, 'template', 'motion-systems', 'sfx-engine.tsx'), buildMotionSystemsTsx(bank), 'utf8');

  const bankSizeKB = Math.round(Buffer.byteLength(JSON.stringify(bank), 'utf8') / 1024);
  console.log(`[build-sfx] Built ${manifest.length} 44.1kHz Foley WAVs + MP3 bank (${bankSizeKB} KB) -> assets/sfx/, demos/_lib/sfx.js, sfx-engine.tsx`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
