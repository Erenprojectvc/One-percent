'use strict';
const More = {
  render() {
    const st = S.settings;
    const tog = (k, label) => `<div class="mrow"><span>${label}</span><button class="tog${st[k] ? ' on' : ''}" data-a="mset" data-k="${k}" role="switch" aria-checked="${!!st[k]}" aria-label="${label}"></button></div>`;
    const acc = { default: 'Default', navy: 'Navy', blue: 'Blue', green: 'Green' }[st.accent] || 'Default';
    return `<div class="page-h"><h1>More</h1></div>
      <button class="mrow" data-a="mbackup"><span>Backup</span><span class="r">Export / Import &#8250;</span></button>
      ${tog('anim', 'Animations')}
      <button class="mrow" data-a="mlook"><span>Appearance</span><span class="r">${st.theme === 'light' ? 'Light' : 'Black'} &#183; ${acc} &#8250;</span></button>
      <div class="mrow" style="opacity:.75"><span>Achievements</span><span class="r">Coming soon</span></div>
      <button class="mrow" data-a="mhow"><span>How to use</span><span class="r">&#8250;</span></button>
      <button class="mrow bad" data-a="mreset"><span>Reset data</span><span class="r">&#8250;</span></button>
      <p class="muted" style="text-align:center;margin-top:18px">One Percent &#183; Version 7 &#183; Everything stays on this device.<br>Use Backup so you never lose your data.</p>
      <input type="file" id="bkfile" accept="application/json,.json" class="hide">`;
  },
  appearance() {
    const st = S.settings, th = st.theme === 'light' ? 'light' : 'dark';
    const sw = (k, label) => `<button data-a="macc" data-v="${k}" class="${st.accent === k ? 'on' : ''}"><span class="swatch" style="background:${UI.ACC[th][k][0]}"></span>${label}</button>`;
    UI.closeAll();
    UI.custom(`<h3>Appearance</h3>
      <label class="lb" style="margin-top:4px">Theme</label>
      <div class="opt"><button data-a="mtheme" data-v="dark" class="${th === 'dark' ? 'on' : ''}">Black</button><button data-a="mtheme" data-v="light" class="${th === 'light' ? 'on' : ''}">Light</button></div>
      <label class="lb">Accent color</label>
      <div class="opt">${sw('default', 'Default')}${sw('navy', 'Navy')}${sw('blue', 'Blue')}${sw('green', 'Green')}</div>
      <button class="btn p" data-a="mclose" style="margin-top:8px">Done</button>`, 'sheet');
  },
  backup() {
    UI.closeAll();
    UI.custom(`<h3>Backup</h3>
      <div class="muted" style="font-size:15px">Your tasks, goals and settings are saved only on this device. Export a backup file and keep it safe, for example in your cloud storage.</div>
      <label class="cbx"><input type="checkbox" id="bk-photos" checked style="width:22px;height:22px"> Include photos (${Photos.list.length})</label>
      <button class="btn p" data-a="mexport">Export backup</button>
      <button class="btn" data-a="mimport">Import backup</button>
      <button class="btn" data-a="mclose">Close</button>`, 'sheet');
  },
  how() {
    const p = UI.page(`<div class="page-h"><h1>How to use</h1></div>
      <div class="stack" style="font-size:15px;line-height:1.5">
        <div class="card"><b>Your day</b><br>The Home donut shows today's progress. Each task gets an equal share, split between its sessions.</div>
        <div class="card"><b>Update a session</b><br><b>Start</b> adds half of its share. <b>Completed</b> (only after Start) adds the rest. <b>Paused</b> keeps what you started and leaves the rest blank. <b>Drop</b> removes it and the shares are recalculated.</div>
        <div class="card"><b>Paused sessions</b><br>Find them in the Task tab, under Paused. <b>Edit</b> moves one day (pick a new date and time) or changes every upcoming occurrence of a repeating task. <b>Dismiss</b> removes it from the list, and it still counts as paused in Insights. Items clear themselves after 7 days.</div>
        <div class="card"><b>Ending a repeating task</b><br>Open it in the Task tab and tap <b>End now</b>. Sessions you already updated today stay, untouched ones are removed, and nothing is scheduled after today.</div>
        <div class="card"><b>Needs update</b><br>A session you did not finish is carried to the next day with a Needs update label. Pause it, then reschedule, or drop it.</div>
        <div class="card"><b>Reactions</b><br>100% brings confetti. 61-99% shows a thumbs-up. 60% or below shows a gentle sad icon in the evening or at midnight.</div>
        <div class="card"><b>Install the app</b><br><b>iPhone:</b> open in Safari, tap Share, then Add to Home Screen.<br><b>Android:</b> open in Chrome, tap the menu, then Install app or Add to Home screen.</div>
        <button class="btn p" data-a="mback">Back</button>
      </div>`);
    p.scrollTop = 0;
  },
  async importFile(file) {
    if (!file) return;
    try {
      const o = Backup.parse(await file.text());
      UI.confirm('Replace your data?', `This backup has ${o.data.tasks.filter(t => !t.deleted).length} tasks and ${o.data.goals.filter(g => !g.deleted).length} goals${o.photos ? ' and ' + o.photos.length + ' photos' : ''}. Your current data on this device will be replaced.`, 'Replace', async () => {
        S = normalize(o.data);
        if (o.photos) await Photos.replaceAll(o.photos);
        save(); UI.apply(); H.startDay(); App.render(); UI.toast('Backup restored', { ms: 3000 });
      });
    } catch (e) { UI.toast(e.message && e.message.indexOf('backup') >= 0 ? e.message : 'That file could not be read as a backup.'); }
  }
};

A.mset = el => { const k = el.dataset.k; S.settings[k] = !S.settings[k]; save(); UI.apply(); App.render(); };
A.mlook = () => More.appearance();
A.mtheme = el => { S.settings.theme = el.dataset.v; save(); UI.apply(); More.appearance(); App.render(); };
A.macc = el => { S.settings.accent = el.dataset.v; save(); UI.apply(); More.appearance(); App.render(); };
A.mclose = () => UI.closeAll();
A.mbackup = () => More.backup();
A.mexport = () => { const c = document.getElementById('bk-photos'); Backup.download(c ? c.checked : true); UI.toast('Backup file saved to your downloads', { ms: 3500 }); };
A.mimport = () => { const f = document.getElementById('bkfile'); if (f) { UI.closeAll(); f.click(); } };
A.mhow = () => More.how();
A.mback = () => UI.closePage();
A.mreset = () => UI.confirm('Reset all data?', 'This deletes every task, goal, record and photo on this device. Export a backup first if you might want them back.', 'Continue', () => {
  UI.confirm('Are you sure?', 'This cannot be undone.', 'Reset everything', async () => {
    S = normalize(null); await Photos.replaceAll([]); save(); UI.apply(); H.startDay(); App.tab = 'home'; App.render(); UI.toast('All data was reset', { ms: 3000 });
  });
});
