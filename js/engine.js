/* Training rules. No screen code here, so it can be tested on its own (tests/engine.test.js). */
(function (root) {
  const D = root.DATA;
  const DAY = 86400000;

  // ---------- dates (always local, stored as YYYY-MM-DD)
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / DAY);

  // ---------- weights
  const load = ex => D.LOADS[ex.load];
  const stepOf = (st, ex) => (st.settings.step || {})[ex.id] || load(ex).step;
  const roundTo = (v, step) => step ? Math.round(v / step) * step : v;
  const tidy = v => Math.round(v * 100) / 100;
  function weightText(id, w) {
    const ex = D.EX[id], l = load(ex);
    if (l.none) return l.zero;
    if (!w) return ex.zero || l.zero || '0 ' + l.unit;
    return tidy(w) + ' ' + l.unit;
  }
  const effort = (ex, reps) => ex.time ? reps + ' sec' : reps + (reps === 1 ? ' rep' : ' reps');

  // ---------- exercise lists
  const kindOf = (p, id, role) => (role === 'accessory' ? ['accessory', 'compound'] : ['compound', 'accessory']).find(k => D.LEVELS_OF[p][k] && D.LEVELS_OF[p][k].some(l => l.includes(id)));
  const levelOf = (p, id, role) => { const k = kindOf(p, id, role); return k ? D.LEVELS_OF[p][k].findIndex(l => l.includes(id)) : 0; };
  const sources = (p, k, id) => ['db', 'gym', 'extra'].filter(s => ((D.LISTS[p][k] || {})[s] || []).includes(id));
  /* Every option for one slot, easiest first: [{id, level, kind, from, rank}]. Core slots can use either list. */
  function options(p, role) {
    const kinds = role === 'compound' || role === 'carry' ? ['compound'] : role === 'accessory' ? ['accessory'] : ['compound', 'accessory'], out = [];
    for (let level = 0; level < 5; level++) for (const kind of kinds) if (D.LEVELS_OF[p][kind]) D.LEVELS_OF[p][kind][level].forEach(id => out.push({ id, level, kind, from: sources(p, kind, id), rank: out.length }));
    return out;
  }
  const available = (st, id) => !D.EX[id].eq.some(q => (st.settings.missing || []).includes(q));

  /* Closest replacements: same movement, same list, nearest difficulty, easier one first when tied */
  function alternatives(st, slot, busy, taken) {
    const opts = options(slot.p, slot.role), me = opts.find(o => o.id === slot.ex) || { level: 0, rank: 0 };
    busy = busy || []; taken = taken || [];
    return opts.filter(o => o.id !== slot.ex && !taken.includes(o.id) && available(st, o.id) && !D.EX[o.id].eq.some(q => busy.includes(q)))
      .map(o => ({ o, s: Math.abs(o.level - me.level) * 10 + Math.abs(o.rank - me.rank) * 0.5 + (o.level > me.level ? 4 : 0) + (o.kind === me.kind ? 0 : 3) + (D.EX[o.id].anim === (D.EX[slot.ex] || {}).anim ? -1.5 : 0) }))
      .sort((a, b) => a.s - b.s).map(x => x.o);
  }

  // ---------- building the week
  /* Day 1 is the training day that follows the longest rest */
  function orderDays(wd) {
    const s = [...wd].sort((a, b) => a - b); let best = 0, gap = -1;
    s.forEach((d, i) => { const prev = s[(i + s.length - 1) % s.length], g = (d - prev + 7) % 7 || 7; if (g > gap) { gap = g; best = i; } });
    return s.slice(best).concat(s.slice(0, best));
  }
  /* The suggestion at a level. If that level is empty, take the nearest easier one. */
  function pickAt(st, p, kind, level, taken) {
    const L = D.LEVELS_OF[p][kind], order = [0, 1, 2, 3, 4].sort((a, b) => Math.abs(a - level) - Math.abs(b - level) || a - b);
    for (const l of order) { const id = L[l].find(x => available(st, x) && !taken.includes(x)); if (id) return id; }
    return L.flat()[0];
  }
  function buildPlan(st) {
    const level = D.STARTS[st.settings.level][1], seen = {};
    return D.TEMPLATES[st.settings.weekdays.length].map(line => {
      const taken = [];
      return line.split(' ').map(tok => {
        const comp = tok.endsWith('*'), p = tok.replace('*', ''), core = p === 'rot' || p === 'anti';
        const role = comp ? 'compound' : p === 'carry' ? 'carry' : core ? 'core' : 'accessory';
        // rotation and anti-rotation: compound the first time in the week, accessory the second
        if (core) seen[p] = (seen[p] || 0) + 1;
        const kind = role === 'accessory' || (core && seen[p] % 2 === 0) ? 'accessory' : 'compound';
        const ex = pickAt(st, p, kind, level, taken); taken.push(ex);
        return { p, role, ex };
      });
    });
  }

  // ---------- history
  const doneSets = it => it.sets.filter(s => s.ok);
  /* newest first: [{s: session, it: item}] */
  function history(st, id, normalOnly) {
    const out = [];
    for (const s of st.sessions) for (const it of s.items) if (it.ex === id && doneSets(it).length && !(normalOnly && s.easy)) out.push({ s, it });
    return out.sort((a, b) => b.s.date.localeCompare(a.s.date) || (b.s.t0 || 0) - (a.s.t0 || 0));
  }
  /* The working weight is the lightest completed set (for assisted moves: the most help used) */
  function working(id, it) {
    const w = doneSets(it).map(s => s.w || 0);
    return load(D.EX[id]).down ? Math.max(...w) : Math.min(...w);
  }
  const schemeFor = (role, id) => {
    const r = D.ROLES[role], ex = D.EX[id];
    return ex.time && role !== 'carry' ? Object.assign({}, r, { lo: 20, hi: 45 }) : !ex.time && role === 'carry' ? Object.assign({}, r, { lo: 10, hi: 12 }) : r;
  };
  const hitTop = (it, r) => doneSets(it).length >= r.sets && doneSets(it).every(s => s.r >= r.hi);
  const missedLow = (it, r) => doneSets(it).length < r.sets || doneSets(it).some(s => s.r < r.lo);

  /* sessions in a row with every set at the top of the range, at the same weight or harder */
  function streak(st, id, role, atKg) {
    const r = schemeFor(role, id), down = load(D.EX[id]).down, h = history(st, id, true);
    let n = 0;
    const base = atKg !== undefined ? atKg : h.length ? working(id, h[0].it) : 0;
    for (const { it } of h) {
      const w = working(id, it);
      if (!hitTop(it, r) || (down ? w > base : w < base)) break;
      n++;
    }
    return n;
  }

  // ---------- what to lift today
  function weekNumber(st, date) { const d = daysBetween(st.settings.start, date); return d < 0 ? 0 : Math.floor(d / 7) + 1; }
  const isEasyWeek = (st, date) => { const w = weekNumber(st, date); return w > 0 && w % 8 === 0 && st.settings.skipEasy !== w; };

  function startWeight(st, id) {
    const ex = D.EX[id], seed = (st.seed || {})[id];
    if (seed !== undefined) return seed;
    if (load(ex).none) return 0;
    if (load(ex).down) return Math.max(0, ex.start - st.settings.level * 15);
    return roundTo(ex.start * [1, 1.5, 2][st.settings.level], load(ex).step);
  }

  function suggest(st, id, role, date) {
    const ex = D.EX[id], l = load(ex), r = schemeFor(role, id), step = stepOf(st, ex), up = l.down ? -1 : 1;
    const h = history(st, id, true), jump = ex.time ? 5 : 1;
    const base = { sets: r.sets, lo: r.lo, hi: r.hi, rest: r.rest };
    let out;
    if (!h.length) {
      out = { w: startWeight(st, id), reps: r.lo, kind: 'first', why: l.none ? 'First time. Find a version you can do with good form.' : 'A starting guess. Adjust it so you could do 2 more reps.' };
    } else {
      const last = h[0].it, w = working(id, last), best = Math.min(...doneSets(last).map(s => s.r)), away = daysBetween(h[0].s.date, date);
      const lighter = () => { const c = l.down ? w + step : Math.max(0, Math.min(w - step, Math.round(w * 0.9 / step) * step)); return tidy(ex.load === 'bar' && w >= 20 ? Math.max(20, c) : c); };
      if (away > 14 && !l.none && w > 0) {
        out = { w: lighter(), reps: r.lo, kind: 'back', why: away + ' days since you last did this, so start a little lighter.' };
      } else if (hitTop(last, r)) {
        const n = streak(st, id, role);
        if (l.none || (l.down && w === 0)) out = { w, reps: Math.min(best + jump, r.hi + 5 * jump), kind: 'rep', why: 'You hit every rep last time. Add ' + (ex.time ? '5 seconds' : 'one rep') + ', or make the position harder.' };
        else if (n >= r.need) out = { w: tidy(Math.max(0, w + up * step)), reps: r.lo, kind: 'up', why: l.down ? 'You hit every rep, so use ' + step + ' kg less help.' : 'You hit every rep, so go up ' + step + ' kg.' };
        else out = { w, reps: r.hi, kind: 'hold', why: 'Top reps once. Repeat it to earn more weight.' };
      } else if (missedLow(last, r) && h[1] && missedLow(h[1].it, r) && working(id, h[1].it) === w && !l.none && (l.down || w > 0) && lighter() !== w) {
        out = { w: lighter(), reps: r.lo + (ex.time ? 5 : 1), kind: 'down', why: 'Two hard sessions in a row. Drop a little, then build back up.' };
      } else {
        const t = Math.max(r.lo, Math.min(r.hi, best + jump));
        out = { w, reps: t, kind: 'rep', why: 'Same weight. Try for ' + effort(ex, t) + ' in every set.' };
      }
    }
    if (isEasyWeek(st, date)) {
      const lw = l.none || l.down ? out.w : tidy(Math.max(ex.load === 'bar' ? 20 : 0, Math.floor(out.w * 0.85 / (step || 1)) * (step || 1)));
      out = { w: Math.min(lw, l.down ? Infinity : out.w), reps: r.lo, kind: 'easy', why: 'Lighter week. One set less, and leave plenty in the tank.' };
      base.sets = Math.max(1, r.sets - 1);
    }
    return Object.assign(base, out);
  }

  // ---------- targets and levels
  /* The next level up that has something your gym allows: {level, ids}, or null at the top */
  function nextUp(st, slot) {
    const kind = kindOf(slot.p, slot.ex, slot.role); if (!kind) return null;
    const L = D.LEVELS_OF[slot.p][kind];
    for (let l = levelOf(slot.p, slot.ex, slot.role) + 1; l < 5; l++) { const ids = L[l].filter(x => available(st, x)); if (ids.length) return { level: l, ids }; }
    return null;
  }
  /* Weight to reach: your own number, then the listed target, then about 50% more than you started with */
  function targetKg(st, id) {
    const ex = D.EX[id], l = load(ex), step = stepOf(st, ex), w = startWeight(st, id), own = (st.settings.bench || {})[id], set = D.TARGETS[id];
    if (own !== undefined) return own;
    if (l.down) return set !== undefined && set < w ? set : Math.max(0, w - 2 * step);
    if (set !== undefined && set > w) return set;
    if (!w && ['db', 'db2', 'add'].includes(ex.load)) return 5;
    return tidy(Math.max(w + 2 * step, Math.ceil(w * 1.5 / step) * step));
  }
  /* Did this session reach the target? A heavier weight for at least the lowest reps counts too. */
  function reached(id, it, r, kg, reps) {
    const sets = doneSets(it), w = working(id, it), down = load(D.EX[id]).down; if (sets.length < r.sets) return false;
    if (kg === null) return sets.every(s => s.r >= reps);
    return (down ? w <= kg : w >= kg) && sets.every(s => s.r >= r.hi) || (down ? w < kg : w > kg) && sets.every(s => s.r >= r.lo);
  }
  /* Two sessions in a row earn it, and it stays earned. Returns how many are done and the date it was earned. */
  function earned(st, id, r, kg, reps) {
    let n = 0; for (const { s, it } of history(st, id, true).reverse()) { n = reached(id, it, r, kg, reps) ? n + 1 : 0; if (n === 2) return { n, date: s.date }; }
    return { n };
  }
  /* How close the last session was to the target, 0 to 1. Every rep counts, and one step of weight is worth
     the whole rep range: 35 x 8, 35 x 9, 35 x 10, 40 x 8 ... so the bar rises when the weight goes up and the reps drop. */
  function closeness(st, id, r, kg, it) {
    const ex = D.EX[id], jump = ex.time ? 5 : 1, up = load(ex).down ? -1 : 1, range = (r.hi - r.lo) / jump + 1, s0 = startWeight(st, id), step = stepOf(st, ex) || 1;
    const sets = doneSets(it).map(s => Math.max(0, Math.min(range, (s.r - r.lo) / jump + 1))).sort((a, b) => b - a).slice(0, r.sets);
    const steps = w => Math.max(0, up * (w - s0) / step) * range, reps = sets.reduce((a, b) => a + b, 0) / r.sets;
    return Math.max(0, Math.min(0.99, (steps(working(id, it)) + reps) / (steps(kg) + range)));
  }
  /* The bar: up to 94% on the way, 95% the first time at the target, 100% the second time in a row */
  const bar = (n, close) => n >= 2 ? 1 : n ? 0.95 : Math.min(0.94, close * 0.95);
  function benchmark(st, slot) {
    const id = slot.ex, ex = D.EX[id], l = load(ex), r = schemeFor(slot.role, id), next = nextUp(st, slot), h = history(st, id, true), it = h.length ? h[0].it : null, last = it && { w: working(id, it), reps: doneSets(it).map(s => s.r) }, side = ex.side ? ' each ' + ex.side : '';
    if (!next) return { next: null, top: true, done: 0, frac: 1, text: 'Top level. Keep adding weight or reps' };
    if (l.none) { // no weight to add, so go past the usual reps
      const reps = D.REPS[id] || r.hi + (ex.time ? 15 : 3), e = earned(st, id, r, null, reps), sum = it ? last.reps.map(x => Math.min(x, reps)).sort((a, b) => b - a).slice(0, r.sets).reduce((a, b) => a + b, 0) : 0;
      return { next, last, done: e.n, ready: e.n >= 2, frac: bar(e.n, sum / (reps * r.sets)), text: r.sets + ' × ' + effort(ex, reps) + side };
    }
    const kg = targetKg(st, id), e = earned(st, id, r, kg);
    return { next, kg, last, done: e.n, ready: e.n >= 2, frac: bar(e.n, it ? closeness(st, id, r, kg, it) : 0), text: r.sets + ' × ' + effort(ex, r.hi) + side + ' at ' + weightText(id, kg) };
  }
  /* Move every slot that uses this exercise in the same role */
  function advance(st, slot, to) {
    const from = slot.ex; let n = 0;
    st.plan.forEach(d => d.forEach(s => { if (s.p === slot.p && s.role === slot.role && s.ex === from && !d.some(x => x !== s && x.ex === to)) { s.ex = to; n++; } }));
    return n;
  }

  // ---------- calendar
  /* The next workouts in order. A missed day moves along, nothing is skipped. */
  function upcoming(st, today, count) {
    const wd = st.settings.weekdays, n = st.plan.length, out = [];
    let d = today < st.settings.start ? st.settings.start : today;
    if (st.sessions.some(s => s.date === d)) d = addDays(d, 1);
    let k = st.next % n;
    for (let guard = 0; out.length < (count || n) && guard < 60; guard++, d = addDays(d, 1))
      if (wd.includes(parse(d).getDay())) { out.push({ date: d, day: k }); k = (k + 1) % n; }
    return out;
  }
  /* Patterns trained in the current training week, which starts on Day 1's weekday */
  function weekStart(st, today) { const back = (parse(today).getDay() - st.settings.weekdays[0] + 7) % 7; return addDays(today, -back); }
  function covered(st, today) {
    const a = weekStart(st, today), z = addDays(a, 6), c = {};
    st.sessions.forEach(s => { if (s.date >= a && s.date <= z) s.items.forEach(it => { if (doneSets(it).length) c[D.PATTERNS[it.p].group] = 1; }); });
    return c;
  }

  // ---------- personal bests
  function score(ex, s) { return load(ex).down ? -(s.w || 0) * 1000 + s.r : (s.w || 0) * 1000 + s.r; }
  function bestSet(st, id, before) {
    let b = null;
    history(st, id).forEach(({ s, it }) => { if (!before || s !== before) doneSets(it).forEach(x => { if (!b || score(D.EX[id], x) > score(D.EX[id], b)) b = Object.assign({ date: s.date }, x); }); });
    return b;
  }
  function records(st, session) {
    const out = [];
    session.items.forEach(it => {
      const old = bestSet(st, it.ex, session); if (!old || !doneSets(it).length) return;
      const now = doneSets(it).reduce((a, s) => !a || score(D.EX[it.ex], s) > score(D.EX[it.ex], a) ? s : a, null);
      if (score(D.EX[it.ex], now) > score(D.EX[it.ex], old)) out.push({ ex: it.ex, set: now });
    });
    return out;
  }

  root.ENGINE = { iso, parse, addDays, daysBetween, weightText, effort, options, kindOf, levelOf, targetKg, available, alternatives, orderDays, buildPlan, history, working, schemeFor, hitTop, streak, weekNumber, isEasyWeek, startWeight, suggest, nextUp, benchmark, advance, upcoming, weekStart, covered, bestSet, records, doneSets, stepOf, tidy };
})(typeof window !== 'undefined' ? window : globalThis);
