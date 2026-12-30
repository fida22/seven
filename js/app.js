/* Screens and taps. Rules live in engine.js, exercises in data.js, drawings in figures.js. */
(function () {
  const D = DATA, E = ENGINE, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const app = $('#app'), sheet = $('#sheet'), timerEl = $('#timer');
  const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], WDL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => E.iso(new Date());
  const ex = id => D.EX[id];
  const nice = (s, year) => { const d = E.parse(s); return WD[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()] + (year ? ' ' + d.getFullYear() : ''); };
  const when = s => { const n = E.daysBetween(today(), s); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : nice(s); };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l5 5L20 7"/></svg>';
  const roleName = s => s.role === 'core' ? D.PATTERNS[s.p].name : D.ROLES[s.role].name;
  /* 'Compound squat', 'Accessory rotation', 'Carry' */
  const longName = s => { if (s.p === 'carry') return 'Carry'; const k = E.kindOf(s.p, s.ex, s.role) || 'compound'; return D.ROLES[k].name + ' ' + D.PATTERNS[s.p].name.toLowerCase(); };
  const sideText = id => ex(id).side ? ' each ' + ex(id).side : '';
  const roundW = v => E.tidy(v);
  /* 'per hand' is spelled out on the exercise screen, so lists stay short */
  const short = (id, w) => E.weightText(id, w).replace(' per hand', '').replace(' added', '');
  const targetText = (id, s) => s.sets + ' × ' + (ex(id).time ? s.reps + ' sec' : s.reps);

  let st = STORE.load(), tab = 'today', openItem = 0, editing = null, draft = null, seenEasy;
  const save = () => { if (!STORE.save(st) && !save.told) { save.told = 1; toast('This browser is not saving your data'); } };

  // ---------- small helpers
  let swReg = null, version = 0;
  let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
  function openSheet(title, body, keep) { sheet.innerHTML = `<div class="shead"><h2 id="sheet-title">${title}</h2><button class="text" data-a="close">Close</button></div><div class="sbody">${body}</div>`; if (!sheet.open) sheet.showModal(); if (!keep) $('.sbody', sheet).scrollTop = 0; figures(sheet); }
  const closeSheet = () => { if (sheet.open) sheet.close(); };
  sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
  /* data-fig = playing animation, data-still = single picture */
  function figures(root) {
    $$('canvas[data-fig]', root).forEach(cv => { cv._play = FIG.mount(cv, ex(cv.dataset.fig), !still); });
    $$('canvas[data-still]', root).forEach(cv => { const w = cv.clientWidth || 84; cv.width = w * 3; cv.height = w * 2.4; cv._tiny = true; const x = ex(cv.dataset.still); FIG.still(cv, x, x.o.hinge || (x.anim === 'hinge' && x.o.floor) ? .02 : .46); });
  }
  const stage = id => `<button class="stage" data-a="play" aria-label="Animation of ${esc(ex(id).name)}. Tap to pause or play."><canvas data-fig="${id}"></canvas><span>${still ? 'Play' : 'Pause'}</span></button>${ex(id).approx ? '<p class="small soft">This shows the general movement. Use the video for this exact version.</p>' : ''}`;
  const yt = id => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(ex(id).name.replace(/\(.*?\)/g, '').trim() + ' proper form');
  const cues = (id, p) => `<ul class="cues"><li>${esc(ex(id).tip)}</li>${D.CUES[p].map(c => `<li>${esc(c)}</li>`).join('')}</ul>`;

  /* A bar that loads one plate for each movement pattern trained this week */
  function barbell(c) {
    const h = [104, 104, 94, 86, 78, 78, 66], col = ['#FF8F6E', '#FFC876', '#8FDCCB', '#CDB9FA', '#FF8F6E', '#FFC876', '#8FDCCB'], names = D.GROUPS.filter(g => c[g[0]]).map(g => g[1]);
    return `<svg class="barbell" viewBox="0 0 343 134" role="img" aria-label="${names.length} of 7 patterns trained this week${names.length ? ': ' + names.join(', ') : ''}"><rect x="-6" y="48" width="355" height="8" rx="4" fill="var(--hero-low)"/>${D.GROUPS.map((g, i) => { const x = 24.5 + i * 49, on = c[g[0]]; return `<rect x="${x - 13}" y="${52 - h[i] / 2}" width="26" height="${h[i]}" rx="11" fill="${on ? col[i] : 'var(--hero-low)'}"/><text x="${x}" y="127" text-anchor="middle" fill="${on ? '#fff' : 'var(--hero-soft)'}">${g[1]}</text>`; }).join('')}</svg>`;
  }
  const sleeve = (b, cls) => `<div class="sleeve ${cls}" role="img" aria-label="${Math.round(b.frac * 100)} percent of the way"><i style="width:${Math.round(b.frac * 100)}%"></i></div>`;
  const thumb = id => `<span class="thumb"><canvas data-still="${id}"></canvas></span>`;
  const line = (slot, sub, right, attrs) => `<${attrs ? 'button' : 'div'} class="line ${slot.role}" ${attrs || ''}>${thumb(slot.ex)}<span><b>${esc(ex(slot.ex).name)}</b><small>${sub}</small></span><span class="amt">${right}</span></${attrs ? 'button' : 'div'}>`;
  /* A day's exercises in three short groups */
  function dayList(day, row) { return [['Compounds', s => s.role === 'compound'], ['Accessories', s => s.role === 'accessory'], ['Core and carry', s => s.role === 'core' || s.role === 'carry']].map(([n, f]) => { const g = day.map((s, i) => [s, i]).filter(x => f(x[0])); return g.length ? `<p class="group">${g.length > 1 ? n : roleName(g[0][0])}</p><ul class="list">${g.map(([s, i]) => `<li>${row(s, i)}</li>`).join('')}</ul>` : ''; }).join(''); }

  // ---------- tabs
  function tabs() { const el = $('#tabs'); el.hidden = !st || !!editing || tab === 'workout' || tab === 'setup' || tab === 'done'; el.innerHTML = [['today', 'Today'], ['plan', 'Plan'], ['progress', 'Progress'], ['settings', 'Settings']].map(([k, n]) => `<button data-a="tab" data-k="${k}" ${(tab === 'guide' && gFrom === 'plan' ? 'plan' : tab === 'pdf' || tab === 'guide' ? 'settings' : tab) === k ? 'aria-current="page"' : ''}>${n}</button>`).join(''); }
  function render(keep) {
    if (!st) tab = 'setup'; const y = scrollY;
    app.innerHTML = ({ today: vToday, plan: vPlan, progress: vProgress, settings: vSettings, setup: vSetup, workout: vWorkout, done: vDone, guide: vGuide, pdf: vPdf }[tab])();
    app.className = tab === 'workout' ? 'wide' : ''; tabs(); figures(app); if (tab === 'progress') wireChart(app); if (tab === 'pdf') showPdf(); scrollTo(0, keep ? y : 0);
  }
  let updateReady = false; // a new version arrived during a workout, so wait until it is over
  const go = t => { if (updateReady && t !== 'workout' && t !== 'done') { save(); location.reload(); return; } $('#toast').classList.remove('on'); tab = t; editing = null; render(); };

  // ---------- today
  function vToday() {
    const t = today(), up = E.upcoming(st, t, st.plan.length), n = up[0], day = st.plan[n.day], c = E.covered(st, t), count = Object.keys(c).length, wk = E.weekNumber(st, n.date), easy = E.isEasyWeek(st, n.date), act = st.active;
    const lead = act ? `<h1>Day ${act.day + 1} in progress</h1><p>Your sets are saved. Pick up where you stopped.</p>` : `<h1>Day ${n.day + 1}, ${when(n.date) === 'Today' ? 'today' : when(n.date) === 'Tomorrow' ? 'tomorrow' : WDL[E.parse(n.date).getDay()]}</h1><p>${nice(n.date)}${wk ? ', week ' + wk : ''}</p>`;
    const nudge = st.sessions.length >= 4 && (!st.lastBackup || E.daysBetween(st.lastBackup, t) > 30) ? `<div class="note"><p><b>Save a backup.</b> Your log is only on this device.</p><button class="btn" data-a="backup">Download backup</button></div>` : '';
    return `<section class="hero">${lead}${barbell(c)}<button class="btn go" data-a="${act ? 'resume' : 'start'}" data-day="${n.day}">${act ? 'Continue workout' : 'Start Day ' + (n.day + 1)}</button></section>
    ${easy ? `<div class="note"><p><b>This is a lighter week.</b> One set less and lower weights, so your body can catch up.</p><button class="btn" data-a="skipeasy" data-w="${wk}">Train as normal instead</button></div>` : ''}
    ${act ? '' : `<h2 style="margin-top:32px">${when(n.date) === 'Today' ? 'Today’s exercises' : 'What you will do'}</h2>${dayList(day, (s, i) => { const g = E.suggest(st, s.ex, s.role, n.date); return line(s, targetText(s.ex, g), esc(short(s.ex, g.w)), `data-a="slot" data-d="${n.day}" data-i="${i}"`); })}`}
    ${nudge}<h2>Coming up</h2><ul class="list">${up.slice(1).map(u => `<li><button class="line plain" data-a="preview" data-day="${u.day}" data-date="${u.date}"><b>Day ${u.day + 1}</b><small>${when(u.date)}</small></button></li>`).join('')}</ul><p class="small soft" style="margin-top:14px">Miss a day? It just moves along.</p>`;
  }
  function preview(d, date) { openSheet('Day ' + (d + 1), `${dayList(st.plan[d], x => { const g = E.suggest(st, x.ex, x.role, date); return line(x, targetText(x.ex, g), esc(short(x.ex, g.w))); })}<button class="btn main full" style="margin-top:24px" data-a="start" data-day="${d}" ${st.active ? 'disabled' : ''}>Do this one today instead</button>${st.active ? '<p class="small soft">Finish the workout in progress first.</p>' : ''}`); }

  // ---------- setup
  function vSetup() {
    if (!draft) draft = st ? { n: st.settings.weekdays.length, wd: [...st.settings.weekdays], level: st.settings.level, start: st.settings.start } : { n: 4, wd: [], level: 0, start: '' };
    const ok = draft.wd.length === draft.n;
    return `<div class="page"><h1>${st ? 'Change your days or level' : 'Set up your training week'}</h1><p class="soft" style="margin-top:8px">${st ? 'Your log and starting weights stay. Exercises go back to the suggestions for your level.' : 'Full-body workouts built on seven movement patterns. Two big lifts each day, then accessories, core and carries.'}</p>
    <h2>How many days a week?</h2><div class="seg">${[2, 3, 4].map(n => `<button data-a="ndays" data-n="${n}" aria-pressed="${draft.n === n}">${n} days</button>`).join('')}</div>
    <h2>Which days?</h2><div class="days">${[1, 2, 3, 4, 5, 6, 0].map(d => { const i = draft.wd.indexOf(d); return `<button data-a="wday" data-d="${d}" aria-pressed="${i >= 0}" aria-label="${WDL[d]}${i >= 0 && ok ? ', Day ' + (i + 1) : ''}">${WD[d]}<small>${i >= 0 && ok ? 'Day ' + (i + 1) : '&nbsp;'}</small></button>`; }).join('')}</div>
    <p class="small soft" style="margin-top:10px">${ok ? 'Day 1 comes after your longest rest.' : 'Pick ' + plural(draft.n - draft.wd.length, 'more day').replace('more days', 'more days') + '.'}</p>${ok ? `<label class="lab" for="d1">Start the week on</label><select id="d1" data-c="day1">${draft.wd.map((d, i) => `<option value="${d}" ${i ? '' : 'selected'}>${WDL[d]}</option>`).join('')}</select>` : ''}
    <h2>Your starting level</h2><p class="soft">Not sure which one you are? Look through the exercises first.</p><button class="btn full" style="margin-bottom:16px" data-a="levelcheck">Check the level sheet</button><div class="levels">${[['Beginner', 'Starts at Level 1. New to lifting, back after a break, or still learning the main lifts.'], ['Intermediate', 'Starts at Level 3. You squat, hinge and row with good form and train most weeks.'], ['Advanced', 'Starts at Level 4. You are confident with barbells, single-leg work and pull-ups.']].map(([a, b], i) => `<button data-a="level" data-l="${i}" aria-pressed="${draft.level === i}"><b>${a}</b><span class="small soft">${b}</span></button>`).join('')}</div>
    <label class="lab" for="sd">First workout</label><input class="inp" id="sd" type="date" data-c="startdate" value="${draft.start}">
    <button class="btn main full" style="margin:22px 0 8px" data-a="build" ${ok ? '' : 'disabled'}>${st ? 'Save changes' : 'Build my plan'}</button>
    ${st ? '<button class="btn full" data-a="tab" data-k="plan">Cancel</button>' : `<h2>Already have a file?</h2><p class="soft">Load a starting plan or a backup.</p><label class="btn full" style="display:grid;place-items:center">Choose file<input type="file" accept=".json,application/json" data-c="restore" style="position:absolute;opacity:0;width:1px;height:1px"></label>`}</div>`;
  }
  /* Opened from setup, so it works before there is a plan */
  let lcP = 'squat';
  function levelCheck(keep) {
    openSheet('Find your level', `<p>Pick a movement you know and look at the exercises. Which ones can you already do with good form?</p>
    <select data-c="lcp" aria-label="Movement">${Object.keys(D.PATTERNS).map(p => `<option value="${p}" ${p === lcP ? 'selected' : ''}>${D.PATTERNS[p].name}</option>`).join('')}</select>
    ${D.LEVELS_OF[lcP].compound.map((ids, l) => ids.length ? `<p class="group">Level ${l + 1}</p><ul class="list">${ids.map(i => `<li><div class="line ${lcP === 'carry' ? 'carry' : lcP === 'rot' || lcP === 'anti' ? 'core' : 'compound'}">${thumb(i)}<span><b>${esc(ex(i).name)}</b><small>${esc(ex(i).tip)}</small></span><span></span></div></li>`).join('')}</ul>` : '').join('')}
    <h3>Which one fits you?</h3><div class="levels">${[['Beginner, start at Level 1', 'Most of Level 2 is new or feels shaky.'], ['Intermediate, start at Level 3', 'You can do most of Levels 1 and 2 with good form.'], ['Advanced, start at Level 4', 'You can do most of Levels 1 to 3 with good form.']].map(([a, b], i) => `<button data-a="lcpick" data-l="${i}" aria-pressed="${draft.level === i}"><b>${a}</b><span class="small soft">${b}</span></button>`).join('')}</div><p class="small soft" style="margin-top:14px">Check two or three movements. In between? Choose the lower one. You can swap any single exercise later.</p>`, keep);
  }
  function nextDate(wd) { let d = today(); for (let i = 0; i < 7; i++) { if (E.parse(d).getDay() === wd) return d; d = E.addDays(d, 1); } return d; }

  // ---------- workout
  const items = () => (editing || st.active).items;
  function startDay(d) {
    if (st.active) return resume(); const t = today(), easy = E.isEasyWeek(st, t);
    st.active = { id: 's' + Date.now(), date: t, day: d, t0: Date.now(), t1: 0, easy, items: st.plan[d].map(s => newItem(s, t)) }; openItem = 0; save(); closeSheet(); go('workout'); wake();
  }
  const newItem = (s, t, was) => { const g = E.suggest(st, s.ex, s.role, t); return { p: s.p, role: s.role, ex: s.ex, was, plan: { w: g.w, reps: g.reps, sets: g.sets, rest: g.rest, kind: g.kind, why: g.why }, sets: Array.from({ length: g.sets }, () => ({ w: g.w, r: g.reps, ok: false })) }; };
  function resume() { const i = st.active.items.findIndex(x => x.sets.some(s => !s.ok)); openItem = i < 0 ? 0 : i; go('workout'); wake(); }
  const doneN = it => it.sets.filter(s => s.ok).length;
  const strip = () => items().map((it, i) => { const all = it.sets.length && doneN(it) === it.sets.length; return `<button class="${it.role} ${all ? 'all' : ''}" data-a="open" data-i="${i}" ${i === openItem ? 'aria-current="step"' : ''} aria-label="${esc(ex(it.ex).name)}${all ? ', done' : ''}">${all ? TICK : `<canvas data-still="${it.ex}"></canvas>`}</button>`; }).join('');
  const allDone = () => items().every(it => it.sets.every(s => s.ok));
  function vWorkout() {
    const s = editing || st.active;
    return `<header class="wtop"><div class="wbar">${editing ? `<h1>${nice(s.date)}</h1>` : `<button class="text" data-a="pausew">Leave</button><h1>Day ${s.day + 1}</h1>`}<button class="fin ${editing || allDone() ? 'ready' : ''}" data-a="finish">${editing ? 'Save' : 'Finish'}</button></div><div class="strip">${strip()}</div></header><div id="items">${vItem(s.items[openItem], openItem)}</div>`;
  }
  function vItem(it, i) {
    const x = ex(it.ex), l = D.LOADS[x.load], h = E.history(st, it.ex).filter(o => o.s !== editing)[0], p = it.plan, nx = items()[i + 1], first = !editing && i === 0 && items().every(q => !doneN(q));
    const last = h ? `Last time: ${esc(E.weightText(it.ex, E.working(it.ex, h.it)))} × ${E.doneSets(h.it).map(s => s.r).join(', ')}${x.time ? ' sec' : ''}` : '';
    return `<section class="ex ${it.role}">${editing ? '<div style="height:20px"></div>' : stage(it.ex)}<span class="tag">${roleName(it)}, Level ${E.levelOf(it.p, it.ex) + 1}</span><h2>${esc(x.name)}</h2>
      ${p && !editing ? `<p class="target">${esc(E.weightText(it.ex, p.w))}<span>${p.sets} × ${p.reps}${x.time ? ' sec' : ''}${sideText(it.ex)}</span></p><p class="soft">${last || (first ? 'A starting guess. Do 1–2 light warm-up sets, then adjust it so you could do 2 more reps.' : esc(p.why))}</p>${last && p.kind !== 'rep' ? `<p class="soft">${esc(p.why)}</p>` : ''}` : ''}
      <div class="sets"><div class="set sethead"><span>${l.none ? '' : esc(l.unit)}</span><span>${x.time ? 'Seconds' : 'Reps'}</span><span>Done</span></div>${it.sets.map((s, k) => vSet(it, i, k)).join('')}</div>
      <div class="setmore"><button class="text" data-a="addset" data-i="${i}">Add set</button>${it.sets.length > 1 ? `<button class="text" data-a="rmset" data-i="${i}">Remove set</button>` : ''}</div>
      ${editing ? '' : `<details class="fold"><summary>How to do it</summary>${cues(it.ex, it.p)}<a class="btn full" style="display:grid;place-items:center;text-decoration:none;color:inherit" href="${yt(it.ex)}" target="_blank" rel="noopener">Watch video</a></details>
      <details class="fold"><summary>Change exercise</summary><div class="row"><button class="btn" data-a="swap" data-i="${i}">Swap</button><button class="btn" data-a="na" data-i="${i}">Not available</button></div></details>${foldNext(it)}`}
      <div class="stepnav">${i ? `<button class="btn" data-a="open" data-i="${i - 1}">Back</button>` : ''}${nx ? `<button class="btn main" data-a="open" data-i="${i + 1}">Next exercise</button>` : editing ? '' : '<button class="btn main" data-a="finish">Finish workout</button>'}</div>
      ${editing ? '<button class="text" style="color:var(--bad)" data-a="delsession">Delete this workout</button>' : '<button class="text" style="color:var(--bad)" data-a="discard">Discard workout</button>'}</section>`;
  }
  /* The next exercise in this movement. It opens by itself once unlocked. */
  function foldNext(slot) { const b = E.benchmark(st, slot); return b.top ? '' : `<details class="fold" ${b.ready ? 'open' : ''}><summary>${b.ready ? 'Ready to move up' : 'Reach Level ' + (b.next.level + 1)}</summary>${vNext(slot)}</details>`; }
  function vSet(it, i, k) {
    const s = it.sets[k], x = ex(it.ex), l = D.LOADS[x.load], at = `data-i="${i}" data-k="${k}"`;
    const stepper = (f, v, name) => `<div class="step"><button data-a="bump" data-f="${f}" data-n="-1" ${at} aria-label="Less ${name}">−</button><input inputmode="decimal" type="number" min="0" step="any" value="${v}" data-c="set" data-f="${f}" ${at} aria-label="Set ${k + 1} ${name}"><button data-a="bump" data-f="${f}" data-n="1" ${at} aria-label="More ${name}">+</button></div>`;
    return `<div class="set" id="s${i}-${k}">${l.none ? `<div class="step flat">${l.zero}</div>` : stepper('w', s.w, 'weight')}${stepper('r', s.r, x.time ? 'seconds' : 'reps')}<button class="tick" data-a="tick" ${at} aria-pressed="${s.ok}" aria-label="Set ${k + 1} done">${TICK}</button></div>`;
  }
  /* what earns the next exercise */
  function vNext(slot, settings) {
    const b = E.benchmark(st, slot); if (b.top) return `<div class="next"><p class="small soft">${b.text}.</p></div>`;
    if (b.ready) return `<div class="next">${sleeve(b, slot.role)}<p class="goal"><span>Target: ${esc(b.text)}</span><b>100%</b></p><p><b>Level ${b.next.level + 1} is unlocked.</b> Pick one exercise to move up to, or stay and keep adding weight.</p>${settings ? '' : b.next.ids.map((id, i) => `<button class="pick ${slot.role}" data-a="moveup" data-p="${slot.p}" data-r="${slot.role}" data-ex="${slot.ex}" data-to="${id}">${thumb(id)}<span><b>${esc(ex(id).name)}</b><small>${i ? '' : 'Suggested. '}${ex(id).eq.map(q => D.EQUIP[q]).join(', ') || 'No equipment'}</small></span></button>`).join('') + `<button class="text" data-a="stay" data-ex="${slot.ex}">Stay for now</button>`}</div>`;
    return `<div class="next">${sleeve(b, slot.role)}<p class="goal"><span>Target: ${esc(b.text)}</span><b>${Math.round(b.frac * 100)}%</b></p><p class="soft">${b.done ? 'Target reached. Do it once more next time to unlock Level ' + (b.next.level + 1) + '.' : b.last ? 'Last time: ' + (D.LOADS[ex(slot.ex).load].none ? '' : esc(E.weightText(slot.ex, b.last.w)) + ' × ') + b.last.reps.join(', ') + (ex(slot.ex).time ? ' sec' : ' reps') : 'The bar starts after your first session.'}</p></div>`;
  }
  function top() { $('.strip').innerHTML = strip(); figures($('.strip')); if (!editing) $('.fin').classList.toggle('ready', allDone()); }
  function refreshItem(i, k) { top(); const old = $(`#s${i}-${k}`); if (old) old.outerHTML = vSet(items()[i], i, k); }
  function reItems(up) { $('#items').innerHTML = vItem(items()[openItem], openItem); top(); figures($('#items')); if (up) scrollTo({ top: 0, behavior: 'auto' }); }
  const persist = () => { if (!editing) save(); };
  function tick(i, k) {
    const it = items()[i], s = it.sets[k]; s.ok = !s.ok; persist(); refreshItem(i, k); $(`#s${i}-${k} .tick`).focus({ preventScroll: true });
    if (editing || !s.ok) return; unlockSound();
    const all = it.sets.every(q => q.ok), nx = items().findIndex(q => q.sets.some(z => !z.ok));
    if (nx < 0) { stopTimer(); toast('Last set done. Tap Finish to save.'); return; }
    rest(it.plan ? it.plan.rest : 60, all ? 'Next: ' + ex(items()[nx].ex).name : 'Next: set ' + (it.sets.findIndex(q => !q.ok) + 1));
    if (!all) { const n = $(`#s${i}-${it.sets.findIndex(q => !q.ok)}`), over = n ? n.getBoundingClientRect().bottom + 14 - timerEl.getBoundingClientRect().top : 0; if (over > 0) scrollBy({ top: over, behavior: still ? 'auto' : 'smooth' }); }
    if (all) setTimeout(() => { if (tab === 'workout' && !sheet.open && openItem === i) { openItem = nx; reItems(1); } }, 650);
  }

  // ---------- rest timer
  let tEnd = 0, tInt, tLabel = '', audio;
  function unlockSound() { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch (e) { audio = null; } }
  function beep() { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); if (!st.settings.sound || !audio) return; try { [0, .22].forEach(d => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 880; g.gain.value = .18; o.connect(g).connect(audio.destination); o.start(audio.currentTime + d); o.stop(audio.currentTime + d + .13); }); } catch (e) { /* no sound, the bar still shows */ } }
  function rest(sec, label) { tEnd = Date.now() + sec * 1000; tLabel = label; timerEl.hidden = false; timerEl.innerHTML = '<b><span></span><small></small></b><button data-a="more">+15 s</button><button data-a="skip">Skip</button>'; clearInterval(tInt); tInt = setInterval(drawTimer, 250); drawTimer(); }
  function drawTimer() { const s = Math.ceil((tEnd - Date.now()) / 1000); if (s <= 0) { const late = s < -3; stopTimer(); if (!late) beep(); toast('Rest is over'); return; } $('span', timerEl).textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); $('small', timerEl).textContent = tLabel; }
  function stopTimer() { clearInterval(tInt); timerEl.hidden = true; }
  let lock; async function wake() { try { if (navigator.wakeLock && !document.hidden) lock = await navigator.wakeLock.request('screen'); } catch (e) { lock = null; } }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && tab === 'workout') wake(); });

  // ---------- finishing
  let lastDone = null;
  function finish(sure) {
    if (editing) { const s = st.sessions.findIndex(x => x.id === editing.id); editing.items.forEach(tidyItem); st.sessions[s] = editing; editing = null; save(); go('progress'); toast('Workout saved'); return; }
    const a = st.active, left = a.items.reduce((n, i) => n + i.sets.length - doneN(i), 0), any = a.items.some(doneN);
    if (!any) { openSheet('Nothing ticked yet', '<p>Tick at least one set to save this workout.</p><button class="btn main full" data-a="close">Back to workout</button>'); return; }
    if (left && !sure) { openSheet('Finish now?', `<p>${plural(left, 'set')} ${left === 1 ? 'is' : 'are'} not ticked, so ${left === 1 ? 'it' : 'they'} will not be saved.</p><div class="row"><button class="btn main" data-a="finishsure">Finish anyway</button><button class="btn" data-a="close">Keep going</button></div>`); return; }
    a.t1 = Date.now(); a.items.forEach(tidyItem); st.sessions.push(a); st.active = null; st.next = (a.day + 1) % st.plan.length;
    lastDone = { s: a, prs: E.records(st, a) }; save(); stopTimer(); if (lock) { lock.release().catch(() => {}); lock = null; } closeSheet(); go('done');
  }
  const tidyItem = it => { it.sets = it.sets.filter(s => s.ok); };
  function vDone() {
    const { s, prs } = lastDone, n = s.items.reduce((a, i) => a + i.sets.length, 0), min = Math.round((s.t1 - s.t0) / 60000), up = E.upcoming(st, today(), 1)[0], seen = {};
    const ups = s.items.filter(it => it.sets.length && !seen[it.ex] && (seen[it.ex] = 1) && st.plan.flat().some(q => q.ex === it.ex && q.role === it.role)).map(it => ({ it, b: E.benchmark(st, it) })).filter(o => o.b.ready && !o.b.top && (st.snooze || {})[o.it.ex] !== E.history(st, o.it.ex).length);
    return `<section class="hero"><h1>Day ${s.day + 1} done</h1><p>${plural(n, 'set')}${min > 0 && min < 300 ? ' in ' + min + ' min' : ''}</p>${barbell(E.covered(st, today()))}<p>Next: Day ${up.day + 1}, ${when(up.date).toLowerCase().replace(/^\w{3} /, m => m[0].toUpperCase() + m.slice(1))}</p></section>
    ${ups.length ? '<h2>Ready to move up</h2>' + ups.map(o => `<div class="note">${vNext(o.it)}</div>`).join('') : ''}
    ${prs.length ? `<h2>Personal bests</h2><ul class="list">${prs.map(r => `<li>${line({ ex: r.ex, role: 'core' }, E.effort(ex(r.ex), r.set.r), esc(short(r.ex, r.set.w)))}</li>`).join('')}</ul>` : ''}
    <h2>Next time</h2><ul class="list">${s.items.filter(i => i.sets.length).map(it => { const g = E.suggest(st, it.ex, it.role, E.addDays(today(), 7)); return `<li>${line(it, targetText(it.ex, g), (g.kind === 'up' ? 'Up to ' : '') + esc(short(it.ex, g.w)))}</li>`; }).join('')}</ul><button class="btn main full" style="margin-top:20px" data-a="tab" data-k="today">Close workout</button>`;
  }

  // ---------- swap and not available
  let ctx = null; // {where:'workout'|'plan', i, d, slot}
  const pick = (o, slot, act, extra, showLevel) => { const cur = o.id === slot.ex, eq = ex(o.id).eq.map(q => D.EQUIP[q]).join(', ') || 'No equipment'; return `<button class="pick ${slot.role} ${cur ? 'cur' : ''}" data-a="${act}" data-to="${o.id}" ${extra || ''} ${cur || dayHas(o.id) ? 'disabled' : ''}>${thumb(o.id)}<span><b>${esc(ex(o.id).name)}</b><small>${cur ? 'Your current exercise' : dayHas(o.id) ? 'Already in this workout' : (showLevel ? D.LEVELS[o.level] + '. ' : '') + eq}</small></span></button>`; };
  const dayHas = id => (ctx.where === 'workout' ? items() : st.plan[ctx.d]).some((s, k) => k !== ctx.i && s.ex === id);
  const taken = () => (ctx.where === 'workout' ? items() : st.plan[ctx.d]).map(s => s.ex);
  let swapScope = 'today', swapSrc = 'all';
  function swapSheet(keep) {
    const s = ctx.slot, opts = E.options(s.p, s.role), hidden = opts.filter(o => !E.available(st, o.id)), show = opts.filter(o => E.available(st, o.id) && (swapSrc === 'all' || o.from.includes(swapSrc)));
    openSheet('Swap ' + esc(ex(s.ex).name), `${ctx.where === 'workout' ? `<div class="seg"><button data-a="scope" data-v="today" aria-pressed="${swapScope === 'today'}">Just today</button><button data-a="scope" data-v="always" aria-pressed="${swapScope === 'always'}">From now on</button></div>` : ''}<div class="seg"><button data-a="src" data-v="all" aria-pressed="${swapSrc === 'all'}">All</button><button data-a="src" data-v="gym" aria-pressed="${swapSrc === 'gym'}">Full gym</button><button data-a="src" data-v="db" aria-pressed="${swapSrc === 'db'}">Dumbbell</button></div><h3>Closest matches</h3>${E.alternatives(st, s, [], taken()).filter(o => swapSrc === 'all' || o.from.includes(swapSrc)).slice(0, 3).map(o => pick(o, s, 'doswap', '', 1)).join('') || '<p class="soft">No other option fits your equipment.</p>'}<h3>Every option, easiest first</h3>${D.LEVELS.map((n, lv) => { const g = show.filter(o => o.level === lv); return g.length ? `<p class="group">${n}</p>` + g.map(o => pick(o, s, 'doswap')).join('') : ''; }).join('')}${hidden.length ? `<p class="small soft">${plural(hidden.length, 'exercise')} hidden because your gym does not have the equipment. Change this in Settings.</p>` : ''}`, keep);
  }
  function naSheet(gone) {
    const s = ctx.slot, x = ex(s.ex), always = gone || [];
    if (!x.eq.length) { openSheet('Not available', '<p>This exercise needs no equipment. If it does not suit you today, swap it for another.</p><button class="btn main full" data-a="toswap">See other options</button>'); return; }
    openSheet('Not available', `<p class="soft">Same movement, close in difficulty, without the ${x.eq.map(q => D.EQUIP[q].toLowerCase().replace(/^trx/, 'TRX')).join(' or ')}.</p>${E.alternatives(st, s, x.eq, taken()).slice(0, 4).map(o => pick(o, s, 'doswap', 'data-scope="today"', 1)).join('') || '<p class="soft">Nothing in this list works without it.</p>'}<button class="text" data-a="toswap">Show every option</button><h3>Is it never there?</h3><p class="small soft">Tick what your gym does not have. Those exercises get hidden and your plan is updated.</p><div class="checks">${x.eq.map(q => `<label><input type="checkbox" value="${q}" data-gone ${always.includes(q) ? 'checked' : ''}>${D.EQUIP[q]}</label>`).join('')}</div><button class="btn full" style="margin-top:12px" data-a="gone">Update my gym</button>`);
  }
  function doSwap(to, scope) {
    const s = ctx.slot;
    if (ctx.where === 'plan') { st.plan[ctx.d][ctx.i].ex = to; save(); closeSheet(); render(true); toast('Plan updated'); return; }
    const a = st.active, old = a.items[ctx.i], first = old.was || old.ex;
    if (scope === 'always') { const q = st.plan[a.day] && (st.plan[a.day].find(z => z.p === s.p && z.role === s.role && (z.ex === first || z.ex === s.ex))); if (q && !st.plan[a.day].some(z => z.ex === to)) q.ex = to; }
    a.items[ctx.i] = newItem({ p: s.p, role: s.role, ex: to }, a.date, first === to ? undefined : first); openItem = ctx.i; tLabel = tLabel.replace(ex(s.ex).name, ex(to).name); save(); closeSheet(); reItems(1); toast(scope === 'always' ? 'Swapped from now on' : 'Swapped for today');
  }
  /* Replace planned exercises that need equipment the gym lacks */
  function refit() { let n = 0; st.plan.forEach(d => d.forEach(s => { if (!E.available(st, s.ex)) { const a = E.alternatives(st, s, [], d.map(x => x.ex))[0]; if (a) { s.ex = a.id; n++; } } })); return n; }

  // ---------- plan
  let planDay = 0;
  function vPlan() {
    const s = st.settings; planDay = Math.min(planDay, st.plan.length - 1); const d = planDay;
    return `<div class="page"><h1>Your plan</h1><div class="seg" style="margin-top:24px">${s.weekdays.map((w, i) => `<button data-a="planday" data-i="${i}" aria-pressed="${i === d}">${WD[w]}<small>Day ${i + 1}</small></button>`).join('')}</div>
    ${dayList(st.plan[d], (x, i) => { const q = E.schemeFor(x.role, x.ex); return line(x, `${q.sets} × ${q.lo}–${q.hi}${ex(x.ex).time ? ' sec' : ''}`, esc(short(x.ex, E.suggest(st, x.ex, x.role, today()).w)), `data-a="slot" data-d="${d}" data-i="${i}"`); })}
    <p class="small soft" style="margin:16px 0 28px">Tap an exercise to learn it, swap it or change its target.</p><div class="row"><button class="btn" data-a="guide" data-v="pictures">All exercises</button><button class="btn" data-a="editsetup">Edit days or level</button></div></div>`;
  }
  function detail(slot, d, i, keep) {
    const id = slot.ex, x = ex(id), l = D.LOADS[x.load], b = E.benchmark(st, slot), r = E.schemeFor(slot.role, id), pb = E.bestSet(st, id), planned = d !== undefined;
    openSheet(esc(x.name), `<div class="${slot.role}"><span class="tag">${longName(slot)}, Level ${E.levelOf(slot.p, id) + 1}</span>${stage(id)}</div>${cues(id, slot.p)}<p class="small soft">Works: ${D.MUSCLES[slot.p].toLowerCase()}.<br>Needs: ${x.eq.length ? x.eq.map(q => D.EQUIP[q].toLowerCase().replace(/^trx/, 'TRX')).join(', ') : 'nothing'}.<br>Do: ${r.sets} × ${r.lo}–${r.hi}${x.time ? ' seconds' : ''}${sideText(id)}, ${r.rest === 120 ? '2 minutes' : '1 minute'} rest.${pb ? `<br>Best: ${esc(E.weightText(id, pb.w))} × ${pb.r}${x.time ? ' sec' : ''}, ${nice(pb.date)}.` : ''}</p>
      <div class="links">${planned ? '<button class="btn" data-a="planswap">Swap</button>' : ''}<a class="btn" href="${yt(id)}" target="_blank" rel="noopener">Watch video</a></div>${b.top ? '' : `<div class="note"><h3 style="margin:0 0 14px">${b.ready ? 'Ready to move up' : 'Reach Level ' + (b.next.level + 1)}</h3>${vNext(slot, !planned)}</div>`}
      ${l.none ? '' : `<details class="fold"><summary>Adjust weights and target</summary>${E.history(st, id).length ? '' : `<label class="lab" for="seed">Starting weight (${esc(l.unit)})</label><input class="inp" id="seed" type="number" inputmode="decimal" min="0" step="any" data-c="seed" data-ex="${id}" value="${E.startWeight(st, id)}">`}<label class="lab" for="jump">Smallest jump in weight (kg)</label><input class="inp" id="jump" type="number" inputmode="decimal" min="0.5" step="any" data-c="jump" data-ex="${id}" value="${E.stepOf(st, x)}">${b.kg !== undefined ? `<label class="lab" for="bk">Weight that unlocks Level ${b.next ? b.next.level + 1 : ''} (${esc(l.unit)})</label><input class="inp" id="bk" type="number" inputmode="decimal" min="0" step="any" data-c="bench" data-ex="${id}" value="${b.kg}">` : ''}</details>`}`, keep);
  }
  // ---------- the level sheet: day plan with targets, and every exercise by level
  /* gView: week or table = the tabs of the sheet. pictures = the picture view opened from Plan */
  let gView = 'week', gP = 'squat', gFrom = 'settings', gOnly = '';
  const G = { week: 'Day plan', table: 'Levels' };
  function vGuide() {
    const back = '<button class="text" data-a="guideback">Back</button>', days = st.settings.weekdays.map(d => WD[d]), all = st.plan.flat();
    if (gView === 'pictures') return `<div class="page">${back}<h1 style="margin-bottom:22px">All exercises</h1>${gLevels()}</div>`;
    const body = { week: () => '<p class="soft">What to do each day. The exercise changes as you level up, the movement does not.</p>' + SHEET.week(days.length, days),
      table: () => `<p class="soft">Do one exercise per movement, from your level.</p><select data-c="gonly" aria-label="Movement" style="margin-bottom:14px"><option value="">All movements</option>${Object.keys(D.PATTERNS).map(p => `<option value="${p}" ${p === gOnly ? 'selected' : ''}>${D.PATTERNS[p].name}</option>`).join('')}</select>` + SHEET.levels(st, { tap: true, only: gOnly, mine: (p, id) => all.some(q => q.p === p && q.ex === id) }) }[gView]();
    return `<div class="page">${back}<h1 style="margin-bottom:20px">Level sheet</h1>${SHEET.overload()}<div class="seg">${Object.keys(G).map(k => `<button data-a="guide" data-v="${k}" aria-pressed="${gView === k}">${G[k]}</button>`).join('')}</div>${body}</div>`;
  }
  function gLevels() {
    const mine = st.plan.flat().map(s => s.ex), role = k => gP === 'carry' ? 'carry' : gP === 'rot' || gP === 'anti' ? 'core' : k;
    return `<select data-c="guidep" aria-label="Movement">${Object.keys(D.PATTERNS).map(p => `<option value="${p}" ${p === gP ? 'selected' : ''}>${D.PATTERNS[p].name}</option>`).join('')}</select>${Object.keys(D.LEVELS_OF[gP]).map(k => `<h2>${gP === 'carry' ? 'Carry' : D.ROLES[k].name + ' ' + D.PATTERNS[gP].name.toLowerCase()}</h2>${D.LEVELS_OF[gP][k].map((ids, l) => { if (!ids.length) return `<p class="group">Level ${l + 1}: nothing here${l < 4 ? ', so move on to the next level' : ''}</p>`; const here = ids.some(i => mine.includes(i) && st.plan.flat().some(s => s.ex === i && s.p === gP)); return `<p class="group">Level ${l + 1}${here ? ', <b style="color:var(--link)">you are here</b>' : ''}</p><ul class="list">${ids.map(i => { const s = { p: gP, role: role(k), ex: i }, b = E.benchmark(st, s), hid = !E.available(st, i); return `<li><button class="line ${s.role}" data-a="info" data-ex="${i}" data-p="${gP}" data-r="${s.role}">${thumb(i)}<span><b>${esc(ex(i).name)}</b><small>${hid ? 'Not in your gym' : b.top ? 'Top level' : 'Move up at ' + esc(b.text)}</small></span><span class="amt"><small>${b.ready ? 'Reached' : here && st.plan.flat().some(q => q.ex === i && q.p === gP) ? 'In plan' : ''}</small></span></button></li>`; }).join('')}</ul>`; }).join('')}`).join('')}<p class="small soft" style="margin-top:18px">The levels are this app’s own judgement of skill, balance and strength. The guide does not rank exercises.</p>`;
  }

  // ---------- progress
  let chartEx = null, chartData = null;
  function vProgress() {
    const t = today(), c = E.covered(st, t), n = Object.keys(c).length, done = [...new Set(st.sessions.flatMap(s => s.items.filter(i => i.sets.some(q => q.ok)).map(i => i.ex)))];
    if (!done.length) return `<div class="page"><h1>Progress</h1><p class="soft" style="margin-top:8px">Finish your first workout and your weights, personal bests and history show up here.</p><button class="btn main" data-a="tab" data-k="today">See the next workout</button></div>`;
    const order = st.plan.flat().map(s => s.ex); done.sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99)); if (!done.includes(chartEx)) chartEx = done[0];
    const ses = [...st.sessions].sort((a, b) => b.date.localeCompare(a.date) || b.t0 - a.t0), miss = D.GROUPS.filter(g => !c[g[0]]).map(g => g[1].toLowerCase());
    return `<section class="hero"><h1>Progress</h1>${barbell(c)}<p>${n === 7 ? 'All seven patterns trained this week.' : 'Still to train this week: ' + miss.join(', ') + '.'}</p></section>
      <h2>Strength over time</h2><select id="cx" aria-label="Exercise" data-c="chart">${done.map(i => `<option value="${i}" ${i === chartEx ? 'selected' : ''}>${esc(ex(i).name)}</option>`).join('')}</select><div id="chartbox">${vChart()}</div>
      <h2>Personal bests</h2><ul class="list">${done.map(i => { const b = E.bestSet(st, i), it = st.sessions.flatMap(q => q.items).find(q => q.ex === i); return `<li>${line({ ex: i, role: it.role }, E.effort(ex(i), b.r) + ', ' + nice(b.date).slice(4), esc(short(i, b.w)))}</li>`; }).join('')}</ul>
      <h2>Workouts</h2>${ses.map(s => `<details class="fold"><summary>${nice(s.date)}, Day ${s.day + 1}${s.easy ? ' (lighter)' : ''}</summary><table><tbody>${s.items.filter(i => i.sets.length).map(i => `<tr><td>${esc(ex(i.ex).name)}</td><td>${i.sets.map(q => (D.LOADS[ex(i.ex).load].none || !q.w ? '' : E.tidy(q.w) + ' × ') + q.r + (ex(i.ex).time ? ' s' : '')).join('<br>')}</td></tr>`).join('')}</tbody></table><button class="text" data-a="edits" data-id="${esc(s.id)}">Edit this workout</button></details>`).join('')}`;
  }
  function vChart() {
    const x = ex(chartEx), l = D.LOADS[x.load], reps = l.none, h = E.history(st, chartEx).reverse().map(o => ({ d: o.s.date, w: E.working(chartEx, o.it), r: E.doneSets(o.it).map(q => q.r) })), pts = h.map(o => ({ ...o, y: reps ? Math.min(...o.r) : o.w })); chartData = { pts, reps, id: chartEx };
    const what = reps ? (x.time ? 'Seconds in your shortest set' : 'Reps in your lowest set') : l.down ? 'Help from the machine in kg. Lower is stronger' : 'Working weight, ' + l.unit;
    if (pts.length < 2) return `<div class="chart" style="padding:16px"><p class="target" style="margin:0">${reps ? E.effort(x, pts[0].y) : esc(E.weightText(chartEx, pts[0].y))}</p><p class="small soft" style="margin:4px 0 0">${nice(pts[0].d)}. The line starts after your second session.</p></div>`;
    return `<p class="small soft" style="margin:12px 0 0">${what}</p><div class="chart"><svg id="svg" tabindex="0" role="img" aria-label="${esc(x.name)}: from ${pts[0].y} to ${pts[pts.length - 1].y}. Full numbers are in Workouts below."></svg><div class="tip" hidden></div></div>`;
  }
  function wireChart(root) {
    const svg = $('#svg', root); if (!svg) return; const { pts, reps, id } = chartData, box = svg.parentElement, tip = $('.tip', box), W = svg.clientWidth, H = 220, L = 40, R = 46, T = 18, B = 28;
    const ys = pts.map(p => p.y); let lo = Math.min(...ys), hi = Math.max(...ys); const raw = Math.max(hi - lo, reps ? 2 : 5) / 3, step = [1, 2, 2.5, 5, 10, 20, 50].find(s => s >= raw) || 100; lo = Math.max(0, Math.floor(lo / step) * step - (lo > 0 ? step : 0)); hi = Math.ceil(hi / step) * step + (Math.ceil(hi / step) * step === hi ? step : 0);
    const t0 = E.parse(pts[0].d), span = Math.max(1, E.parse(pts[pts.length - 1].d) - t0), X = p => L + (E.parse(p.d) - t0) / span * (W - L - R), Y = v => H - B - (v - lo) / (hi - lo) * (H - T - B); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    let g = ''; for (let v = lo; v <= hi + .001; v += step) g += `<line x1="${L}" x2="${W - 8}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${E.tidy(v)}</text>`;
    const e = pts[pts.length - 1], q = pts.map(p => [X(p), Y(p.y)]);
    svg.innerHTML = g + `<text x="${L}" y="${H - 6}">${nice(pts[0].d).slice(4)}</text><text x="${W - 8}" y="${H - 6}" text-anchor="end">${nice(e.d).slice(4)}</text><line id="hair" y1="${T}" y2="${H - B}" stroke="var(--soft)" visibility="hidden"/><polyline points="${q.map(p => p.join(',')).join(' ')}" fill="none" stroke="var(--accessory)" stroke-width="2" stroke-linejoin="round"/>${q.map((p, i) => pts.length < 25 || i === q.length - 1 ? `<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="var(--accessory)" stroke="var(--card)" stroke-width="2"/>` : '').join('')}<text class="v" x="${X(e) + 9}" y="${Y(e.y) + 5}">${E.tidy(e.y)}</text>`;
    const hair = $('#hair', svg); let k = pts.length - 1;
    const show = i => { k = i; const p = pts[i], x = X(p); hair.setAttribute('x1', x); hair.setAttribute('x2', x); hair.setAttribute('visibility', 'visible'); tip.hidden = false; tip.textContent = nice(p.d) + ': ' + (reps ? p.r.join(', ') : E.weightText(id, p.w) + ' × ' + p.r.join(', ')); tip.style.left = Math.max(4, Math.min(W - tip.offsetWidth, x - tip.offsetWidth / 2 + 8)) + 'px'; }, hide = () => { tip.hidden = true; hair.setAttribute('visibility', 'hidden'); };
    const near = ev => { const x = ev.clientX - svg.getBoundingClientRect().left; let b = 0; q.forEach((p, i) => { if (Math.abs(p[0] - x) < Math.abs(q[b][0] - x)) b = i; }); show(b); };
    svg.onpointermove = svg.onpointerdown = near; svg.onpointerleave = hide; svg.onblur = hide; svg.onfocus = () => show(k); svg.onkeydown = ev => { if (ev.key === 'ArrowLeft') show(Math.max(0, k - 1)); if (ev.key === 'ArrowRight') show(Math.min(pts.length - 1, k + 1)); };
  }

  // ---------- settings
  function vSettings() {
    const n = Object.keys(D.EQUIP).length, m = st.settings.missing.length;
    return `<div class="page"><h1>Settings</h1><h2>Level sheet</h2><ul class="list"><li><button class="line plain" data-a="guide" data-v="week"><span><b>Open the sheet</b><small>Day plan, every level, and when to move up</small></span><small>Open</small></button></li></ul>${window.SEVEN_PREVIEW ? '' : vPdfCard()}<h2>My gym</h2><details class="fold"><summary>${m ? plural(m, 'item') + ' missing' : 'All equipment available'}</summary><p class="small soft">Tap anything your gym does not have. Those exercises get hidden and your plan updates.</p><div class="chips">${Object.keys(D.EQUIP).map(q => `<label><input type="checkbox" data-c="equip" value="${q}" ${st.settings.missing.includes(q) ? '' : 'checked'}><span>${D.EQUIP[q]}</span></label>`).join('')}</div></details>
    <h2>Rest timer</h2><div class="fold checks"><label><input type="checkbox" data-c="sound" ${st.settings.sound ? 'checked' : ''}>Beep when rest is over</label></div>
    <h2>Your data</h2><p class="soft">Your log is only on this device. Clearing browser data deletes it, so keep a backup.${st.lastBackup ? ' Last backup: ' + nice(st.lastBackup, 1) + '.' : ''}</p><div class="row"><button class="btn main" data-a="backup">Download backup</button><label class="btn" style="display:grid;place-items:center">Restore backup<input type="file" accept=".json,application/json" data-c="restore" style="position:absolute;opacity:0;width:1px;height:1px"></label></div><button class="text" style="color:var(--bad)" data-a="reset">Delete everything</button>
    <h2>About</h2>${window.SEVEN_PREVIEW ? '' : `<p>${version ? 'Version ' + version : 'Seven'}</p><button class="btn full" style="margin-bottom:16px" data-a="update">Check for updates</button>`}<p class="small soft">The weekly layouts and exercise lists follow “The Seven Movement Patterns” by Champion Coaching. Levels, starting weights, targets and drawings are this app’s own. They are general suggestions, not medical advice. Stop if something causes sharp pain.</p></div>`;
  }
  function backup() { st.lastBackup = today(); save(); const u = URL.createObjectURL(new Blob([JSON.stringify(st, null, 1)], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = 'seven-backup-' + today() + '.json'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); toast('Backup downloaded'); if (tab !== 'workout') render(true); }
  let pending = null;
  async function restore(input) { const f = input.files[0]; input.value = ''; if (!f) return; try { const o = STORE.clean(JSON.parse(await f.text())); if (st && st.sessions.length && !o.sessions.length) { pending = o; openSheet('Load this plan?', `<p>Your days, exercises and starting weights change to the ones in this file. The ${plural(st.sessions.length, 'workout')} you logged ${st.sessions.length === 1 ? 'stays' : 'stay'}.</p><div class="row"><button class="btn main" data-a="doplan">Load plan</button><button class="btn" data-a="close">Cancel</button></div>`); } else if (st && st.sessions.length) { pending = o; openSheet('Replace your log?', `<p>This file has ${plural(o.sessions.length, 'workout')}. It replaces the ${plural(st.sessions.length, 'workout')} saved on this device.</p><div class="row"><button class="btn main" data-a="dorestore">Replace</button><button class="btn" data-a="close">Cancel</button></div>`); } else useFile(o); } catch (e) { openSheet('That file did not load', '<p>Choose a .json file that this app made, such as seven-backup or your starting plan. Nothing was changed.</p><button class="btn main full" data-a="close">Close</button>'); } }
  function useFile(o) { st = o; draft = null; pending = null; save(); closeSheet(); go('today'); toast('File loaded'); }

  // ---------- the guide PDF, kept on this device
  let hasPdf = false, pdfRun = 0, pdfWhich = 'ours';
  const refreshPdf = () => PDFSTORE.get().then(b => { hasPdf = !!b; if (tab === 'settings') render(true); }).catch(() => {});
  /* Two guides: ours ships with the app, the original is added by the person and stays on their device */
  const vPdfCard = () => `<h2>Guides</h2><ul class="list"><li><button class="line plain" data-a="pdf" data-v="ours"><span><b>The Seven guide</b><small>Short PDF: how it works, the movements and weekly plans</small></span><small>Open</small></button></li><li>${hasPdf ? '<button class="line plain" data-a="pdf" data-v="own"><span><b>Original guide</b><small>The Seven Movement Patterns, by Champion Coaching</small></span><small>Open</small></button>' : '<label class="line plain" style="position:relative;cursor:pointer"><span><b>Original guide</b><small>Add your own copy of the PDF. It stays on this device.</small></span><small>Add</small><input type="file" accept=".pdf,application/pdf" data-c="pdf" aria-label="Add the original guide PDF" style="position:absolute;inset:0;opacity:0;width:100%;height:100%"></label>'}</li></ul>${hasPdf ? '<button class="text" data-a="pdfremove">Remove original guide</button>' : ''}`;
  async function addPdf(input) {
    const f = input.files[0]; input.value = ''; if (!f) return;
    try { const buf = await f.arrayBuffer(); if (new TextDecoder('latin1').decode(buf.slice(0, 1024)).indexOf('%PDF-') < 0) throw new Error('not a pdf'); await PDFSTORE.set(buf); hasPdf = true; pdfWhich = 'own'; go('pdf'); }
    catch (e) { openSheet('That PDF was not added', `<p>${e.message === 'not a pdf' ? 'The file you chose is not a PDF. Choose the guide’s .pdf file.' : 'This browser could not save the file. Free up some space on your device and try again.'}</p><button class="btn main full" data-a="close">Close</button>`); }
  }
  const vPdf = () => '<div class="page"><button class="text" data-a="tab" data-k="settings">Back</button><h1 style="margin-bottom:22px">' + (pdfWhich === 'ours' ? 'The Seven guide' : 'Original guide') + '</h1><div id="jump"></div><div id="pages"><p class="soft">Opening the PDF…</p></div></div>';
  /* A drawn page has no links of its own, so put tappable areas over them */
  async function pdfLinks(doc, page, base, wrap) {
    for (const a of await page.getAnnotations()) {
      if (a.subtype !== 'Link') continue; const q = base.convertToViewportRectangle(a.rect), x = Math.min(q[0], q[2]), y = Math.min(q[1], q[3]);
      let el; if (a.url && /\/sheet\.html$/.test(a.url)) { el = document.createElement('button'); el.dataset.a = 'guide'; el.dataset.v = 'table'; el.setAttribute('aria-label', 'Open the level sheet'); }
      else if (a.url && /^https?:/.test(a.url)) { el = document.createElement('a'); el.href = a.url; el.target = '_blank'; el.rel = 'noopener'; el.setAttribute('aria-label', a.url); }
      else if (a.dest) { const d = typeof a.dest === 'string' ? await doc.getDestination(a.dest) : a.dest; if (!d) continue; const n = await doc.getPageIndex(d[0]) + 1; el = document.createElement('button'); el.dataset.a = 'pdfpage'; el.dataset.n = n; el.setAttribute('aria-label', 'Go to page ' + n); }
      if (!el) continue; el.className = 'hit'; el.style.cssText = `left:${x / base.width * 100}%;top:${y / base.height * 100}%;width:${Math.abs(q[2] - q[0]) / base.width * 100}%;height:${Math.abs(q[3] - q[1]) / base.height * 100}%`; wrap.append(el);
    }
  }
  async function showPdf() {
    const run = ++pdfRun, box = $('#pages'), mine = () => run === pdfRun && tab === 'pdf' && box.isConnected;
    try {
      const lib = await import(new URL('vendor/pdf.js', document.baseURI).href); lib.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker.js', document.baseURI).href;
      const doc = await lib.getDocument(Object.assign({ isEvalSupported: false }, pdfWhich === 'ours' ? { data: await fetch('guide.pdf').then(q => { if (!q.ok) throw new Error('missing'); return q.arrayBuffer(); }) } : { data: await PDFSTORE.get() })).promise; if (!mine()) return;
      const first = (await doc.getPage(1)).getViewport({ scale: 1 }); if (!mine()) return;
      box.innerHTML = Array.from({ length: doc.numPages }, (_, i) => `<div class="pdfpage" data-n="${i + 1}" style="aspect-ratio:${first.width}/${first.height}"><canvas role="img" aria-label="Page ${i + 1} of ${doc.numPages}"></canvas></div>`).join('');
      const outline = (await doc.getOutline()) || [], marks = []; for (const o of outline) { const d = typeof o.dest === 'string' ? await doc.getDestination(o.dest) : o.dest; if (d) marks.push([o.title, await doc.getPageIndex(d[0]) + 1]); }
      if (!mine()) return; if (marks.length > 2) $('#jump').innerHTML = `<select data-c="pdfjump" aria-label="Jump to a section" style="margin-bottom:16px"><option value="">Jump to…</option>${marks.map(m => `<option value="${m[1]}">${esc(m[0])}</option>`).join('')}</select>`;
      const io = new IntersectionObserver(es => es.forEach(async e => {
        if (!e.isIntersecting || !mine()) return; const wrap = e.target, cv = $('canvas', wrap); io.unobserve(wrap);
        const page = await doc.getPage(+wrap.dataset.n), base = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: cv.clientWidth / base.width * Math.min(2.5, (devicePixelRatio || 1) * 1.25) });
        cv.width = vp.width; cv.height = vp.height; wrap.style.aspectRatio = base.width + '/' + base.height; await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise; await pdfLinks(doc, page, base, wrap);
      }), { rootMargin: '900px' }); $$('.pdfpage', box).forEach(c => io.observe(c));
    } catch (e) { if (mine()) box.innerHTML = `<p>${navigator.onLine ? 'The guide could not be opened. Close the app, open it again and retry.' : 'Open the guide once with internet, and after that it works offline.'}</p>`; }
  }

  // ---------- taps
  const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) && n >= 0 ? Math.min(n, 999) : d; };
  const acts = {
    close: closeSheet, tab: b => { draft = null; go(b.dataset.k); }, start: b => startDay(+b.dataset.day), resume, preview: b => preview(+b.dataset.day, b.dataset.date), backup, finish: () => finish(), finishsure: () => finish(true),
    play: b => { const cv = $('canvas', b), on = !cv._on; cv._play(on); $('span', b).textContent = on ? 'Pause' : 'Play'; },
    skipeasy: b => { st.settings.skipEasy = +b.dataset.w; save(); render(true); },
    ndays: b => { draft.n = +b.dataset.n; if (draft.wd.length > draft.n) draft.wd = []; draft.start = ''; render(true); },
    wday: b => { const d = +b.dataset.d, i = draft.wd.indexOf(d); if (i >= 0) draft.wd.splice(i, 1); else { if (draft.wd.length >= draft.n) { toast('You picked ' + draft.n + ' days. Untick one first.'); return; } draft.wd.push(d); } if (draft.wd.length === draft.n) { draft.wd = E.orderDays(draft.wd); draft.start = nextDate(draft.wd[0]); } render(true); },
    level: b => { draft.level = +b.dataset.l; render(true); }, levelcheck: () => levelCheck(), lcpick: b => { draft.level = +b.dataset.l; closeSheet(); render(true); toast(D.STARTS[draft.level][0] + ' selected'); },
    build: () => { const base = { weekdays: draft.wd, level: draft.level, start: draft.start || nextDate(draft.wd[0]) }; if (st) { const lv = st.settings.level !== draft.level, n = st.settings.weekdays.length !== draft.wd.length; Object.assign(st.settings, base); if (lv || n) { st.plan = E.buildPlan(st); st.next = 0; } } else { st = STORE.clean({ settings: Object.assign({ missing: [], sound: true }, base) }); } draft = null; save(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); go('today'); },
    update: async b => { if (!swReg) { toast('Updates need the installed app or the website'); return; } b.disabled = true; b.textContent = 'Checking…'; try { await swReg.update(); if (swReg.installing || swReg.waiting) toast('Updating…'); else { toast('You have the newest version'); b.disabled = false; b.textContent = 'Check for updates'; } } catch (e) { toast('No connection. Try again with internet.'); b.disabled = false; b.textContent = 'Check for updates'; } },
    pdfpage: b => { const c = $(`.pdfpage[data-n="${+b.dataset.n}"]`); if (c) c.scrollIntoView({ block: 'start' }); },
    pdf: b => { pdfWhich = b.dataset.v; go('pdf'); }, pdfremove: () => PDFSTORE.remove().then(() => { hasPdf = false; render(true); toast('Original guide removed'); }),
    planday: b => { planDay = +b.dataset.i; render(true); },
    editsetup: () => { if (st.active) { toast('Finish the workout in progress first'); return; } draft = null; go('setup'); },
    open: b => { openItem = +b.dataset.i; reItems(1); },
    tick: b => tick(+b.dataset.i, +b.dataset.k),
    bump: b => { const i = +b.dataset.i, k = +b.dataset.k, f = b.dataset.f, it = items()[i], x = ex(it.ex), s = it.sets[k], by = f === 'w' ? E.stepOf(st, x) : x.time ? 5 : 1; setVal(i, k, f, Math.max(0, roundW(s[f] + by * +b.dataset.n))); },
    addset: b => { const it = items()[+b.dataset.i], l = it.sets[it.sets.length - 1] || { w: 0, r: 8 }; it.sets.push({ w: l.w, r: l.r, ok: false }); persist(); reItems(); }, rmset: b => { items()[+b.dataset.i].sets.pop(); persist(); reItems(); },
    pausew: () => { stopTimer(); go('today'); }, discard: () => openSheet('Discard this workout?', '<p>The sets you ticked today will be deleted. Your plan stays the same.</p><div class="row"><button class="btn bad" data-a="discardsure">Discard workout</button><button class="btn" data-a="close">Keep it</button></div>'), discardsure: () => { st.active = null; save(); stopTimer(); closeSheet(); go('today'); },
    more: () => { tEnd += 15000; drawTimer(); }, skip: stopTimer,
    slot: b => { ctx = { where: 'plan', d: +b.dataset.d, i: +b.dataset.i }; ctx.slot = st.plan[ctx.d][ctx.i]; detail(ctx.slot, ctx.d, ctx.i); }, info: b => detail({ p: b.dataset.p, role: b.dataset.r, ex: b.dataset.ex }),
    swap: b => { ctx = { where: 'workout', i: +b.dataset.i, slot: items()[+b.dataset.i] }; swapScope = 'today'; swapSrc = 'all'; swapSheet(); }, planswap: () => { swapSrc = 'all'; swapSheet(); }, toswap: () => { swapScope = 'today'; swapSrc = 'all'; swapSheet(); }, na: b => { ctx = { where: 'workout', i: +b.dataset.i, slot: items()[+b.dataset.i] }; naSheet(); },
    scope: b => { swapScope = b.dataset.v; $$('[data-a=scope]', sheet).forEach(q => q.setAttribute('aria-pressed', q === b)); }, src: b => { const y = $('.sbody', sheet).scrollTop; swapSrc = b.dataset.v; swapSheet(1); $('.sbody', sheet).scrollTop = y; }, doswap: b => { const it = ctx.slot, to = b.dataset.to, sc = b.dataset.scope || swapScope; if (ctx.where === 'workout' && doneN(it)) { openSheet('Replace ticked sets?', `<p>You ticked ${plural(doneN(it), 'set')} of ${esc(ex(it.ex).name)}. Swapping removes ${doneN(it) === 1 ? 'it' : 'them'}.</p><div class="row"><button class="btn main" data-a="swapsure" data-to="${to}" data-scope="${sc}">Swap anyway</button><button class="btn" data-a="close">Keep my sets</button></div>`); return; } doSwap(to, sc); }, swapsure: b => doSwap(b.dataset.to, b.dataset.scope),
    gone: () => { const g = $$('[data-gone]:checked', sheet).map(x => x.value); if (!g.length) { toast('Tick what your gym does not have'); return; } g.forEach(q => { if (!st.settings.missing.includes(q)) st.settings.missing.push(q); }); const it = st.active.items[ctx.i], opt = E.alternatives(st, it, [], taken())[0], n = refit(); if (opt && !doneN(it)) { const same = st.plan[st.active.day].find(z => z.p === it.p && z.role === it.role), to = same && !taken().includes(same.ex) ? same.ex : opt.id; doSwap(to, 'today'); } else { save(); closeSheet(); } toast('Gym updated. ' + plural(n, 'planned exercise') + ' changed.'); },
    moveup: b => { const s = { p: b.dataset.p, role: b.dataset.r, ex: b.dataset.ex }, n = E.advance(st, s, b.dataset.to); save(); closeSheet(); toast(n ? ex(b.dataset.to).name + ' is in your plan now' : 'It is already in your plan'); if (tab === 'workout') { toast(ex(b.dataset.to).name + ' starts next time'); reItems(); } else render(true); },
    stay: b => { st.snooze = st.snooze || {}; st.snooze[b.dataset.ex] = E.history(st, b.dataset.ex).length; save(); b.closest('.next').innerHTML = '<p class="small soft">Staying. Move up any time from the Plan tab.</p>'; },
    guide: b => { gView = b.dataset.v || gView; if (tab !== 'guide') gFrom = tab; if (b.dataset.p) gP = b.dataset.p; tab = 'guide'; render(b.dataset.keep); }, guideback: () => go(gFrom),
    edits: b => { editing = JSON.parse(JSON.stringify(st.sessions.find(s => s.id === b.dataset.id))); openItem = 0; tab = 'workout'; render(); }, delsession: () => openSheet('Delete this workout?', '<p>It is removed from your history, and future suggestions no longer use it.</p><div class="row"><button class="btn bad" data-a="delsure">Delete workout</button><button class="btn" data-a="close">Keep it</button></div>'), delsure: () => { st.sessions = st.sessions.filter(s => s.id !== editing.id); editing = null; save(); closeSheet(); go('progress'); toast('Workout deleted'); },
    dorestore: () => useFile(pending), doplan: () => { pending.sessions = st.sessions; pending.lastBackup = st.lastBackup; useFile(pending); }, reset: () => openSheet('Delete everything?', '<p>This deletes your plan and every logged workout on this device. It cannot be undone without a backup.</p><div class="row"><button class="btn bad" data-a="resetsure">Delete everything</button><button class="btn" data-a="close">Cancel</button></div>'), resetsure: () => { STORE.clear(); st = null; draft = null; closeSheet(); go('setup'); }
  };
  /* Changing one set also updates the later sets that are not done yet */
  function setVal(i, k, f, v) { const it = items()[i], was = it.sets[k][f]; it.sets[k][f] = v; for (let j = k + 1; j < it.sets.length; j++) if (!it.sets[j].ok && it.sets[j][f] === was) { it.sets[j][f] = v; const q = $(`#s${i}-${j} input[data-f=${f}]`); if (q) q.value = v; } const q = $(`#s${i}-${k} input[data-f=${f}]`); if (q && +q.value !== v) q.value = v; persist(); }
  const changes = {
    set: el => setVal(+el.dataset.i, +el.dataset.k, el.dataset.f, num(el.value, items()[+el.dataset.i].sets[+el.dataset.k][el.dataset.f])),
    day1: el => { const i = draft.wd.indexOf(+el.value); draft.wd = draft.wd.slice(i).concat(draft.wd.slice(0, i)); draft.start = nextDate(draft.wd[0]); render(true); }, startdate: el => { draft.start = el.value; },
    restore, chart: el => { chartEx = el.value; $('#chartbox').innerHTML = vChart(); wireChart(app); }, guidep: el => { gP = el.value; render(true); }, lcp: el => { lcP = el.value; levelCheck(1); }, pdf: addPdf, gonly: el => { gOnly = el.value; render(true); }, pdfjump: el => { const c = el.value && $(`.pdfpage[data-n="${+el.value}"]`); if (c) c.scrollIntoView({ block: 'start' }); el.value = ''; },
    equip: el => { const m = st.settings.missing, q = el.value; if (el.checked) m.splice(m.indexOf(q), 1); else m.push(q); const n = refit(); save(); if (n) toast(plural(n, 'planned exercise') + ' changed'); }, sound: el => { st.settings.sound = el.checked; save(); },
    seed: el => { st.seed[el.dataset.ex] = num(el.value, 0); save(); render(true); toast('Starting weight saved'); }, jump: el => { const v = num(el.value, 0); if (v > 0) { st.settings.step[el.dataset.ex] = v; save(); toast('Weight jump saved'); } }, bench: el => { st.settings.bench[el.dataset.ex] = num(el.value, 0); save(); toast('Target saved'); }
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled && acts[b.dataset.a]) acts[b.dataset.a](b); });
  document.addEventListener('change', e => { const c = e.target.dataset.c; if (c && changes[c]) changes[c](e.target); });
  document.addEventListener('focusin', e => { if (e.target.matches('.step input')) e.target.select(); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => render(true));

  render(); if (window.indexedDB) refreshPdf();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.SEVEN_PREVIEW) {
    const sw = navigator.serviceWorker, had = !!sw.controller;
    // a new version has taken over: show it now, or after the workout
    sw.addEventListener('controllerchange', () => { if (!had) return; if (['workout', 'done', 'setup'].includes(tab) || sheet.open) updateReady = true; else location.reload(); });
    sw.register('sw.js', { updateViaCache: 'none' }).then(reg => { swReg = reg; document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); }); }).catch(() => {});
  }
  if (window.caches && location.protocol.startsWith('http')) caches.keys().then(k => { version = Math.max(0, ...k.filter(x => /^seven-\d+$/.test(x)).map(x => +x.slice(6))); if (tab === 'settings') render(true); }).catch(() => {});
})();
