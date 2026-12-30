/* Saving and loading. Everything lives in this browser's localStorage under one key. */
(function (root) {
  const KEY = 'seven.v1', D = root.DATA;
  let works = true;
  const num = (v, d) => Number.isFinite(+v) ? +v : d;
  const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  const role = r => D.ROLES[r] ? r : 'accessory';

  /* Check a saved file before trusting it. Unknown exercises and broken numbers are dropped. */
  function clean(o) {
    if (!o || typeof o !== 'object' || !o.settings || !Array.isArray(o.settings.weekdays)) throw new Error('not a Seven file');
    const s = o.settings, wd = [...new Set(s.weekdays.map(Number))].filter(d => d >= 0 && d <= 6);
    if (!D.TEMPLATES[wd.length]) throw new Error('not a Seven file');
    const map = m => { const out = {}; for (const k in m || {}) if (D.EX[k] && Number.isFinite(+m[k])) out[k] = +m[k]; return out; };
    const st = {
      v: 1,
      settings: { weekdays: wd, level: Math.max(0, Math.min(2, num(s.level, 0))), start: isDate(s.start) ? s.start : root.ENGINE.iso(new Date()), missing: (s.missing || []).filter(q => D.EQUIP[q]), sound: s.sound !== false, step: map(s.step), bench: map(s.bench), skipEasy: num(s.skipEasy, 0) },
      seed: map(o.seed), snooze: map(o.snooze), done: Array.isArray(o.done) ? o.done.filter(i => D.EX[i]) : [], next: Math.max(0, Math.floor(num(o.next, 0))) % wd.length, lastBackup: isDate(o.lastBackup) ? o.lastBackup : null, active: null, sessions: []
    };
    const session = x => ({ id: String(x.id || 's' + x.t0).replace(/[^\w-]/g, ''), date: x.date, day: num(x.day, 0), t0: num(x.t0, 0), t1: num(x.t1, 0), easy: !!x.easy,
      items: (x.items || []).filter(i => D.EX[i.ex] && D.PATTERNS[i.p]).map(i => ({ p: i.p, role: role(i.role), ex: i.ex, was: D.EX[i.was] ? i.was : undefined, plan: i.plan && { w: num(i.plan.w, 0), reps: num(i.plan.reps, 8), sets: num(i.plan.sets, 2), rest: num(i.plan.rest, 60), kind: String(i.plan.kind || ''), why: String(i.plan.why || '') }, sets: (i.sets || []).map(q => ({ w: Math.max(0, num(q.w, 0)), r: Math.max(0, num(q.r, 0)), ok: !!q.ok })) })) });
    (o.sessions || []).filter(x => x && isDate(x.date)).forEach(x => st.sessions.push(session(x)));
    if (o.active && isDate(o.active.date)) st.active = session(o.active);
    const good = Array.isArray(o.plan) && o.plan.length === wd.length && o.plan.every(d => Array.isArray(d) && d.length && d.every(x => D.EX[x.ex] && D.PATTERNS[x.p] && D.ROLES[x.role]));
    st.plan = good ? o.plan.map(d => d.map(x => ({ p: x.p, role: x.role, ex: x.ex }))) : root.ENGINE.buildPlan(st);
    return st;
  }
  /* The guide PDF is a file, so it goes in IndexedDB. It stays on this device and is not part of a backup. */
  const files = (mode, run) => new Promise((ok, no) => {
    const o = indexedDB.open('seven-files', 1); o.onupgradeneeded = () => o.result.createObjectStore('files'); o.onerror = () => no(o.error);
    o.onsuccess = () => { const t = o.result.transaction('files', mode), q = run(t.objectStore('files')); t.oncomplete = () => { ok(q.result); o.result.close(); }; t.onerror = t.onabort = () => { no(t.error); o.result.close(); }; };
  });
  root.PDFSTORE = { get: () => files('readonly', s => s.get('guide')), set: buf => files('readwrite', s => s.put(buf, 'guide')), remove: () => files('readwrite', s => s.delete('guide')) };
  root.STORE = {
    load() { try { const t = localStorage.getItem(KEY); return t ? clean(JSON.parse(t)) : null; } catch (e) { if (!(e instanceof SyntaxError)) { try { localStorage.length; } catch (x) { works = false; } } return null; } },
    save(st) { try { localStorage.setItem(KEY, JSON.stringify(st)); works = true; } catch (e) { works = false; } return works; },
    clear() { try { localStorage.removeItem(KEY); } catch (e) { works = false; } },
    works: () => works, clean
  };
})(typeof window !== 'undefined' ? window : globalThis);
