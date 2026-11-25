(function () {
  'use strict';

  var params = new URLSearchParams(window.location.search);
  var isEmbed = params.get('embed') === '1';
  var isPoster = params.get('poster') === '1';
  var explicitTime = params.has('t') ? parseFloat(params.get('t')) : null;
  var isFrozen = isPoster || (explicitTime !== null && !isNaN(explicitTime));

  if (isEmbed) document.body.classList.add('embed');
  if (isFrozen) document.body.classList.add('frozen');

  // 创建标准 16:9 缩放容器
  var viewport = document.createElement('div');
  viewport.className = 'tsk-viewport';
  var stage = document.getElementById('stage');
  if (!stage) {
    stage = document.createElement('div');
    stage.id = 'stage';
  }
  if (stage.parentNode !== viewport) {
    viewport.appendChild(stage);
    document.body.insertBefore(viewport, document.body.firstChild);
  }

  function layoutStage() {
    var vw = viewport.clientWidth || window.innerWidth;
    var vh = viewport.clientHeight - (isEmbed || isFrozen ? 0 : 48);
    if (vh <= 0) vh = window.innerHeight;
    var scale = Math.min(vw / 960, vh / 540);
    if (!isEmbed && !isFrozen) scale = Math.min(scale, 1.35);
    stage.style.transform = 'scale(' + Math.max(0.1, scale).toFixed(4) + ')';
  }

  window.addEventListener('resize', layoutStage);
  if (window.ResizeObserver) {
    new ResizeObserver(layoutStage).observe(viewport);
  }
  layoutStage();

  // 缓动工具集（与 Remotion 组件命名对齐）
  var ease = {
    clamp01: function (x) {
      return x < 0 ? 0 : x > 1 ? 1 : x;
    },
    lerp: function (a, b, p) {
      return a + (b - a) * p;
    },
    tw: function (t, t0, d, easeFn) {
      var p = d <= 0 ? (t >= t0 ? 1 : 0) : ease.clamp01((t - t0) / d);
      return easeFn ? easeFn(p) : p;
    },
    linear: function (x) {
      return x;
    },
    outCubic: function (x) {
      var p = ease.clamp01(x);
      return 1 - Math.pow(1 - p, 3);
    },
    inOutCubic: function (x) {
      var p = ease.clamp01(x);
      return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    },
    outQuart: function (x) {
      var p = ease.clamp01(x);
      return 1 - Math.pow(1 - p, 4);
    },
    outBack: function (x) {
      var p = ease.clamp01(x);
      var c1 = 1.70158;
      var c3 = c1 + 1;
      return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
    },
    spring: function (t, t0, stiffness, damping) {
      var dt = t - t0;
      if (dt <= 0) return 0;
      var k = stiffness || 180;
      var c = damping || 16;
      var w0 = Math.sqrt(k);
      var zeta = c / (2 * w0);
      if (zeta < 1) {
        var wd = w0 * Math.sqrt(1 - zeta * zeta);
        return ease.clamp01(1 - Math.exp(-zeta * w0 * dt) * (Math.cos(wd * dt) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * dt)));
      }
      return ease.clamp01(1 - Math.exp(-w0 * dt) * (1 + w0 * dt));
    }
  };

  // 构建极简控制栏
  var controls = document.createElement('div');
  controls.className = 'tsk-controls';
  controls.innerHTML =
    '<button class="tsk-btn" data-act="toggle" title="播放/暂停">⏸ 暂停</button>' +
    '<button class="tsk-btn" data-act="replay" title="从头重播">↺ 重播</button>' +
    '<button class="tsk-btn" data-act="speed" title="切换倍速">1.0x</button>' +
    '<div class="tsk-progress-wrap" data-act="scrub"><div class="tsk-progress-track"><div class="tsk-progress-fill"></div></div></div>' +
    '<span class="tsk-time">0.0s / 4.0s</span>' +
    '<button class="tsk-btn" data-act="sound" title="开关拟音">🔇 静音</button>';
  document.body.appendChild(controls);

  var toggleBtn = controls.querySelector('[data-act="toggle"]');
  var replayBtn = controls.querySelector('[data-act="replay"]');
  var speedBtn = controls.querySelector('[data-act="speed"]');
  var soundBtn = controls.querySelector('[data-act="sound"]');
  var scrubWrap = controls.querySelector('[data-act="scrub"]');
  var fillEl = controls.querySelector('.tsk-progress-fill');
  var timeEl = controls.querySelector('.tsk-time');

  var state = {
    spec: null,
    playing: !isFrozen,
    speed: 1,
    t: 0,
    lastTs: null,
    firedCues: {},
    speeds: [0.5, 1, 1.5],
    speedIdx: 1
  };

  function updateUI() {
    var dur = state.spec ? state.spec.duration : 4;
    var pct = dur > 0 ? Math.min(100, Math.max(0, (state.t / dur) * 100)) : 0;
    fillEl.style.width = pct.toFixed(2) + '%';
    timeEl.textContent = state.t.toFixed(1) + 's / ' + dur.toFixed(1) + 's';
    toggleBtn.textContent = state.playing ? '⏸ 暂停' : '▶ 播放';
    speedBtn.textContent = state.speed.toFixed(1) + 'x';
    if (window.SFX) {
      var m = window.SFX.isMuted();
      soundBtn.textContent = m ? '🔇 静音' : '🔊 拟音';
      soundBtn.classList.toggle('active', !m);
    }
  }

  function renderFrame(dtAdvance) {
    if (!state.spec) return;
    var dur = state.spec.duration;
    var fps = state.spec.fps || 30;
    if (dtAdvance > 0) {
      var prevT = state.t;
      var nextT = state.t + dtAdvance * state.speed;
      if (nextT >= dur) {
        state.t = nextT % dur;
        state.firedCues = {};
      } else {
        state.t = nextT;
        var cues = state.spec.cues || [];
        for (var i = 0; i < cues.length; i++) {
          var c = cues[i];
          var key = i + '@' + c.t;
          if (!state.firedCues[key] && c.t >= prevT && c.t <= state.t && window.SFX) {
            state.firedCues[key] = true;
            window.SFX.play(c.name, c);
          }
        }
      }
    }
    var progress = dur > 0 ? ease.clamp01(state.t / dur) : 0;
    var frame = Math.round(state.t * fps);
    state.spec.render(state.t, progress, frame, stage);
    updateUI();
  }

  function loop(ts) {
    if (state.lastTs === null) state.lastTs = ts;
    var dt = Math.min(0.1, (ts - state.lastTs) / 1000);
    state.lastTs = ts;
    if (state.playing) {
      renderFrame(dt);
    }
    requestAnimationFrame(loop);
  }

  toggleBtn.addEventListener('click', function () {
    state.playing = !state.playing;
    state.lastTs = null;
    updateUI();
  });

  replayBtn.addEventListener('click', function () {
    state.t = 0;
    state.firedCues = {};
    state.playing = true;
    state.lastTs = null;
    if (window.SFX) window.SFX.unlock();
    renderFrame(0);
  });

  speedBtn.addEventListener('click', function () {
    state.speedIdx = (state.speedIdx + 1) % state.speeds.length;
    state.speed = state.speeds[state.speedIdx];
    updateUI();
  });

  soundBtn.addEventListener('click', function () {
    if (!window.SFX) return;
    window.SFX.setMuted(!window.SFX.isMuted());
    updateUI();
  });

  scrubWrap.addEventListener('click', function (e) {
    if (!state.spec) return;
    var rect = scrubWrap.getBoundingClientRect();
    var ratio = ease.clamp01((e.clientX - rect.left) / Math.max(1, rect.width));
    state.t = ratio * state.spec.duration;
    state.firedCues = {};
    renderFrame(0);
  });

  window.addEventListener('message', function (ev) {
    var msg = ev && ev.data;
    if (!msg || typeof msg.type !== 'string') return;
    if (msg.type === 'demo:pause') {
      state.playing = false;
      updateUI();
    } else if (msg.type === 'demo:play') {
      if (!isFrozen) {
        state.playing = true;
        state.lastTs = null;
        updateUI();
      }
    } else if (msg.type === 'demo:replay') {
      state.t = 0;
      state.firedCues = {};
      state.playing = true;
      state.lastTs = null;
      renderFrame(0);
    } else if (msg.type === 'demo:mute' && window.SFX) {
      window.SFX.setMuted(true);
      updateUI();
    } else if (msg.type === 'demo:unmute' && window.SFX) {
      window.SFX.setMuted(false);
      updateUI();
    }
  });

  window.DemoShell = {
    ease: ease,
    stage: stage,
    register: function (spec) {
      state.spec = spec;
      if (typeof spec.setup === 'function') {
        spec.setup(stage);
      }
      if (explicitTime !== null && !isNaN(explicitTime)) {
        state.t = Math.min(spec.duration, Math.max(0, explicitTime));
      } else if (isPoster) {
        state.t = spec.duration * 0.72;
      } else if (isEmbed) {
        state.t = spec.duration * 0.65;
      } else {
        state.t = 0;
      }
      renderFrame(0);
      if (!isFrozen) {
        requestAnimationFrame(loop);
      }
    }
  };
})();
