/* Run with: node tests/engine.test.js */
const assert = require('assert');
require('../js/data.js'); require('../js/engine.js');
const E = ENGINE, D = DATA;
const fresh = (o) => { const st = Object.assign({ v: 1, settings: { weekdays: [6, 0, 2, 3], level: 0, start: '2027-01-02', missing: [], step: {}, bench: {} }, seed: {}, sessions: [], checks: {}, next: 0 }, o || {}); st.plan = E.buildPlan(st); return st; };
let t0 = 0;
const log = (st, date, ex, p, role, w, reps, extra) => st.sessions.push(Object.assign({ id: 's' + (++t0), t0, date, day: 0, items: [{ p, role, ex, sets: reps.map(r => ({ w, r, ok: true })) }] }, extra || {}));
const tests = {
  'the guide has 205 listed exercises'() { let n = 0; for (const p in D.LISTS) for (const k in D.LISTS[p]) for (const s of ['db', 'gym']) n += D.LISTS[p][k][s].flat().length; assert.equal(n, 205); },
  'every listed and ladder exercise exists'() { for (const p in D.LISTS) { for (const k in D.LISTS[p]) for (const s in D.LISTS[p][k]) D.LISTS[p][k][s].flat().forEach(i => assert(D.EX[i], i)); D.LADDERS[p].forEach(x => assert(D.EX[x[0]], x[0])); } },
  '4-day layout matches the guide'() { const st = fresh(); assert.deepEqual(st.plan.map(d => d.map(s => s.p + (s.role === 'compound' ? '*' : '')).join(' ')), D.TEMPLATES[4]); st.plan.forEach(d => { assert.equal(d.filter(s => s.role === 'compound').length, 2); assert.equal(d.filter(s => s.role === 'accessory').length, 2); }); },
  'every level and day count builds without repeats in a day'() { for (const wd of [[1, 4], [1, 3, 5], [6, 0, 2, 3]]) for (const level of [0, 1, 2]) { const st = { settings: { weekdays: wd, level, missing: [] } }; E.buildPlan(st).forEach(d => assert.equal(new Set(d.map(s => s.ex)).size, d.length)); } },
  'missing equipment never appears in a new plan'() { const st = fresh({ settings: { weekdays: [6, 0, 2, 3], level: 0, start: '2027-01-02', missing: ['land', 'trx', 'kb', 'box', 'cable'] } }); st.plan.flat().forEach(s => assert(E.available(st, s.ex), s.ex)); },
  'swap lists keep the chart order'() { for (const p in D.LADDERS) { const ids = E.options(p, 'core').map(o => o.id), at = D.LADDERS[p].map(x => ids.indexOf(x[0])); assert(at.every(i => i >= 0), p); if (p !== 'anti') at.forEach((v, i) => assert(!i || v > at[i - 1], p + ' ' + D.LADDERS[p][i][0])); } },
  'day 1 follows the longest rest'() { assert.deepEqual(E.orderDays([0, 2, 3, 6]), [6, 0, 2, 3]); assert.deepEqual(E.orderDays([1, 3, 5]), [1, 3, 5]); },
  'first time uses the personal starting weight'() { const st = fresh({ seed: { 'lat-pulldown': 25 } }); assert.equal(E.suggest(st, 'lat-pulldown', 'compound', '2027-01-02').w, 25); },
  'the lat pulldown example: 25x10, 30x8, 30x9, 30x10'() {
    const st = fresh({ seed: { 'lat-pulldown': 25 } }), a = ['lat-pulldown', 'vpull', 'compound'];
    log(st, '2027-01-02', ...a, 25, [10, 10, 10]); let s = E.suggest(st, a[0], a[2], '2027-01-09'); assert.deepEqual([s.w, s.reps], [30, 8]);
    log(st, '2027-01-09', ...a, 30, [8, 8, 8]); s = E.suggest(st, a[0], a[2], '2027-01-16'); assert.deepEqual([s.w, s.reps], [30, 9]);
    log(st, '2027-01-16', ...a, 30, [9, 9, 9]); s = E.suggest(st, a[0], a[2], '2027-01-23'); assert.deepEqual([s.w, s.reps], [30, 10]);
  },
  'accessories need two top sessions before more weight'() { const st = fresh(), a = ['kb-deadlift', 'hinge', 'accessory']; log(st, '2027-01-02', ...a, 12, [12, 12]); assert.equal(E.suggest(st, a[0], a[2], '2027-01-09').w, 12); log(st, '2027-01-09', ...a, 12, [12, 12]); assert.equal(E.suggest(st, a[0], a[2], '2027-01-16').w, 16); },
  'two bad sessions drop the weight about 10%'() { const st = fresh(), a = ['back-squat', 'squat', 'compound']; log(st, '2027-01-02', ...a, 40, [7, 6, 6]); assert.equal(E.suggest(st, a[0], a[2], '2027-01-09').w, 40); log(st, '2027-01-09', ...a, 40, [7, 7, 6]); assert.equal(E.suggest(st, a[0], a[2], '2027-01-16').w, 35); },
  'a barbell never goes under the empty bar'() { const st = fresh(), a = ['back-squat', 'squat', 'compound']; log(st, '2027-01-02', ...a, 20, [5, 5, 5]); log(st, '2027-01-09', ...a, 20, [5, 5, 5]); assert.equal(E.suggest(st, a[0], a[2], '2027-01-16').w, 20); },
  'a long break starts lighter'() { const st = fresh(), a = ['lat-pulldown', 'vpull', 'compound']; log(st, '2027-01-02', ...a, 30, [10, 10, 10]); const s = E.suggest(st, a[0], a[2], '2027-02-02'); assert.equal(s.kind, 'back'); assert.equal(s.w, 25); },
  'assisted pull-ups use less help as you improve'() { const st = fresh(), a = ['assisted-pull-up', 'vpull', 'compound']; log(st, '2027-01-02', ...a, 50, [10, 10, 10]); assert.equal(E.suggest(st, a[0], a[2], '2027-01-09').w, 45); },
  'skipped sets do not count as a hit'() { const st = fresh(), a = ['lat-pulldown', 'vpull', 'compound']; log(st, '2027-01-02', ...a, 25, [10, 10]); assert.equal(E.suggest(st, a[0], a[2], '2027-01-09').w, 25); },
  'benchmark unlocks after two sessions in a row, not one'() {
    const st = fresh(), slot = { p: 'vpull', role: 'compound', ex: 'lat-pulldown' };
    log(st, '2027-01-02', slot.ex, slot.p, slot.role, 30, [10, 10, 10]); assert(!E.benchmark(st, slot).ready);
    log(st, '2027-01-09', slot.ex, slot.p, slot.role, 30, [9, 9, 9]); assert.equal(E.benchmark(st, slot).done, 0);
    log(st, '2027-01-16', slot.ex, slot.p, slot.role, 30, [10, 10, 10]); log(st, '2027-01-23', slot.ex, slot.p, slot.role, 35, [8, 8, 8]);
    const b = E.benchmark(st, slot); assert(b.ready); assert.equal(b.next, 'assisted-pull-up');
  },
  'light chest presses never unlock push-ups, even with the test ticked'() {
    const st = fresh({ seed: { 'flat-db-press': 4 } }), slot = { p: 'hpush', role: 'compound', ex: 'flat-db-press' }; st.checks[slot.ex] = ['2027-01-03', '2027-01-10'];
    for (const d of ['2027-01-03', '2027-01-10', '2027-01-17']) log(st, d, slot.ex, slot.p, slot.role, 4, [10, 10, 10]);
    let b = E.benchmark(st, slot); assert(!b.ready && !b.testing); assert.equal(b.kg, 10);
    log(st, '2027-05-02', slot.ex, slot.p, slot.role, 10, [10, 10, 10]); log(st, '2027-05-09', slot.ex, slot.p, slot.role, 11, [8, 8, 8]);
    b = E.benchmark(st, slot); assert(b.testing && !b.ready); st.checks[slot.ex].push('2027-05-09'); assert(E.benchmark(st, slot).ready);
  },
  'nothing unlocks at the starting weight'() { for (const p in D.LISTS) for (const role of ['compound', 'accessory']) { if (!D.LISTS[p][role]) continue; E.options(p, role).forEach(o => { const l = D.LOADS[D.EX[o.id].load]; const st = fresh(), r = E.schemeFor(role, o.id), slot = { p, role, ex: o.id }, w = E.startWeight(st, o.id); log(st, '2027-01-02', o.id, p, role, w, Array(r.sets).fill(r.hi)); log(st, '2027-01-09', o.id, p, role, w, Array(r.sets).fill(r.hi)); const b = E.benchmark(st, slot); if (!b.top) assert(!b.ready || b.kg === w, o.id + ' ' + b.text); if (b.ready) console.log('     unlocks at start:', o.id, b.text); }); } },
  'following the suggestions does reach the target'() { for (const [p, role, id] of [['hpush', 'compound', 'flat-db-press'], ['squat', 'compound', 'back-squat'], ['hinge', 'accessory', 'kb-deadlift'], ['vpull', 'compound', 'assisted-pull-up'], ['carry', 'carry', 'farmer'], ['hpush', 'accessory', 'trx-press']]) { const st = fresh(); st.settings.skipEasy = 0; let d = '2027-01-02', k = 0; for (; k < 80; k++, d = E.addDays(d, 7)) { const b = E.benchmark(st, { p, role, ex: id }); if (b.ready || b.testing) break; const s = E.suggest(st, id, role, d); log(st, d, id, p, role, s.w, Array(s.sets).fill(s.reps), { easy: s.kind === 'easy' }); } console.log('     ' + id + ': ' + k + ' sessions at one step a week'); assert(k < 80 && k > 3, id + k); } },
  'moving up changes both hinge days'() { const st = fresh(); const s = st.plan[1].find(x => x.p === 'hinge'); assert.equal(E.advance(st, s, 'hip-thrust'), 2); assert.equal(st.plan[3].find(x => x.p === 'hinge').ex, 'hip-thrust'); },
  'not available gives same movement, same list, without that equipment'() { const st = fresh(), slot = { p: 'vpush', role: 'compound', ex: 'landmine-press' }; const a = E.alternatives(st, slot, ['land']); assert(a.length); a.forEach(o => assert(!D.EX[o.id].eq.includes('land'))); const ids = E.options('vpush', 'compound').map(o => o.id); a.forEach(o => assert(ids.includes(o.id))); assert.equal(a[0].level, 0); },
  'a missed day moves along instead of being skipped'() { const st = fresh(); st.next = 1; const u = E.upcoming(st, '2027-01-04'); assert.deepEqual(u.map(x => [x.date, x.day]), [['2027-01-05', 1], ['2027-01-06', 2], ['2027-01-09', 3], ['2027-01-10', 0]]); },
  'nothing is scheduled before the start date'() { assert.equal(E.upcoming(fresh(), '2026-12-30')[0].date, '2027-01-02'); },
  'week 8 is lighter and is ignored by progression'() { const st = fresh(), a = ['lat-pulldown', 'vpull', 'compound']; log(st, '2027-02-13', ...a, 40, [9, 9, 9]); const s = E.suggest(st, a[0], a[2], '2027-02-20'); assert.equal(s.kind, 'easy'); assert.equal(s.sets, 2); assert(s.w < 40); log(st, '2027-02-20', ...a, 30, [8, 8], { easy: true }); const n = E.suggest(st, a[0], a[2], '2027-02-27'); assert.deepEqual([n.w, n.reps], [40, 10]); },
  'suggestions are sane for every exercise in every role'() { for (const p in D.LISTS) for (const role of Object.keys(D.ROLES)) { if ((role === 'accessory' && !D.LISTS[p].accessory)) continue; E.options(p, role).forEach(o => { for (const level of [0, 1, 2]) { const st = fresh(); st.settings.level = level; for (let i = 0, d = '2027-01-02'; i < 12; i++, d = E.addDays(d, 7)) { const s = E.suggest(st, o.id, role, d); assert(s.w >= 0 && Number.isFinite(s.w) && Number.isFinite(s.reps) && s.sets > 0, o.id); E.benchmark(st, { p, role, ex: o.id }); log(st, d, o.id, p, role, s.w, Array(s.sets).fill(i % 3 ? s.hi : s.lo - 1)); } } }); } }
};
let bad = 0;
for (const n in tests) try { tests[n](); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + e.message); }
console.log(bad ? bad + ' failed' : 'All ' + Object.keys(tests).length + ' tests passed'); process.exit(bad ? 1 : 0);
