'use strict';
// Core rules: scheduling, statuses, donut maths, carry-over.
const L = {
  // ---------- scheduling ----------
  occursOn(t, d) {
    if (d < t.start) return false;
    if (t.until && d > t.until) return false;
    if (t.exc && t.exc[d] && t.exc[d].del) return false;
    if (t.type === 'once') return d <= t.end;
    const dt = U.parse(d), w = dt.getDay();
    switch (t.rep) {
      case 'daily': return (w >= 1 && w <= 5) || (w === 6 && !!t.sat) || (w === 0 && !!t.sun);
      case 'weekly': return (t.days || []).indexOf(w) >= 0;
      case 'monthly': return dt.getDate() === Math.min(t.ad, U.dim(dt.getFullYear(), dt.getMonth() + 1));
      case 'yearly': return dt.getMonth() + 1 === t.am && dt.getDate() === Math.min(t.ad, U.dim(dt.getFullYear(), t.am));
    }
    return false;
  },
  sessionsOn(t, d) {
    if (!L.occursOn(t, d)) return [];
    const ex = t.exc && t.exc[d];
    const arr = (ex && ex.sessions) ? ex.sessions : t.sessions;
    return arr.slice().sort((a, b) => (a.s < b.s ? -1 : a.s > b.s ? 1 : 0));
  },
  firstDate(t) {
    for (let i = 0; i < 800; i++) { const d = U.addDays(t.start, i); if (L.occursOn(t, d)) return d; }
    return null;
  },
  nextOcc(t, from) {
    for (let i = 0; i < 800; i++) {
      const d = U.addDays(from, i);
      if (t.until && d > t.until) return null;
      if (L.occursOn(t, d) && L.sessionsOn(t, d).length) return d;
    }
    return null;
  },
  key(t, d, i) { return t.id + '|' + d + '|' + i; },
  parseKey(k) { const p = k.split('|'); return { id: p[0], date: p[1], idx: +p[2] }; },
  taskById(id) { return S.tasks.find(t => t.id === id); },

  // ---------- statuses ----------
  // rec: { st: start|done|pause|drop, w: wasStarted, pv: previous (none|start), rd: resolved-on date, resched }
  stat(rec, D) {
    if (!rec) return { st: 'none' };
    if (rec.rd && rec.rd > D) return { st: rec.pv === 'start' ? 'start' : 'none' };
    return { st: rec.st, w: !!rec.w };
  },
  mk(t, d, i, x, carry) {
    const key = L.key(t, d, i);
    return { key, task: t, date: d, idx: i, n: i + 1, s: x.s, e: x.e, rec: S.recs[key], carry: !!carry };
  },
  itemsFor(d) {
    const out = [];
    for (const t of S.tasks) {
      const ss = L.sessionsOn(t, d);
      ss.forEach((x, i) => {
        const it = L.mk(t, d, i, x, false);
        if (t.endNow === d && !(it.rec && it.rec.st)) return;
        if (t.deleted && d >= t.deleted) {
          const r = it.rec;
          if (!(r && r.st === 'done' && !(r.rd && r.rd > d))) return;
        }
        out.push(it);
      });
    }
    out.sort((a, b) => (a.s < b.s ? -1 : a.s > b.s ? 1 : 0));
    return out;
  },
  // Most recent earlier occurrence of each session, if it was never finished.
  carry(today) {
    const res = [];
    for (const t of S.tasks) {
      if (t.deleted) continue;
      const seen = new Set();
      for (let k = 1; k <= 370; k++) {
        const d = U.addDays(today, -k);
        if (d < t.start) break;
        const ss = L.sessionsOn(t, d);
        ss.forEach((x, i) => {
          if (seen.has(i)) return;
          if (t.endNow === d && !S.recs[L.key(t, d, i)]) return;
          seen.add(i);
          const rec = S.recs[L.key(t, d, i)];
          const st = rec ? rec.st : 'none';
          // Still-open sessions carry over; ones paused or dropped today stay visible today.
          if (st === 'none' || st === 'start' || (rec && rec.rd === today && (st === 'pause' || st === 'drop'))) res.push(L.mk(t, d, i, x, true));
        });
        if (seen.size >= t.sessions.length) break;
      }
    }
    return res;
  },
  todayItems() {
    const today = U.today();
    const c = L.carry(today).sort((a, b) => (a.s < b.s ? -1 : 1));
    return c.concat(L.itemsFor(today));
  },
  dayItems(d) { return d === U.today() ? L.todayItems() : L.itemsFor(d); },

  // ---------- donut maths ----------
  // Every task with at least one live session gets an equal share; a task's share is split between its live sessions.
  stats(items, D) {
    const by = {};
    let dropped = 0;
    for (const it of items) {
      const s = L.stat(it.rec, D);
      it.st = s.st; it.w = s.w;
      if (s.st === 'drop') { dropped++; continue; }
      (by[it.task.id] = by[it.task.id] || []).push(it);
    }
    const groups = Object.values(by);
    let total = 0, done = 0, paused = 0, pend = 0, pct = 0;
    for (const a of groups) {
      const share = 100 / groups.length / a.length;
      for (const i of a) {
        total++;
        if (i.st === 'done') { pct += share; done++; }
        else if (i.st === 'start') { pct += share / 2; pend++; }
        else if (i.st === 'pause') { if (i.w) pct += share / 2; paused++; }
        else pend++;
      }
    }
    return { pct, total, done, paused, dropped, pend, tasks: groups.length, count: items.length };
  },
  dayStats(d) { const it = L.dayItems(d); if (!it.length) return null; return L.stats(it, d); },

  setStatus(item, st) {
    const cur = item.rec;
    const rec = { st, pv: cur && cur.st === 'start' ? 'start' : 'none' };
    if (st === 'pause') rec.w = !!(cur && cur.st === 'start');
    if (item.carry) rec.rd = U.today();
    S.recs[item.key] = rec;
  },
  undo(item) {
    const r = item.rec;
    if (!r) return;
    if (r.pv === 'start') S.recs[item.key] = { st: 'start' };
    else delete S.recs[item.key];
  },

  // ---------- lists ----------
  liveTasks() { return S.tasks.filter(t => !t.deleted); },
  pausedList() {
    const out = [];
    for (const k of Object.keys(S.recs)) {
      const r = S.recs[k];
      if (r.st !== 'pause' || r.resched || r.hid) continue;
      const p = L.parseKey(k), t = L.taskById(p.id);
      if (!t || p.date < U.addDays(U.today(), -7)) continue;
      const ss = L.sessionsOn(t, p.date);
      const x = ss[p.idx] || t.sessions[p.idx];
      if (!x) continue;
      out.push({ key: k, task: t, date: p.date, idx: p.idx, n: p.idx + 1, s: x.s, e: x.e, w: !!r.w });
    }
    out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.s < b.s ? -1 : 1));
    return out;
  },
  // Last 7 days only. Older or removed items leave the list but stay in the records and Insights.
  finishedList(limit = 60) {
    const out = [], today = U.today(), hid = S.meta.hid || {};
    for (let k = 1; k <= 7 && out.length < limit; k++) {
      const d = U.addDays(today, -k);
      const by = {};
      for (const it of L.itemsFor(d)) (by[it.task.id] = by[it.task.id] || []).push(it);
      for (const id of Object.keys(by)) {
        const a = by[id];
        const sts = a.map(i => L.stat(i.rec, d).st);
        if (sts.every(s => s === 'done' || s === 'drop') && !hid[id + '|' + d]) {
          const done = sts.filter(s => s === 'done').length;
          out.push({ task: a[0].task, date: d, label: done === 0 ? 'Dropped' : (done === sts.length ? 'Completed' : 'Completed ' + done + '/' + sts.length) });
        }
      }
    }
    // Repeating tasks ended in the last 7 days.
    for (const t of S.tasks) {
      if (t.endNow && U.diff(t.endNow, today) <= 7 && !hid[t.id + '|' + t.endNow + '|end']) out.push({ task: t, date: t.endNow, label: 'Ended', key: t.id + '|' + t.endNow + '|end' });
    }
    out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    return out.slice(0, limit);
  },
  patternText(t) {
    if (t.type === 'once') return 'One-time';
    if (t.rep === 'daily') return 'Daily' + (t.sat && t.sun ? ' (incl. Sat, Sun)' : t.sat ? ' (incl. Sat)' : t.sun ? ' (incl. Sun)' : ' (Mon-Fri)');
    if (t.rep === 'weekly') return 'Weekly: ' + (t.days || []).slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => U.DOW[d]).join(', ');
    if (t.rep === 'monthly') return 'Monthly on day ' + t.ad;
    return 'Yearly on ' + U.MON[t.am - 1] + ' ' + t.ad;
  },

  // ---------- goals ----------
  goalsSorted() {
    return S.goals.filter(g => !g.deleted).sort((a, b) => (a.ym < b.ym ? -1 : a.ym > b.ym ? 1 : a.name.localeCompare(b.name)));
  },
  goalStats(goals) {
    const list = goals || L.goalsSorted();
    const dropped = list.filter(g => g.st === 'dropped').length;
    const done = list.filter(g => g.st === 'completed').length;
    const live = list.length - dropped;
    return { total: list.length, done, dropped, live, pct: live ? done / live * 100 : 0 };
  },
  overdue(g) { return g.st === 'active' && g.ym < U.monthOf(U.today()); },

  // ---------- snapshots for Undo ----------
  snap() { return { tasks: U.clone(S.tasks), recs: U.clone(S.recs), goals: U.clone(S.goals), hid: U.clone(S.meta.hid || {}) }; },
  restore(s) { S.tasks = s.tasks; S.recs = s.recs; S.goals = s.goals; S.meta.hid = s.hid || {}; save(); }
};
