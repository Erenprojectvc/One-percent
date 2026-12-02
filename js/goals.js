'use strict';
const G = {
  f: 'active', select: false, sel: new Set(), F: null, swiped: 0,

  list() {
    return L.goalsSorted().filter(g => G.f === 'active' ? g.st === 'active' : g.st !== 'active');
  },
  render() {
    const rows = G.list();
    const allOn = rows.length && rows.every(g => G.sel.has(g.id));
    const selBar = G.select ? `<div class="card sel-row"><button class="chk${allOn ? ' on' : ''}" data-a="gall" aria-label="Select all">${allOn ? '&#10003;' : ''}</button><b>Select all</b></div>` : '';
    const delBar = G.select ? `<div class="bar-bottom"><button class="btn dz" data-a="gbulk" ${G.sel.size ? '' : 'disabled'}>Delete (${G.sel.size} selected)</button></div>` : '';
    const list = rows.length ? rows.map(G.row).join('') : `<div class="card muted">${G.f === 'active' ? 'No active goals. Tap Create Goal to add one.' : 'Completed and dropped goals will show here.'}</div>`;
    return `<div class="page-h"><h1>Goal</h1><button class="link" data-a="gsel">${G.select ? 'Cancel' : 'Select'}</button></div>
    <div class="stack">
      <button class="btn p" data-a="gnew">+ Create Goal</button>
      <div class="chips"><button data-a="gfilter" data-v="active" class="${G.f === 'active' ? 'on' : ''}">Active</button><button data-a="gfilter" data-v="finished" class="${G.f === 'finished' ? 'on' : ''}">Finished</button></div>
      ${selBar}${list}${delBar}
    </div>`;
  },
  sub(g) {
    const over = L.overdue(g);
    return U.fmtMonth(g.ym) + (over ? ' &#183; Overdue' : '') + (g.st === 'completed' ? ' &#183; Completed' : g.st === 'dropped' ? ' &#183; Dropped' : '');
  },
  row(g) {
    const fin = g.st !== 'active', over = L.overdue(g);
    if (G.select) {
      const on = G.sel.has(g.id);
      return `<button class="card sel-row" style="width:100%;border:0;text-align:left;color:inherit" data-a="gchk" data-id="${g.id}"><span class="chk${on ? ' on' : ''}">${on ? '&#10003;' : ''}</span><span><div style="font-weight:600">${U.esc(g.name)}</div><div class="muted" style="margin-top:4px">${G.sub(g)}</div></span></button>`;
    }
    return `<div class="swipe${over ? ' over' : ''}${fin ? ' fin' : ''}"><button class="trash" data-a="gdel" data-id="${g.id}" aria-label="Delete goal">${UI.icons.trash}</button>
      <div class="sw-in"><div><div style="font-weight:600${fin ? ';text-decoration:line-through;color:var(--mu)' : ''}">${U.esc(g.name)}</div><div class="sub muted" style="margin-top:4px">${G.sub(g)}</div></div><button class="dots" data-a="gdots" data-id="${g.id}" aria-label="Goal options">&#8942;</button></div></div>`;
  },

  // ---------- form ----------
  curYM() { return U.monthOf(U.today()); },
  openForm(g) {
    const cur = G.curYM();
    G.F = { id: g ? g.id : null, name: g ? g.name : '', ym: g ? g.ym : '', note: g ? (g.note || '') : '', orig: g ? g.ym : null, year: +(g ? g.ym : cur).slice(0, 4) };
    if (G.F.year < +cur.slice(0, 4)) G.F.year = +cur.slice(0, 4);
    UI.page('');
    G.paint();
  },
  paint() {
    const page = document.querySelector('#overlay .page'); if (!page) return;
    const sc = page.scrollTop, F = G.F, cur = G.curYM(), cy = +cur.slice(0, 4);
    const months = U.MON.map((m, i) => {
      const ym = F.year + '-' + U.pad(i + 1);
      return `<button data-a="gm" data-ym="${ym}" class="${F.ym === ym ? 'on' : ''}" ${ym < cur ? 'disabled' : ''}>${m}</button>`;
    }).join('');
    page.innerHTML = `<div class="page-h"><h1>${F.id ? 'Edit Goal' : 'Create Goal'}</h1></div>
      <label class="lb" style="margin-top:0" for="g-name">Goal Name</label><input id="g-name" class="field" data-g="name" maxlength="80" value="${U.esc(F.name)}" placeholder="e.g. Save emergency fund">
      <label class="lb">Target Month/Year</label>
      <div class="card"><div class="between" style="margin-bottom:12px"><button class="link" data-a="gy" data-v="-1" aria-label="Previous year" ${F.year <= cy ? 'disabled style="opacity:.3"' : ''}>&#9664;</button><b>${F.year}</b><button class="link" data-a="gy" data-v="1" aria-label="Next year">&#9654;</button></div><div class="mgrid">${months}</div><div class="muted" style="margin-top:10px">Past months are blocked.</div></div>
      <label class="lb" for="g-note">Additional (optional)</label><textarea id="g-note" class="field" data-g="note" placeholder="Add a note...">${U.esc(F.note)}</textarea>
      <div class="muted err" id="g-err" style="margin-top:12px"></div>
      <div class="row" style="margin-top:12px"><button class="btn" data-a="gcancel">Cancel</button><button class="btn p" id="g-save" data-a="gsave" disabled>Save</button></div>`;
    page.scrollTop = sc;
    G.refresh();
  },
  errors() {
    const F = G.F, cur = G.curYM();
    if (!F.name.trim()) return 'Enter a goal name.';
    if (!F.ym) return 'Pick a target month and year.';
    if (F.ym < cur && F.ym !== F.orig) return 'Past months are not allowed.';
    return '';
  },
  refresh() {
    const e = G.errors();
    const s = document.getElementById('g-save'); if (s) s.disabled = !!e;
    const r = document.getElementById('g-err'); if (r) r.textContent = e;
  },
  save() {
    if (G.errors()) return;
    const F = G.F;
    if (F.id) { const g = S.goals.find(x => x.id === F.id); if (g) { g.name = F.name.trim(); g.ym = F.ym; g.note = F.note.trim(); } }
    else S.goals.push({ id: U.uid(), name: F.name.trim(), ym: F.ym, note: F.note.trim(), st: 'active', created: Date.now() });
    save(); UI.closePage(); G.F = null; UI.toast('Goal saved', { ms: 3000 }); App.render();
  },
  del(g) {
    UI.confirm('Delete this goal?', 'It will be removed and your goal progress will be recalculated. You can undo this right after.', 'Delete', () => {
      const snap = L.snap(); g.deleted = true; save(); App.render();
      UI.toast('Goal deleted', { undo: () => { L.restore(snap); App.render(); } });
    });
  }
};

