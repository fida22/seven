/* Animated figures. Every movement is a function of time, drawn on a 200 x 160 canvas.
   side() draws the body from the side (facing right), front() from the front, both with real joints:
   you give the hips, the lean, and where hands and feet are, and the knees and elbows are worked out. */
(function (root) {
  const { sin, cos, atan2, acos, sqrt, PI, min, max, abs, hypot } = Math;
  const GY = 146, AN = 142, TH = 29, SH = 29, TO = 36, UA = 20, FA = 19;
  const rad = d => d * PI / 180, lerp = (a, b, u) => a + (b - a) * u, mix = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
  const ease = u => u * u * (3 - 2 * u);

  /* timeline: [[seconds, value], ...] eased between points, looping */
  function track(pts) { const dur = pts[pts.length - 1][0]; return { dur, at(t) { t = t % dur; for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, x] = pts[i - 1], [b, y] = pts[i]; return b === a ? y : lerp(x, y, ease((t - a) / (b - a))); } return pts[0][1]; } }; }
  const DOWN = { // 0 = start, 1 = bottom
    normal: track([[0, 0], [.35, 0], [1.75, 1], [2, 1], [2.9, 0], [3.2, 0]]),
    tempo: track([[0, 0], [.3, 0], [3.3, 1], [4.3, 1], [5.3, 0], [5.7, 0]]),
    pause: track([[0, 0], [.3, 0], [1.6, 1], [3.6, 1], [4.5, 0], [4.9, 0]]),
    half: track([[0, 0], [.3, 0], [1.5, 1], [1.7, 1], [2.4, .5], [2.6, .5], [3.3, 1], [3.5, 1], [4.5, 0], [4.9, 0]]),
    ecc: track([[0, 0], [.4, 0], [4.4, 1], [4.8, 1], [5.1, 0], [5.3, 0]])
  };
  const UP = track([[0, 0], [.35, 0], [1.25, 1], [1.6, 1], [2.9, 0], [3.1, 0]]); // 0 = start, 1 = lifted
  const SWAY = track([[0, -1], [.25, -1], [1.6, 1], [1.85, 1], [3.2, -1]]);
  const CHOP = track([[0, 0], [.3, 0], [1.3, 1], [1.6, 1], [2.9, 0], [3.1, 0]]);

  // ---------- drawing basics
  let c, C;
  const line = (a, b, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
  const dot = (p, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill(); };
  const ring = (p, r, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.stroke(); };
  const box = (x, y, w, h, col, r) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r === undefined ? 2 : r); c.fill(); };
  const rope = (a, b, col) => line(a, b, 1.4, col || C.gear);
  const plate = (p, r) => { dot(p, r || 13, C.plate); ring(p, (r || 13) - 3.5, 1, C.plate2); dot(p, 3, C.gear); };
  const db = (p, ang) => { const a = ang || 0, d = [cos(a) * 6.5, sin(a) * 6.5]; line([p[0] - d[0], p[1] - d[1]], [p[0] + d[0], p[1] + d[1]], 3, C.gear); for (const s of [-1, 1]) { const q = [p[0] + s * d[0], p[1] + s * d[1]], n = [-sin(a) * 3.6, cos(a) * 3.6]; line([q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], 5, C.plate); } };
  const dbEnd = p => { dot(p, 5.6, C.plate); dot(p, 2, C.plate2); };
  const kb = (p, up) => { const s = up ? -1 : 1; ring([p[0], p[1] + 2 * s], 4, 2.4, C.gear); dot([p[0], p[1] + 10 * s], 7, C.plate); };
  const tower = (x, y) => { box(x - 4, 14, 8, GY - 14, C.pad, 2); dot([x, y], 4, C.gear); };
  const floor = shift => { line([4, GY], [196, GY], 2, C.floor); if (shift !== undefined) for (let x = -((shift % 28) + 28) % 28; x < 200; x += 28) if (x > 6 && x + 8 < 194) line([x, GY + 6], [x + 8, GY + 6], 2, C.floor); };

  /* two-bone joint: returns [joint, end]; dir picks which way it bends */
  function ik(a, b, l1, l2, dir) {
    let dx = b[0] - a[0], dy = b[1] - a[1], d = hypot(dx, dy) || .01; const lim = l1 + l2 - .2;
    if (d > lim) { b = [a[0] + dx / d * lim, a[1] + dy / d * lim]; d = lim; }
    const k = max(-1, min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), t = atan2(b[1] - a[1], b[0] - a[0]) - dir * acos(k);
    return [[a[0] + cos(t) * l1, a[1] + sin(t) * l1], b];
  }
  const shoulder = (h, ta) => [h[0] + TO * sin(rad(ta)), h[1] - TO * cos(rad(ta))];
  /* point relative to the shoulder, turning with the torso: x = in front of the chest, y = down toward the hips */
  const chest = (h, ta, x, y) => { const s = shoulder(h, ta), r = rad(ta); return [s[0] + x * cos(r) - y * sin(r), s[1] + x * sin(r) + y * cos(r)]; };

  /* p: h hips, ta lean in degrees, hd extra head lean, f1/f2 near/far ankle, k1/k2 knee direction,
        a1/a2 near/far hand, e1/e2 elbow direction, t1/t2 foot angle, w worked parts */
  function side(p, L) {
    L = L || {}; const w = p.w || '', S = shoulder(p.h, p.ta), hr = rad(p.ta + (p.hd || 0));
    const hd = [S[0] + 14.5 * sin(hr), S[1] - 14.5 * cos(hr)], F = [S[0] - 1.5, S[1]], H2 = [p.h[0] - 1, p.h[1]];
    const col = (k, far) => w.includes(k) ? (far ? C.work2 : C.work) : (far ? C.far : C.body);
    const foot = (a, t, cl) => { const r = rad(t || 0); line([a[0] - 2 * cos(r), a[1] - 2 * sin(r)], [a[0] + 9 * cos(r), a[1] + 9 * sin(r)], 6, cl); };
    if (L.back) L.back(S);
    if (p.a2) { const [j, e] = ik(F, p.a2, UA, FA, p.e2 === undefined ? (p.e1 || -1) : p.e2); line(F, j, 7.5, col('a', 1)); line(j, e, 6.5, col('f', 1)); }
    if (p.f2) { const [k, e] = ik(H2, p.f2, TH, SH, p.k2 || 1); foot(e, p.t2, col('s', 1)); line(k, e, 9, col('s', 1)); line(H2, k, 11.5, col('t', 1)); }
    if (L.mid0) L.mid0(S);
    line(S, p.h, 15, col('b')); dot(p.h, 8, col('g'));
    line([S[0], S[1]], [S[0] + 7 * sin(hr), S[1] - 7 * cos(hr)], 6, C.body); dot(hd, 8.6, C.body);
    if (L.mid) L.mid(S, hd);
    if (p.f1) { const [k, e] = ik(p.h, p.f1, TH, SH, p.k1 || 1); foot(e, p.t1, col('s')); line(k, e, 9.5, col('s')); line(p.h, k, 12.5, col('t')); if (w.includes('g')) dot(p.h, 7, C.work); }
    if (L.arm) L.arm(S);
    if (p.a1) { const [j, e] = ik(S, p.a1, UA, FA, p.e1 || -1); line(S, j, 8.5, w.includes('d') ? C.work : col('a')); line(j, e, 7, col('f')); if (w.includes('d')) dot(S, 5.5, C.work); dot(e, 3.8, C.body); }
    if (L.front) L.front(S);
    return S;
  }

  /* p: x centre, hy hips, sy shoulders, tilt sideways lean, tw turn (-1..1), l/r feet, kl/kr knees, al/ar hands, el/er elbows */
  function front(p, L) {
    L = L || {}; const w = p.w || '', tw = p.tw || 0, tl = rad(p.tilt || 0), sw = 14.5 * (1 - .35 * abs(tw)), hw = 7;
    const H = [p.x, p.hy], T = p.sy === undefined ? TO : p.hy - p.sy, M = [H[0] + T * sin(tl), H[1] - T * cos(tl)];
    const SL = [M[0] - sw * cos(tl) + tw * 3, M[1] - sw * sin(tl)], SR = [M[0] + sw * cos(tl) + tw * 3, M[1] + sw * sin(tl)], hd = [M[0] + 15 * sin(tl) + tw * 3, M[1] - 15 * cos(tl)];
    const leg = (f, k, s) => { if (!f) return; const h = [H[0] + s * hw, H[1]]; k = k || [(h[0] + f[0]) / 2 + s * 2, (h[1] + f[1]) / 2]; line(h, k, 12, w.includes('t') ? C.work : C.body); line(k, f, 9.5, C.body); line([f[0], f[1]], [f[0] + s * 4, f[1] + 1.5], 7, C.body); };
    const arm = (S, a, j, s) => { if (!a) return; if (!j) { const d = hypot(a[0] - S[0], a[1] - S[1]); j = d < 24 ? [(S[0] + a[0]) / 2 + s * 7, (S[1] + a[1]) / 2 + 5] : ik(S, a, UA, FA, s * (a[1] < S[1] ? -1 : 1) * (a[1] < S[1] ? -1 : 1))[0]; } line(S, j, 8.5, w.includes('a') ? C.work : C.body); line(j, a, 7, C.body); dot(a, 3.8, C.body); };
    if (L.back) L.back(SL, SR);
    leg(p.l, p.kl, -1); leg(p.r, p.kr, 1);
    c.fillStyle = w.includes('b') ? C.work : C.body; c.strokeStyle = c.fillStyle; c.lineWidth = 7; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(SL[0] + 2, SL[1] + 1); c.lineTo(SR[0] - 2, SR[1] + 1); c.lineTo(H[0] + hw, H[1]); c.lineTo(H[0] - hw, H[1]); c.closePath(); c.fill(); c.stroke();
    line(M, hd, 6, C.body); dot(hd, 8.8, C.body); if (abs(tw) > .15) dot([hd[0] + tw * 6, hd[1] + 1], 1.5, C.bg);
    if (L.mid) L.mid(SL, SR);
    arm(SL, p.al, p.el, -1); arm(SR, p.ar, p.er, 1);
    if (L.front) L.front(SL, SR);
  }
  const caption = s => { if (c.canvas._tiny) return; c.fillStyle = C.text; c.font = '600 8px Figtree, sans-serif'; c.textAlign = 'left'; c.fillText(s, 2, 2); };

  // ---------- movements. each returns {dur, draw(t)}
  const A = {};
  const by = (tl, fn) => ({ dur: tl.dur, draw: t => fn(tl.at(t), t) });

  A.squat = o => by(DOWN[o.tl || 'normal'], u => {
    const up = o.ffe ? 7 : 0, lean = { back: 38, safety: 34, front: 24, zercher: 26, goblet: 24, rack: 24, belt: 24 }[o.load] || 26, deep = o.box ? .84 : 1;
    const fx = o.stagger ? 98 : 95, h = [lerp(93, o.box ? 71 : 76, u), lerp(85, 85 + 31 * deep, u) - up * .6], ta = lerp(4, lean, u), ch = (x, y) => chest(h, ta, x, y);
    const bar = { back: ch(-7, 1), safety: ch(-7, 1), front: ch(9, 0), zercher: ch(12, 20) }[o.load];
    let a1, e1 = -1;
    if (o.load === 'back') a1 = ch(1, 6); if (o.load === 'safety') a1 = ch(15, 8); if (o.load === 'front') a1 = ch(6, -7);
    if (o.load === 'zercher') a1 = ch(17, 10); if (o.load === 'goblet') a1 = ch(13, 12); if (o.load === 'rack') a1 = ch(7, -5); if (o.load === 'belt') a1 = [h[0] + 30, h[1] - 22];
    floor(); if (o.box) box(48, 119, 26, GY - 119, C.pad); if (o.smith) line([bar[0], 8], [bar[0], GY], 3, C.pad); if (o.pins) { line([44, 95], [150, 95], 3.5, C.gear); line([47, 20], [47, GY], 4, C.pad); }
    if (o.heel) { c.fillStyle = C.gear; c.beginPath(); c.moveTo(86, GY); c.lineTo(86, GY - 7); c.lineTo(106, GY); c.fill(); } if (o.ffe) box(90, GY - 7, 26, 7, C.gear); if (o.load === 'belt') box(82, GY - 5, 34, 5, C.pad);
    side({ h, ta, hd: -ta * .55, f1: [fx, AN - up - (o.heel ? 4 : 0)], f2: o.stagger ? [fx - 17, AN - 5] : [fx - 1, AN - (o.heel ? 4 : 0)], t1: o.heel ? 12 : 0, t2: o.stagger ? 38 : o.heel ? 12 : 0, a1, a2: a1, e1, w: 'tg' },
      { back: () => { if (o.load === 'belt') { line([128, 78], [128, GY], 3, C.pad); line([116, 78], [132, 78], 3, C.gear); } }, mid: () => { if (o.load === 'belt') { rope(h, [h[0] + 14, 132]); box(h[0] + 5, 126, 18, 9, C.plate); } }, front: () => { if (bar) plate(bar, 12); if (o.load === 'goblet') db([a1[0] + 2, a1[1] - 1], PI / 2 + rad(ta)); if (o.load === 'rack') dbEnd([a1[0], a1[1] - 1]); } });
  });

  A.sumo = o => by(DOWN.normal, v => {
    const u = o.hinge ? 1 - v : v, hy = lerp(88, o.hinge ? 109 : 113, u), sy = lerp(52, o.hinge ? 82 : 80, u), hnd = o.hinge ? lerp(90, o.load === 'bar' ? 131 : 128, u) : min(134, sy + 42);
    const l = [68, AN], r = [132, AN], k = lerp(4, 13, u);
    floor(); front({ x: 100, hy, sy, l, r, kl: [80 - k, lerp(114, 115, u)], kr: [120 + k, lerp(114, 115, u)], al: [94, hnd], ar: [106, hnd], el: [90, (sy + hnd) / 2], er: [110, (sy + hnd) / 2], w: 't' },
      { front: () => { if (o.load === 'bar') { line([24, hnd + 2], [176, hnd + 2], 3, C.gear); for (const x of [34, 166]) box(x - 3.5, hnd - 11, 7, 26, C.plate, 3); } else db([100, hnd + 6], PI / 2); } });
  });

  A.legpress = () => by(DOWN.normal, u => {
    const h = [66, 116], d = lerp(55, 36, u), f = [h[0] + d * cos(rad(42)), h[1] - d * sin(rad(42))];
    floor(); line([30, 128], [76, 128], 6, C.pad); line([30, 78], [58, 124], 7, C.pad); line([92, GY - 4], [176, 60], 4, C.pad);
    side({ h, ta: -38, hd: 14, f1: f, f2: [f[0], f[1] + 1], t1: -48, t2: -48, a1: [72, 112], a2: [72, 112], w: 'tg' }, { back: () => { const n = [f[0] + 4, f[1] - 4]; line([n[0] - 14, n[1] - 14], [n[0] + 13, n[1] + 13], 6, C.gear); line(n, [n[0] + 15, n[1] - 14], 4, C.gear); plate([n[0] + 17, n[1] - 15], 13); } });
  });
  A.hack = o => by(DOWN.normal, u => {
    const s = lerp(0, 25, u), h = [94 + s * .42, 84 + s * .9]; floor(); line([64, 18], [118, 134], 8, C.pad); line([112, GY - 2], [150, GY - 10], 7, C.gear);
    side({ h, ta: -25, hd: 12, f1: [124, 137], t1: -10, f2: o.single ? [lerp(140, 146, u), lerp(112, 118, u)] : [123, 137], t2: -10, a1: chest(h, -25, 10, 2), a2: chest(h, -25, 10, 2), e1: 1, w: 'tg' }, { back: S => { plate([S[0] - 10, S[1] - 6], 11); } });
  });

  A.hinge = o => by(o.floor ? track([[0, 1], [.4, 1], [1.4, 0], [1.8, 0], [3.2, 1], [3.4, 1]]) : DOWN.normal, u => {
    let e = o.floor && !o.stiff ? (o.load === 'trap' ? [77, 109, 44] : o.load === 'kb' ? [73, 106, 54] : [74, 104, 58]) : o.stiff ? [77, 90, 80] : o.load === 'back' ? [74, 90, 70] : o.single ? [80, 87, 78] : [74, 92, 68];
    const h = [lerp(93, e[0], u), lerp(85, e[1], u)], ta = lerp(3, e[2], u), S = shoulder(h, ta), fx = 95;
    let a = [lerp(S[0] + 4, o.floor ? 101 : max(101, S[0] - 4), u), S[1] + 38.6]; if (o.load === 'trap') a = [lerp(94, 97, u), S[1] + 38.6];
    if (o.load === 'back') a = chest(h, ta, 1, 6); if (o.load === 'cable') a = [lerp(108, 116, u), lerp(82, 108, u)];
    const f2 = o.single ? [lerp(92, 25, u), lerp(AN, 88, u)] : o.stagger ? [fx - 17, AN - 5] : [fx - 1, AN];
    floor(); if (o.load === 'cable') tower(178, 134);
    side({ h, ta, hd: -ta * .3, f1: [fx, AN], f2, k2: o.single ? 1 : 1, t2: o.single ? lerp(0, 95, u) : o.stagger ? 38 : 0, a1: a, a2: o.single && o.load === 'cable' ? [S[0] + 2, S[1] + 34] : a, e1: -1, w: 'tg' },
      { mid0: () => { if (o.load === 'cable') rope(a, [178, 134]); }, front: () => { if (o.load === 'bar') plate([a[0], a[1] + 1], 13); if (o.load === 'trap') { line([a[0] - 20, a[1] + 3], [a[0] + 20, a[1] + 3], 3, C.gear); plate([a[0], a[1] + 1], 12); } if (o.load === 'back') plate(chest(h, ta, -7, 1), 12); if (o.load === 'db') dbEnd([a[0], a[1] + 1]); if (o.load === 'kb') kb([a[0], a[1] - 1]); if (o.load === 'cable') dot(a, 3, C.gear); } });
  });
  A.swing = () => { const tl = track([[0, 1], [.15, 1], [.75, 0], [.95, 0], [1.6, 1]]); return { dur: 1.6, draw: t => { const u = tl.at(t), h = [lerp(94, 74, u), lerp(85, 96, u)], ta = lerp(0, 58, u), S = shoulder(h, ta), an = lerp(-4, 118, u), a = [S[0] + 38 * cos(rad(an)), S[1] + 38 * sin(rad(an))]; floor(); side({ h, ta, hd: -ta * .4, f1: [95, AN], f2: [94, AN], a1: a, a2: a, w: 'tg' }, { front: () => { const r = rad(an); dot([a[0] + 9 * cos(r), a[1] + 9 * sin(r)], 7.5, C.plate); line(a, [a[0] + 4 * cos(r), a[1] + 4 * sin(r)], 4, C.gear); } }); } }; };
  A.pullthrough = () => by(DOWN.normal, u => { const h = [lerp(104, 86, u), lerp(85, 93, u)], ta = lerp(0, 64, u), a = [lerp(109, 86, u), lerp(92, 112, u)]; floor(); tower(20, 134); side({ h, ta, hd: -ta * .3, f1: [106, AN], f2: [105, AN], a1: a, a2: a, w: 'tg' }, { back: () => rope(a, [20, 134]), front: () => dot(a, 3, C.gear) }); });
  A.airplane = () => by(SWAY, v => { const h = [80, 87], ta = 76, S = shoulder(h, ta), o = (v + 1) / 2; floor(); side({ h, ta, hd: -18, f1: [95, AN], f2: [24, lerp(90, 82, o)], t2: 95, a1: [S[0] + lerp(6, -4, o), S[1] + lerp(36, 20, o)], a2: [S[0] + lerp(-2, 4, o), S[1] + lerp(30, -36, o)], w: 'g' }, { front: () => { c.strokeStyle = C.work; c.lineWidth = 2; c.beginPath(); c.arc(h[0], h[1], 15, rad(200), rad(200 + 60 + 70 * o)); c.stroke(); } }); });
  A.backext = () => by(DOWN.normal, u => { const h = [100, 92], ta = lerp(46, 122, u); floor(); line([88, 104], [72, GY], 5, C.pad); line([84, 104], [112, 98], 9, C.gear); line([46, 134], [62, GY], 5, C.pad); const a = chest(h, ta, 9, 8); side({ h, ta, hd: -6, f1: [60, 133], f2: [59, 133], t1: 50, t2: 50, a1: a, a2: a, w: 'tg' }, {}); });
  A.nordic = () => by(track([[0, 0], [.4, 0], [3.4, 1], [3.7, 1], [4.6, 0], [5, 0]]), u => { const th = rad(lerp(0, 62, u)), k = [92, 141], h = [k[0] + TH * sin(th), k[1] - TH * cos(th)], ta = lerp(0, 62, u), a = chest(h, ta, 14, 10); floor(); box(72, GY - 3, 30, 3, C.pad); box(50, 122, 12, 16, C.pad); side({ h, ta, hd: -8, f1: [63, 140], f2: [63, 140], t1: 80, t2: 80, a1: a, a2: a, w: 'tg' }, {}); });
  A.ballcurl = () => by(UP, u => { const S = [38, 137], th = rad(lerp(24, 38, u)), h = [S[0] + TO * cos(th), S[1] - TO * sin(th)], bx = lerp(140, 112, u), f = [lerp(bx - 9, bx - 2, u), 117]; floor(); dot([bx, GY - 15], 15, C.plate2); side({ h, ta: atan2(-cos(th), sin(th) * -1) / PI * 180, hd: -88 - atan2(-cos(th), sin(th) * -1) / PI * 180, f1: f, f2: f, t1: -85, t2: -85, a1: [76, 142], a2: [76, 142], w: 'tg' }); });
  A.thrust = o => by(UP, u => {
    const fl = o.floor, S = fl ? [48, 136] : [48, 106], th = rad(fl ? lerp(3, -28, u) : lerp(36, 2, u)), h = [S[0] + TO * cos(th), S[1] + TO * sin(th)], ta = atan2(-cos(th), sin(th)) / PI * 180, f = [fl ? 106 : 111, AN];
    floor(); if (!fl) box(24, 111, 36, GY - 111, C.pad, 3); const hip = [h[0] + 3, h[1] - 12], arm = o.load ? [hip[0] - 2, hip[1] + 1] : fl ? [86, 142] : [66, 104];
    side({ h, ta, hd: fl ? -88 - ta : lerp(28, 20, u), f1: f, f2: o.single ? [lerp(128, 134, u), lerp(116, 100, u)] : [f[0] - 1, AN], t2: o.single ? -60 : 0, a1: arm, a2: arm, w: 'tg' }, { front: () => { if (o.load === 'bar') plate(hip, 13); if (o.load === 'db') db(hip, 0); } });
  });

  // ----- lunges and steps
  A.lunge = o => {
    const bar = o.load === 'back', hold = (h, ta) => bar ? chest(h, ta, 1, 6) : o.load === 'db' ? [shoulder(h, ta)[0] + 1, shoulder(h, ta)[1] + 38.6] : [h[0] + 9, h[1] - 6];
    const gear = (h, ta, a) => ({ front: () => { if (bar) plate(chest(h, ta, -7, 1), 12); if (o.load === 'db') dbEnd([a[0], a[1] + 1]); }, back: () => { if (o.load === 'db') dbEnd([a[0] - 3, a[1] + 1]); if (o.smith) line([chest(h, ta, -7, 1)[0], 8], [chest(h, ta, -7, 1)[0], GY], 3, C.pad); } });
    if (o.kind === 'walk') { const D = 3; return { dur: D * 2, draw: t => { const n = floorN(t / D), q = (t % D) / D, a = ease(min(1, q / .3)), dn = q < .3 ? ease(q / .3) : q < .42 ? 1 : 1 - ease(min(1, (q - .42) / .35)), b = ease(max(0, min(1, (q - .45) / .4))); const adv = 44; const fr = [78 + adv * a, AN - 10 * sin(PI * a)], bk = [78 + adv * b, AN - 6 * (a) * (1 - b) - 12 * sin(PI * b)], hx = 78 + adv * (a * .5 + b * .5), h = [hx - 1, 85 + 27 * dn], sh = -adv * (a + b) / 2 + 22, m = p => [p[0] + sh, p[1]]; const H = m(h), ta = 4, hd = hold(H, ta); floor(-sh + 22 + n * adv); const x = n % 2; side({ h: H, ta, f1: x ? m(bk) : m(fr), f2: x ? m(fr) : m(bk), t1: x ? 38 * a * (1 - b) : 0, t2: x ? 0 : 38 * a * (1 - b), a1: hd, a2: hd, w: 'tg' }, gear(H, ta, hd)); } }; }
    const tl = o.kind === 'reverse' || o.kind === 'slider' ? track([[0, 0], [.4, 0], [1.8, 1], [2.05, 1], [3.2, 0], [3.5, 0]]) : DOWN[o.tl || 'normal'];
    return by(tl, u => {
      const up = o.ffe ? 8 : 0; let h, f1 = [108, AN - up], f2, t2 = 40, ta = 5, k2 = 1;
      if (o.kind === 'split') { h = [87, lerp(89, o.ffe ? 119 : 115, u)]; f2 = [66, 137]; }
      if (o.kind === 'reverse' || o.kind === 'slider') { const s = o.kind === 'slider' ? 0 : 12 * sin(PI * min(1, u * 1.1)); h = [lerp(106, 88, u), lerp(85 - up, o.ffe ? 118 : 115, u)]; f2 = [lerp(107, 64, u), lerp(AN - up, 137, u) - s]; t2 = lerp(0, 40, u); ta = lerp(3, 8, u); }
      if (o.kind === 'bulgarian') { h = [lerp(92, 84, u), lerp(88, 114, u)]; f1 = [106, AN]; f2 = [48, 111]; t2 = 80; ta = lerp(6, 14, u); }
      if (o.kind === 'atg') { h = [lerp(86, 97, u), lerp(89, 122, u)]; f2 = [58, 137]; ta = 0; }
      floor(); if (o.ffe) box(97, GY - 8, 26, 8, C.gear); if (o.kind === 'bulgarian') { box(26, 115, 32, 7, C.pad, 3); line([34, 120], [34, GY], 4, C.pad); line([52, 120], [52, GY], 4, C.pad); } if (o.kind === 'slider') box(f2[0] - 7, GY - 3, 20, 3, C.gear);
      const a = hold(h, ta); side({ h, ta, f1, f2, t2, k2, a1: a, a2: a, w: 'tg' }, gear(h, ta, a));
    });
  };
  const floorN = Math.floor;
  A.step = o => {
    const top = 122, bar = o.load === 'back';
    if (o.kind === 'down') return by(DOWN.normal, u => { const h = [lerp(94, 88, u), lerp(top - 59.5, 83, u)], ta = lerp(3, 26, u), a = [lerp(h[0] + 6, h[0] + 34, u), lerp(h[1] - 4, h[1] - 28, u)]; floor(); box(66, top, 40, GY - top, C.pad); side({ h, ta, f1: [93, top - 4], f2: [lerp(108, 122, u), lerp(118, 138, u)], t2: lerp(0, -28, u), a1: a, a2: a, w: 'tg' }); });
    if (o.kind === 'over') return { dur: 3.6, draw: t => { const q = t / 3.6, sg = (a, b) => ease(max(0, min(1, (q - a) / (b - a)))), p1 = sg(.04, .22), p2 = sg(.3, .5), p3 = sg(.5, .68), p4 = sg(.74, .92); const step = (x0, x1, x2, a, b, y1) => b > 0 ? [lerp(x1, x2, b), lerp(y1, AN, b) - 10 * sin(PI * b)] : [lerp(x0, x1, a), lerp(AN, y1, a) - 10 * sin(PI * a)]; const f1 = step(56, 94, 142, p1, p4, top - 4), f2 = step(54, 106, 140, p2, p3, top - 4), hx = lerp(56, 98, ease(min(1, max(0, (q - .12) / .3)))) + lerp(0, 43, ease(min(1, max(0, (q - .52) / .32)))), up = sg(.16, .42) * (1 - sg(.56, .78)), h = [hx, 85 - 22 * up]; floor(); box(82, top, 36, GY - top, C.pad); const S = shoulder(h, 6), a = [S[0] + 1, S[1] + 36]; side({ h, ta: 6, f1, f2, a1: a, a2: a, w: 'tg' }, { back: () => dbEnd([a[0] - 3, a[1]]), front: () => dbEnd(a) }); } };
    return by(track([[0, 0], [.4, 0], [1.6, 1], [2, 1], [3.2, 0], [3.5, 0]]), u => { const h = [lerp(84, 112, u), lerp(88, top - 59.5, u)], ta = lerp(16, 3, u); const a = bar ? chest(h, ta, 1, 6) : [shoulder(h, ta)[0] + 1, shoulder(h, ta)[1] + 38]; floor(); box(94, top, 44, GY - top, C.pad); side({ h, ta, f1: [111, top - 4], f2: [lerp(78, 110, u), lerp(AN - 3, top - 4, u) - 9 * sin(PI * u)], t2: lerp(25, 0, u), a1: a, a2: a, w: 'tg' }, { back: () => { if (!bar) dbEnd([a[0] - 3, a[1]]); }, front: () => bar ? plate(chest(h, ta, -7, 1), 12) : dbEnd(a) }); });
  };
  A.skater = () => by(DOWN.normal, u => { const h = [lerp(100, 82, u), lerp(85, 113, u)], ta = lerp(4, 42, u), S = shoulder(h, ta), a = [S[0] + lerp(3, 32, u), S[1] + lerp(37, 12, u)]; floor(); side({ h, ta, hd: -12 * u, f1: [102, AN], f2: [lerp(80, 52, u), lerp(118, 126, u)], t2: 85, k2: 1, a1: a, a2: a, w: 'tg' }, { front: () => dbEnd(a) }); });
  A.pistol = () => by(DOWN.normal, u => { const h = [lerp(92, 76, u), lerp(85, 119, u)], ta = lerp(3, 26, u), a = [lerp(118, 116, u), lerp(74, 82, u)]; floor(); line([170, 6], [184, 6], 5, C.pad); side({ h, ta, f1: [94, AN], f2: [lerp(108, 130, u), lerp(130, 126, u)], t2: -30, a1: a, a2: a, w: 'tg' }, { mid0: () => rope(a, [176, 8]) }); });
  A.lateral = o => by(track([[0, 0], [.35, 0], [1.6, 1], [1.9, 1], [2.9, 0], [3.1, 0], [4.35, -1], [4.65, -1], [5.65, 0], [5.8, 0]]), v => {
    const u = abs(v), s = v < 0 ? -1 : 1, d = o.deep ? 1 : .8, m = x => 100 + s * (x - 100), hy = lerp(88, 88 + 34 * d, u), hx = lerp(100, 126, u);
    const bend = [m(lerp(118, 148, u)), lerp(115, 120, u)], fb = [m(138), AN], fs = [m(56), AN], hh = m(hx), sy = hy - lerp(36, 33, u); const kb1 = bend, ks = [(hh + fs[0]) / 2, (hy + AN) / 2 - 1];
    const gob = o.load === 'goblet', a = gob ? [[hh - 4, sy + 16], [hh + 4, sy + 16]] : [[hh - 12, min(136, sy + 40)], [hh + 12, min(136, sy + 40)]];
    floor(); front({ x: hh, hy, sy, l: s > 0 ? fs : fb, r: s > 0 ? fb : fs, kl: s > 0 ? ks : kb1, kr: s > 0 ? kb1 : ks, al: a[0], ar: a[1], w: 't' }, { front: () => gob ? db([hh, sy + 14], PI / 2) : a.forEach(p => dbEnd(p)) });
  });
  A.curtsy = o => by(track([[0, 0], [.35, 0], [1.6, 1], [1.9, 1], [2.9, 0], [3.1, 0], [4.35, -1], [4.65, -1], [5.65, 0], [5.8, 0]]), v => {
    const u = abs(v), s = v < 0 ? -1 : 1, m = x => 100 + s * (x - 100), hy = lerp(85, 107, u), hh = m(lerp(100, 97, u)), sy = hy - 35; const st = [m(108), AN], bk = [m(lerp(92, 134, u)), lerp(AN, 138, u)];
    const kst = [m(lerp(108, 113, u)), lerp(114, 117, u)], kbk = [m(lerp(92, 112, u)), lerp(114, 131, u)], cab = o.load === 'cable', a = cab ? [[hh - 6, sy + 22], [hh + 6, sy + 22]] : [[hh - 17, sy + 38], [hh + 17, sy + 38]];
    floor(); if (cab) tower(20, 134); line([hh, hy], kbk, 11, C.far); line(kbk, bk, 9, C.far); front({ x: hh, hy, sy, l: s < 0 ? st : null, r: s > 0 ? st : null, kl: kst, kr: kst, al: a[0], ar: a[1], w: 't' }, { mid: () => { if (cab) rope([hh, sy + 22], [20, 134]); }, front: () => { if (!cab) a.forEach(p => dbEnd(p)); } });
  });

  // ----- bases for upper-body work
  function base(kind, dx) {
    dx = dx || 0;
    if (kind === 'seat') return { h: [88 + dx, 113], ta: -3, f1: [118 + dx, AN], f2: [116 + dx, AN], scene: () => { box(70 + dx, 120, 40, 7, C.pad, 3); line([90 + dx, 126], [90 + dx, GY], 5, C.pad); } };
    if (kind === 'seatback') return { h: [88 + dx, 113], ta: -3, f1: [118 + dx, AN], f2: [116 + dx, AN], scene: () => { box(74 + dx, 120, 36, 7, C.pad, 3); line([74 + dx, 120], [70 + dx, 74], 7, C.pad); line([90 + dx, 126], [90 + dx, GY], 5, C.pad); } };
    if (kind === 'floor') return { h: [82 + dx, 137], ta: 0, f1: [139 + dx, 141], f2: [138 + dx, 141], t1: -80, t2: -80, scene() { } };
    if (kind === 'half') return { h: [86 + dx, 113], ta: 1, f1: [57 + dx, 141], t1: 60, f2: [114 + dx, AN], scene() { } };
    if (kind === 'tall') return { h: [90 + dx, 113], ta: 1, f1: [62 + dx, 141], t1: 80, f2: [61 + dx, 141], t2: 80, scene() { } };
    return { h: [93 + dx, 85], ta: 1, f1: [97 + dx, AN], f2: [89 + dx, AN], scene() { } };
  }
  A.press = o => by(o.push ? track([[0, 0], [.4, 0], [.75, -.3], [1.35, 1], [1.8, 1], [2.9, 0], [3.1, 0]]) : UP, u0 => {
    const b = base(o.base === 'seat' ? 'seatback' : o.base), u = max(0, u0), dip = max(0, -u0) * 26, h = [b.h[0] - dip * .4, b.h[1] + dip], S = shoulder(h, b.ta), s0 = o.arnold ? [S[0] + 13, S[1] + 4] : [S[0] + 9, S[1] + 1], end = [S[0] + 2, S[1] - 38], a = mix(s0, end, u); a[0] += 3 * sin(PI * u);
    const rest = o.single ? [S[0] + 10, h[1] - 6] : a; floor(); b.scene(); if (o.load === 'cable') tower(22, 134);
    const near = o.single; side(Object.assign({}, b, { h, a1: a, a2: rest, e1: -1, e2: -1, w: 'da' }), { back: () => { if (o.load === 'cable') rope(a, [22, 134]); if (o.load === 'db' && !near) dbEnd([a[0] - 3, a[1]]); }, front: () => { if (o.load === 'bar') plate(a, 12); if (o.load === 'db') db(a, o.arnold ? lerp(PI / 2, 0, u) : 0); if (o.load === 'kbup') kb(a, 1); if (o.load === 'cable') dot(a, 3.5, C.gear); } });
  });
  A.landpress = o => by(UP, u => { const b = base(o.base, -26), ta = o.low ? 14 : 6, S = shoulder(b.h, ta), a = mix([S[0] + 11, S[1] + (o.low ? 9 : 5)], o.low ? [S[0] + 36, S[1] - 6] : [S[0] + 28, S[1] - 25], u), P = [186, GY - 4]; floor(); box(178, GY - 8, 16, 8, C.gear); side(Object.assign({}, b, { ta, a1: a, a2: o.two ? a : [b.h[0] + 9, b.h[1] - 6], e1: -1, w: 'da' }), { mid0: () => { line(P, a, 4, C.gear); const q = mix(P, a, .86); line([q[0] - 5, q[1] - 7], [q[0] + 5, q[1] + 7], 6, C.plate); }, front: () => dot(a, 4, C.gear) }); });
  A.pike = () => by(DOWN.normal, u => { const a = [122, 141], S = [lerp(112, 119, u), lerp(103.5, 119, u)], f = [56, 137], d = hypot(S[0] - f[0], S[1] - f[1]); const h = (() => { const p = (TO * TO + d * d - 57 * 57) / (2 * d), q = sqrt(max(0, TO * TO - p * p)), ux = (f[0] - S[0]) / d, uy = (f[1] - S[1]) / d; return [S[0] + ux * p - uy * -q * 1, S[1] + uy * p - ux * q * -1]; })(); const H = h[1] < S[1] ? h : [2 * S[0] - h[0], h[1]]; const ta = atan2(S[0] - H[0], -(S[1] - H[1])) / PI * 180; floor(); side({ h: H, ta, hd: 6, f1: f, f2: f, t1: 50, t2: 50, a1: a, a2: a, e1: -1, w: 'da' }); });
  A.hspu = () => by(DOWN.normal, u => { const S = [104, lerp(103, 121, u)], h = [101, S[1] - TO], ta = atan2(S[0] - h[0], -(S[1] - h[1])) / PI * 180, a = [112, 141], f = [92, h[1] - 57]; floor(); box(70, 4, 14, GY - 4, C.pad, 0); side({ h, ta, hd: -8, f1: f, f2: f, t1: -100, t2: -100, k1: -1, k2: -1, a1: a, a2: a, e1: -1, w: 'da' }); });

  A.bench = o => { const tl = DOWN[o.tl || 'normal'], both = track([[0, 0], [.2, 0], [1.2, 1], [1.4, 1], [2.1, 0], [2.4, 0], [4.8, 0]]);
    return { dur: o.alt ? 4.8 : tl.dur, draw: t => {
      const u = o.alt ? both.at(t) : tl.at(t), u2 = o.alt ? both.at((t + 2.4) % 4.8) : o.single ? 1 : u, inc = o.incline, fl = o.floor, h = inc ? [92, 113] : fl ? [98, 137] : [96, 107], ta = inc ? -48 : -90, S = shoulder(h, ta);
      const path = v => { const dn = inc ? [S[0] + 14, S[1] - 8] : [S[0] + 7, S[1] - (fl ? 19 : 11)], top = [S[0] + 3, S[1] - 38]; return mix(top, dn, v); };
      const a = path(u), a2 = o.single ? [h[0] - 4, h[1] - 9] : path(u2); floor(); if (!fl) { if (inc) { line([98, 122], [84, 121], 7, C.pad); line([84, 121], [52, 88], 8, C.pad); line([86, 122], [86, GY], 5, C.pad); } else { box(36, 115, 72, 7, C.pad, 3); line([46, 121], [46, GY], 5, C.pad); line([98, 121], [98, GY], 5, C.pad); } } if (o.smith) line([a[0], 6], [a[0], GY], 3, C.pad);
      side({ h, ta, hd: inc ? 6 : 0, f1: [fl ? 134 : 124, AN], f2: [fl ? 133 : 122, AN], a1: a, a2, e1: -1, e2: -1, w: 'da' }, { back: () => { if (o.load === 'db' && !o.single) dbEnd([a2[0] - 2, a2[1]]); }, front: () => o.load === 'bar' ? plate(a, 12) : db(a, 0) });
    } }; };
  A.pushup = o => { const tl = o.row ? track([[0, 0], [.2, 0], [1.1, 1], [1.3, 1], [2, 0], [5, 0]]) : DOWN[o.tl || 'normal'], rw = track([[0, 0], [2.3, 0], [3, 1], [3.2, 1], [3.9, 0], [5, 0]]);
    return { dur: tl.dur, draw: t => {
      const u = tl.at(t), r = o.row ? rw.at(t) : 0, hh = (o.hands || 0) + (o.deficit ? 9 : 0) + (o.row ? 5 : 0), hy = 142 - hh, f = [30 + hh * .25, 137 - (o.feet || 0)], drop = o.deficit ? 33 : 26, y = hy - 38.5 + drop * u, L = 94, x = f[0] + sqrt(L * L - (f[1] - y) * (f[1] - y)), S = [x, y];
      const h = mix(S, f, TO / L), ta = atan2(S[0] - h[0], -(S[1] - h[1])) / PI * 180, top = f[0] + sqrt(L * L - (f[1] - hy + 38.5) * (f[1] - hy + 38.5)), a = [top + 3, hy];
      floor(); if (o.feet) box(12, 137 - o.feet + 5, 30, GY - (137 - o.feet + 5), C.pad); if (o.hands && !o.trx) { box(a[0] - 5, hy + 1, 34, 7, C.pad, 3); line([a[0] + 12, hy + 6], [a[0] + 12, GY], 5, C.pad); } if (o.deficit) { box(a[0] - 9, hy + 3, 20, GY - hy - 3, C.gear); }
      const row = mix(a, [S[0] - 12, S[1] + 10], r), far = o.archer ? [a[0] + 24 * u, hy] : a;
      side({ h, ta, hd: -10, f1: f, f2: [f[0] - (o.row ? 8 : 0), f[1]], t1: 60, t2: 60, a1: o.row ? row : a, a2: far, e1: -1, w: 'da' }, { back: () => { if (o.trx) { rope(a, [a[0] + 16, 4]); } if (o.row) dbEnd([a[0], hy + 3]); }, front: () => { if (o.plate) { const m = mix(S, h, .3), n = rad(ta); line([m[0] - 9 * sin(n) - 11 * cos(n), m[1] + 9 * cos(n) - 11 * sin(n)], [m[0] + 9 * sin(n) - 11 * cos(n), m[1] - 9 * cos(n) - 11 * sin(n)], 6, C.plate); } if (o.row) dbEnd([row[0], row[1] + 3]); if (o.trx) line([a[0] - 3, a[1] + 2], [a[0] + 4, a[1] - 2], 4, C.gear); } });
    } }; };
  A.dips = () => by(DOWN.normal, u => { const ta = lerp(12, 34, u), S = [lerp(100, 108, u), lerp(43, 65, u)], h = [S[0] - TO * sin(rad(ta)), S[1] + TO * cos(rad(ta))], a = [98, 82], f = [h[0] - 26, h[1] + 34]; floor(); line([70, 86], [128, 86], 5, C.gear); line([72, 86], [72, GY], 5, C.pad); line([126, 86], [126, GY], 5, C.pad); side({ h, ta, f1: f, f2: [f[0] - 3, f[1]], t1: 90, t2: 90, a1: a, a2: a, w: 'da' }); });
  A.chestcable = () => by(UP, u => { const h = [92, 86], ta = 6, S = shoulder(h, ta), a = mix([S[0] - 2, S[1] + 10], [S[0] + 38, S[1] + 3], u); floor(); tower(20, 58); side({ h, ta, f1: [76, 139], t1: 25, f2: [114, AN], a1: a, a2: [S[0] + 14, S[1] + 22], w: 'da' }, { mid: () => rope([20, 58], a), front: () => dot(a, 3.5, C.gear) }); });
  A.svend = () => by(UP, u => { const h = [93, 85], S = shoulder(h, 1), a = mix([S[0] + 12, S[1] + 10], [S[0] + 38, S[1] + 6], u); floor(); side({ h, ta: 1, f1: [97, AN], f2: [89, AN], a1: a, a2: a, w: 'da' }, { front: () => db(a, PI / 2) }); });

  // ----- pulls
  A.pullup = o => by(o.tl === 'ecc' ? track([[0, 1], [.4, 1], [4.4, 0], [4.8, 0], [5.2, 1], [5.3, 1]]) : o.tl === 'tempo' ? track([[0, 0], [.4, 0], [1.4, 1], [2.4, 1], [5.4, 0], [5.6, 0]]) : UP, u => { if (o.scap) u *= .16; const by0 = 15, S = [lerp(98, 95, u), lerp(by0 + 38.6, by0 + 14, u)], ta = lerp(0, -10, u), h = [S[0] - TO * sin(rad(ta)), S[1] + TO * cos(rad(ta))], a = [102, by0], f = [h[0] - 12, h[1] + 48]; floor(); line([60, by0], [144, by0], 4.5, C.gear); line([58, by0], [58, GY], 5, C.pad); line([146, by0], [146, GY], 5, C.pad);
    side({ h, ta, hd: 6, f1: o.assist ? [h[0] - 26, h[1] + 30] : f, f2: o.assist ? [h[0] - 27, h[1] + 30] : [f[0] - 4, f[1] - 2], t1: 70, t2: 70, a1: a, a2: a, e1: -1, w: 'ba' }, { back: () => { if (o.assist) { box(h[0] - 24, h[1] + 34, 44, 6, C.gear, 3); line([h[0] + 18, h[1] + 37], [146, h[1] + 37], 4, C.gear); } if (o.band) { line([108, by0], [f[0] + 6, f[1] + 5], 3.5, C.work2); } }, front: () => { if (o.weight) { rope([h[0] + 2, h[1] + 4], [h[0] + 4, h[1] + 24]); plate([h[0] + 4, h[1] + 30], 9); } } }); });
  A.pulldown = o => by(UP, u => { const b = base(o.base, -4), S = shoulder(b.h, b.ta - 6 * u), a = mix([S[0] + 6, S[1] - 37], [S[0] + 11, S[1] + 5], u), top = o.base === 'seat' ? [S[0] + 10, 10] : [150, 12]; if (o.base !== 'seat') { const d = [top[0] - S[0], top[1] - S[1]], l = hypot(d[0], d[1]); const s0 = [S[0] + d[0] / l * 38, S[1] + d[1] / l * 38]; a[0] = lerp(s0[0], S[0] + 9, u); a[1] = lerp(s0[1], S[1] + 12, u); }
    floor(); b.scene(); if (o.base === 'seat') { line([top[0] - 34, 10], [top[0] + 34, 10], 5, C.pad); line([top[0] + 34, 10], [top[0] + 34, GY], 5, C.pad); box(b.h[0] + 14, b.h[1] - 16, 16, 7, C.gear, 3); } else if (o.band) { box(152, 8, 8, GY - 8, C.pad, 0); } else { box(148, 8, 8, GY - 8, C.pad, 2); dot(top, 4, C.gear); }
    side(Object.assign({}, b, { ta: b.ta - 6 * u, a1: a, a2: o.single ? [b.h[0] + 9, b.h[1] - 6] : a, e1: -1, e2: -1, w: 'ba' }), { mid0: () => o.band ? line(a, top, 3, C.work2) : rope(a, top), front: () => { if (!o.single && o.base === 'seat') line([a[0] - 9, a[1] + 2], [a[0] + 9, a[1] - 2], 4, C.gear); else dot(a, 3.5, C.gear); } }); });
  A.row = o => by(o.dead ? track([[0, 0], [.8, 0], [1.4, 1], [1.6, 1], [2.4, 0], [2.6, 0]]) : UP, u => {
    const bench = o.support, h = bench ? [78, 88] : o.dead ? [75, 100] : [76, 93], ta = bench ? 80 : o.dead ? 78 : 62, S = shoulder(h, ta), low = [S[0] - (o.dead ? 1 : 2), S[1] + 38.4], hi = [S[0] - 21, S[1] + 13], a = mix(low, hi, u), pv = [12, GY - 3];
    floor(); if (bench) { const kn = o.support === 'knee', bx = kn ? 42 : 96, bt = kn ? 121 : 113; box(bx, bt, kn ? 104 : 60, 7, C.pad, 3); line([bx + 10, bt + 5], [bx + 10, GY], 4, C.pad); line([136, bt + 5], [136, GY], 4, C.pad); }
    side({ h, ta, hd: -14, f1: [bench ? 86 : 95, AN], f2: o.support === 'knee' ? [50, 116] : o.support ? [62, AN - 2] : [94, AN], t2: o.support === 'knee' ? 80 : 0, k2: o.support === 'knee' ? 1 : 1, a1: a, a2: bench ? [S[0] + 7, o.support === 'knee' ? 118 : 111] : o.single ? [S[0] - 8, S[1] + 26] : a, e1: -1, w: 'ba' },
      { back: () => { if (o.load === 'land') line(pv, [a[0] + 10, a[1] + 3], 4, C.gear); }, front: () => { if (o.load === 'bar') plate([a[0], a[1] + 1], 13); if (o.load === 'land') plate([a[0] + 12, a[1] + 4], 11); if (o.load === 'db') db(a, 0); } }); });
  A.machinerow = o => by(UP, u => { const h = [80, 104], ta = 42, S = shoulder(h, ta), a = mix([S[0] + (o.load === 'mach' ? 22 : 2), S[1] + (o.load === 'mach' ? 31 : 38)], [S[0] - 14, S[1] + 18], u); floor(); line([88, 114], [118, 82], 8, C.pad); line([100, 100], [100, GY], 5, C.pad); line([100, 104], [128, GY], 5, C.pad); if (o.load === 'mach') { line([150, 60], [150, GY], 5, C.pad); line([150, 72], a, 4, C.gear); plate([150, 72], 11); } side({ h, ta, hd: -10, f1: [84, AN], f2: [66, AN], t1: 0, a1: a, a2: a, w: 'ba' }, { front: () => o.load === 'db' ? db(a, 0) : dot(a, 4, C.gear) }); });
  A.seatedrow = () => by(UP, u => { const h = [62, 118], ta = lerp(9, -4, u), S = shoulder(h, ta), a = mix([S[0] + 37, S[1] + 13], [S[0] + 9, S[1] + 23], u); floor(); box(44, 125, 62, 6, C.pad, 3); line([74, 130], [74, GY], 5, C.pad); line([114, 104], [118, 134], 5, C.gear); box(166, 20, 12, GY - 20, C.pad); side({ h, ta, f1: [110, 117], f2: [109, 118], t1: -75, t2: -75, a1: a, a2: a, w: 'ba' }, { mid0: () => rope(a, [170, 99]), front: () => line([a[0], a[1] - 5], [a[0], a[1] + 5], 4, C.gear) }); });
  A.invrow = o => by(UP, u => { const f = o.feet ? [152, 108] : [152, 140], a = [66, 78], y = lerp(a[1] + 38, a[1] + 14, u), L = 94, S = [f[0] - sqrt(L * L - (f[1] - y) * (f[1] - y)), y], h = mix(S, f, TO / L), ta = atan2(S[0] - h[0], -(S[1] - h[1])) / PI * 180; floor(); line([S[0] * 0 + 66, 40], [66, GY], 4, C.pad); if (o.feet) box(142, 114, 32, GY - 114, C.pad); side({ h, ta, hd: 8, f1: f, f2: [f[0], f[1] + 1], t1: -70, t2: -70, a1: a, a2: a, e1: -1, w: 'ba' }, { front: () => { dot(a, 5, C.gear); } }); });
  A.kneelrow = o => by(UP, u => { const b = base(o.base, -22), ta = 4, S = shoulder(b.h, ta), a = mix([S[0] + 37, S[1] + 9], [S[0] + 4, S[1] + 22], u), py = b.h[1] - 20; floor(); tower(178, py); side(Object.assign({}, b, { ta, a1: a, a2: [b.h[0] + 10, b.h[1] - 6], w: 'ba' }), { mid0: () => rope(a, [178, py]), front: () => dot(a, 3.8, C.gear) }); });
  A.birddog = o => by(UP, u => { const row = o.row, y0 = row ? 24 : 0, h = [78, 112 - y0], ta = 80, S = shoulder(h, ta), kn = [49, 140 - y0], ext = row ? 1 : u; const a = row ? mix([S[0] - 2, S[1] + 38], [S[0] - 20, S[1] + 13], u) : [S[0] + 2, S[1] + 38]; floor(); if (row) { box(44, 121, 96, 7, C.pad, 3); line([56, 126], [56, GY], 5, C.pad); line([128, 126], [128, GY], 5, C.pad); } if (o.cable) tower(182, 124);
    side({ h, ta, hd: -8, f1: row ? kn : mix(kn, [22, 108], ext), f2: row ? [22, h[1] - 3] : kn, t1: row ? 85 : lerp(85, 80, ext), t2: 85, a1: a, a2: row ? [S[0] + 3, S[1] + 32] : mix([S[0] + 2, S[1] + 38], [S[0] + 37, S[1] - 6], u), e1: -1, e2: -1, w: row ? 'ba' : 'bg' }, { back: () => { if (o.cable) rope(a, [182, 124]); }, front: () => { if (row) o.cable ? dot(a, 3.8, C.gear) : db(a, 0); } }); });
  function plank(hy, f, fore) { const L = 94, y = hy - (fore ? 20 : 38.5), S = [f[0] + sqrt(L * L - (f[1] - y) * (f[1] - y)), y], h = mix(S, f, TO / L); return { S, h, ta: atan2(S[0] - h[0], -(S[1] - h[1])) / PI * 180 }; }
  A.plankrow = () => by(UP, u => { const f = [30, 137], p = plank(137, f), a = [p.S[0] + 2, 137], r = mix(a, [p.S[0] - 14, p.S[1] + 11], u); floor(); side({ h: p.h, ta: p.ta, hd: -8, f1: f, f2: [f[0] - 8, f[1]], t1: 60, t2: 60, a1: r, a2: a, w: 'ba' }, { back: () => dbEnd([a[0], 140]), front: () => dbEnd([r[0], r[1] + 3]) }); });
  A.shtap = () => by(UP, u => { const f = [30, 137], p = plank(142, f), a = [p.S[0] + 2, 141]; floor(); side({ h: p.h, ta: p.ta, hd: -8, f1: f, f2: [f[0] - 6, f[1]], t1: 60, t2: 60, a1: mix(a, [p.S[0] + 6, p.S[1] + 6], u), a2: a, w: 'b' }); });
  A.bodysaw = () => by(SWAY, v => { const f = [28 + 7 * v, 138], S0 = [f[0] + 92, 121], el = [122, 141], h = mix(S0, f, TO / 94), ta = atan2(S0[0] - h[0], -(S0[1] - h[1])) / PI * 180; floor(); box(f[0] - 8, GY - 3, 20, 3, C.gear); side({ h, ta, hd: -8, f1: f, f2: f, t1: 60, t2: 60, w: 'b' }); line(S0, el, 8.5, C.body); line(el, [el[0] + 19, 141], 7, C.body); });
  A.stir = () => ({ dur: 2.4, draw: t => { const q = t / 2.4 * 2 * PI, ox = 5 * cos(q), oy = 2.4 * sin(q), f = [22, 137], B = [128 + ox, 124], el = [B[0] - 9, 103 + oy], S = [112 + ox * .4, 86 + oy * .4], h = mix(S, f, TO / hypot(S[0] - f[0], S[1] - f[1])), ta = atan2(S[0] - h[0], -(S[1] - h[1])) / PI * 180; floor(); dot([B[0], GY - 20], 20, C.plate2); side({ h, ta, hd: -8, f1: f, f2: [f[0] - 6, f[1]], t1: 60, t2: 60, w: 'b' }); line(S, el, 8.5, C.body); line(el, [el[0] + 18, el[1] + 1], 7, C.body); c.strokeStyle = C.work; c.lineWidth = 2; c.beginPath(); c.arc(B[0], GY - 20, 10, q, q + 4.6); c.stroke(); } });
  A.deadbug = o => by(UP, u => { const h = [104, 136], ta = -90, S = shoulder(h, ta), up = [S[0] + 2, S[1] - 38]; floor(); if (o.cable) tower(16, 60); side({ h, ta, hd: 0, f1: mix([134, 108], [158, 133], u), f2: [132, 107], t1: -70, t2: -70, a1: up, a2: o.cable ? up : mix(up, [S[0] - 32, S[1] - 12], u), e1: -1, e2: -1, w: 'b' }, { mid0: () => { if (o.cable) rope(up, [16, 60]); }, front: () => o.cable ? dot(up, 4, C.gear) : db(up, 0) }); });
  A.sideplank = o => by(o.reach ? UP : track([[0, 0], [2, 1], [4, 0]]), u => { const f = [32, 138], S = [f[0] + 92, 121 - (o.reach ? 0 : u * 1.2)], h = mix(S, f, TO / 93.8), el = [S[0] + 1, 141], ta = atan2(S[0] - h[0], -(S[1] - h[1])) / PI * 180; floor(); const T = [S[0] - 3, S[1] - 4], a = o.reach ? mix([T[0] + 3, T[1] - 36], [S[0] - 20, 137], u) : o.load ? [h[0] + 6, h[1] - 9] : [T[0] + 2, T[1] - 36]; line(S, el, 8.5, C.far); line(el, [el[0] + 18, 142], 7, C.far); side({ h, ta, hd: 0, f1: f, f2: [f[0], f[1] + 1], w: 'b' }); const j = o.load ? [T[0] - 16, T[1] - 10] : mix(T, a, .5); line(T, j, 8.5, C.body); line(j, a, 7, C.body); dot(a, 3.8, C.body); if (o.load) db([h[0], h[1] - 13], 0); });
  A.hipdips = () => by(SWAY, v => { floor(); caption('Seen from the front'); const r = rad(22 * v), hx = 100 + 10 * v, hy = 112 + 6 * abs(v); line([82, AN], [88, 128], 7, C.far); line([118, AN], [112, 128], 7, C.far); line([hx - 16 * cos(r), hy - 16 * sin(r)], [hx + 16 * cos(r), hy + 16 * sin(r)], 24, C.work2); line([78, 114], [122, 114], 15, C.body); line([78, 114], [74, 140], 9, C.body); line([122, 114], [126, 140], 9, C.body); line([74, 141], [88, 143], 7, C.body); line([126, 141], [112, 143], 7, C.body); dot([100, 106], 10, C.body); });

  // ----- rotation and front views
  function stand(kind) {
    if (kind === 'half') return { hy: 114, l: [82, AN], kl: [84, 118], r: [108, 140], kr: [109, 139] };
    if (kind === 'tall') return { hy: 114, l: [91, 140], kl: [90, 139], r: [109, 140], kr: [110, 139] };
    return { hy: 86, l: [84, AN], r: [116, AN] };
  }
  A.twist = o => by(SWAY, v => { const b = stand(o.base), sy = b.hy - 36, a = [100 + 32 * v, sy + 12 - 3 * abs(v)], cab = o.load !== 'db'; floor(); if (cab) tower(18, sy + 12); front(Object.assign({ x: 100, tw: v * .9, al: [a[0] - 2, a[1]], ar: [a[0] + 2, a[1] + 1], el: mix([84, sy], a, .5).map((q, i) => q + (i ? 7 : -2)), er: mix([116, sy], a, .5).map((q, i) => q + (i ? 7 : 2)), w: 'b' }, b), { back: () => { if (cab) o.load === 'band' ? line([18, sy + 12], a, 3, C.work2) : rope([18, sy + 12], a); }, front: () => cab ? dot(a, 4, C.gear) : db(a, PI / 2) }); });
  A.chop = o => by(CHOP, u => { const b = stand(o.base), sy = b.hy - 36, hi = [58, sy - 24], lo = [140, b.hy + (o.base ? 4 : 14)], hiR = [142, sy - 24], loL = [60, b.hy + (o.base ? 4 : 14)], P = o.dir === 'down' ? [hi, lo] : [loL, hiR], a = mix(P[0], P[1], u), tw = lerp(-.8, .8, u); a[1] += (o.dir === 'down' ? -1 : 1) * 4 * sin(PI * u); const cab = o.load === 'cable', py = o.dir === 'down' ? 16 : 134; floor(); if (cab) tower(18, py);
    front(Object.assign({ x: 100, tw, tilt: tw * 6 * (o.base ? .5 : 1), al: [a[0] - 2, a[1]], ar: [a[0] + 2, a[1]], el: mix([84, sy], a, .5), er: mix([116, sy], a, .5), w: 'b' }, b), { back: () => { if (cab) rope([18, py], a); }, front: () => cab ? dot(a, 4, C.gear) : db(a, atan2(a[1] - sy, a[0] - 100)) }); });
  A.russian = () => by(SWAY, v => { floor(); const hy = 134, sy = 104, a = [100 + 30 * v, 122 + 5 * abs(v)]; front({ x: 100, hy, sy, tw: v * .9, l: [88, 141], kl: [84, 114], r: [112, 141], kr: [116, 114], w: 'b' }); line([84 + 4 * v, sy], mix([84, sy + 8], a, .55), 8, C.body); line(mix([84, sy + 8], a, .55), a, 7, C.body); line([116 + 4 * v, sy], mix([116, sy + 8], a, .55), 8, C.body); line(mix([116, sy + 8], a, .55), a, 7, C.body); db(a, 0); });
  A.punch = () => by(UP, u => { const h = [90, 87], ta = lerp(-2, 10, u), S = shoulder(h, ta), a = mix([S[0] + 9, S[1] + 5], [S[0] + 36, S[1] - 12], u), b = mix([S[0] + 24, S[1] - 2], [S[0] + 6, S[1] + 8], u); floor(); side({ h, ta, f1: [72, 138], t1: lerp(5, 34, u), f2: [112, AN], a1: a, a2: b, w: 'bd' }, { back: () => dbEnd(b), front: () => db(a, 0) }); });
  A.rainbow = () => by(SWAY, v => { const th = rad(-90 + 78 * v), a = [100 + 44 * cos(th), 78 + 46 * sin(th)]; floor(); front({ x: 100, hy: 88, sy: 53, tw: v * .7, l: [80, AN], r: [120, AN], al: a, ar: a, el: mix([85, 53], a, .5), er: mix([115, 53], a, .5), w: 'b' }, { front: () => { line([100, GY + 4], a, 4, C.gear); plate(mix([100, GY], a, .88), 8); dot([100, GY], 5, C.gear); } }); });
  A.slam = () => ({ dur: 2.6, draw: t => { const q = t / 2.6, up = ease(min(1, q / .4)), dn = ease(max(0, min(1, (q - .45) / .15))), re = ease(max(0, min(1, (q - .75) / .25))), k = dn * (1 - re), hy = 86 + 20 * k, sy = hy - 36 + 6 * k; const start = [112, 104], top = [100, 14], end = [140, 122]; let a = q < .45 ? mix(start, top, up) : mix(top, end, dn); if (q > .75) a = mix(end, start, re); const ball = q >= .56 && q < .8 ? [142, 134 - 14 * sin(PI * (q - .56) / .24)] : [a[0], a[1] - 4 + 8 * (q > .5 ? 1 : 0)]; floor(); front({ x: 100, hy, sy, tw: k * .8, tilt: 10 * k, l: [82, AN], r: [118, AN], kl: [80 - 4 * k, (hy + AN) / 2], kr: [122 + 4 * k, (hy + AN) / 2], al: [a[0] - 5, a[1]], ar: [a[0] + 5, a[1]], w: 'b' }, { front: () => { dot(ball, 9.5, C.plate); ring(ball, 6, 1, C.plate2); } }); } });
  A.throw = () => ({ dur: 2.6, draw: t => { const q = t / 2.6, load = ease(min(1, q / .3)), thr = ease(max(0, min(1, (q - .36) / .14))), v = -load + 1.9 * thr, a = [92 + 28 * v, 78 - 4 * thr]; let b = a; if (q > .46) { const f = (q - .46) / .5; b = f < .45 ? mix([120, 76], [166, 72], f / .45) : mix([166, 72], [100, 82], ease((f - .45) / .55)); } if (q > .96) b = [96, 80]; const back = ease(max(0, min(1, (q - .7) / .26))), vv = lerp(v, 0, back), aa = q > .7 ? mix(a, [98, 80], back) : a; floor(); box(178, 10, 10, GY - 10, C.pad, 0); front({ x: 92, hy: 90, sy: 55, tw: max(-1, min(1, vv)), l: [72, AN], r: [112, AN], kl: [73, 117], kr: [112, 116], al: aa, ar: [aa[0], aa[1] + 3], el: mix([78, 55], aa, .5).map((z, i) => z + (i ? 7 : 0)), er: mix([106, 55], aa, .5).map((z, i) => z + (i ? 7 : 0)), w: 'b' }, { front: () => { dot(b, 9, C.plate); ring(b, 5.5, 1, C.plate2); } }); } });
  /* Pallof is clearest from above: the cable pulls sideways and the arms go straight out */
  A.pallof = o => by(o.hold ? track([[0, 1], [3, 1]]) : UP, u => { caption('Seen from above'); const M = [100, 104], a = [100, lerp(88, 50, u)]; box(6, 44, 14, 32, C.pad); dot([22, 60], 4, C.gear); if (o.base === 'half') { line([92, 108], [82, 84], 11, C.far); line([108, 108], [110, 132], 11, C.far); } else if (o.base === 'tall') { line([92, 106], [90, 130], 11, C.far); line([108, 106], [110, 130], 11, C.far); } else { line([88, 100], [87, 88], 10, C.far); line([112, 100], [113, 88], 10, C.far); }
    line([22, 60], a, o.hold ? 3 : 1.6, o.hold ? C.work2 : C.gear); const elbow = s => u > .97 ? mix([100 + s * 19, 100], a, .5) : ik([100 + s * 19, 101], a, UA + 6, FA + 6, -s)[0]; line([81, 103], [119, 103], 18, C.work); for (const s of [-1, 1]) { const e = elbow(s), S = [100 + s * 19, 101]; line(S, e, 9, C.body); line(e, a, 7.5, C.body); } dot(a, 5, C.gear); dot([100, 101], 10.5, C.body); dot([100, 91.5], 2.4, C.body);
    if (!o.hold) { c.strokeStyle = C.floor; c.lineWidth = 2; c.setLineDash([3, 5]); c.beginPath(); c.moveTo(100, 40); c.lineTo(100, 20); c.stroke(); c.setLineDash([]); } });

  A.march = () => ({ dur: 2.4, draw: t => { floor(); const q = t / 1.2, n = floorN(q) % 2, l = sin(PI * (q % 1)) ** 2; walkFront({ kind: 'both' }, n, l, 0); } });
  function walkFront(o, n, l, bob) {
    const k = o.kind, hy = 86 - bob, sy = hy - 36, up = l * 15, L = [91, AN - (n ? up : 0)], R = [109, AN - (n ? 0 : up)], kl = [91, (hy + AN) / 2 - (n ? up * .75 : 0)], kr = [109, (hy + AN) / 2 - (n ? 0 : up * .75)];
    const dn = s => [100 + s * 21, sy + 38], ov = s => [100 + s * 15, sy - 38], rk = s => [100 + s * 13, sy + 3]; let al = dn(-1), ar = dn(1), el, er; const G = [];
    if (k === 'farmer') G.push(() => { db(al, PI / 2); db(ar, PI / 2); }); if (k === 'suitcase') G.push(() => db(ar, PI / 2));
    if (k === 'both') { al = ov(-1); ar = ov(1); G.push(() => { db(al, 0); db(ar, 0); }); } if (k === 'waiter') { ar = ov(1); G.push(() => db(ar, 0)); } if (k === 'mixed') { ar = ov(1); G.push(() => { db(ar, 0); db(al, PI / 2); }); }
    if (k === 'rack') { al = rk(-1); ar = rk(1); el = [80, sy + 18]; er = [120, sy + 18]; G.push(() => { dbEnd([al[0] - 1, al[1] - 1]); dbEnd([ar[0] + 1, ar[1] - 1]); }); } if (k === 'bottoms') { ar = [118, sy + 2]; er = [121, sy + 19]; G.push(() => kb(ar, 1)); }
    if (k === 'hug') { al = [106, sy + 21]; ar = [94, sy + 17]; el = [79, sy + 17]; er = [121, sy + 18]; } if (k === 'trap') G.push(() => { line([66, sy + 40], [134, sy + 40], 3.5, C.gear); for (const x of [62, 138]) box(x - 4, sy + 27, 8, 26, C.plate, 3); }); if (k === 'pinch') G.push(() => { for (const p of [al, ar]) box(p[0] - 3, p[1], 6, 22, C.plate, 2); });
    if (k === 'zercher') { al = [93, sy + 11]; ar = [107, sy + 11]; el = [83, sy + 20]; er = [117, sy + 20]; G.push(() => { line([44, sy + 18], [156, sy + 18], 3.5, C.gear); for (const x of [50, 150]) box(x - 4, sy + 4, 8, 28, C.plate, 3); }); } if (k === 'yoke') { al = [72, sy + 12]; ar = [128, sy + 12]; }
    front({ x: 100, hy, sy, l: L, r: R, kl, kr, al, ar, el, er, w: k === 'both' || k === 'waiter' ? 'b' : 'b' }, { back: () => { if (k === 'yoke') { line([48, sy - 3], [152, sy - 3], 6, C.gear); for (const x of [50, 150]) { line([x, sy - 26], [x, 138 - bob], 5, C.gear); box(x - 11, 120 - bob, 22, 11, C.plate, 3); } } }, mid: () => { if (k === 'hug') box(84, sy + 2, 32, 27, C.plate, 7); }, front: () => G.forEach(f => f()) });
  }
  A.carry = o => ({ dur: 1.8, draw: t => { const q = t / .9, n = floorN(q) % 2, l = sin(PI * (q % 1)); line([4, GY], [196, GY], 2, C.floor); const z = (t / 1.8) % 1; for (let i = 0; i < 3; i++) { const y = GY + 3 + ((i / 3 + z) % 1) * 10, w = 8 + (y - GY) * 1.4; line([100 - w, y], [100 + w, y], 1.4, C.floor); } walkFront(o, n, l * .6, 1.6 * l); } });
  A.sled = o => ({ dur: 1.6, draw: t => { const q = t / 1.6, leg = p => { p = (p % 1 + 1) % 1; const st = .6; return p < st ? [lerp(24, -26, p / st), 0] : [lerp(-26, 24, (p - st) / (1 - st)), 12 * sin(PI * (p - st) / (1 - st))]; }; const dir = o.push ? 1 : -1, h = o.push ? [72, 96] : [66, 98], ta = o.push ? 50 : -16, f = p => { const [x, y] = leg(p); return [h[0] + (o.push ? -14 : 14) + dir * x, AN - y]; }; const S = shoulder(h, ta), a = o.push ? [132, 86] : [S[0] + 37, S[1] + 12]; floor(dir * q * 84); box(118, GY - 9, 64, 6, C.gear, 3); line([134, GY - 8], [134, 76], 5, C.gear); line([170, GY - 8], [170, 96], 5, C.gear); box(142, GY - 25, 22, 16, C.plate, 3); side({ h, ta, hd: o.push ? -14 : 6, f1: f(q), f2: f(q + .5), t1: 8, t2: 8, a1: a, a2: a, w: 'tg' }, { back: () => { if (!o.push) rope(a, [134, 100]); }, front: () => { } }); } });

  // ---------- public
  function colors(el) { const g = getComputedStyle(el), v = n => g.getPropertyValue(n).trim(); return { body: v('--fig'), far: v('--fig-far'), work: v('--fig-work'), work2: v('--fig-work2'), gear: v('--fig-gear'), pad: v('--fig-pad'), plate: v('--fig-plate'), plate2: v('--fig-plate2'), floor: v('--fig-floor'), bg: v('--fig-bg'), text: v('--fig-text') }; }
  const live = new Set(); let raf = 0;
  function paint(cv, t) { const m = cv._m, k = cv.width / 200 * .92; c = cv.getContext('2d'); C = cv._c; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(k, 0, 0, k, k * 8.7, k * 13); m.draw(t % m.dur); }
  function tick(now) { raf = 0; for (const cv of live) { if (!cv.isConnected) { live.delete(cv); continue; } if (cv._on) paint(cv, (now - cv._t0) / 1000); } if (live.size) raf = requestAnimationFrame(tick); }
  /* Put an animation on a canvas. Returns a function that plays or pauses it. */
  function mount(cv, ex, playing) {
    const w = cv.clientWidth || 300, r = min(3, window.devicePixelRatio || 1); cv.width = w * r; cv.height = w * r * .8; cv._m = A[ex.anim](ex.o); cv._c = colors(cv); cv._t0 = performance.now(); cv._on = playing;
    if (!playing) paint(cv, cv._m.dur * .45);
    live.add(cv); if (!raf) raf = requestAnimationFrame(tick);
    return on => { if (on && !cv._on) cv._t0 = performance.now(); cv._on = on; };
  }
  root.FIG = { mount, moves: A, still(cv, ex, frac) { cv._m = A[ex.anim](ex.o); cv._c = colors(cv); paint(cv, cv._m.dur * frac); } };
})(typeof window !== 'undefined' ? window : globalThis);
