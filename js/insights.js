'use strict';
const IS = {
  mode: 'week', off: 0, a: null, b: null, calOpen: false, drill: null, sel: null, ta: null, tb: null, picking: false,

  range() {
    const today = U.today(), cur = U.monthOf(today);
    if (IS.mode === 'week') { const a = U.addDays(U.weekStart(today), IS.off * 7); return [a, U.addDays(a, 6)]; }
    if (IS.mode === 'month') { const ym = U.addMonths(cur, IS.off), p = ym.split('-').map(Number); return [ym + '-01', ym + '-' + U.pad(U.dim(p[0], p[1]))]; }
    if (IS.mode === 'year') { const y = +today.slice(0, 4) + IS.off; return [y + '-01-01', y + '-12-31']; }
    return IS.a && IS.b ? [IS.a, IS.b] : [null, null];
  },
  label(a, b) {
    if (IS.mode === 'week') return U.fmtDate(a, false) + ' - ' + U.fmtDate(b, true);
    if (IS.mode === 'month') return U.fmtMonth(a.slice(0, 7)).replace(' ', ' ');
    if (IS.mode === 'year') return a.slice(0, 4);
    return '';
  },
  // One entry per day up to today (capped so a very long custom range stays quick).
  collect(a, b) {
    const today = U.today(), end = b > today ? today : b, out = [];
    let d = a, n = 0;
    while (d <= end && n < 1500) {
      const it = L.dayItems(d);
      out.push({ d, it, s: it.length ? L.stats(it, d) : null });
      d = U.addDays(d, 1); n++;
    }
    return out;
  },
  avg(days) {
    // Today is left out of the average while it still has open sessions, so a half-done day does not drag the rate down.
    const today = U.today();
    const v = days.filter(x => x.s && x.s.tasks > 0 && !(x.d === today && x.s.pend > 0)).map(x => x.s.pct);
    return v.length ? v.reduce((p, c) => p + c, 0) / v.length : null;
  },
  prevRange(a, b) {
    if (IS.mode === 'week') return [U.addDays(a, -7), U.addDays(a, -1)];
    if (IS.mode === 'month') { const ym = U.addMonths(a.slice(0, 7), -1), p = ym.split('-').map(Number); return [ym + '-01', ym + '-' + U.pad(U.dim(p[0], p[1]))]; }
    if (IS.mode === 'year') { const y = +a.slice(0, 4) - 1; return [y + '-01-01', y + '-12-31']; }
    const n = U.diff(a, b) + 1; return [U.addDays(a, -n), U.addDays(a, -1)];
  },
  streaks(days) {
    const today = U.today();
    let cur = 0;
    for (let k = 0; k < 400; k++) {
      const d = U.addDays(today, -k), s = L.dayStats(d);
      if (!s || s.tasks === 0) continue;
      if (d === today && Math.round(s.pct) < 100 && s.pend > 0) continue;
      if (Math.round(s.pct) >= 100) cur++; else break;
    }
    let best = 0, run = 0;
    days.forEach(x => { if (!x.s || x.s.tasks === 0) return; if (Math.round(x.s.pct) >= 100) { run++; best = Math.max(best, run); } else run = 0; });
    return { cur, best };
  },

  render() {
    const chips = [['week', 'Week'], ['month', 'Month'], ['year', 'Year'], ['custom', 'Custom']].map(c => `<button data-a="imode" data-v="${c[0]}" class="${IS.mode === c[0] ? 'on' : ''}">${c[1]}</button>`).join('');
    const [a, b] = IS.range();
    let nav = '';
    if (IS.mode !== 'custom') nav = `<div class="between"><button class="link" data-a="ioff" data-v="-1" aria-label="Previous period">&#9664;</button><b style="font-size:14px">${U.esc(IS.label(a, b))}</b><button class="link" data-a="ioff" data-v="1" aria-label="Next period" ${IS.off >= 0 ? 'disabled style="opacity:.3"' : ''}>&#9654;</button></div>`;
    else nav = IS.customHtml(a, b);
    let body = '';
    if (a && b) body = IS.body(a, b);
    else if (IS.mode === 'custom') body = '<div class="card muted">Pick a start and end date, then tap Apply.</div>';
    return `<div class="page-h"><h1>Insights</h1></div><div class="stack"><div class="chips">${chips}</div>${nav}${body}</div>`;
  },
  customHtml(a, b) {
    const f = (v, ph) => `<button class="field" style="text-align:left" data-a="ical">${v ? U.fmtDate(v) : ph}</button>`;
    const fields = `<div class="row"><div class="grow"><div class="muted">Start date</div>${f(IS.calOpen ? IS.ta : a, 'Select')}</div><div class="grow"><div class="muted">End date</div>${f(IS.calOpen ? IS.tb : b, 'Select')}</div></div>`;
    if (!IS.calOpen) return fields;
    return fields + `<div id="icalbox"></div><div class="row"><button class="btn" data-a="icancel">Cancel</button><button class="btn p" id="iapply" data-a="iapply" disabled>Apply</button></div>`;
  },
  after() {
    if (App.tab !== 'insights' || !IS.calOpen) return;
    const box = document.getElementById('icalbox'); if (!box) return;
    IS.cal = new UI.Cal(box, {
      mode: 'range', max: U.today(), a: IS.ta, b: IS.tb,
      onChange: (x, y, picking) => { IS.ta = x; IS.tb = y; IS.picking = picking; const ap = document.getElementById('iapply'); if (ap) ap.disabled = picking || !x; }
    });
    const ap = document.getElementById('iapply'); if (ap) ap.disabled = IS.picking || !IS.ta;
  },
  body(a, b) {
    const today = U.today();
    if (a > today) return '<div class="card muted">This period has not started yet.</div>';
    const days = IS.collect(a, b), avg = IS.avg(days);
    if (avg === null && !days.some(x => x.it.length)) return '<div class="card muted">No sessions in this period yet. Create a task and your progress will show here.</div>';
    const pr = IS.prevRange(a, b), pavg = IS.avg(IS.collect(pr[0], pr[1]));
    let cmp = '';
    if (avg !== null && pavg !== null) {
      const d = Math.round(avg) - Math.round(pavg);
      const what = IS.mode === 'week' ? 'last week' : IS.mode === 'month' ? 'last month' : IS.mode === 'year' ? 'last year' : 'the previous ' + (U.diff(a, b) + 1) + ' days';
      cmp = d === 0 ? `<div class="muted">Same as ${what}</div>` : `<div class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '&#9650;' : '&#9660;'} ${Math.abs(d)} point${Math.abs(d) === 1 ? '' : 's'} ${d > 0 ? 'above' : 'below'} ${what}</div>`;
    }
    const tot = { done: 0, paused: 0, dropped: 0, needs: 0 }, cnt = {};
    days.forEach(x => {
      if (!x.s) return;
      tot.done += x.s.done; tot.paused += x.s.paused; tot.dropped += x.s.dropped;
      if (x.d < today) tot.needs += x.s.pend;
      x.it.forEach(i => { if (i.st === 'pause' || i.st === 'drop') cnt[i.task.name] = (cnt[i.task.name] || 0) + 1; });
    });
    const top = Object.entries(cnt).sort((p, q) => q[1] - p[1]).slice(0, 3);
    const stk = IS.streaks(days);
    const ym1 = a.slice(0, 7), ym2 = (b > today ? b : b).slice(0, 7);
    const gl = L.goalsSorted().filter(g => g.ym >= ym1 && g.ym <= ym2);
    const gc = { done: gl.filter(g => g.st === 'completed').length, act: gl.filter(g => g.st === 'active').length, over: gl.filter(g => L.overdue(g)).length, drop: gl.filter(g => g.st === 'dropped').length };
    const line = (x, y, bad) => `<div class="line"><span${bad ? ' style="color:var(--bad)"' : ''}>${x}</span><b>${y}</b></div>`;
    return `<div class="card"><div class="muted">Completion rate${IS.mode === 'custom' ? ' &#183; ' + (U.diff(a, b > today ? today : b) + 1) + ' days' : ''}</div><div class="big">${avg === null ? '-' : Math.round(avg) + '%'}</div>${cmp}</div>
      ${IS.chart(a, b, days)}
      ${IS.detail()}
      <div class="card"><b>Session summary</b><div style="margin-top:6px"></div>${line('Completed', tot.done)}${line('Paused', tot.paused)}${line('Dropped', tot.dropped)}${line('Needs update', tot.needs)}</div>
      <div class="card"><b>Most paused or dropped</b><div style="margin-top:6px"></div>${top.length ? top.map((x, i) => line((i + 1) + '. ' + U.esc(x[0]), x[1] + (x[1] === 1 ? ' time' : ' times'))).join('') : '<div class="muted" style="margin-top:6px">Nothing paused or dropped. Nice!</div>'}</div>
      <div class="card"><b>Streak</b><div class="big" style="font-size:30px;margin-top:6px">${stk.cur} day${stk.cur === 1 ? '' : 's'}</div><div class="muted">Days in a row at 100%. Best in this period: ${stk.best} day${stk.best === 1 ? '' : 's'}</div></div>
      <div class="card"><b>Goals</b> <span class="muted">(target month in this period)</span><div style="margin-top:6px"></div>${gl.length ? line('Completed', gc.done) + line('Active', gc.act) + line('Overdue (part of Active)', gc.over, true) + line('Dropped', gc.drop) : '<div class="muted" style="margin-top:6px">No goals with a target month in this period.</div>'}</div>`;
  },
  chart(a, b, days) {
    const today = U.today();
    const byDay = {}; days.forEach(x => { byDay[x.d] = x; });
    const n = U.diff(a, b) + 1;
    let bars = [], title = 'Daily progress', back = '';
    const mkDaily = (from, to) => {
      const out = [], len = U.diff(from, to) + 1;
      for (let k = 0; k < len; k++) {
        const d = U.addDays(from, k), x = byDay[d];
        let lb;
        if (IS.mode === 'week') lb = U.DOW[U.parse(d).getDay()];
        else { const dn = U.parse(d).getDate(); lb = (len <= 14 || dn === 1 || dn % 5 === 0) ? String(dn) : ''; }
        out.push({ d, v: x && x.s && x.s.tasks > 0 ? Math.round(x.s.pct) : null, lb, kind: 'd' });
      }
      return out;
    };
    if (IS.drill) {
      const p = IS.drill.split('-').map(Number), f = IS.drill + '-01', t = IS.drill + '-' + U.pad(U.dim(p[0], p[1]));
      bars = mkDaily(f < a ? a : f, t > b ? b : t); title = 'Daily progress &#183; ' + U.fmtMonth(IS.drill);
      back = '<button class="link" data-a="iback">&#8249; Back to months</button>';
    } else if (n <= 31) bars = mkDaily(a, b);
    else {
      title = 'Monthly progress';
      const groups = {};
      days.forEach(x => { if (x.s && x.s.tasks > 0) (groups[x.d.slice(0, 7)] = groups[x.d.slice(0, 7)] || []).push(x.s.pct); });
      let ym = a.slice(0, 7); const last = (b > today ? today : b).slice(0, 7);
      while (ym <= last) {
        const g = groups[ym];
        bars.push({ m: ym, v: g ? Math.round(g.reduce((p, c) => p + c, 0) / g.length) : null, lb: U.MON[+ym.slice(5) - 1], kind: 'm' });
        ym = U.addMonths(ym, 1);
      }
    }
    const html = bars.map(x => {
      const h = x.v === null ? 3 : Math.max(3, x.v);
      const sel = x.kind === 'd' && IS.sel === x.d;
      const dim = IS.sel && x.kind === 'd' && !sel;
      const lbl = x.kind === 'd' ? 'data-a="ibar" data-d="' + x.d + '"' : 'data-a="ibar" data-m="' + x.m + '"';
      return `<button class="c${sel ? ' sel' : ''}${dim ? ' dim' : ''}" ${lbl} aria-label="${x.kind === 'd' ? U.fmtDate(x.d) : U.fmtMonth(x.m)}: ${x.v === null ? 'no sessions' : x.v + ' percent'}"><span class="v">${bars.length <= 14 ? (x.v === null ? '-' : x.v + '%') : ''}</span><span class="bar" style="height:${h}px;${x.v === null ? 'opacity:.2' : ''}"></span><span class="l">${x.lb}</span></button>`;
    }).join('');
    return `<div class="card"><div class="between"><b>${title}</b>${back}</div><div class="chart" style="height:${bars.length > 14 ? 130 : 150}px">${html}</div><div class="muted" style="margin-top:10px">${bars[0] && bars[0].kind === 'm' ? 'Tap a month to see its days.' : 'Tap a bar to see that day.'}</div></div>`;
  },
  detail() {
    const d = IS.sel; if (!d) return '';
    const it = L.dayItems(d);
    if (!it.length) return `<div class="card"><b>${U.fmtLong(d)}</b><div class="muted" style="margin-top:6px">No sessions on this day.</div></div>`;
    const s = L.stats(it, d);
    const nm = i => `<div class="pill"><div><b>${U.esc(i.task.name)}</b><div class="muted">${U.fmtRange(i.s, i.e)}</div></div>`;
    const miss = it.filter(i => i.st === 'none' || i.st === 'start' || i.st === 'pause');
    const done = it.filter(i => i.st === 'done'), drop = it.filter(i => i.st === 'drop');
    const why = i => i.st === 'pause' ? (i.w ? 'Paused after start' : 'Paused before start') : i.st === 'start' ? 'Started, not finished' : 'Not started';
    return `<div class="card"><b>${U.fmtLong(d)} &#183; ${Math.round(s.pct)}%</b><div class="muted" style="margin-top:4px">${s.done}/${s.total} sessions completed &#183; ${s.paused} Paused &#183; ${s.dropped} Dropped</div>
      ${miss.length ? '<div style="font-size:13px;font-weight:700;margin-top:12px;color:var(--warn)">NOT COMPLETED</div>' + miss.map(i => nm(i) + `<span>${why(i)}</span></div>`.replace('<div class="pill">', '')).join('') : ''}
      ${done.length ? '<div style="font-size:13px;font-weight:700;margin-top:12px">COMPLETED</div>' + done.map(i => nm(i) + '<span>&#10003;</span></div>').join('') : ''}
      ${drop.length ? '<div style="font-size:13px;font-weight:700;margin-top:12px" class="muted">DROPPED</div>' + drop.map(i => nm(i) + '<span class="muted">Dropped</span></div>').join('') : ''}</div>`;
  }
};

A.imode = el => {
  IS.mode = el.dataset.v; IS.off = 0; IS.drill = null; IS.sel = null;
  if (IS.mode === 'custom') { IS.calOpen = !(IS.a && IS.b); IS.ta = IS.a; IS.tb = IS.b; IS.picking = false; } else IS.calOpen = false;
  App.render();
};
A.ioff = el => { if (el.disabled) return; IS.off += +el.dataset.v; if (IS.off > 0) IS.off = 0; IS.drill = null; IS.sel = null; App.render(); };
A.ibar = el => {
  if (el.dataset.m) { IS.drill = el.dataset.m; IS.sel = null; } else IS.sel = IS.sel === el.dataset.d ? null : el.dataset.d;
  App.render();
};
A.iback = () => { IS.drill = null; IS.sel = null; App.render(); };
A.ical = () => { IS.calOpen = true; IS.ta = IS.a; IS.tb = IS.b; IS.picking = false; App.render(); };
A.icancel = () => { IS.calOpen = false; App.render(); };
A.iapply = () => { if (!IS.ta || IS.picking) return; IS.a = IS.ta; IS.b = IS.tb || IS.ta; IS.calOpen = false; IS.drill = null; IS.sel = null; App.render(); };
