/* The level sheet: Day plan and Levels. Used by the app and by sheet.html. */
(function (root) {
  const D = root.DATA, E = root.ENGINE, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const role = (p, k) => p === 'carry' ? 'carry' : p === 'rot' || p === 'anti' ? 'core' : k;
  const title = (p, k) => p === 'carry' ? 'Carry' : D.ROLES[k].name + ' ' + D.PATTERNS[p].name.toLowerCase();
  const wrap = (label, cls, inner) => `<div class="sheet-scroll" tabindex="0" role="region" aria-label="${label}"><table class="sheet ${cls}">${inner}</table></div>`;
  const head = cols => `<thead><tr>${cols.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead>`;
  const tap = (o, p, k, id) => o.tap ? `<button data-a="info" data-ex="${id}" data-p="${p}" data-r="${role(p, k)}">${esc(D.EX[id].name)}</button>` : esc(D.EX[id].name);
  /* Progressive overload in five lines. Keep in step with ROLES in data.js and suggest() in engine.js */
  const HOW = [['Start', 'Pick a weight you could lift 2 more times.'],
    ['Add reps', 'Same weight, one more rep each session. Compounds 8 to 10, accessories 10 to 12.'],
    ['Add weight', 'Top reps in every set? Go up one step and back to the low reps. Accessories: do it twice first.'],
    ['Level up', 'Hit the target two sessions in a row.'],
    ['Struggling?', 'Missed reps twice in a row? Take off 10%.']];
  const overload = () => `<section class="how"><h2>Progressive overload</h2><dl>${HOW.map(x => `<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join('')}</dl></section>`;
  /* Day plan: movements only, so it never goes out of date. days = column headings */
  function week(n, days) {
    const seen = {}, cols = D.TEMPLATES[n].map(l => l.split(' ').map(t => { const p = t.replace('*', ''), core = p === 'rot' || p === 'anti'; if (core) seen[p] = (seen[p] || 0) + 1; const k = t.endsWith('*') || (core && seen[p] % 2) || p === 'carry' ? 'compound' : 'accessory'; return [title(p, k), role(p, k)]; }));
    return wrap('Day plan', 'week', head(['Order'].concat(cols.map((c, i) => days ? `${days[i]} (Day ${i + 1})` : `Day ${i + 1}`))) + `<tbody>${Array.from({ length: Math.max(...cols.map(c => c.length)) }, (_, r) => `<tr><td>${r + 1}</td>${cols.map(c => c[r] ? `<td class="${c[r][1]}">${c[r][0]}</td>` : '<td></td>').join('')}</tr>`).join('')}</tbody>`);
  }
  /* Levels: one row block per movement, Level 1 to 5 across, each with what earns the next level beside it.
     o.only = one movement, o.tap = tappable names, o.mine(p, id) = in the plan */
  function levels(st, o) {
    o = o || {};
    const block = (p, k) => { const L = D.LEVELS_OF[p][k], n = Math.max(...L.map(ids => ids.length));
      return `<tbody class="${role(p, k)}">${Array.from({ length: n }, (_, r) => `<tr>${r ? '' : `<th scope="rowgroup" rowspan="${n}">${title(p, k)}</th>`}${L.map((ids, l) => {
        const id = ids[r], now = id && o.mine && o.mine(p, id), name = id ? tap(o, p, k, id) : r || ids.length ? '' : '<span>None</span>';
        const b = id && l < L.length - 1 ? E.benchmark(st, { p, role: role(p, k), ex: id }).text.replace(/ reps?/, '').replace(/ kg/, '\u00a0kg') : '';
        return `<td class="ex${now ? ' now' : ''}">${name}</td>${l < L.length - 1 ? `<td class="to">${esc(b)}</td>` : ''}`; }).join('')}</tr>`).join('')}</tbody>`; };
    return wrap('Levels', 'lvl', head(['Movement', 'Level 1', 'Move to Level 2 when', 'Level 2', 'Move to Level 3 when', 'Level 3', 'Move to Level 4 when', 'Level 4', 'Move to Level 5 when', 'Level 5']) + Object.keys(D.LEVELS_OF).filter(p => !o.only || p === o.only).map(p => Object.keys(D.LEVELS_OF[p]).map(k => block(p, k)).join('')).join(''));
  }
  root.SHEET = { week, levels, title, overload };
})(typeof window !== 'undefined' ? window : globalThis);
