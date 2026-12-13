(function () {
  'use strict';

  var CAT = window.TALK_STAGE_CATALOG || { cards: [], skins: [], carries: [], subtitles: [] };
  var cards = CAT.cards || [];
  var skins = CAT.skins || [];
  var carries = CAT.carries || [];
  var subtitles = CAT.subtitles || [];

  var state = {
    plan: {
      version: '2.5.0',
      title: 'SRT 透明动效叠加工程',
      aspect: '16:9',
      fps: 30,
      skinId: 'S01',
      subtitleStyleId: 'SUB03',
      alphaBackground: true,
      cues: [],
      items: []
    },
    prefs: { defaultSfxVolume: 0.56, defaultMuted: false, favoriteCards: [], blockedCards: [] },
    selectedId: '',
    timeMs: 0,
    playing: false,
    safeZone: false,
    lastRafTs: null,
    pollTimer: null
  };

  var $ = function (id) { return document.getElementById(id); };
  var aspectSel = $('aspectSel'), skinSel = $('skinSel'), subSel = $('subSel');
  var srtInput = $('srtInput'), cueStats = $('cueStats'), beatList = $('beatList');
  var stageFrame = $('stageFrame'), stageIframe = $('stageIframe'), refVideo = $('refVideo');
  var safeZone = $('safeZone'), szBotLabel = $('szBotLabel'), scrubber = $('scrubber');
  var timecodeEl = $('timecodeEl'), tlTracks = $('tlTracks'), trackCards = $('trackCards'), trackSubs = $('trackSubs'), tlPlayhead = $('tlPlayhead');
  var wbToast = $('wbToast');

  var toastTimer = null;
  function toast(msg) {
    wbToast.textContent = msg;
    wbToast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { wbToast.classList.remove('show'); }, 1900);
  }

  function fmtTime(ms) {
    var sec = Math.max(0, ms / 1000);
    var m = Math.floor(sec / 60);
    var s = (sec % 60).toFixed(1);
    return String(m).padStart(2, '0') + ':' + (s.length < 4 ? '0' + s : s);
  }

  function totalDurationMs() {
    var maxItem = Math.max(0, ...(state.plan.items || []).map(function (i) { return i.endMs || 0; }));
    var maxCue = Math.max(0, ...(state.plan.cues || []).map(function (c) { return c.endMs || 0; }));
    return Math.max(4000, maxItem, maxCue);
  }

  function selectedItem() {
    return (state.plan.items || []).find(function (i) { return i.id === state.selectedId; }) || (state.plan.items || [])[0] || null;
  }

  function populateDropdowns() {
    skinSel.innerHTML = skins.map(function (s) {
      return '<option value="' + s.id + '">' + s.id + ' · ' + s.name + '</option>';
    }).join('');
    $('inpCardSkin').innerHTML = '<option value="">跟随全局皮肤</option>' + skinSel.innerHTML;

    subSel.innerHTML = subtitles.map(function (s) {
      return '<option value="' + s.id + '">' + s.id + ' · ' + s.name + '</option>';
    }).join('');

    $('inpCarry').innerHTML = '<option value="">无特殊衔接</option>' + carries.map(function (c) {
      return '<option value="' + c.id + '">' + c.id + ' · ' + c.name + '</option>';
    }).join('');
  }

  function layoutViewport() {
    var vp = $('viewport');
    var vw = Math.max(240, vp.clientWidth - 28);
    var vh = Math.max(200, vp.clientHeight - 28);
    var isPortrait = state.plan.aspect === '9:16';
    var ratio = isPortrait ? (9 / 16) : (16 / 9);
    var w = vw;
    var h = w / ratio;
    if (h > vh) { h = vh; w = h * ratio; }
    stageFrame.style.width = Math.round(w) + 'px';
    stageFrame.style.height = Math.round(h) + 'px';
    szBotLabel.style.height = isPortrait ? '19%' : '14%';
    szBotLabel.textContent = isPortrait ? '竖屏底部 360px 账号与文案遮挡保护带' : '底部字幕保护带（bottom 42~140px）';
  }

  function pushStageRender() {
    if (!stageIframe.contentWindow) return;
    var w = stageFrame.clientWidth || (state.plan.aspect === '9:16' ? 540 : 960);
    var h = stageFrame.clientHeight || (state.plan.aspect === '9:16' ? 960 : 540);
    stageIframe.contentWindow.postMessage({
      type: 'wb:render',
      plan: state.plan,
      timeMs: state.timeMs,
      width: w,
      height: h
    }, '*');
  }

  function syncVideoToTime() {
    if (refVideo.style.display === 'block' && refVideo.readyState >= 1) {
      var target = state.timeMs / 1000;
      if (Math.abs(refVideo.currentTime - target) > 0.08) {
        refVideo.currentTime = target;
      }
    }
  }

  function updateTransport() {
    var total = totalDurationMs();
    scrubber.max = String(total);
    scrubber.value = String(Math.round(state.timeMs));
    timecodeEl.textContent = fmtTime(state.timeMs) + ' / ' + fmtTime(total);
    tlPlayhead.style.left = Math.min(100, (state.timeMs / total) * 100).toFixed(3) + '%';
    $('btnPlayToggle').textContent = state.playing ? '⏸ 暂停' : '▶ 播放';
    pushStageRender();
    syncVideoToTime();
  }

  function renderBeatList() {
    var items = state.plan.items || [];
    cueStats.textContent = (state.plan.cues || []).length + ' 句 · ' + items.length + ' 卡';
    var favs = new Set(state.prefs.favoriteCards || []);
    beatList.innerHTML = items.map(function (it, idx) {
      var act = it.id === state.selectedId ? ' active' : '';
      var isFav = favs.has(it.cardSlug);
      return (
        '<div class="beat-card' + act + '" data-beat="' + it.id + '">' +
          '<div class="beat-row1">' +
            '<span>#' + (idx + 1) + ' ' + it.cardTitle + '</span>' +
            '<div>' +
              '<button class="beat-mini-act' + (isFav ? ' fav' : '') + '" data-fav="' + it.cardSlug + '" title="收藏首选此卡">★</button>' +
              '<button class="beat-mini-act" data-block="' + it.cardSlug + '" title="以后自动排卡跳过此卡">🚫</button>' +
            '</div>' +
          '</div>' +
          '<div class="beat-time">' + fmtTime(it.startMs) + ' → ' + fmtTime(it.endMs) + ' · ' + it.cardSlug + '</div>' +
          '<div class="beat-text">' + (it.beatText || '自定义节拍') + '</div>' +
        '</div>'
      );
    }).join('');

    beatList.querySelectorAll('[data-beat]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        if (e.target.closest('[data-fav]') || e.target.closest('[data-block]')) return;
        selectBeat(el.getAttribute('data-beat'), true);
      });
    });
    beatList.querySelectorAll('[data-fav]').forEach(function (btn) {
      btn.addEventListener('click', function () { togglePrefCard('favoriteCards', btn.getAttribute('data-fav')); });
    });
    beatList.querySelectorAll('[data-block]').forEach(function (btn) {
      btn.addEventListener('click', function () { togglePrefCard('blockedCards', btn.getAttribute('data-block')); });
    });
  }

  function renderCardPicker(selectedSlug) {
    var q = $('cardSearchInp').value.trim().toLowerCase();
    var filtered = cards.filter(function (c) {
      if (!q) return true;
      return [c.slug, c.title, c.category, c.style || '', c.summary].join(' ').toLowerCase().indexOf(q) !== -1;
    }).slice(0, 45);
    $('cardSearchList').innerHTML = filtered.map(function (c) {
      var sel = c.slug === selectedSlug ? ' sel' : '';
      return '<div class="pick-opt' + sel + '" data-pick-slug="' + c.slug + '"><span>' + c.title + '</span><span style="color:var(--dim);">' + c.category + '</span></div>';
    }).join('');
    $('cardSearchList').querySelectorAll('[data-pick-slug]').forEach(function (opt) {
      opt.addEventListener('click', function () {
        var it = selectedItem();
        if (!it) return;
        var c = cards.find(function (x) { return x.slug === opt.getAttribute('data-pick-slug'); });
        if (!c) return;
        it.cardSlug = c.slug;
        it.cardTitle = c.title;
        it.category = c.category;
        it.style = c.style;
        renderAllUi();
      });
    });
  }

  function renderInspector() {
    var it = selectedItem();
    if (!it) {
      $('selBeatBadge').textContent = '无节拍';
      return;
    }
    state.selectedId = it.id;
    $('selBeatBadge').textContent = it.id;
    $('selCardSlug').textContent = it.cardSlug;
    renderCardPicker(it.cardSlug);

    $('inpOverlayMode').value = it.overlayMode || 'overlay-card';
    $('inpCarry').value = it.carryId || '';
    $('inpStartMs').value = String(it.startMs);
    $('inpEndMs').value = String(it.endMs);
    $('inpX').value = String(it.x != null ? it.x : 50);
    $('lblX').textContent = $('inpX').value + '%';
    $('inpY').value = String(it.y != null ? it.y : 44);
    $('lblY').textContent = $('inpY').value + '%';
    $('inpScale').value = String(Math.round((it.scale != null ? it.scale : 0.72) * 100));
    $('lblScale').textContent = $('inpScale').value + '%';
    $('inpRadius').value = String(it.radius != null ? it.radius : 18);
    $('lblRadius').textContent = $('inpRadius').value;
    $('inpOpacity').value = String(Math.round((it.opacity != null ? it.opacity : 1) * 100));
    $('lblOpacity').textContent = $('inpOpacity').value + '%';
    $('inpCardSkin').value = it.skinId || '';
    $('inpBadgeLabel').value = it.badgeLabel || '';
    $('inpKeywords').value = (it.keywords || []).join(', ');
    var volPct = Math.round((it.sfxVolume != null ? it.sfxVolume : 0.56) * 100);
    $('inpSfxVol').value = String(volPct);
    $('lblSfxVol').textContent = volPct + '%';
    $('inpMuted').checked = Boolean(it.muted);
  }

  function renderTimeline() {
    var total = totalDurationMs();
    var cardHtml = '<span class="tl-tag">动效卡叠层轨</span>' + (state.plan.items || []).map(function (it) {
      var l = (it.startMs / total) * 100;
      var w = Math.max(2, ((it.endMs - it.startMs) / total) * 100);
      var act = it.id === state.selectedId ? ' active' : '';
      return '<div class="tl-clip' + act + '" data-tl-id="' + it.id + '" style="left:' + l.toFixed(2) + '%;width:' + w.toFixed(2) + '%;">' + it.cardTitle + '</div>';
    }).join('');
    trackCards.innerHTML = cardHtml;

    var subHtml = '<span class="tl-tag">SRT 动态字幕轨</span>' + (state.plan.cues || []).map(function (c) {
      var l = (c.startMs / total) * 100;
      var w = Math.max(1.5, ((c.endMs - c.startMs) / total) * 100);
      return '<div class="tl-sub-clip" style="left:' + l.toFixed(2) + '%;width:' + w.toFixed(2) + '%;">' + c.text + '</div>';
    }).join('');
    trackSubs.innerHTML = subHtml;

    trackCards.querySelectorAll('[data-tl-id]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.stopPropagation();
        selectBeat(el.getAttribute('data-tl-id'), true);
      });
    });
  }

  function renderAllUi() {
    aspectSel.value = state.plan.aspect || '16:9';
    skinSel.value = state.plan.skinId || 'S01';
    subSel.value = state.plan.subtitleStyleId || 'SUB03';
    layoutViewport();
    renderBeatList();
    renderInspector();
    renderTimeline();
    updateTransport();
  }

  function selectBeat(id, seekToMiddle) {
    state.selectedId = id;
    var it = selectedItem();
    if (it && seekToMiddle) {
      state.timeMs = it.startMs + Math.min(1400, (it.endMs - it.startMs) * 0.45);
    }
    renderBeatList();
    renderInspector();
    renderTimeline();
    updateTransport();
  }

  async function togglePrefCard(field, slug) {
    var list = new Set(state.prefs[field] || []);
    if (list.has(slug)) list.delete(slug);
    else list.add(slug);
    state.prefs[field] = Array.from(list);
    await fetch('/api/preferences', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state.prefs)
    });
    renderBeatList();
    toast(field === 'favoriteCards' ? '已更新收藏偏好：' + slug : '已更新屏蔽名单：' + slug);
  }

  async function runAutoSchedule() {
    var srtText = srtInput.value.trim();
    if (!srtText) {
      toast('请先粘贴或载入 .srt 字幕');
      return;
    }
    var res = await fetch('/api/auto-schedule', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        srtText: srtText,
        aspect: aspectSel.value,
        skinId: skinSel.value,
        subtitleStyleId: subSel.value
      })
    });
    state.plan = await res.json();
    state.selectedId = (state.plan.items[0] && state.plan.items[0].id) || '';
    state.timeMs = state.plan.items[0] ? Math.min(1200, state.plan.items[0].endMs * 0.4) : 0;
    renderAllUi();
    toast('⚡ 已按模式 A 防撞脸自动排卡 (' + state.plan.items.length + ' 镜)');
  }

  function bindInspectorInput(id, fn) {
    $(id).addEventListener('input', function () {
      var it = selectedItem();
      if (!it) return;
      fn(it, $(id).value, $(id).checked);
      renderInspector();
      renderBeatList();
      renderTimeline();
      updateTransport();
    });
  }

  bindInspectorInput('inpOverlayMode', function (it, v) { it.overlayMode = v; });
  bindInspectorInput('inpCarry', function (it, v) { it.carryId = v; });
  bindInspectorInput('inpStartMs', function (it, v) { it.startMs = Math.max(0, Number(v) || 0); });
  bindInspectorInput('inpEndMs', function (it, v) { it.endMs = Math.max(it.startMs + 400, Number(v) || 1000); });
  bindInspectorInput('inpX', function (it, v) { it.x = Number(v); });
  bindInspectorInput('inpY', function (it, v) { it.y = Number(v); });
  bindInspectorInput('inpScale', function (it, v) { it.scale = Number(v) / 100; });
  bindInspectorInput('inpRadius', function (it, v) { it.radius = Number(v); });
  bindInspectorInput('inpOpacity', function (it, v) { it.opacity = Number(v) / 100; });
  bindInspectorInput('inpCardSkin', function (it, v) { it.skinId = v; });
  bindInspectorInput('inpBadgeLabel', function (it, v) { it.badgeLabel = v; });
  bindInspectorInput('inpKeywords', function (it, v) {
    it.keywords = String(v).split(/[,，、]/).map(function (s) { return s.trim(); }).filter(Boolean);
  });
  bindInspectorInput('inpSfxVol', function (it, v) { it.sfxVolume = Number(v) / 100; });
  $('inpMuted').addEventListener('change', function () {
    var it = selectedItem();
    if (!it) return;
    it.muted = $('inpMuted').checked;
    updateTransport();
  });

  $('cardSearchInp').addEventListener('input', function () {
    var it = selectedItem();
    renderCardPicker(it ? it.cardSlug : '');
  });

  aspectSel.addEventListener('change', function () {
    state.plan.aspect = aspectSel.value;
    layoutViewport();
    pushStageRender();
  });
  skinSel.addEventListener('change', function () { state.plan.skinId = skinSel.value; pushStageRender(); });
  subSel.addEventListener('change', function () { state.plan.subtitleStyleId = subSel.value; pushStageRender(); });

  $('btnAutoSchedule').addEventListener('click', runAutoSchedule);
  $('btnLoadSampleSrt').addEventListener('click', async function () {
    var r = await fetch('/api/sample-srt');
    var d = await r.json();
    srtInput.value = d.srt;
    await runAutoSchedule();
  });

  $('fileSrt').addEventListener('change', function (e) {
    var f = e.target.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () { srtInput.value = String(rd.result || ''); runAutoSchedule(); };
    rd.readAsText(f, 'utf-8');
  });

  $('fileRefVideo').addEventListener('change', function (e) {
    var f = e.target.files[0];
    if (!f) return;
    refVideo.src = URL.createObjectURL(f);
    refVideo.style.display = 'block';
    $('btnClearVideo').style.display = 'inline-flex';
    toast('已加载本地参考原片（仅预览对位，导出依然保持透明背景）');
  });
  $('btnClearVideo').addEventListener('click', function () {
    refVideo.pause();
    refVideo.removeAttribute('src');
    refVideo.style.display = 'none';
    $('btnClearVideo').style.display = 'none';
  });

  $('btnSafeZone').addEventListener('click', function () {
    state.safeZone = !state.safeZone;
    safeZone.classList.toggle('on', state.safeZone);
  });

  scrubber.addEventListener('input', function () {
    state.playing = false;
    state.timeMs = Number(scrubber.value) || 0;
    updateTransport();
  });
  tlTracks.addEventListener('click', function (e) {
    var rect = tlTracks.getBoundingClientRect();
    var ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    state.playing = false;
    state.timeMs = Math.round(ratio * totalDurationMs());
    updateTransport();
  });

  function togglePlay() {
    state.playing = !state.playing;
    state.lastRafTs = null;
    if (refVideo.style.display === 'block') {
      if (state.playing) refVideo.play().catch(function () {});
      else refVideo.pause();
    }
    updateTransport();
  }
  $('btnPlayToggle').addEventListener('click', togglePlay);
  $('btnStepBack').addEventListener('click', function () {
    state.playing = false;
    state.timeMs = Math.max(0, state.timeMs - 33);
    updateTransport();
  });
  $('btnStepFwd').addEventListener('click', function () {
    state.playing = false;
    state.timeMs = Math.min(totalDurationMs(), state.timeMs + 33);
    updateTransport();
  });

  function tickLoop(ts) {
    if (state.playing) {
      if (state.lastRafTs === null) state.lastRafTs = ts;
      var dt = Math.min(100, ts - state.lastRafTs);
      state.lastRafTs = ts;
      state.timeMs += dt;
      if (state.timeMs >= totalDurationMs()) state.timeMs = 0;
      updateTransport();
    }
    requestAnimationFrame(tickLoop);
  }
  requestAnimationFrame(tickLoop);

  $('btnAddBeat').addEventListener('click', function () {
    var items = state.plan.items || [];
    var lastEnd = items.length ? items[items.length - 1].endMs : 0;
    var c = cards[items.length % Math.max(1, cards.length)];
    var nextId = 'beat-' + String(items.length + 1).padStart(2, '0');
    items.push({
      id: nextId,
      cardSlug: c.slug,
      cardTitle: c.title,
      category: c.category,
      style: c.style,
      beatText: '新增自定义节拍',
      startMs: lastEnd,
      endMs: lastEnd + 3500,
      overlayMode: 'overlay-card',
      x: 50,
      y: state.plan.aspect === '9:16' ? 34 : 44,
      scale: state.plan.aspect === '9:16' ? 0.88 : 0.72,
      opacity: 1,
      radius: 18,
      skinId: '',
      carryId: '',
      sfxVolume: 0.56,
      muted: false,
      keywords: [],
      badgeLabel: ''
    });
    selectBeat(nextId, true);
  });
  $('btnDelBeat').addEventListener('click', function () {
    var items = state.plan.items || [];
    if (items.length <= 1) { toast('至少保留 1 个节拍'); return; }
    state.plan.items = items.filter(function (i) { return i.id !== state.selectedId; });
    state.selectedId = state.plan.items[0].id;
    renderAllUi();
  });

  $('btnCopyAiPrompt').addEventListener('click', function () {
    var prompt = [
      '请作为短视频视觉导演，阅读以下带时间码 SRT 字幕，从 talk-stage-kit 200 卡中按模式 A 防撞脸规则输出 OverlayPlan JSON（严禁相邻同卡/同类，结构卡最多1次）：',
      '要求格式：{"version":"2.5.0","aspect":"' + state.plan.aspect + '","fps":30,"skinId":"' + state.plan.skinId + '","subtitleStyleId":"' + state.plan.subtitleStyleId + '","alphaBackground":true,"items":[{"id":"beat-01","cardSlug":"...","startMs":0,"endMs":4000,"overlayMode":"overlay-card","x":50,"y":44,"scale":0.72,"keywords":["..."]}]}',
      '\n--- SRT ---\n' + srtInput.value.trim()
    ].join('\n');
    navigator.clipboard.writeText(prompt).then(function () {
      toast('✨ 已复制 SRT AI 排卡提示词，发给 AI 返回 JSON 后可直接「导入 JSON」');
    });
  });

  $('btnExportJson').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify(state.plan, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'overlay-plan.json';
    a.click();
  });
  $('fileJson').addEventListener('change', function (e) {
    var f = e.target.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var loaded = JSON.parse(String(rd.result || '{}'));
        if (loaded.items) {
          state.plan = loaded;
          state.selectedId = (loaded.items[0] && loaded.items[0].id) || '';
          renderAllUi();
          toast('✅ 已载入 OverlayPlan JSON 工程');
        }
      } catch (err) { toast('JSON 格式有误'); }
    };
    rd.readAsText(f, 'utf-8');
  });

  // 偏好记忆弹窗
  $('btnPrefsModal').addEventListener('click', function () {
    $('prefVol').value = String(state.prefs.defaultSfxVolume ?? 0.56);
    $('prefMuted').checked = Boolean(state.prefs.defaultMuted);
    $('prefFavs').value = (state.prefs.favoriteCards || []).join(', ');
    $('prefBlocked').value = (state.prefs.blockedCards || []).join(', ');
    $('prefsModalBg').classList.add('open');
  });
  $('btnClosePrefs').addEventListener('click', function () { $('prefsModalBg').classList.remove('open'); });
  $('btnSavePrefs').addEventListener('click', async function () {
    var next = {
      defaultSfxVolume: Number($('prefVol').value) || 0.56,
      defaultMuted: $('prefMuted').checked,
      favoriteCards: $('prefFavs').value.split(/[,，\s]+/).filter(Boolean),
      blockedCards: $('prefBlocked').value.split(/[,，\s]+/).filter(Boolean)
    };
    var r = await fetch('/api/preferences', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next)
    });
    state.prefs = await r.json();
    $('prefsModalBg').classList.remove('open');
    toast('✅ 已沉淀到本地偏好文件');
  });

  // 导出透明 MOV / WebM 弹窗与轮询
  function openExportDialog(presetFmt, presetScope) {
    if (presetFmt) $('expFormat').value = presetFmt;
    if (presetScope) $('expScope').value = presetScope;
    $('expProgressWrap').style.display = 'none';
    $('expResultWrap').style.display = 'none';
    $('btnStartExport').disabled = false;
    $('exportModalBg').classList.add('open');
  }
  $('btnOpenExport').addEventListener('click', function () { openExportDialog(null, null); });
  $('btnQuickMov').addEventListener('click', function () { openExportDialog('mov', 'single'); });
  $('btnQuickWebm').addEventListener('click', function () { openExportDialog('webm', 'single'); });
  function closeExportDialog() {
    clearInterval(state.pollTimer);
    $('exportModalBg').classList.remove('open');
  }
  $('btnCloseExport').addEventListener('click', closeExportDialog);
  $('btnCancelExport').addEventListener('click', closeExportDialog);

  $('btnStartExport').addEventListener('click', async function () {
    $('btnStartExport').disabled = true;
    $('expProgressWrap').style.display = 'flex';
    $('expResultWrap').style.display = 'none';
    $('expProgFill').style.width = '4%';
    $('expPhaseText').textContent = '提交渲染任务...';

    var res = await fetch('/api/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        plan: state.plan,
        format: $('expFormat').value,
        resolution: $('expRes').value,
        fps: Number($('expFps').value),
        scope: $('expScope').value,
        singleItemId: state.selectedId,
        includeSfx: $('expIncludeSfx').checked
      })
    });
    var d = await res.json();
    if (!d.jobId) {
      toast('导出启动失败');
      $('btnStartExport').disabled = false;
      return;
    }

    clearInterval(state.pollTimer);
    state.pollTimer = setInterval(async function () {
      var jr = await fetch('/api/export/' + d.jobId);
      var job = await jr.json();
      $('expPhaseText').textContent = job.phase || '';
      $('expPctText').textContent = (job.pct || 0) + '%';
      $('expProgFill').style.width = (job.pct || 0) + '%';
      if (job.status === 'done') {
        clearInterval(state.pollTimer);
        $('btnStartExport').disabled = false;
        $('expResultWrap').style.display = 'flex';
        var p = job.probe || {};
        $('expProbeText').textContent =
          '✅ 已导出：' + job.fileName + ' ｜ 编码：' + p.codec + ' (' + p.pixFmt + ') ｜ Alpha透明：' + (p.hasAlpha ? '已验证 ✓' : '无') +
          ' ｜ ' + p.width + '×' + p.height + ' ｜ ' + Math.round((p.bytes || 0) / 1024) + ' KB（可直接拖入剪映叠在原片上）';
        $('expDownloadBtn').href = job.downloadUrl;
        $('expDownloadBtn').download = job.fileName;
      } else if (job.status === 'error') {
        clearInterval(state.pollTimer);
        $('btnStartExport').disabled = false;
        $('expPhaseText').textContent = '❌ 导出出错：' + job.error;
      }
    }, 350);
  });

  document.addEventListener('keydown', function (e) {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); $('btnStepBack').click(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); $('btnStepFwd').click(); }
  });

  window.addEventListener('resize', layoutViewport);

  async function boot() {
    populateDropdowns();
    stageIframe.onload = pushStageRender;
    try {
      var [hRes, pRes, sRes] = await Promise.all([
        fetch('/api/health'),
        fetch('/api/preferences'),
        fetch('/api/sample-srt')
      ]);
      var health = await hRes.json();
      var ffOk = health.tools && health.tools.ffmpeg;
      var cdpOk = health.tools && (health.tools.cdp9229 || health.tools.localBrowser);
      $('envFfmpeg').textContent = ffOk ? 'FFmpeg ✓' : '缺少 FFmpeg';
      $('envFfmpeg').classList.toggle('bad', !ffOk);
      $('envCdp').textContent = cdpOk ? '渲染器 ✓' : '缺少浏览器';
      $('envCdp').classList.toggle('bad', !cdpOk);

      state.prefs = await pRes.json();
      var sd = await sRes.json();
      srtInput.value = sd.srt;
      await runAutoSchedule();
    } catch (err) {
      toast('初始化失败：请通过 npm run workbench 启动服务');
    }
  }
  boot();
})();
