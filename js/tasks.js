'use strict';
const T = {
  f: 'today', open: null, select: false, sel: new Set(), F: null,

  // ---------- list ----------
  listFor(f) {
    const today = U.today(), tomorrow = U.addDays(today, 1);
    const live = L.liveTasks();
    if (f === 'today') return live.filter(t => L.sessionsOn(t, today).length);
    return live.filter(t => !L.sessionsOn(t, today).length)
      .map(t => ({ t, n: L.nextOcc(t, tomorrow) })).filter(x => x.n)
      .sort((a, b) => (a.n < b.n ? -1 : 1)).map(x => x.t);
  },
  ref(t) {
    const today = U.today();
    if (L.sessionsOn(t, today).length) return today;
    return L.nextOcc(t, today) || t.start;
  },
  sub(t) {
    const nx = L.nextOcc(t, U.today());
    if (t.type === 'once') return 'One-time &#183; ' + U.fmtDate(t.start, false) + (t.end !== t.start ? ' - ' + U.fmtDate(t.end, false) : '');
    return U.esc(L.patternText(t)) + (nx ? ' &#183; Next: ' + U.fmtDate(nx, false) : '');
  },
  render() {
    const pl = L.pausedList();
    const f = T.f, canSel = f === 'today' || f === 'upcoming';
    let list = '', rows = [];
    if (f === 'today' || f === 'upcoming') {
      rows = T.listFor(f);
      list = rows.length ? rows.map(T.row).join('') : `<div class="card muted">${f === 'today' ? 'No tasks scheduled today.' : 'No upcoming tasks.'}</div>`;
    } else if (f === 'paused') {
      list = pl.length ? pl.map(p => `<div class="card"><div class="between"><div><div style="font-weight:600">${U.esc(p.task.name)}<span class="badge">PAUSED</span></div><div class="muted" style="margin-top:4px">${U.fmtDate(p.date)} &#183; Session ${p.n} &#183; ${U.fmtRange(p.s, p.e)}${p.w ? ' &#183; Started' : ''}</div></div><button class="btn p sm" data-a="tresched" data-k="${U.esc(p.key)}">Edit</button></div></div>`).join('') : '<div class="card muted">No paused sessions.</div>';
    } else {
      const fl = L.finishedList();
      list = fl.length ? fl.map(x => `<div class="card between"><div><div style="font-weight:600">${U.esc(x.task.name)}</div><div class="muted" style="margin-top:4px">${U.fmtDate(x.date)}</div></div><span class="muted">${x.label}</span></div>`).join('') : '<div class="card muted">Finished sessions will show here.</div>';
    }
    const allOn = rows.length && rows.every(t => T.sel.has(t.id));
    const selBar = T.select && canSel ? `<div class="card sel-row"><button class="chk${allOn ? ' on' : ''}" data-a="tall" aria-label="Select all">${allOn ? '&#10003;' : ''}</button><b>Select all</b></div>` : '';
    const delBar = T.select && canSel ? `<div class="bar-bottom"><button class="btn dz" data-a="tbulk" ${T.sel.size ? '' : 'disabled'}>Delete (${T.sel.size} selected)</button></div>` : '';
    return `<div class="page-h"><h1>Task</h1>${canSel ? `<button class="link" data-a="tsel">${T.select ? 'Cancel' : 'Select'}</button>` : ''}</div>
    <div class="stack">
      <button class="btn p" data-a="tnew">+ Create Task</button>
      <div class="chips" role="tablist">${[['today', 'Today'], ['upcoming', 'Upcoming'], ['paused', 'Paused' + (pl.length ? ' ' + pl.length : '')], ['finished', 'Finished']].map(c => `<button data-a="tfilter" data-v="${c[0]}" class="${T.f === c[0] ? 'on' : ''}">${c[1]}</button>`).join('')}</div>
      ${selBar}${list}${delBar}
    </div>`;
  },
  row(t) {
    const hasPaused = L.pausedList().some(p => p.task.id === t.id);
    const badge = hasPaused ? '<span class="badge">PAUSED</span>' : '';
    if (T.select) {
      const on = T.sel.has(t.id);
      return `<button class="card sel-row" style="width:100%;border:0;text-align:left;color:inherit" data-a="tchk" data-id="${t.id}"><span class="chk${on ? ' on' : ''}">${on ? '&#10003;' : ''}</span><span><div style="font-weight:600">${U.esc(t.name)}${badge}</div><div class="muted" style="margin-top:4px">${T.sub(t)}</div></span></button>`;
    }
    const open = T.open === t.id;
    let body = '';
    if (open) {
      const ref = T.ref(t), ss = L.sessionsOn(t, ref).length ? L.sessionsOn(t, ref) : t.sessions;
      body = `<div class="tbody"><div class="muted">Type: ${t.type === 'once' ? 'One-time' : 'Repeating (' + U.esc(L.patternText(t)) + ')'}</div>
        <div class="muted" style="margin-top:4px">${t.type === 'once' ? 'Date: ' + U.fmtDate(t.start) + (t.end !== t.start ? ' - ' + U.fmtDate(t.end) : '') : 'Starts: ' + U.fmtDate(t.start)}</div>
        ${ss.map((x, i) => `<div class="ses"><b>Session ${i + 1}</b><span>${U.fmtRange(x.s, x.e)}</span></div>`).join('')}
        ${t.note ? `<div class="muted" style="margin-top:12px">Note: ${U.esc(t.note)}</div>` : ''}
        <div class="row" style="margin-top:12px"><button class="btn" data-a="tedit" data-id="${t.id}">Edit</button><button class="btn d" data-a="tdel" data-id="${t.id}">Delete</button></div></div>`;
    }
    return `<div class="card trow"><button class="thead" data-a="topen" data-id="${t.id}" aria-expanded="${open}"><span><div class="nm">${U.esc(t.name)}${badge}</div><div class="sub">${T.sub(t)}</div></span><span class="muted">${open ? '&#9650;' : '&#9660;'}</span></button>${body}</div>`;
  },

  // ---------- form ----------
  minDate() {
    const today = U.today(), F = T.F;
    if (F.mode === 'edit' && F.orig && F.orig.start < today) return F.orig.start;
    return today;
  },
  openForm(mode, t, key) {
    const today = U.today();
    let F = { mode, id: null, name: '', type: 'once', a: null, b: null, rep: 'daily', rs: null, sat: false, sun: false, days: [], sessions: [{ s: '', e: '' }], note: '', key: key || null, orig: null, ref: today };
    if (mode === 'edit') {
      const ref = T.ref(t);
      F = Object.assign(F, { id: t.id, name: t.name, type: t.type, note: t.note || '', orig: t, ref, sessions: (L.sessionsOn(t, ref).length ? L.sessionsOn(t, ref) : t.sessions).map(x => ({ s: x.s, e: x.e })) });
      if (t.type === 'once') { F.a = t.start; F.b = t.end; } else { F.rep = t.rep; F.rs = t.start; F.sat = !!t.sat; F.sun = !!t.sun; F.days = (t.days || []).slice(); }
    } else if (mode === 'resched') {
      const p = L.pausedList().find(x => x.key === key); if (!p) return;
      F.name = p.task.name; F.note = p.task.note || ''; F.sessions = [{ s: p.s, e: p.e }];
    }
    T.F = F;
    UI.page('');
    T.paint(true);
  },
  title() { return { new: 'Create Task', edit: 'Edit Task', resched: 'Reschedule Paused Session' }[T.F.mode]; },
  paint(first) {
    const page = document.querySelector('#overlay .page'); if (!page) return;
    const sc = page.scrollTop;
    page.innerHTML = T.formHtml();
    page.scrollTop = first ? 0 : sc;
    T.mountCal();
    T.refresh();
  },
  formHtml() {
    const F = T.F, locked = F.mode !== 'new';
    const sess = F.sessions.map((x, i) => `<div class="sescard"><div class="between"><b>Session ${i + 1}</b>${F.sessions.length > 1 ? `<button class="link" style="color:var(--bad)" data-a="fdel" data-i="${i}">Remove</button>` : ''}</div>
      <div class="row" style="margin-top:8px"><div><div class="muted">Start</div><input type="time" class="field" data-f="s" data-i="${i}" value="${x.s}" aria-label="Session ${i + 1} start time"></div><div><div class="muted">End</div><input type="time" class="field" data-f="e" data-i="${i}" value="${x.e}" aria-label="Session ${i + 1} end time"></div></div></div>`).join('');
    let dates;
    if (F.type === 'once') {
      dates = `<label class="lb">Dates (tap start, then end; same day twice for one day)</label><div id="calbox"></div><div class="muted" id="f-datetxt" style="margin-top:8px"></div>`;
    } else {
      dates = `<label class="lb">Repeat</label><div class="chips">${['daily', 'weekly', 'monthly', 'yearly'].map(r => `<button data-a="frep" data-v="${r}" class="${F.rep === r ? 'on' : ''}">${r[0].toUpperCase() + r.slice(1)}</button>`).join('')}</div>
      <label class="lb">Start date</label><div id="calbox"></div><div class="muted" id="f-first" style="margin-top:8px"></div>`;
      if (F.rep === 'daily') dates += `<label class="lb">Include weekends</label><div class="card"><button class="cbx" style="background:none;border:0;width:100%;color:inherit" data-a="fwk" data-v="sat"><span class="chk${F.sat ? ' on' : ''}">${F.sat ? '&#10003;' : ''}</span>Saturday</button><button class="cbx" style="background:none;border:0;width:100%;color:inherit" data-a="fwk" data-v="sun"><span class="chk${F.sun ? ' on' : ''}">${F.sun ? '&#10003;' : ''}</span>Sunday</button><div class="muted" style="margin-top:6px">Monday to Friday are always included.</div></div>`;
      if (F.rep === 'weekly') dates += `<label class="lb">Repeat on</label><div class="days">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button data-a="fday" data-d="${d}" class="${F.days.indexOf(d) >= 0 ? 'on' : ''}">${U.DOW[d]}</button>`).join('')}</div>`;
      if (F.rep === 'monthly') dates += '<div class="muted" style="margin-top:8px">Repeats on the same day each month. Short months use their last day.</div>';
      if (F.rep === 'yearly') dates += '<div class="muted" style="margin-top:8px">Repeats on the same date each year. Short months use their last day.</div>';
    }
    return `<div class="page-h"><h1>${T.title()}</h1></div>
      <label class="lb" style="margin-top:0" for="f-name">Task Name</label><input id="f-name" class="field" data-f="name" maxlength="80" value="${U.esc(F.name)}" placeholder="e.g. Review budget">
      <label class="lb">Task Type</label><div class="seg"><button data-a="ftype" data-v="once" class="${F.type === 'once' ? 'on' : ''}" ${locked ? 'disabled' : ''}>One-time</button><button data-a="ftype" data-v="repeat" class="${F.type === 'repeat' ? 'on' : ''}" ${locked ? 'disabled' : ''}>Repeating</button></div>
      ${dates}
      <label class="lb">Working Schedule</label>${sess}
      <button class="btn dash" data-a="fadd">+ Add session</button>
      <div id="f-warn"></div>
      <label class="lb" for="f-note">Additional (optional)</label><textarea id="f-note" class="field" data-f="note" placeholder="Add a note...">${U.esc(F.note)}</textarea>
      <div class="muted err" id="f-err" style="margin-top:12px"></div>
      <div class="row" style="margin-top:12px"><button class="btn" data-a="fcancel">Cancel</button><button class="btn p" id="f-save" data-a="fsave" disabled>Save</button></div>`;
  },
  mountCal() {
    const F = T.F, box = document.getElementById('calbox'); if (!box) return;
    const min = T.minDate();
    if (F.type === 'once') {
      T.cal = new UI.Cal(box, { mode: 'range', min, a: F.a, b: F.b, onChange: (a, b) => { F.a = a; F.b = b; T.refresh(); } });
    } else {
      T.cal = new UI.Cal(box, {
        mode: 'single', min, a: F.rs, onChange: a => {
          F.rs = a;
          if (F.rep === 'weekly' && !F.days.length) { F.days = [U.dow(a)]; T.paint(); } else T.refresh();
        }
      });
    }
  },
  // Turn the form into a task object.
  build() {
    const F = T.F;
    const t = {
      id: F.id || U.uid(), name: F.name.trim(), type: F.type, note: F.note.trim(), until: null, deleted: null, exc: {}, created: Date.now(),
      sessions: F.sessions.map(x => ({ s: x.s, e: x.e })).sort((a, b) => (a.s < b.s ? -1 : 1))
    };
    if (F.type === 'once') { t.start = F.a; t.end = F.b; }
    else {
      t.rep = F.rep; t.sat = F.sat; t.sun = F.sun; t.days = F.days.slice();
      t.start = F.rs; t.ad = F.rs ? U.parse(F.rs).getDate() : 1; t.am = F.rs ? U.parse(F.rs).getMonth() + 1 : 1;
    }
    return t;
  },
  errors() {
    const F = T.F, e = [];
    if (!F.name.trim()) e.push('Enter a task name.');
    if (F.type === 'once') { if (!F.a || !F.b) e.push('Pick the start and end date.'); }
    else {
      if (!F.rs) e.push('Pick a start date.');
      if (F.rep === 'weekly' && !F.days.length) e.push('Pick at least one day of the week.');
    }
    if (F.sessions.some(x => !x.s || !x.e)) e.push('Set a start and end time for every session.');
    else if (F.sessions.some(x => x.e <= x.s)) e.push('Each end time must be later than its start time.');
    else if (new Set(F.sessions.map(x => x.s)).size < F.sessions.length) e.push('Two sessions start at the same time.');
    return e;
  },
  warnings() {
    const F = T.F, out = [];
    if (F.sessions.some(x => !x.s || !x.e || x.e <= x.s)) return out;
    if ((F.type === 'once' && (!F.a || !F.b)) || (F.type === 'repeat' && (!F.rs || (F.rep === 'weekly' && !F.days.length)))) return out;
    const tmp = T.build();
    const ss = tmp.sessions;
    for (let i = 0; i < ss.length; i++) for (let j = i + 1; j < ss.length; j++) {
      if (ss[i].s < ss[j].e && ss[j].s < ss[i].e) out.push(`Session ${i + 1} and Session ${j + 1} overlap.`);
    }
    const seen = new Set(), from = tmp.start || U.today();
    for (let k = 0; k < 150; k++) {
      const d = U.addDays(from, k);
      if (tmp.type === 'once' && d > tmp.end) break;
      if (!L.occursOn(tmp, d)) continue;
      for (const o of S.tasks) {
        if (o.deleted || o.id === F.id) continue;
        L.sessionsOn(o, d).forEach(y => {
          ss.forEach((x, i) => {
            const id = i + '|' + o.id;
            if (x.s < y.e && y.s < x.e && !seen.has(id)) { seen.add(id); out.push(`Session ${i + 1} overlaps with "${o.name}" (${U.fmtRange(y.s, y.e)}) on ${U.fmtDate(d, false)}.`); }
          });
        });
      }
    }
    return out.slice(0, 4);
  },
  refresh() {
    const F = T.F; if (!F) return;
    const errs = T.errors();
    const save = document.getElementById('f-save'); if (save) save.disabled = errs.length > 0;
    const er = document.getElementById('f-err'); if (er) er.textContent = errs[0] || '';
    const w = document.getElementById('f-warn');
    if (w) w.innerHTML = T.warnings().map(x => `<div class="warn">Heads up: ${U.esc(x)} You can still save.</div>`).join('');
    const dt = document.getElementById('f-datetxt');
    if (dt) dt.textContent = F.a ? (F.a === F.b || !F.b ? 'Date: ' + U.fmtDate(F.a) : 'From ' + U.fmtDate(F.a) + ' to ' + U.fmtDate(F.b)) : 'No date picked yet.';
    const fs = document.getElementById('f-first');
    if (fs) {
      if (F.rs) { const tmp = T.build(); const fd = L.firstDate(tmp); fs.textContent = fd ? 'First session: ' + U.fmtDate(fd) : ''; } else fs.textContent = 'No date picked yet.';
    }
  },

  // ---------- save / edit / delete ----------
  save() {
    if (T.errors().length) return;
    const F = T.F, nt = T.build();
    if (F.type === 'repeat') { const fd = L.firstDate(nt); if (fd) nt.start = fd; }
    if (F.mode === 'new') { S.tasks.push(nt); T.done('Task saved'); return; }
    if (F.mode === 'resched') {
      S.tasks.push(nt);
      if (S.recs[F.key]) S.recs[F.key].resched = true;
      T.f = 'today'; T.done('Rescheduled. A new copy will show on its date.'); return;
    }
    T.applyEdit(nt);
  },
  done(msg) {
    save(); UI.closePage(); T.F = null; UI.toast(msg, { ms: 3000 }); App.render();
  },
  applyEdit(nt) {
    const F = T.F, o = S.tasks.find(t => t.id === F.id); if (!o) return;
    const sameSess = JSON.stringify(nt.sessions) === JSON.stringify(L.sessionsOn(o, F.ref).length ? L.sessionsOn(o, F.ref).map(x => ({ s: x.s, e: x.e })) : o.sessions);
    const multi = o.type === 'repeat' || o.start !== o.end;
    const base = () => {
      o.name = nt.name; o.note = nt.note;
      if (o.type === 'once') { o.start = nt.start; o.end = nt.end; }
      else if (nt.start !== o.start) { Object.assign(o, { rep: nt.rep, sat: nt.sat, sun: nt.sun, days: nt.days, ad: nt.ad, am: nt.am }); o.start = L.firstDate(Object.assign({}, nt)) || nt.start; }
      else Object.assign(o, { rep: nt.rep, sat: nt.sat, sun: nt.sun, days: nt.days });
    };
    if (!multi || sameSess) { base(); if (!sameSess) o.sessions = nt.sessions; T.done('Task updated'); return; }
    UI.dialog('Apply time change to?', U.esc(o.name) + '. Past records stay unchanged.', [
      { t: 'This day only', cls: 'p', fn: () => { base(); o.exc = o.exc || {}; o.exc[F.ref] = { sessions: nt.sessions }; T.done('Updated for ' + U.fmtDate(F.ref, false)); } },
      { t: 'This and following days', fn: () => {
        if (F.ref <= o.start) { base(); o.sessions = nt.sessions; }
        else {
          const copy = Object.assign({}, U.clone(o), { id: U.uid(), start: F.ref, exc: {}, until: null, name: nt.name, note: nt.note, sessions: nt.sessions });
          if (o.type === 'once') copy.end = nt.end >= F.ref ? nt.end : o.end;
          else Object.assign(copy, { rep: nt.rep, sat: nt.sat, sun: nt.sun, days: nt.days });
          o.until = U.addDays(F.ref, -1);
          S.tasks.push(copy);
        }
        T.done('Updated from ' + U.fmtDate(F.ref, false));
      } },
      { t: 'Cancel' }]);
  },
  del(t) {
    const multi = t.type === 'repeat' || t.start !== t.end, ref = T.ref(t);
    const run = scope => {
      const snap = L.snap();
      if (scope === 'one') { t.exc = t.exc || {}; t.exc[ref] = { del: true }; }
      else if (scope === 'from') t.deleted = ref < t.start ? t.start : ref;
      else t.deleted = t.start;
      T.open = null; save(); App.render();
      UI.toast('Task deleted', { undo: () => { L.restore(snap); App.render(); } });
    };
    if (!multi) { UI.confirm('Delete this task?', 'It will be removed from your list. You can undo this right after.', 'Delete', () => run('all')); return; }
    UI.dialog('Delete this task?', t.type === 'repeat' ? 'Choose what to remove. Past records are kept.' : 'This task runs over several days. Past records are kept.', [
      { t: 'This occurrence only (' + U.fmtDate(ref, false) + ')', cls: 'd', fn: () => run('one') },
      { t: 'This and following', cls: 'dz', fn: () => run('from') },
      { t: 'Cancel' }]);
  }
};

A.tfilter = el => { T.f = el.dataset.v; T.open = null; T.select = false; T.sel.clear(); App.render(); };
A.topen = el => { T.open = T.open === el.dataset.id ? null : el.dataset.id; App.render(); };
A.tsel = () => { T.select = !T.select; T.sel.clear(); App.render(); };
A.tchk = el => { const id = el.dataset.id; T.sel.has(id) ? T.sel.delete(id) : T.sel.add(id); App.render(); };
A.tall = () => { const rows = T.listFor(T.f); const all = rows.every(t => T.sel.has(t.id)); T.sel.clear(); if (!all) rows.forEach(t => T.sel.add(t.id)); App.render(); };
A.tbulk = () => {
  const n = T.sel.size; if (!n) return;
  UI.confirm('Delete ' + n + ' task' + (n > 1 ? 's' : '') + '?', 'Repeating tasks stop from today. Past records are kept. You can undo this right after.', 'Delete', () => {
    const snap = L.snap(), today = U.today();
    S.tasks.forEach(t => { if (T.sel.has(t.id)) t.deleted = t.start > today ? t.start : today; });
    T.sel.clear(); T.select = false; save(); App.render();
    UI.toast(n + ' task' + (n > 1 ? 's' : '') + ' deleted', { undo: () => { L.restore(snap); App.render(); } });
  });
};
A.tnew = () => T.openForm('new');
A.tedit = el => { const t = L.taskById(el.dataset.id); if (t) T.openForm('edit', t); };
A.tdel = el => { const t = L.taskById(el.dataset.id); if (t) T.del(t); };
A.tresched = el => T.openForm('resched', null, el.dataset.k);
A.fcancel = () => { UI.closePage(); T.F = null; };
A.fsave = () => T.save();
A.ftype = el => { if (el.disabled) return; T.F.type = el.dataset.v; T.paint(); };
A.frep = el => { T.F.rep = el.dataset.v; if (T.F.rep === 'weekly' && !T.F.days.length && T.F.rs) T.F.days = [U.dow(T.F.rs)]; T.paint(); };
A.fwk = el => { T.F[el.dataset.v] = !T.F[el.dataset.v]; T.paint(); };
A.fday = el => { const d = +el.dataset.d, a = T.F.days, i = a.indexOf(d); i >= 0 ? a.splice(i, 1) : a.push(d); T.paint(); };
A.fadd = () => { T.F.sessions.push({ s: '', e: '' }); T.paint(); };
A.fdel = el => { T.F.sessions.splice(+el.dataset.i, 1); T.paint(); };

document.addEventListener('input', e => {
  const el = e.target;
  if (!T.F || !el.dataset || !el.dataset.f) return;
  if (el.dataset.f === 'name') T.F.name = el.value;
  else if (el.dataset.f === 'note') T.F.note = el.value;
  else return;
  T.refresh();
});
document.addEventListener('change', e => {
  const el = e.target;
  if (!T.F || !el.dataset || (el.dataset.f !== 's' && el.dataset.f !== 'e')) return;
  const i = +el.dataset.i, F = T.F;
  F.sessions[i][el.dataset.f] = el.value;
  if (F.sessions.every(x => x.s)) {
    const sorted = F.sessions.slice().sort((a, b) => (a.s < b.s ? -1 : a.s > b.s ? 1 : 0));
    if (sorted.some((x, k) => x !== F.sessions[k])) { F.sessions = sorted; T.paint(); return; }
  }
  T.refresh();
});
