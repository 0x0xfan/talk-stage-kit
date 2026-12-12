(function () {
  'use strict';

  var AudioCtx = window.AudioContext || window.webkitAudioContext;
  var ctx = null;
  var muted = true;
  var masterVolume = 1.0;
  var bufferCache = {};

  var SAMPLE_RATE = 22050;

  var PRESETS = {
    key_mech: { dur: 0.048, f0: 620, f1: 190, wave: 'triangle', toneVol: 0.34, toneDecay: 58, noiseF0: 2800, noiseF1: 1400, noiseQ: 1.5, noiseVol: 0.48, noiseDecay: 72, gain: 0.72 },
    key_enter: { dur: 0.088, f0: 380, f1: 110, wave: 'triangle', toneVol: 0.48, toneDecay: 34, noiseF0: 2100, noiseF1: 800, noiseQ: 1.3, noiseVol: 0.38, noiseDecay: 44, f2: 960, f2Vol: 0.18, f2Delay: 0.014, f2Decay: 55, gain: 0.78 },
    type_backspace: { dur: 0.042, f0: 460, f1: 150, wave: 'sine', toneVol: 0.32, toneDecay: 65, noiseF0: 1800, noiseF1: 900, noiseQ: 1.8, noiseVol: 0.34, noiseDecay: 80, gain: 0.65 },
    receipt_feed: { dur: 0.075, f0: 950, f1: 320, wave: 'triangle', toneVol: 0.24, toneDecay: 46, noiseF0: 3200, noiseF1: 1800, noiseQ: 1.6, noiseVol: 0.45, noiseDecay: 38, gain: 0.68 },
    num_tick: { dur: 0.036, f0: 1320, f1: 880, wave: 'sine', toneVol: 0.42, toneDecay: 72, noiseF0: 3400, noiseF1: 2200, noiseQ: 2.0, noiseVol: 0.18, noiseDecay: 95, gain: 0.62 },
    reel_stop: { dur: 0.095, f0: 320, f1: 92, wave: 'triangle', toneVol: 0.56, toneDecay: 30, f2: 1480, f2End: 740, f2Vol: 0.26, f2Decay: 48, noiseF0: 1900, noiseF1: 700, noiseQ: 1.4, noiseVol: 0.28, noiseDecay: 52, gain: 0.80 },
    coin_cash: { dur: 0.28, f0: 1318.5, f1: 1318.5, wave: 'sine', toneVol: 0.38, toneDecay: 12, f2: 1760, f2Vol: 0.42, f2Delay: 0.055, f2Decay: 10, f3: 3520, f3Vol: 0.14, f3Delay: 0.055, f3Decay: 18, gain: 0.72 },
    calc_press: { dur: 0.055, f0: 760, f1: 240, wave: 'sine', toneVol: 0.46, toneDecay: 52, noiseF0: 1500, noiseF1: 850, noiseQ: 1.4, noiseVol: 0.26, noiseDecay: 68, gain: 0.70 },
    msg_bubble: { dur: 0.13, f0: 523.25, f1: 784, wave: 'sine', toneVol: 0.48, toneDecay: 22, f2: 1046.5, f2Vol: 0.16, f2Delay: 0.015, f2Decay: 28, gain: 0.68 },
    toast_notify: { dur: 0.22, f0: 880, f1: 880, wave: 'sine', toneVol: 0.38, toneDecay: 14, f2: 1318.5, f2Vol: 0.34, f2Delay: 0.032, f2Decay: 12, gain: 0.68 },
    mouse_click: { dur: 0.038, f0: 1100, f1: 340, wave: 'triangle', toneVol: 0.32, toneDecay: 74, noiseF0: 2500, noiseF1: 1100, noiseQ: 1.7, noiseVol: 0.44, noiseDecay: 86, gain: 0.68 },
    check_ok: { dur: 0.20, f0: 659.25, f1: 659.25, wave: 'sine', toneVol: 0.38, toneDecay: 18, f2: 987.77, f2Vol: 0.40, f2Delay: 0.055, f2Decay: 13, gain: 0.70 },
    stamp_thud: { dur: 0.22, f0: 175, f1: 46, wave: 'triangle', toneVol: 0.72, toneDecay: 16, noiseF0: 950, noiseF1: 210, noiseQ: 0.9, noiseVol: 0.46, noiseDecay: 24, gain: 0.88 },
    alert_warn: { dur: 0.26, f0: 620, f1: 520, wave: 'triangle', toneVol: 0.44, toneDecay: 12, f2: 310, f2Vol: 0.22, f2Delay: 0.0, f2Decay: 14, pulseHz: 11, gain: 0.74 },
    spark_zap: { dur: 0.16, f0: 980, f1: 140, wave: 'sawtooth', toneVol: 0.28, toneDecay: 24, noiseF0: 4200, noiseF1: 900, noiseQ: 1.6, noiseVol: 0.56, noiseDecay: 22, gain: 0.76 },
    glass_shatter: { dur: 0.26, f0: 3100, f1: 1800, wave: 'sine', toneVol: 0.22, toneDecay: 18, f2: 4700, f2Vol: 0.18, f2Delay: 0.012, f2Decay: 20, noiseF0: 4800, noiseF1: 1700, noiseQ: 1.2, noiseVol: 0.58, noiseDecay: 16, gain: 0.78 },
    heavy_press: { dur: 0.28, f0: 120, f1: 36, wave: 'sine', toneVol: 0.78, toneDecay: 12, noiseF0: 620, noiseF1: 140, noiseQ: 0.85, noiseVol: 0.44, noiseDecay: 18, gain: 0.90 },
    scan_laser: { dur: 0.28, f0: 540, f1: 1280, wave: 'sine', toneVol: 0.28, toneDecay: 8, noiseF0: 520, noiseF1: 2600, noiseQ: 3.2, noiseVol: 0.42, noiseDecay: 9, gain: 0.66 },
    radar_ping: { dur: 0.34, f0: 1046.5, f1: 1040, wave: 'sine', toneVol: 0.46, toneDecay: 8, f2: 2093, f2Vol: 0.14, f2Delay: 0.0, f2Decay: 12, gain: 0.68 },
    data_flow: { dur: 0.24, f0: 420, f1: 880, wave: 'sine', toneVol: 0.26, toneDecay: 11, noiseF0: 420, noiseF1: 1750, noiseQ: 2.0, noiseVol: 0.38, noiseDecay: 12, gain: 0.66 },
    meter_rise: { dur: 0.26, f0: 280, f1: 920, wave: 'triangle', toneVol: 0.34, toneDecay: 10, noiseF0: 700, noiseF1: 2100, noiseQ: 1.8, noiseVol: 0.22, noiseDecay: 13, gain: 0.64 },
    paper_rustle: { dur: 0.16, f0: 0, f1: 0, wave: 'sine', toneVol: 0, toneDecay: 10, noiseF0: 1500, noiseF1: 3100, noiseQ: 0.9, noiseVol: 0.52, noiseDecay: 18, gain: 0.66 },
    paper_tear: { dur: 0.22, f0: 240, f1: 120, wave: 'triangle', toneVol: 0.15, toneDecay: 20, noiseF0: 1100, noiseF1: 2900, noiseQ: 1.5, noiseVol: 0.58, noiseDecay: 15, pulseHz: 26, gain: 0.74 },
    pen_scribble: { dur: 0.17, f0: 0, f1: 0, wave: 'sine', toneVol: 0, toneDecay: 10, noiseF0: 1400, noiseF1: 2400, noiseQ: 2.2, noiseVol: 0.46, noiseDecay: 16, gain: 0.60 },
    gear_ratchet: { dur: 0.068, f0: 1450, f1: 480, wave: 'triangle', toneVol: 0.42, toneDecay: 44, noiseF0: 2600, noiseF1: 1100, noiseQ: 1.7, noiseVol: 0.36, noiseDecay: 55, gain: 0.72 },
    shutter_snap: { dur: 0.11, f0: 920, f1: 280, wave: 'triangle', toneVol: 0.32, toneDecay: 45, noiseF0: 2800, noiseF1: 950, noiseQ: 1.4, noiseVol: 0.48, noiseDecay: 48, f2: 1250, f2End: 420, f2Vol: 0.28, f2Delay: 0.042, f2Decay: 52, gain: 0.76 },
    tape_rewind: { dur: 0.30, f0: 920, f1: 340, wave: 'sawtooth', toneVol: 0.22, toneDecay: 7, noiseF0: 2200, noiseF1: 950, noiseQ: 1.5, noiseVol: 0.38, noiseDecay: 9, gain: 0.68 },
    tv_poweroff: { dur: 0.28, f0: 3200, f1: 140, wave: 'sine', toneVol: 0.38, toneDecay: 12, f2: 110, f2End: 45, f2Vol: 0.48, f2Delay: 0.04, f2Decay: 16, gain: 0.74 },
    curtain_whoosh: { dur: 0.26, f0: 140, f1: 72, wave: 'sine', toneVol: 0.30, toneDecay: 12, noiseF0: 260, noiseF1: 1550, noiseQ: 1.1, noiseVol: 0.56, noiseDecay: 11, gain: 0.74 }
  };

  var ALIASES = {
    pop: 'msg_bubble',
    click: 'mouse_click',
    tick: 'num_tick',
    stamp: 'stamp_thud',
    ding: 'check_ok',
    chime: 'toast_notify',
    swipe: 'paper_rustle',
    whoosh: 'curtain_whoosh'
  };

  function resolvePresetName(name) {
    if (PRESETS[name]) return name;
    if (ALIASES[name]) return ALIASES[name];
    return 'toast_notify';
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

  function buildBuffer(ac, presetName) {
    if (bufferCache[presetName]) return bufferCache[presetName];
    var spec = PRESETS[presetName];
    var sr = SAMPLE_RATE;
    var n = Math.max(1, Math.floor(sr * spec.dur));
    var buf = ac.createBuffer(1, n, sr);
    var out = buf.getChannelData(0);
    var seed = 1337;
    var x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    var phase1 = 0, phase2 = 0, phase3 = 0;

    for (var i = 0; i < n; i++) {
      var t = i / sr;
      var p = t / spec.dur;
      var attack = Math.min(1, t / 0.003);
      var tail = Math.min(1, (spec.dur - t) / 0.008);
      var gate = spec.pulseHz ? (0.45 + 0.55 * Math.max(0, Math.sin(2 * Math.PI * spec.pulseHz * t))) : 1;
      var s = 0;

      if (spec.f0 > 0 && spec.toneVol > 0) {
        var freq = (spec.f1 && spec.f1 !== spec.f0)
          ? spec.f0 * Math.pow(spec.f1 / spec.f0, Math.min(1, p * 1.35))
          : spec.f0;
        phase1 += (2 * Math.PI * freq) / sr;
        var env1 = Math.exp(-t * (spec.toneDecay || 18));
        var oscVal = 0;
        if (spec.wave === 'triangle') {
          oscVal = (2 / Math.PI) * Math.asin(Math.sin(phase1));
        } else if (spec.wave === 'sawtooth') {
          oscVal = ((phase1 / Math.PI) % 2) - 1;
        } else {
          oscVal = Math.sin(phase1);
        }
        s += oscVal * spec.toneVol * env1 * gate;
      }

      if (spec.f2 && t >= (spec.f2Delay || 0)) {
        var dt2 = t - (spec.f2Delay || 0);
        var p2 = dt2 / Math.max(0.01, spec.dur - (spec.f2Delay || 0));
        var f2Now = spec.f2End ? spec.f2 * Math.pow(spec.f2End / spec.f2, p2) : spec.f2;
        phase2 += (2 * Math.PI * f2Now) / sr;
        var env2 = Math.exp(-dt2 * (spec.f2Decay || 16));
        s += Math.sin(phase2) * (spec.f2Vol || 0.2) * env2;
      }

      if (spec.f3 && t >= (spec.f3Delay || 0)) {
        var dt3 = t - (spec.f3Delay || 0);
        phase3 += (2 * Math.PI * spec.f3) / sr;
        var env3 = Math.exp(-dt3 * (spec.f3Decay || 20));
        s += Math.sin(phase3) * (spec.f3Vol || 0.12) * env3;
      }

      if (spec.noiseVol > 0) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        var white = (seed / 4294967296) * 2 - 1;
        var nf = spec.noiseF0 * Math.pow(spec.noiseF1 / spec.noiseF0, p);
        var w0 = (2 * Math.PI * Math.min(nf, sr * 0.42)) / sr;
        var alpha = Math.sin(w0) / (2 * (spec.noiseQ || 1.4));
        var b0 = alpha, b1 = 0, b2 = -alpha;
        var a0 = 1 + alpha, a1 = -2 * Math.cos(w0), a2 = 1 - alpha;
        var yn = (b0 * white + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
        x2 = x1; x1 = white; y2 = y1; y1 = yn;
        var nEnv = Math.exp(-t * (spec.noiseDecay || 20));
        s += yn * spec.noiseVol * nEnv * gate;
      }

      out[i] = Math.tanh(s * 1.15) * attack * tail * (spec.gain || 0.72);
    }

    var peak = 0;
    for (var j = 0; j < n; j++) {
      var a = Math.abs(out[j]);
      if (a > peak) peak = a;
    }
    var targetPeak = 0.707 * (spec.gain || 0.75);
    if (peak > 0.001) {
      var scale = Math.min(2.2, targetPeak / peak);
      for (var k = 0; k < n; k++) out[k] *= scale;
    }

    bufferCache[presetName] = buf;
    return buf;
  }

  var SFX = {
    PRESETS: PRESETS,
    isMuted: function () {
      return muted;
    },
    getVolume: function () {
      return masterVolume;
    },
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
      if (!muted) ensureCtx();
    },
    unlock: function () {
      return ensureCtx();
    },
    play: function (name, opts) {
      if (muted || masterVolume <= 0) return;
      var ac = ensureCtx();
      if (!ac) return;
      var presetName = resolvePresetName(name);
      var buf = buildBuffer(ac, presetName);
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
  };

  window.SFX = SFX;
})();
