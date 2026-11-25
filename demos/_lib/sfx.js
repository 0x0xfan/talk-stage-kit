(function () {
  'use strict';

  var AudioCtx = window.AudioContext || window.webkitAudioContext;
  var ctx = null;
  var muted = true;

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

  function makeNoiseBuffer(ac, durSec) {
    var len = Math.max(1, Math.floor(ac.sampleRate * durSec));
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var data = buf.getChannelData(0);
    // 确定性线性同余伪随机生成噪声，避免无谓波动
    var seed = 1337;
    for (var i = 0; i < len; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      data[i] = (seed / 4294967296) * 2 - 1;
    }
    return buf;
  }

  function playTone(ac, opts) {
    var now = ac.currentTime;
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(opts.f0, now);
    if (opts.f1) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.f1), now + opts.dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(opts.vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + opts.dur + 0.02);
  }

  function playFilteredNoise(ac, opts) {
    var now = ac.currentTime;
    var src = ac.createBufferSource();
    src.buffer = makeNoiseBuffer(ac, opts.dur);
    var filter = ac.createBiquadFilter();
    filter.type = opts.filterType || 'bandpass';
    filter.frequency.setValueAtTime(opts.f0, now);
    if (opts.f1) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.f1), now + opts.dur);
    }
    filter.Q.value = opts.q || 1.4;
    var gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(opts.vol, now + Math.min(0.02, opts.dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
    src.stop(now + opts.dur + 0.02);
  }

  var SFX = {
    isMuted: function () {
      return muted;
    },
    setMuted: function (v) {
      muted = Boolean(v);
      if (!muted) ensureCtx();
    },
    unlock: function () {
      ensureCtx();
    },
    play: function (name, opts) {
      if (muted) return;
      var ac = ensureCtx();
      if (!ac) return;
      var volScale = opts && typeof opts.vol === 'number' ? opts.vol : 1;
      switch (name) {
        case 'pop':
          playTone(ac, { type: 'sine', f0: 420, f1: 760, dur: 0.075, vol: 0.14 * volScale });
          break;
        case 'click':
        case 'tick':
          playTone(ac, { type: 'triangle', f0: 980, f1: 360, dur: 0.04, vol: 0.12 * volScale });
          break;
        case 'stamp':
          playTone(ac, { type: 'triangle', f0: 190, f1: 68, dur: 0.14, vol: 0.22 * volScale });
          playFilteredNoise(ac, { filterType: 'lowpass', f0: 900, f1: 240, dur: 0.09, q: 0.8, vol: 0.12 * volScale });
          break;
        case 'ding':
        case 'chime':
          playTone(ac, { type: 'sine', f0: 880, f1: 1320, dur: 0.24, vol: 0.12 * volScale });
          break;
        case 'swipe':
        case 'whoosh':
          playFilteredNoise(ac, { filterType: 'bandpass', f0: 320, f1: 1450, dur: 0.18, q: 1.3, vol: 0.14 * volScale });
          break;
        default:
          playTone(ac, { type: 'sine', f0: 520, f1: 680, dur: 0.06, vol: 0.08 * volScale });
      }
    }
  };

  window.SFX = SFX;
})();
