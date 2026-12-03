'use strict';
const H = {
  open: { task: false, goal: false },
  go: false,        // play the reaction animation on the next render
  emptyMsg: '',
  LABEL: { none: 'Not started', start: 'Started', done: 'Completed', pause: 'Paused', drop: 'Dropped' },

  // Called when the app opens, returns to the foreground, or a new day starts.
  startDay() {
    const today = U.today();
    if (S.meta.morningDay !== today) {
      S.meta.msg = Msg.pick('morning');
      S.meta.morningDay = today;
      save();
    }
    H.emptyMsg = Msg.pick('empty');
    H.checkSad();
  },
  // Sad reaction: once per day, in the evening or once every session has been updated.
  checkSad() {
    const today = U.today(), items = L.todayItems();
    if (!items.length || S.meta.sadDay === today) return;
    const s = L.stats(items, today);
    if (s.total + s.dropped === 0) return;
    if (Math.round(s.pct) <= 60 && (s.pend === 0 || new Date().getHours() >= 20)) {
      S.meta.sadDay = today; S.meta.msg = Msg.pick('sad'); H.go = true; save();
    }
  },
  // At a new day, tell the person about the latest finished day if it was 60% or below.
  recap() {
    const today = U.today(), yest = U.addDays(today, -1);
    if (S.meta.recapDay >= yest) return;
    let found = null;
    for (let k = 1; k <= 14; k++) {
      const d = U.addDays(today, -k);
      if (d <= S.meta.recapDay) break;
      const s = L.dayStats(d);
      if (s) { found = { d, s }; break; }
    }
    S.meta.recapDay = yest; save();
    if (!found || Math.round(found.s.pct) > 60) return;
    const when = found.d === yest ? 'Yesterday' : U.fmtDate(found.d, false);
    const w = UI.custom(`<div class="recap" style="display:flex;flex-direction:column;gap:12px;align-items:center;text-align:center"><span class="react sad go">${UI.icons.sad(84)}</span><h3>${when}: ${Math.round(found.s.pct)}%</h3><div class="muted" style="font-size:15px">${U.esc(Msg.pick('sad'))}</div><button class="btn p" data-btn="0">Got it</button></div>`, 'dlg');
    w.querySelector('[data-btn]').addEventListener('click', () => UI.closeTop());
  },

  render() {
    const today = U.today(), items = L.todayItems(), st = L.stats(items, today);
    const has = items.length > 0, pct = Math.round(st.pct);
    // reaction
    let type = 'spark';
    if (pct >= 61) type = 'thumbs'; else if (S.meta.sadDay === today) type = 'sad';
    const icon = has ? `<span class="react ${type}${H.go ? ' go' : ''}">${UI.icons[type]()}</span>` : '';
    H.go = false;
    const msg = has ? (S.meta.msg || Msg.pick('morning')) : H.emptyMsg || Msg.g.empty[0];
    const C = 2 * Math.PI * 64, len = C * Math.min(st.pct, 100) / 100;
    const donut = `<svg class="donut" width="160" height="160" viewBox="0 0 160 160" role="img" aria-label="Daily progress ${pct} percent"><circle cx="80" cy="80" r="64" fill="none" stroke="var(--tr)" stroke-width="18"/><circle class="v" cx="80" cy="80" r="64" fill="none" stroke="var(--pr)" stroke-width="18" stroke-dasharray="${len.toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 80 80)"/><text x="80" y="91" text-anchor="middle" font-size="32">${pct}%</text></svg>`;
    const sum = has ? `${st.done}/${st.total} sessions completed &#183; ${st.paused} Paused &#183; ${st.dropped} Dropped` : 'No sessions today';

    const tasksHtml = H.open.task ? (items.length ? items.map(H.itemHtml).join('') : '<div class="card muted">Nothing scheduled today. Create a task in the Task tab.</div>') : '';
    const goals = L.goalsSorted(), gs = L.goalStats(goals);
    const gsum = goals.length ? `${gs.done}/${gs.live} goals completed${gs.dropped ? ' &#183; ' + gs.dropped + ' Dropped' : ''}` : 'No goals yet';
    const goalsHtml = H.open.goal ? (goals.length ? `<div class="card between" style="gap:20px;justify-content:flex-start">${H.miniDonut(gs.pct)}<div class="sum" style="text-align:left;line-height:1.8">${gsum}</div></div>` + goals.map(H.goalHtml).join('') : '<div class="card muted">No goals yet. Create one in the Goal tab.</div>') : '';

    return `
    <div class="stack">
      <div class="brand"><div class="tile"><img src="icons/logo.png" alt=""></div><div><div class="t1">One Percent</div><div class="muted">${U.fmtLong(today)}</div></div></div>
      <h2 class="sec-h">Daily</h2>
      <div class="card daily"><div class="cheer">${icon}<span>${U.esc(msg)}</span></div>${donut}<div class="sum">${sum}</div></div>
      <h2 class="sec-h">Task</h2>
      <button class="ov" data-a="hopen" data-k="task" aria-expanded="${H.open.task}"><b>Overview</b><span>${items.length} session${items.length === 1 ? '' : 's'} ${H.open.task ? '&#9650;' : '&#9660;'}</span></button>
      ${tasksHtml}
      <h2 class="sec-h">Goal</h2>
      <button class="ov" data-a="hopen" data-k="goal" aria-expanded="${H.open.goal}"><b>Overview</b><span>${goals.length ? gs.done + '/' + gs.live + ' completed' : 'No goals'} ${H.open.goal ? '&#9650;' : '&#9660;'}</span></button>
      ${goalsHtml}
      ${H.photosHtml()}
    </div>
    <input type="file" id="pfile" accept="image/*" multiple class="hide">`;
  },
  miniDonut(p) {
    const C = 2 * Math.PI * 48, len = C * Math.min(p, 100) / 100;
    return `<svg width="110" height="110" viewBox="0 0 120 120" role="img" aria-label="Goal progress ${Math.round(p)} percent"><circle cx="60" cy="60" r="48" fill="none" stroke="var(--tr)" stroke-width="14"/><circle cx="60" cy="60" r="48" fill="none" stroke="var(--pr)" stroke-width="14" stroke-dasharray="${len.toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 60 60)"/><text x="60" y="68" text-anchor="middle" font-size="24" font-weight="700" style="fill:var(--tx)">${Math.round(p)}%</text></svg>`;
  },
  itemHtml(it) {
    const st = it.st, lbl = H.LABEL[st];
    const cls = (st === 'done' ? 'done' : st === 'drop' ? 'drop' : '') + (it.carry ? ' needs' : '');
    const sub = (it.carry ? `<b>NEEDS UPDATE &#183; From ${U.fmtDate(it.date, false)}</b>` : '') + `Session ${it.n} &#183; ${U.fmtRange(it.s, it.e)} &#183; ${lbl}`;
    let right;
    if (st === 'none' || st === 'start') right = `<button class="btn p sm" data-a="upd" data-k="${U.esc(it.key)}">Update</button>`;
    else if (st === 'pause') right = '<div class="st">Edit in<br>Task tab</div>';
    else right = `<button class="btn sm" data-a="hundo" data-k="${U.esc(it.key)}">Undo</button>`;
    return `<div class="item ${cls}"><div><div class="nm">${U.esc(it.task.name)}</div><div class="sub">${sub}</div></div>${right}</div>`;
  },
  goalHtml(g) {
    const over = L.overdue(g), fin = g.st !== 'active';
    const cls = g.st === 'completed' ? 'gdone' : g.st === 'dropped' ? 'gdrop' : over ? 'over' : '';
    const sub = U.fmtMonth(g.ym) + (over ? ' &#183; Overdue' : '') + (fin ? ' &#183; ' + (g.st === 'completed' ? 'Completed' : 'Dropped') : '');
    const right = fin ? `<button class="btn sm" data-a="gundo" data-k="${g.id}">Undo</button>` : `<button class="btn p sm" data-a="gupd" data-k="${g.id}">Update</button>`;
    return `<div class="item ${cls}"><div><div class="nm">${U.esc(g.name)}</div><div class="sub">${sub}</div></div>${right}</div>`;
  },
  photosHtml() {
    const on = S.settings.photosOn, n = Photos.list.length;
    let grid = '';
    if (on) {
      grid = '<div class="pgrid">' + Photos.list.map(p => `<button class="ph" data-a="pview" data-id="${p.id}" aria-label="Open photo">${H.thumb(p)}</button>`).join('');
      if (n < 10) grid += '<button class="add" data-a="padd" aria-label="Add photo">+</button>';
      for (let i = n + 1; i < 10; i++) grid += '<div class="empty"></div>';
      grid += '</div>';
    }
    return `<div style="margin-top:6px"><div class="between" style="margin-bottom:${on ? 10 : 0}px"><h2 class="sec-h" style="margin:0">Inspiration <span class="muted" style="font-weight:400">${n}/10</span></h2><button class="tog${on ? ' on' : ''}" data-a="ptog" role="switch" aria-checked="${on}" aria-label="Show Inspiration photos"></button></div>${grid}</div>`;
  },

  // ---------- actions ----------
  act(key, action) {
    const today = U.today();
    const before = Math.round(L.stats(L.todayItems(), today).pct);
    const item = L.todayItems().find(i => i.key === key);
    if (!item) return;
    if (action === 'undo') L.undo(item); else L.setStatus(item, action);
    save();
    const s2 = L.stats(L.todayItems(), today), after = Math.round(s2.pct);
    let group = { start: 'start', done: 'completed', pause: 'pause', drop: 'drop', undo: 'undo' }[action];
    if (action === 'done' && after >= 61 && Math.random() < 0.6) group = 'thumbs';
    if (action !== 'undo' && after >= 100 && before < 100) { group = 'perfect'; UI.confetti(); }
    S.meta.msg = Msg.pick(group);
    H.go = true;
    save();
    H.checkSad();
    App.render();
  },
  resize(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const k = Math.min(1, 1080 / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res({ data: c.toDataURL('image/jpeg', 0.82), ar: c.width / c.height });
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad image')); };
      img.src = url;
    });
  },
  async addPhotos(files) {
    let room = 10 - Photos.list.length, added = 0;
    for (const f of Array.from(files)) {
      if (room <= 0) { UI.toast('You can add up to 10 photos.'); break; }
      if (!/^image\//.test(f.type)) continue;
      try {
        const r = await H.resize(f);
        const c = await H.cropper(r.data, r.ar, null, files.length > 1 ? 'Photo ' + (Array.from(files).indexOf(f) + 1) + ' of ' + files.length : '');
        if (!c) continue;
        Photos.add(r.data, c, r.ar); room--; added++;
      } catch (e) { UI.toast('Could not read one of the photos.'); }
    }
    if (added) App.render();
  },
  // Where the picture sits inside the square tile, as fractions of the tile.
  geom(ar, c) {
    const z = Math.min(4, Math.max(1, c.z || 1)), W = (ar >= 1 ? ar : 1) * z, Hh = (ar >= 1 ? 1 : 1 / ar) * z;
    const fx = Math.min(1 - 0.5 / W, Math.max(0.5 / W, c.fx == null ? 0.5 : c.fx)), fy = Math.min(1 - 0.5 / Hh, Math.max(0.5 / Hh, c.fy == null ? 0.5 : c.fy));
    return { z, fx, fy, W, H: Hh, left: 0.5 - fx * W, top: 0.5 - fy * Hh };
  },
  imgStyle(ar, c) { const g = H.geom(ar, c); return `width:${g.W * 100}%;height:${g.H * 100}%;left:${g.left * 100}%;top:${g.top * 100}%`; },
  thumb(p) {
    if (!p.c || !p.ar) return `<img src="${p.data}" alt="Inspiration photo">`;
    return `<img class="cr" src="${p.data}" alt="Inspiration photo" style="${H.imgStyle(p.ar, p.c)}">`;
  },
  aspect(data) { return new Promise(res => { const i = new Image(); i.onload = () => res(i.naturalWidth / i.naturalHeight); i.onerror = () => res(1); i.src = data; }); },
  // Zoom and move the picture inside the small square. Resolves with { z, fx, fy }, or null if cancelled.
  cropper(data, ar, c0, label) {
    return new Promise(res => {
      let c = Object.assign({ z: 1, fx: 0.5, fy: 0.5 }, c0 || {});
      const w = UI.custom(`<h3>Adjust photo</h3>${label ? `<div class="muted">${U.esc(label)}</div>` : ''}
        <div class="crop"><img src="${data}" alt="Photo preview" draggable="false"></div>
        <label class="lb" style="margin:0">Zoom</label>
        <input type="range" class="zoom" min="1" max="4" step="0.01" value="${c.z}" aria-label="Zoom">
        <div class="muted" style="font-size:14px">Drag to move. Pinch or use the slider to zoom. The small picture shows this area, and tapping it shows the whole photo.</div>
        <div class="row"><button class="btn" data-v="no">Cancel</button><button class="btn p" data-v="ok">Save</button></div>`, 'dlg');
      w.addEventListener('click', e => { if (e.target === w) e.stopPropagation(); }, true);
      const stage = w.querySelector('.crop'), img = stage.querySelector('img'), zoom = w.querySelector('.zoom');
      const draw = () => { const g = H.geom(ar, c); c.fx = g.fx; c.fy = g.fy; c.z = g.z; img.setAttribute('style', H.imgStyle(ar, c)); zoom.value = c.z; };
      const pts = new Map(); let last = 0;
      const dist = () => { const a = Array.from(pts.values()); return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
      stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) last = dist(); });
      stage.addEventListener('pointermove', e => {
        const p = pts.get(e.pointerId); if (!p) return;
        const g = H.geom(ar, c), size = stage.clientWidth;
        if (pts.size === 1) { c.fx -= (e.clientX - p.x) / (size * g.W); c.fy -= (e.clientY - p.y) / (size * g.H); }
        p.x = e.clientX; p.y = e.clientY;
        if (pts.size === 2) { const d = dist(); if (last) c.z = Math.min(4, Math.max(1, c.z * d / last)); last = d; }
        draw();
      });
      const up = e => { pts.delete(e.pointerId); last = 0; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      stage.addEventListener('wheel', e => { e.preventDefault(); c.z = Math.min(4, Math.max(1, c.z * (e.deltaY < 0 ? 1.08 : 0.92))); draw(); }, { passive: false });
      zoom.addEventListener('input', () => { c.z = +zoom.value; draw(); });
      w.querySelector('[data-v=no]').addEventListener('click', () => { UI.closeTop(); res(null); });
      w.querySelector('[data-v=ok]').addEventListener('click', () => { UI.closeTop(); res({ z: Math.round(c.z * 100) / 100, fx: Math.round(c.fx * 1000) / 1000, fy: Math.round(c.fy * 1000) / 1000 }); });
      draw();
    });
  }
};

