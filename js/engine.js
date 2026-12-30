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
  const kindsFor = role => role === 'compound' ? ['compound'] : role === 'accessory' ? ['accessory'] : ['compound', 'accessory'];
  /* Every option for one slot, easiest first: [{id, level, rank, from}] */
  function options(p, role) {
    const out = [], seen = {};
    for (let lv = 0; lv < 3; lv++) {
      const here = [];
      for (const k of kindsFor(role)) {
        const sec = D.LISTS[p][k]; if (!sec) continue;
        for (const s of ['db', 'gym', 'extra']) (sec[s] ? sec[s][lv] : []).forEach((id, i, a) => {
          if (seen[id] !== undefined) { const o = seen[id]; if (!o.from.includes(s)) o.from.push(s); return; }
          const o = { id, level: lv, pos: a.length > 1 ? i / (a.length - 1) : 0.4, from: [s] };
          seen[id] = o; here.push(o);
        });
      }
      here.sort((a, b) => a.pos - b.pos);
      // the chart's own order wins when two of its steps land in the same level
      const lad = D.LADDERS[p].map(x => x[0]);
      for (let i = 1; i < lad.length; i++) { const a = here.findIndex(o => o.id === lad[i - 1]), b = here.findIndex(o => o.id === lad[i]); if (a > b && b >= 0) here.splice(a, 0, here.splice(b, 1)[0]); }
      out.push(...here);
    }
    out.forEach((o, i) => { o.rank = i; });
    return out;
  }
  const available = (st, id) => !D.EX[id].eq.some(q => (st.settings.missing || []).includes(q));

  /* Closest replacements: same movement, same list, nearest difficulty, easier one first when tied */
  function alternatives(st, slot, busy, taken) {
    const opts = options(slot.p, slot.role), me = opts.find(o => o.id === slot.ex) || { level: 0, rank: 0 };
    busy = busy || []; taken = taken || [];
    return opts.filter(o => o.id !== slot.ex && !taken.includes(o.id) && available(st, o.id) && !D.EX[o.id].eq.some(q => busy.includes(q)))
      .map(o => ({ o, s: Math.abs(o.level - me.level) * 10 + Math.abs(o.rank - me.rank) + (o.level > me.level ? 4 : 0) + (D.EX[o.id].anim === (D.EX[slot.ex] || {}).anim ? -1.5 : 0) }))
      .sort((a, b) => a.s - b.s).map(x => x.o);
  }

  // ---------- building the week
  /* Day 1 is the training day that follows the longest rest */
  function orderDays(wd) {
    const s = [...wd].sort((a, b) => a - b); let best = 0, gap = -1;
    s.forEach((d, i) => { const prev = s[(i + s.length - 1) % s.length], g = (d - prev + 7) % 7 || 7; if (g > gap) { gap = g; best = i; } });
    return s.slice(best).concat(s.slice(0, best));
  }
  function buildPlan(st) {
    const lv = st.settings.level;
    return D.TEMPLATES[st.settings.weekdays.length].map(line => {
      const taken = [];
      return line.split(' ').map(tok => {
        const comp = tok.endsWith('*'), p = tok.replace('*', '');
        const role = comp ? 'compound' : p === 'carry' ? 'carry' : (p === 'rot' || p === 'anti') ? 'core' : 'accessory';
        let ex = role === 'accessory' ? D.ACCESSORY_PICK[p][lv] : D.LADDERS[p][Math.min(lv, D.LADDERS[p].length - 1)][0];
        const slot = { p, role, ex };
        if (!available(st, ex) || taken.includes(ex)) { const a = alternatives(st, slot, [], taken)[0]; if (a) slot.ex = a.id; }
        taken.push(slot.ex);
        return slot;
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

  // ---------- benchmark for the next exercise
  function nextUp(st, slot) {
    const lad = D.LADDERS[slot.p], i = lad.findIndex(x => x[0] === slot.ex);
    if (slot.role !== 'accessory' && i >= 0) {
      for (let j = i + 1; j < lad.length; j++) if (available(st, lad[j][0])) return lad[j][0];
      return null;
    }
    const opts = options(slot.p, slot.role), k = opts.findIndex(o => o.id === slot.ex);
    const n = opts.slice(k + 1).find(o => available(st, o.id));
    return n ? n.id : null;
  }
  /* Default target for exercises outside the chart: about 50% more than you started with, and at least two jumps */
  function targetKg(st, id) {
    const ex = D.EX[id], l = load(ex), step = stepOf(st, ex), w = startWeight(st, id);
    return l.down ? Math.max(0, w - 2 * step) : tidy(Math.max(w + 2 * step, Math.ceil(w * 1.5 / step) * step));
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
  function benchmark(st, slot) {
    const id = slot.ex, ex = D.EX[id], l = load(ex), r = schemeFor(slot.role, id);
    const step = slot.role === 'accessory' ? null : (D.LADDERS[slot.p].find(x => x[0] === id) || [])[1];
    const next = nextUp(st, slot), h = history(st, id, true);
    if (!next) return { next: null, top: true, done: 0, frac: 1, text: 'Hardest step here. Keep adding weight or reps.' };
    const own = (st.settings.bench || {})[id];
    if (l.none) { // no weight to add, so go past the usual reps
      const reps = r.hi + (ex.time ? 15 : 3), e = earned(st, id, r, null, reps), best = h.length ? Math.min(...doneSets(h[0].it).map(s => s.r)) : 0;
      return { next, done: e.n, ready: e.n >= 2, frac: e.n >= 2 ? 1 : Math.min(1, best / reps) * 0.7 + e.n * 0.15, text: r.sets + ' × ' + effort(ex, reps) + ' with good form' };
    }
    const kg = own !== undefined ? own : step && step.kg !== undefined ? step.kg : targetKg(st, id), e = earned(st, id, r, kg);
    const text = r.sets + ' × ' + effort(ex, r.hi) + ' at ' + weightText(id, kg), test = step && step.test;
    if (e.n >= 2 && test) {
      const ok = ((st.checks || {})[id] || []).some(d => d >= e.date);
      return { next, kg, done: 2, ready: ok, frac: ok ? 1 : 0.85, text, test, testing: !ok };
    }
    const w = h.length ? working(id, h[0].it) : startWeight(st, id), s0 = startWeight(st, id);
    const f = s0 === kg ? (h.length ? 1 : 0) : Math.max(0, Math.min(1, (w - s0) / (kg - s0)));
    return { next, kg, done: e.n, ready: e.n >= 2, frac: e.n >= 2 ? 1 : f * 0.7 + e.n * 0.15, text, test };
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

  root.ENGINE = { iso, parse, addDays, daysBetween, weightText, effort, options, available, alternatives, orderDays, buildPlan, history, working, schemeFor, hitTop, streak, weekNumber, isEasyWeek, startWeight, suggest, nextUp, benchmark, advance, upcoming, weekStart, covered, bestSet, records, doneSets, stepOf, tidy };
})(typeof window !== 'undefined' ? window : globalThis);
