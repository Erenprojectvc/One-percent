'use strict';
const A = {}; // click actions, filled by each tab (data-a="name")

const UI = {
  icons: {
    thumbs: s => `<svg width="${s || 26}" height="${s || 26}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z"/></svg>`,
    sad: s => `<svg width="${s || 26}" height="${s || 26}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M8 16.2c1-1.4 2.4-2 4-2s3 .6 4 2"/><circle cx="9" cy="10" r=".9" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r=".9" fill="currentColor" stroke="none"/><path class="tear" d="M16.8 12.4v1.6" stroke="#60a5fa" stroke-width="2"/></svg>`,
    spark: s => `<svg width="${s || 26}" height="${s || 26}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.4 6.1 6.6.5-5 4.3 1.6 6.4L12 16.4 6.4 19.8 8 13.4 3 9.1l6.6-.5z"/></svg>`,
    trash: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>`
  },
  ACC: {
    dark: { default: ['#ffffff', '#111111'], navy: ['#93a8e0', '#0b1020'], blue: ['#60a5fa', '#0b1220'], green: ['#2dd4bf', '#04211e'] },
    light: { default: ['#111111', '#ffffff'], navy: ['#14213D', '#ffffff'], blue: ['#2563EB', '#ffffff'], green: ['#0F766E', '#ffffff'] }
  },
  apply() {
    const st = S.settings, root = document.documentElement;
    const th = st.theme === 'light' ? 'light' : 'dark';
    root.dataset.theme = th;
    const c = (UI.ACC[th][st.accent] || UI.ACC[th].default);
    root.style.setProperty('--pr', c[0]); root.style.setProperty('--prt', c[1]);
    document.body.classList.toggle('noanim', !st.anim);
    const m = document.querySelector('meta[name=theme-color]');
    if (m) m.content = th === 'light' ? '#f3f5f9' : '#0b0b0c';
  },

  // ---------- layers (sheets and dialogs) ----------
  layers: [],
  _layer(html, cls) {
    const wrap = document.createElement('div');
    wrap.className = 'scrim ' + (/dlg|viewer/.test(cls) ? 'mid' : '');
    wrap.innerHTML = `<div class="${cls}" role="dialog" aria-modal="true">${html}</div>`;
    wrap.addEventListener('click', e => { if (e.target === wrap) UI.closeTop(); });
    document.getElementById('layer').appendChild(wrap);
    UI.layers.push(wrap);
    return wrap;
  },
  closeTop() { const w = UI.layers.pop(); if (w) w.remove(); },
  closeAll() { while (UI.layers.length) UI.closeTop(); },
  _btns(wrap, buttons) {
    buttons.forEach((b, i) => {
      const el = wrap.querySelector(`[data-btn="${i}"]`);
      if (!el) return;
      el.addEventListener('click', () => {
        UI.closeTop();
        if (b.fn) b.fn();
      });
    });
  },
  btnHtml(buttons) {
    return buttons.map((b, i) => `<button class="btn ${b.cls || ''}" data-btn="${i}" ${b.dis ? 'disabled' : ''}>${b.t}</button>`).join('');
  },
  dialog(title, body, buttons) {
    const w = UI._layer(`<h3>${title}</h3>${body ? `<div class="muted" style="font-size:15px;line-height:1.45">${body}</div>` : ''}${UI.btnHtml(buttons)}`, 'dlg');
    UI._btns(w, buttons);
    return w;
  },
  sheet(title, sub, buttons) {
    const w = UI._layer(`<h3>${title}</h3>${sub ? `<div class="muted">${sub}</div>` : ''}${UI.btnHtml(buttons)}`, 'sheet');
    UI._btns(w, buttons);
    return w;
  },
  confirm(title, body, okLabel, fn, danger = true) {
    UI.dialog(title, body, [{ t: 'Cancel' }, { t: okLabel, cls: danger ? 'dz' : 'p', fn }]);
  },
  custom(html, cls) { return UI._layer(html, cls || 'dlg'); },

  // ---------- full-screen page (forms) ----------
  page(html) {
    const o = document.getElementById('overlay');
    o.innerHTML = `<div class="page">${html}</div>`;
    return o.firstChild;
  },
  closePage() { document.getElementById('overlay').innerHTML = ''; },
  hasPage() { return !!document.getElementById('overlay').firstChild; },

  // ---------- toast ----------
  _tt: null,
  toast(msg, opt = {}) {
    document.querySelectorAll('.toast').forEach(t => t.remove());
    const t = document.createElement('div');
    t.className = 'toast' + (opt.alert ? ' alert' : '');
    t.setAttribute('role', 'status');
    t.innerHTML = `<span>${U.esc(msg)}</span>${opt.undo ? '<button>Undo</button>' : (opt.alert ? '<button>OK</button>' : '')}`;
    document.body.appendChild(t);
    const b = t.querySelector('button');
    if (b) b.addEventListener('click', () => { t.remove(); if (opt.undo) opt.undo(); });
    clearTimeout(UI._tt);
    UI._tt = setTimeout(() => t.remove(), opt.ms || (opt.alert ? 9000 : 6000));
  },

  // ---------- popup menu ----------
  menu(anchor, items) {
    UI.closeMenu();
    const r = anchor.getBoundingClientRect();
    const m = document.createElement('div');
    m.className = 'menu'; m.id = 'menu';
    m.style.top = Math.min(r.bottom + 4, window.innerHeight - 110) + 'px';
    m.style.left = Math.max(8, Math.min(r.right - 150, window.innerWidth - 158)) + 'px';
    m.innerHTML = items.map((x, i) => `<button data-i="${i}" ${x.bad ? 'style="color:var(--bad)"' : ''}>${x.t}</button>`).join('');
    m.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; UI.closeMenu(); items[+b.dataset.i].fn(); });
    document.body.appendChild(m);
  },
  closeMenu() { const m = document.getElementById('menu'); if (m) m.remove(); },

  // ---------- sound, haptics ----------
  beep() {
    if (!S.settings.sound) return;
    try {
      const ac = UI._ac || (UI._ac = new (window.AudioContext || window.webkitAudioContext)());
      [660, 880].forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.value = f; o.type = 'sine';
        g.gain.setValueAtTime(0.0001, ac.currentTime + i * 0.18);
        g.gain.exponentialRampToValueAtTime(0.25, ac.currentTime + i * 0.18 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + i * 0.18 + 0.16);
        o.connect(g); g.connect(ac.destination);
        o.start(ac.currentTime + i * 0.18); o.stop(ac.currentTime + i * 0.18 + 0.18);
      });
      if (navigator.vibrate) navigator.vibrate([120, 60, 120]);
    } catch (e) { /* audio blocked until a tap, ignore */ }
  },

  // ---------- confetti ----------
  confetti() {
    if (!S.settings.anim) return;
    const c = document.createElement('canvas');
    c.className = 'confetti';
    document.body.appendChild(c);
    const dpr = window.devicePixelRatio || 1, W = c.width = innerWidth * dpr, H = c.height = innerHeight * dpr;
    const ctx = c.getContext('2d');
    const cols = ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#a78bfa', '#f472b6', '#ffffff'];
    const ps = Array.from({ length: 150 }, () => ({
      x: W * (0.15 + Math.random() * 0.7), y: H * 0.35, vx: (Math.random() - 0.5) * 16 * dpr, vy: (-8 - Math.random() * 12) * dpr,
      w: (6 + Math.random() * 6) * dpr, h: (8 + Math.random() * 8) * dpr, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: cols[Math.floor(Math.random() * cols.length)]
    }));
    const t0 = performance.now();
    (function frame(t) {
      const el = t - t0;
      ctx.clearRect(0, 0, W, H);
      ps.forEach(p => {
        p.vy += 0.38 * dpr; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vx *= 0.992;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = Math.max(0, 1 - el / 3200);
        ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      });
      if (el < 3200) requestAnimationFrame(frame); else c.remove();
    })(t0);
  }
};

// Month calendar. mode "single" or "range". Range: tap start, then tap end (same day twice = one day).
UI.Cal = class {
  constructor(el, o) {
    this.el = el;
    this.o = Object.assign({ mode: 'single', min: null, max: null, a: null, b: null, onChange() { } }, o);
    this.a = this.o.a; this.b = this.o.b || this.o.a; this.picking = false;
    this.ym = U.monthOf(this.a || this.o.max || U.today());
    if (this.o.min && this.ym < U.monthOf(this.o.min)) this.ym = U.monthOf(this.o.min);
    el.addEventListener('click', e => this.click(e));
    this.draw();
  }
  draw() {
    const p = this.ym.split('-').map(Number), y = p[0], m = p[1];
    const first = new Date(y, m - 1, 1).getDay(), n = U.dim(y, m), o = this.o, today = U.today();
    let h = `<div class="cal"><div class="hd"><button type="button" data-n="-1" aria-label="Previous month" ${o.min && U.addMonths(this.ym, -1) < U.monthOf(o.min) ? 'disabled' : ''}>&#9664;</button><span>${U.MONL[m - 1]} ${y}</span><button type="button" data-n="1" aria-label="Next month" ${o.max && U.addMonths(this.ym, 1) > U.monthOf(o.max) ? 'disabled' : ''}>&#9654;</button></div><div class="g">`;
    U.DOW.forEach(d => { h += `<div class="w">${d.slice(0, 2)}</div>`; });
    for (let i = 0; i < first; i++) h += '<div></div>';
    for (let d = 1; d <= n; d++) {
      const s = y + '-' + U.pad(m) + '-' + U.pad(d);
      const dis = (o.min && s < o.min) || (o.max && s > o.max);
      const sel = s === this.a || s === this.b;
      const inr = this.a && this.b && s > this.a && s < this.b;
      h += `<button type="button" class="dd${sel ? ' sel' : ''}${inr ? ' in' : ''}${s === today ? ' tdy' : ''}" data-d="${s}" ${dis ? 'disabled' : ''}>${d}</button>`;
    }
    this.el.innerHTML = h + '</div></div>';
  }
  click(e) {
    const n = e.target.closest('[data-n]');
    if (n) { this.ym = U.addMonths(this.ym, +n.dataset.n); this.draw(); return; }
    const d = e.target.closest('[data-d]');
    if (!d || d.disabled) return;
    const v = d.dataset.d;
    if (this.o.mode === 'single') { this.a = this.b = v; }
    else if (!this.picking || !this.a || v < this.a) { this.a = this.b = v; this.picking = true; }
    else { this.b = v; this.picking = false; }
    this.draw();
    this.o.onChange(this.a, this.b, this.picking);
  }
};
