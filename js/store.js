'use strict';
const KEY = 'onepercent.v1';
let S = null;

function defaults() {
  return {
    v: 1, tasks: [], recs: {}, goals: [],
    settings: { theme: 'dark', accent: 'default', anim: true, photosOn: true },
    meta: { bags: {}, last: '', lastMorning: '', morningDay: '', recapDay: '', sadDay: '', msg: '', msgDay: '', hid: {} }
  };
}
function normalize(o) {
  const d = defaults();
  const s = Object.assign(d, o || {});
  s.settings = Object.assign(defaults().settings, (o && o.settings) || {});
  s.meta = Object.assign(defaults().meta, (o && o.meta) || {});
  if (!Array.isArray(s.tasks)) s.tasks = [];
  if (!Array.isArray(s.goals)) s.goals = [];
  if (!s.recs || typeof s.recs !== 'object') s.recs = {};
  return s;
}
function load() {
  try { const r = localStorage.getItem(KEY); S = normalize(r ? JSON.parse(r) : null); }
  catch (e) { S = normalize(null); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { if (window.UI) UI.toast('Could not save. Storage may be full or blocked.'); }
}

// Photos live in IndexedDB so they do not fill the small settings store.
const Photos = {
  list: [], db: null, mem: false,
  open() {
    return new Promise(res => {
      try {
        const r = indexedDB.open('onepercent', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' });
        r.onsuccess = () => { Photos.db = r.result; res(); };
        r.onerror = () => { Photos.mem = true; res(); };
      } catch (e) { Photos.mem = true; res(); }
    });
  },
  store(mode) { return Photos.db.transaction('photos', mode).objectStore('photos'); },
  async load() {
    await Photos.open();
    if (Photos.mem || !Photos.db) { Photos.mem = true; return; }
    await new Promise(res => {
      const q = Photos.store('readonly').getAll();
      q.onsuccess = () => { Photos.list = (q.result || []).sort((a, b) => a.ts - b.ts); res(); };
      q.onerror = () => res();
    });
  },
  add(data, c, ar) {
    const p = { id: U.uid(), data, ts: Date.now() + Photos.list.length };
    if (c && ar) { p.c = c; p.ar = ar; }
    Photos.list.push(p);
    if (!Photos.mem) Photos.store('readwrite').put(p);
    return p;
  },
  // Save a new crop (zoom and position) for a photo. The original picture is never changed.
  update(id, c, ar) {
    const p = Photos.list.find(x => x.id === id); if (!p) return;
    p.c = c; p.ar = ar;
    if (!Photos.mem) Photos.store('readwrite').put(p);
  },
  del(id) {
    Photos.list = Photos.list.filter(p => p.id !== id);
    if (!Photos.mem) Photos.store('readwrite').delete(id);
  },
  async replaceAll(arr) {
    Photos.list = [];
    if (!Photos.mem) await new Promise(res => { const q = Photos.store('readwrite').clear(); q.onsuccess = q.onerror = () => res(); });
    (arr || []).slice(0, 10).forEach(p => { if (p && p.data) Photos.add(p.data, p.c, p.ar); });
  }
};

const Backup = {
  build(withPhotos) {
    const o = { app: 'one-percent', v: 1, exportedAt: new Date().toISOString(), data: S };
    if (withPhotos) o.photos = Photos.list.map(p => ({ data: p.data, c: p.c, ar: p.ar }));
    return JSON.stringify(o);
  },
  download(withPhotos) {
    const blob = new Blob([Backup.build(withPhotos)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'one-percent-backup-' + U.today() + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
  parse(text) {
    const o = JSON.parse(text);
    if (!o || o.app !== 'one-percent' || !o.data || !Array.isArray(o.data.tasks)) throw new Error('This is not a One Percent backup file.');
    return o;
  }
};
