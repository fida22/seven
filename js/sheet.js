/* The level sheet: Day plan, Targets, All levels and Exercise list. Used by the app and by sheet.html. */
(function (root) {
  const D = root.DATA, E = root.ENGINE, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const role = (p, k) => p === 'carry' ? 'carry' : p === 'rot' || p === 'anti' ? 'core' : k;
  const title = (p, k) => p === 'carry' ? 'Carry' : D.ROLES[k].name + ' ' + D.PATTERNS[p].name.toLowerCase();
  const wrap = (label, cls, inner) => `<div class="sheet-scroll" tabindex="0" role="region" aria-label="${label}"><table class="sheet ${cls}">${inner}</table></div>`;
  const head = cols => `<thead><tr>${cols.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead>`;
  const tap = (o, p, k, id) => o.tap ? `<button data-a="info" data-ex="${id}" data-p="${p}" data-r="${role(p, k)}">${esc(D.EX[id].name)}</button>` : esc(D.EX[id].name);
  const up = b => esc(b.top ? 'Top level: keep adding weight or reps' : b.text.replace(/ reps?/, ''));

  /* Day plan: movements only, so it never goes out of date. days = column headings */
  function week(n, days) {
    const seen = {}, cols = D.TEMPLATES[n].map(l => l.split(' ').map(t => { const p = t.replace('*', ''), core = p === 'rot' || p === 'anti'; if (core) seen[p] = (seen[p] || 0) + 1; const k = t.endsWith('*') || (core && seen[p] % 2) || p === 'carry' ? 'compound' : 'accessory'; return [title(p, k), role(p, k)]; }));
    return wrap('Day plan', 'week', head(['Order'].concat(cols.map((c, i) => days ? `${days[i]} (Day ${i + 1})` : `Day ${i + 1}`))) + `<tbody>${Array.from({ length: Math.max(...cols.map(c => c.length)) }, (_, r) => `<tr><td>${r + 1}</td>${cols.map(c => c[r] ? `<td class="${c[r][1]}">${c[r][0]}</td>` : '<td></td>').join('')}</tr>`).join('')}</tbody>`);
  }
  /* All levels: movements down the side, levels across. o.mine marks what is in the plan */
  function levels(o) {
    o = o || {};
    return wrap('All levels', 'grid', head(['Movement', 'Level 1 (easiest)', 'Level 2', 'Level 3', 'Level 4', 'Level 5 (hardest)']) + `<tbody>${Object.keys(D.LEVELS_OF).map(p => Object.keys(D.LEVELS_OF[p]).map(k => `<tr class="${role(p, k)}"><th scope="row">${title(p, k)}</th>${D.LEVELS_OF[p][k].map(ids => `<td>${ids.length ? `<ul>${ids.map(i => `<li${o.mine && o.mine(p, i) ? ' class="now"' : ''}>${tap(o, p, k, i)}</li>`).join('')}</ul>` : '<span>None</span>'}</td>`).join('')}</tr>`).join('')).join('')}</tbody>`);
  }
  /* Targets: what is in the plan now, and when to move up */
  function targets(st, days, date) {
    return wrap('Targets', '', head(['Day', 'Movement', 'Exercise', 'Level', 'Now', 'Move up at']) + `<tbody>${st.plan.map((d, i) => d.map(s => { const k = E.kindOf(s.p, s.ex, s.role) || 'compound'; return `<tr class="${role(s.p, k)}"><td>${days[i]}</td><td class="fill">${title(s.p, k)}</td><td>${tap({ tap: true }, s.p, k, s.ex)}</td><td>${E.levelOf(s.p, s.ex, s.role) + 1}</td><td>${esc(E.weightText(s.ex, E.suggest(st, s.ex, s.role, date).w))}</td><td>${up(E.benchmark(st, s))}</td></tr>`; }).join('')).join('')}</tbody>`);
  }
  /* Exercise list: one row each, with a tick box in the app. only = one movement */
  function list(st, o) {
    o = o || {}; const done = st.done || [];
    return wrap('Exercise list', '', head(['Movement', 'Type', 'Level', 'Exercise'].concat(o.tap ? ['Done'] : [], ['Start at', 'Move up at', 'From', 'Equipment'])) + `<tbody>${Object.keys(D.LEVELS_OF).filter(p => !o.only || o.only === p).map(p => Object.keys(D.LEVELS_OF[p]).map(k => D.LEVELS_OF[p][k].map((ids, l) => ids.map(i => { const L = D.LISTS[p][k], db = L.db.includes(i), gym = L.gym.includes(i); return `<tr class="${role(p, k)}"><td>${D.PATTERNS[p].name}</td><td class="fill">${p === 'carry' ? 'Carry' : D.ROLES[k].name}</td><td>${l + 1}</td><td>${tap(o, p, k, i)}</td>${o.tap ? `<td><input type="checkbox" data-c="done" value="${i}" aria-label="${esc(D.EX[i].name)} done" ${done.includes(i) ? 'checked' : ''}></td>` : ''}<td>${esc(E.weightText(i, E.startWeight(st, i)))}</td><td>${up(E.benchmark(st, { p, role: role(p, k), ex: i }))}</td><td>${db && gym ? 'Both' : db ? 'Dumbbell only' : gym ? 'Full gym' : 'Chart'}</td><td>${D.EX[i].eq.map(q => D.EQUIP[q]).join(', ') || 'None'}</td></tr>`; }).join('')).join('')).join('')).join('')}</tbody>`);
  }
  root.SHEET = { week, levels, targets, list, title };
})(typeof window !== 'undefined' ? window : globalThis);
