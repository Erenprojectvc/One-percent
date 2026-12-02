'use strict';
const App = {
  tab: 'home', day: '', alerted: {},
  TABS: [['home', 'Home'], ['task', 'Task'], ['goal', 'Goal'], ['insights', 'Insights'], ['more', 'More']],
  mod() { return { home: H, task: T, goal: G, insights: IS, more: More }[App.tab]; },
  render() {
    const v = document.getElementById('view'), sc = v.scrollTop, m = App.mod();
    v.innerHTML = m.render();
    v.scrollTop = sc;
    const paused = L.pausedList().length;
    document.getElementById('nav').innerHTML = App.TABS.map(t => `<button data-a="tab" data-v="${t[0]}" class="${App.tab === t[0] ? 'on' : ''}" ${App.tab === t[0] ? 'aria-current="page"' : ''}>${t[1]}${t[0] === 'task' && paused ? `<span class="dot" aria-label="${paused} paused">${paused}</span>` : ''}</button>`).join('');
    if (m.after) m.after();
  },
  go(t) {
    if (App.tab === t) return;
    App.tab = t; UI.closeMenu();
    App.render();
    document.getElementById('view').scrollTop = 0;
  },
  // Midnight rollover and coming back to the app.
  checkDay() {
    const today = U.today();
    if (App.day !== today) {
      App.day = today; App.alerted = {};
      H.startDay(); H.recap();
      T.open = null;
      App.render();
    } else { H.checkSad(); }
  },
  // Alerts at session start time (only while the app is open).
  tick() {
    App.checkDay();
    if (!S.settings.alerts) return;
    const now = U.nowHM(), items = L.todayItems();
    L.stats(items, U.today());
    items.forEach(i => {
      if (i.carry || i.st !== 'none' || i.s !== now || App.alerted[i.key]) return;
      App.alerted[i.key] = 1;
      UI.toast("It's " + U.fmtTime(i.s) + ': time for ' + i.task.name, { alert: true });
      UI.beep();
    });
  },
  async init() {
    load();
    UI.apply();
    await Photos.load();
    App.day = U.today();
    H.startDay();
    App.render();
    H.recap();
    setInterval(App.tick, 15000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) App.tick(); });
    window.addEventListener('focus', App.tick);
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { });
  }
};

A.tab = el => App.go(el.dataset.v);

document.addEventListener('click', e => {
  if (!e.target.closest('.menu') && !e.target.closest('[data-a=gdots]')) UI.closeMenu();
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const fn = A[el.dataset.a];
  if (fn) fn(el, e);
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'pfile') { H.addPhotos(el.files).then(() => { el.value = ''; }); }
  else if (el.id === 'bkfile') { More.importFile(el.files[0]).then(() => { el.value = ''; }); }
});

App.init();