A.hopen = el => { H.open[el.dataset.k] = !H.open[el.dataset.k]; App.render(); };
A.upd = el => {
  const key = el.dataset.k, today = U.today();
  const items = L.todayItems(); L.stats(items, today);
  const it = items.find(i => i.key === key); if (!it) return;
  const sub = `Session ${it.n} &#183; ${U.fmtRange(it.s, it.e)} &#183; ${H.LABEL[it.st]}`;
  const dropIt = () => UI.confirm('Drop this session?', 'It will be removed from today\'s progress. You can undo this.', 'Drop', () => H.act(key, 'drop'));
  let b;
  if (it.carry) b = [{ t: 'Paused', fn: () => H.act(key, 'pause') }, { t: 'Drop', cls: 'd', fn: dropIt }];
  else if (it.st === 'none') b = [{ t: 'Start', cls: 'p', fn: () => H.act(key, 'start') }, { t: 'Completed (tap Start first)', dis: true }, { t: 'Paused', fn: () => H.act(key, 'pause') }, { t: 'Drop', cls: 'd', fn: dropIt }];
  else b = [{ t: 'Completed', cls: 'p', fn: () => H.act(key, 'done') }, { t: 'Paused', fn: () => H.act(key, 'pause') }, { t: 'Drop', cls: 'd', fn: dropIt }];
  b.push({ t: 'Cancel' });
  UI.sheet(U.esc(it.task.name), (it.carry ? 'Needs update. Pause it, then reschedule in the Task tab, or drop it.<br>' : '') + sub, b);
};
A.hundo = el => H.act(el.dataset.k, 'undo');
A.gupd = el => {
  const g = S.goals.find(x => x.id === el.dataset.k); if (!g) return;
  UI.sheet(U.esc(g.name), U.fmtMonth(g.ym), [
    { t: 'Completed', cls: 'p', fn: () => { g.prev = g.st; g.st = 'completed'; S.meta.msg = Msg.pick('goal'); H.go = true; save(); App.render(); } },
    { t: 'Drop', cls: 'd', fn: () => UI.confirm('Drop this goal?', 'It will be removed from your goal progress. You can undo this.', 'Drop', () => { g.st = 'dropped'; S.meta.msg = Msg.pick('drop'); save(); App.render(); }) },
    { t: 'Cancel' }]);
};
A.gundo = el => { const g = S.goals.find(x => x.id === el.dataset.k); if (!g) return; g.st = 'active'; S.meta.msg = Msg.pick('undo'); save(); App.render(); };
A.ptog = () => { S.settings.photosOn = !S.settings.photosOn; save(); App.render(); };
A.padd = () => { const f = document.getElementById('pfile'); if (f) f.click(); };
A.pview = el => {
  const p = Photos.list.find(x => x.id === el.dataset.id); if (!p) return;
  const w = UI.custom(`<img src="${p.data}" alt="Inspiration photo"><div class="row"><button class="btn p" data-v="close" style="width:auto;padding:0 22px">Close</button><button class="btn" data-v="adj" style="width:auto;padding:0 22px">Adjust</button><button class="btn d" data-v="del" style="width:auto;padding:0 22px">Delete photo</button></div><div class="muted" style="color:#d1d5db">Tap anywhere to return to small size</div>`, 'viewer');
  w.querySelector('img').addEventListener('click', () => UI.closeTop());
  w.querySelector('[data-v=close]').addEventListener('click', () => UI.closeTop());
  w.querySelector('[data-v=adj]').addEventListener('click', async () => {
    UI.closeTop();
    const ar = p.ar || await H.aspect(p.data), c = await H.cropper(p.data, ar, p.c, '');
    if (c) { Photos.update(p.id, c, ar); App.render(); }
  });
  w.querySelector('[data-v=del]').addEventListener('click', () => { UI.closeTop(); UI.confirm('Delete this photo?', 'It will be removed from this device.', 'Delete', () => { Photos.del(p.id); App.render(); }); });
};