A.gfilter = el => { G.f = el.dataset.v; G.select = false; G.sel.clear(); App.render(); };
A.gsel = () => { G.select = !G.select; G.sel.clear(); App.render(); };
A.gchk = el => { const id = el.dataset.id; G.sel.has(id) ? G.sel.delete(id) : G.sel.add(id); App.render(); };
A.gall = () => { const rows = G.list(), all = rows.every(g => G.sel.has(g.id)); G.sel.clear(); if (!all) rows.forEach(g => G.sel.add(g.id)); App.render(); };
A.gbulk = () => {
  const n = G.sel.size; if (!n) return;
  UI.confirm('Delete ' + n + ' goal' + (n > 1 ? 's' : '') + '?', 'They will be removed and your goal progress will be recalculated. You can undo this right after.', 'Delete', () => {
    const snap = L.snap();
    S.goals.forEach(g => { if (G.sel.has(g.id)) g.deleted = true; });
    G.sel.clear(); G.select = false; save(); App.render();
    UI.toast(n + ' goal' + (n > 1 ? 's' : '') + ' deleted', { undo: () => { L.restore(snap); App.render(); } });
  });
};
A.gnew = () => G.openForm(null);
A.gdots = el => {
  if (Date.now() - G.swiped < 350) return;
  const g = S.goals.find(x => x.id === el.dataset.id); if (!g) return;
  UI.menu(el, [{ t: 'Edit', fn: () => G.openForm(g) }, { t: 'Delete', bad: true, fn: () => G.del(g) }]);
};
A.gdel = el => { const g = S.goals.find(x => x.id === el.dataset.id); if (g) G.del(g); };
A.gcancel = () => { UI.closePage(); G.F = null; };
A.gsave = () => G.save();
A.gm = el => { G.F.ym = el.dataset.ym; G.paint(); };
A.gy = el => { G.F.year += +el.dataset.v; G.paint(); };
document.addEventListener('input', e => {
  const el = e.target;
  if (!G.F || !el.dataset || !el.dataset.g) return;
  G.F[el.dataset.g] = el.value;
  G.refresh();
});

// Swipe a goal row to the left to reveal the trash icon.
(function () {
  let s = null;
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('.sw-in');
    if (!el) return;
    s = { el, x: e.clientX, base: el.classList.contains('open') ? -72 : 0, moved: false };
  });
  document.addEventListener('pointermove', e => {
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 8) { s.moved = true; s.el.classList.add('drag'); }
    if (s.moved) s.el.style.transform = 'translateX(' + Math.max(-72, Math.min(0, s.base + dx)) + 'px)';
  });
  const end = () => {
    if (!s) return;
    const el = s.el; el.classList.remove('drag');
    if (s.moved) {
      const m = el.style.transform.match(/-?\d+(\.\d+)?/), v = m ? parseFloat(m[0]) : 0, open = v < -36;
      el.classList.toggle('open', open); el.style.transform = open ? 'translateX(-72px)' : '';
      G.swiped = Date.now();
    }
    s = null;
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
})();
