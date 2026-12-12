#!/usr/bin/env node
/**
 * Generate lossless 16-bit PCM WAV situational SFX library into assets/sfx/.
 * Zero external dependencies, 100% deterministic, normalized headroom (-3 dBFS).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'assets', 'sfx');

const SAMPLE_RATE = 22050;

export const SFX_SPECS = {
  key_mech: {
    label: '机械键盘敲击',
    family: '键入打印',
    dur: 0.048,
    f0: 620, f1: 190, wave: 'triangle', toneVol: 0.34, toneDecay: 58,
    noiseF0: 2800, noiseF1: 1400, noiseQ: 1.5, noiseVol: 0.48, noiseDecay: 72,
    gain: 0.72,
  },
  key_enter: {
    label: '回车确认重键',
    family: '键入打印',
    dur: 0.088,
    f0: 380, f1: 110, wave: 'triangle', toneVol: 0.48, toneDecay: 34,
    noiseF0: 2100, noiseF1: 800, noiseQ: 1.3, noiseVol: 0.38, noiseDecay: 44,
    f2: 960, f2Vol: 0.18, f2Delay: 0.014, f2Decay: 55,
    gain: 0.78,
  },
  type_backspace: {
    label: '退格删改轻敲',
    family: '键入打印',
    dur: 0.042,
    f0: 460, f1: 150, wave: 'sine', toneVol: 0.32, toneDecay: 65,
    noiseF0: 1800, noiseF1: 900, noiseQ: 1.8, noiseVol: 0.34, noiseDecay: 80,
    gain: 0.65,
  },
  receipt_feed: {
    label: '热敏出纸步进',
    family: '键入打印',
    dur: 0.075,
    f0: 950, f1: 320, wave: 'triangle', toneVol: 0.24, toneDecay: 46,
    noiseF0: 3200, noiseF1: 1800, noiseQ: 1.6, noiseVol: 0.45, noiseDecay: 38,
    gain: 0.68,
  },
  num_tick: {
    label: '数字跳动计数',
    family: '数字金融',
    dur: 0.036,
    f0: 1320, f1: 880, wave: 'sine', toneVol: 0.42, toneDecay: 72,
    noiseF0: 3400, noiseF1: 2200, noiseQ: 2.0, noiseVol: 0.18, noiseDecay: 95,
    gain: 0.62,
  },
  reel_stop: {
    label: '滚轮急停卡锁',
    family: '数字金融',
    dur: 0.095,
    f0: 320, f1: 92, wave: 'triangle', toneVol: 0.56, toneDecay: 30,
    f2: 1480, f2End: 740, f2Vol: 0.26, f2Decay: 48,
    noiseF0: 1900, noiseF1: 700, noiseQ: 1.4, noiseVol: 0.28, noiseDecay: 52,
    gain: 0.80,
  },
  coin_cash: {
    label: '到账/金币结算鸣响',
    family: '数字金融',
    dur: 0.28,
    f0: 1318.5, f1: 1318.5, wave: 'sine', toneVol: 0.38, toneDecay: 12,
    f2: 1760, f2Vol: 0.42, f2Delay: 0.055, f2Decay: 10,
    f3: 3520, f3Vol: 0.14, f3Delay: 0.055, f3Decay: 18,
    gain: 0.72,
  },
  calc_press: {
    label: '计算器物理按键',
    family: '数字金融',
    dur: 0.055,
    f0: 760, f1: 240, wave: 'sine', toneVol: 0.46, toneDecay: 52,
    noiseF0: 1500, noiseF1: 850, noiseQ: 1.4, noiseVol: 0.26, noiseDecay: 68,
    gain: 0.70,
  },
  msg_bubble: {
    label: '气泡消息弹出',
    family: '界面交互',
    dur: 0.13,
    f0: 523.25, f1: 784, wave: 'sine', toneVol: 0.48, toneDecay: 22,
    f2: 1046.5, f2Vol: 0.16, f2Delay: 0.015, f2Decay: 28,
    gain: 0.68,
  },
  toast_notify: {
    label: '清脆通知提示音',
    family: '界面交互',
    dur: 0.22,
    f0: 880, f1: 880, wave: 'sine', toneVol: 0.38, toneDecay: 14,
    f2: 1318.5, f2Vol: 0.34, f2Delay: 0.032, f2Decay: 12,
    gain: 0.68,
  },
  mouse_click: {
    label: '鼠标微动点选',
    family: '界面交互',
    dur: 0.038,
    f0: 1100, f1: 340, wave: 'triangle', toneVol: 0.32, toneDecay: 74,
    noiseF0: 2500, noiseF1: 1100, noiseQ: 1.7, noiseVol: 0.44, noiseDecay: 86,
    gain: 0.68,
  },
  check_ok: {
    label: '校验打勾完成音',
    family: '界面交互',
    dur: 0.20,
    f0: 659.25, f1: 659.25, wave: 'sine', toneVol: 0.38, toneDecay: 18,
    f2: 987.77, f2Vol: 0.40, f2Delay: 0.055, f2Decay: 13,
    gain: 0.70,
  },
  stamp_thud: {
    label: '实体印章重砸落印',
    family: '重击警报',
    dur: 0.22,
    f0: 175, f1: 46, wave: 'triangle', toneVol: 0.72, toneDecay: 16,
    noiseF0: 950, noiseF1: 210, noiseQ: 0.9, noiseVol: 0.46, noiseDecay: 24,
    gain: 0.88,
  },
  alert_warn: {
    label: '高危警示双脉冲',
    family: '重击警报',
    dur: 0.26,
    f0: 620, f1: 520, wave: 'triangle', toneVol: 0.44, toneDecay: 12,
    f2: 310, f2Vol: 0.22, f2Delay: 0.0, f2Decay: 14,
    pulseHz: 11,
    gain: 0.74,
  },
  spark_zap: {
    label: '电路熔断电弧噼啪',
    family: '重击警报',
    dur: 0.16,
    f0: 980, f1: 140, wave: 'sawtooth', toneVol: 0.28, toneDecay: 24,
    noiseF0: 4200, noiseF1: 900, noiseQ: 1.6, noiseVol: 0.56, noiseDecay: 22,
    gain: 0.76,
  },
  glass_shatter: {
    label: '晶裂碎屏反转冲击',
    family: '重击警报',
    dur: 0.26,
    f0: 3100, f1: 1800, wave: 'sine', toneVol: 0.22, toneDecay: 18,
    f2: 4700, f2Vol: 0.18, f2Delay: 0.012, f2Decay: 20,
    noiseF0: 4800, noiseF1: 1700, noiseQ: 1.2, noiseVol: 0.58, noiseDecay: 16,
    gain: 0.78,
  },
  heavy_press: {
    label: '液压/重磅大字砸落',
    family: '重击警报',
    dur: 0.28,
    f0: 120, f1: 36, wave: 'sine', toneVol: 0.78, toneDecay: 12,
    noiseF0: 620, noiseF1: 140, noiseQ: 0.85, noiseVol: 0.44, noiseDecay: 18,
    gain: 0.90,
  },
  scan_laser: {
    label: 'X光/激光透视扫描',
    family: '科技扫描',
    dur: 0.28,
    f0: 540, f1: 1280, wave: 'sine', toneVol: 0.28, toneDecay: 8,
    noiseF0: 520, noiseF1: 2600, noiseQ: 3.2, noiseVol: 0.42, noiseDecay: 9,
    gain: 0.66,
  },
  radar_ping: {
    label: '雷达/地理定位声呐',
    family: '科技扫描',
    dur: 0.34,
    f0: 1046.5, f1: 1040, wave: 'sine', toneVol: 0.46, toneDecay: 8,
    f2: 2093, f2Vol: 0.14, f2Delay: 0.0, f2Decay: 12,
    gain: 0.68,
  },
  data_flow: {
    label: '飞线/数据脉冲汇聚',
    family: '科技扫描',
    dur: 0.24,
    f0: 420, f1: 880, wave: 'sine', toneVol: 0.26, toneDecay: 11,
    noiseF0: 420, noiseF1: 1750, noiseQ: 2.0, noiseVol: 0.38, noiseDecay: 12,
    gain: 0.66,
  },
  meter_rise: {
    label: '曲线/仪表飙升滑音',
    family: '科技扫描',
    dur: 0.26,
    f0: 280, f1: 920, wave: 'triangle', toneVol: 0.34, toneDecay: 10,
    noiseF0: 700, noiseF1: 2100, noiseQ: 1.8, noiseVol: 0.22, noiseDecay: 13,
    gain: 0.64,
  },
  paper_rustle: {
    label: '纸页翻动/档案抽出',
    family: '纸媒机械',
    dur: 0.16,
    f0: 0, f1: 0, wave: 'sine', toneVol: 0, toneDecay: 10,
    noiseF0: 1500, noiseF1: 3100, noiseQ: 0.9, noiseVol: 0.52, noiseDecay: 18,
    gain: 0.66,
  },
  paper_tear: {
    label: '锯齿撕纸/揭条拉响',
    family: '纸媒机械',
    dur: 0.22,
    f0: 240, f1: 120, wave: 'triangle', toneVol: 0.15, toneDecay: 20,
    noiseF0: 1100, noiseF1: 2900, noiseQ: 1.5, noiseVol: 0.58, noiseDecay: 15,
    pulseHz: 26,
    gain: 0.74,
  },
  pen_scribble: {
    label: '马克笔/荧光涂抹运笔',
    family: '纸媒机械',
    dur: 0.17,
    f0: 0, f1: 0, wave: 'sine', toneVol: 0, toneDecay: 10,
    noiseF0: 1400, noiseF1: 2400, noiseQ: 2.2, noiseVol: 0.46, noiseDecay: 16,
    gain: 0.60,
  },
  gear_ratchet: {
    label: '齿轮棘轮/钢珠机械卡扣',
    family: '纸媒机械',
    dur: 0.068,
    f0: 1450, f1: 480, wave: 'triangle', toneVol: 0.42, toneDecay: 44,
    noiseF0: 2600, noiseF1: 1100, noiseQ: 1.7, noiseVol: 0.36, noiseDecay: 55,
    gain: 0.72,
  },
  shutter_snap: {
    label: '相机快门/光圈咔嚓',
    family: '电影光学',
    dur: 0.11,
    f0: 920, f1: 280, wave: 'triangle', toneVol: 0.32, toneDecay: 45,
    noiseF0: 2800, noiseF1: 950, noiseQ: 1.4, noiseVol: 0.48, noiseDecay: 48,
    f2: 1250, f2End: 420, f2Vol: 0.28, f2Delay: 0.042, f2Decay: 52,
    gain: 0.76,
  },
  tape_rewind: {
    label: '磁带/胶片倒带声',
    family: '电影光学',
    dur: 0.30,
    f0: 920, f1: 340, wave: 'sawtooth', toneVol: 0.22, toneDecay: 7,
    noiseF0: 2200, noiseF1: 950, noiseQ: 1.5, noiseVol: 0.38, noiseDecay: 9,
    gain: 0.68,
  },
  tv_poweroff: {
    label: 'CRT 电视关机闪灭',
    family: '电影光学',
    dur: 0.28,
    f0: 3200, f1: 140, wave: 'sine', toneVol: 0.38, toneDecay: 12,
    f2: 110, f2End: 45, f2Vol: 0.48, f2Delay: 0.04, f2Decay: 16,
    gain: 0.74,
  },
  curtain_whoosh: {
    label: '幕门滑开/甩镜气浪',
    family: '电影光学',
    dur: 0.26,
    f0: 140, f1: 72, wave: 'sine', toneVol: 0.30, toneDecay: 12,
    noiseF0: 260, noiseF1: 1550, noiseQ: 1.1, noiseVol: 0.56, noiseDecay: 11,
    gain: 0.74,
  },
};

export function synthSamples(spec, sampleRate = SAMPLE_RATE) {
  const n = Math.max(1, Math.floor(sampleRate * spec.dur));
  const out = new Float32Array(n);
  let seed = 1337;

  // Two-pole biquad state for bandpass filtering white noise
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  let phase1 = 0, phase2 = 0, phase3 = 0;

  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const p = t / spec.dur;
    const attack = Math.min(1, t / 0.003);
    const tail = Math.min(1, (spec.dur - t) / 0.008);
    const gate = spec.pulseHz ? (0.45 + 0.55 * Math.max(0, Math.sin(2 * Math.PI * spec.pulseHz * t))) : 1;

    let s = 0;

    // Primary oscillator
    if (spec.f0 > 0 && spec.toneVol > 0) {
      const freq = spec.f1 && spec.f1 !== spec.f0
        ? spec.f0 * Math.pow(spec.f1 / spec.f0, Math.min(1, p * 1.35))
        : spec.f0;
      phase1 += (2 * Math.PI * freq) / sampleRate;
      const env1 = Math.exp(-t * (spec.toneDecay || 18));
      let oscVal = 0;
      if (spec.wave === 'triangle') {
        oscVal = (2 / Math.PI) * Math.asin(Math.sin(phase1));
      } else if (spec.wave === 'sawtooth') {
        oscVal = ((phase1 / Math.PI) % 2) - 1;
      } else {
        oscVal = Math.sin(phase1);
      }
      s += oscVal * spec.toneVol * env1 * gate;
    }

    // Secondary harmonic / chime partial
    if (spec.f2 && t >= (spec.f2Delay || 0)) {
      const dt2 = t - (spec.f2Delay || 0);
      const p2 = dt2 / Math.max(0.01, spec.dur - (spec.f2Delay || 0));
      const f2Now = spec.f2End ? spec.f2 * Math.pow(spec.f2End / spec.f2, p2) : spec.f2;
      phase2 += (2 * Math.PI * f2Now) / sampleRate;
      const env2 = Math.exp(-dt2 * (spec.f2Decay || 16));
      s += Math.sin(phase2) * (spec.f2Vol || 0.2) * env2;
    }

    // Tertiary metallic shimmer
    if (spec.f3 && t >= (spec.f3Delay || 0)) {
      const dt3 = t - (spec.f3Delay || 0);
      phase3 += (2 * Math.PI * spec.f3) / sampleRate;
      const env3 = Math.exp(-dt3 * (spec.f3Decay || 20));
      s += Math.sin(phase3) * (spec.f3Vol || 0.12) * env3;
    }

    // Bandpass-filtered deterministic noise layer
    if (spec.noiseVol > 0) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const white = (seed / 4294967296) * 2 - 1;
      const nf = spec.noiseF0 * Math.pow(spec.noiseF1 / spec.noiseF0, p);
      const w0 = (2 * Math.PI * Math.min(nf, sampleRate * 0.42)) / sampleRate;
      const alpha = Math.sin(w0) / (2 * (spec.noiseQ || 1.4));
      const b0 = alpha, b1 = 0, b2 = -alpha;
      const a0 = 1 + alpha, a1 = -2 * Math.cos(w0), a2 = 1 - alpha;
      const yn = (b0 * white + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
      x2 = x1; x1 = white; y2 = y1; y1 = yn;
      const nEnv = Math.exp(-t * (spec.noiseDecay || 20));
      s += yn * spec.noiseVol * nEnv * gate;
    }

    // Soft saturation + headroom scaling
    out[i] = Math.tanh(s * 1.15) * attack * tail * (spec.gain || 0.72);
  }

  // Peak normalize to -3 dBFS (0.707)
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(out[i]);
    if (a > peak) peak = a;
  }
  const targetPeak = 0.707 * (spec.gain || 0.75);
  if (peak > 0.001) {
    const scale = Math.min(2.2, targetPeak / peak);
    for (let i = 0; i < n; i++) out[i] *= scale;
  }
  return out;
}

export function encodeWavBuffer(samples, sampleRate = SAMPLE_RATE) {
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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const manifest = [];
  for (const [name, spec] of Object.entries(SFX_SPECS)) {
    const samples = synthSamples(spec);
    const wav = encodeWavBuffer(samples);
    const outPath = path.join(OUT_DIR, `${name}.wav`);
    fs.writeFileSync(outPath, wav);
    manifest.push({
      name,
      label: spec.label,
      family: spec.family,
      durationMs: Math.round(spec.dur * 1000),
      bytes: wav.length,
      file: `assets/sfx/${name}.wav`,
    });
  }
  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify({ sampleRate: SAMPLE_RATE, count: manifest.length, items: manifest }, null, 2));
  console.log(`[build-sfx] Generated ${manifest.length} lossless WAV files in assets/sfx/`);
}
