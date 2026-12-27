/* Watches a controller during normal play and works out, from the inputs alone, whether something is broken.
   feed({t, v: [lx, ly, rx, ry], z: [l2, r2], b: bitmask, fresh}) with t in ms and -1..1 / 0..1 values.
   Readings from raw reports (direct.js) also say exact (none is left out) and timed (t is when the controller took it, not when it
   arrived). Over Bluetooth they add radio, late (by how many ms it was held up) and squeezed (piled up, so its time says nothing).
   opt: deadzone() gives the deadzone set in the game, words() the texts (see words.js), raise(find) is called for every find.
   No DOM in here, so the logic can be tested on its own (npm test).

   The idea behind every check: a thumb can only do certain things.
   - Dropout: the value jumps away and is back within a few ms, or jumps in one single report. No thumb is that fast.
   - Drift:   the stick lies perfectly still, but not in the middle, again and again. A resting thumb varies, drift does not.
   - Jitter:  the value flickers from report to report while the stick is hardly moving.
   - Reach:   full throws in one direction all day, but never in the opposite one.
   - Bounce:  a button is released and pressed again faster than a finger can.
   Over Bluetooth, a stalling link looks much like a dropout: nothing for a while, then a jump. What a stall could have caused is
   therefore never blamed on the stick. The stalls themselves are counted and reported as what they are. */
function makeWatch(opt) {
  const TRIG = ['L2', 'R2'], BUTTONS = 18, MIN = 60000, W = () => opt.words(), pc = v => W().pc(v);
  const pick = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1) + .5)]; };

  const axis = () => ({T: [], V: [], i: 0, hits: [], at: -1e9, sd: [], J: []});
  const stick = () => ({ax: [axis(), axis()], from: 0, lo: [9, 9], hi: [-9, -9], sum: [0, 0], n: 0, evAt: 0, ev: [], rests: 0,
    R: [], fastAt: -1e9, jit: [], anchor: [0, 0], push: [0, 1, 2, 3].map(() => ({on: false, peak: 0, list: [], full: 0, n: 0}))});
  const st = {L: stick(), R: stick()};
  const trig = TRIG.map(() => ({on: false, peak: 0, list: [], n: 0, low: [9, 9, 9], pulls: [0, 0, 0]}));
  const btn = Array.from({length: BUTTONS}, () => ({held: -1e9, down: false, hits: [], n: 0}));
  const conn = {lost: 0, goneAt: 0, gaps: [], said: 0}, level = {}, snips = [];
  const air = {on: false, at: -1e9, hits: []};             // the radio link: [when, by how many ms]
  let first = null, last = 0, sec = 0, rate = 0, freshAt = 0, activeAt = 0, bucket = 0, mud = -1e9, cable = false, timed = false; const chg = [];

  function raise(key, lv, name, ...facts) {                // tells the page once per step up; name picks the text in words.js
    if ((level[key] || 0) >= lv) return;
    const [title, text, fix] = W().find[name](...facts); level[key] = lv; opt.raise({key, level: lv, title, text, fix, t: last, timed});
  }

  /* ---- dropouts ---- */
  function still(T, V, i, step, ms) {                      // did the value stay put for ms before (step -1) or after (step 1) reading i?
    let seen = 0; for (let j = i + step; j >= 0 && j < V.length && Math.abs(T[j] - T[i]) <= ms; j += step) { if (Math.abs(V[j] - V[i]) > .1) return false; seen++; }
    return seen > 0;
  }
  function glitch(a, t, v) {                               // judged a moment late, because it needs to see what follows
    const T = a.T, V = a.V, quick = rate >= 150, rest = quick ? 10 : 20; T.push(t); V.push(v); if (T.length > 90) { T.shift(); V.shift(); a.i = Math.max(0, a.i - 1); }
    let found = 0; while (a.i < V.length - 1 && t - T[a.i] >= rest) { const n = a.i++; if (n < 3 || !still(T, V, n, 1, rest)) continue;
      for (let p = n - 1, hi = -9, lo = 9; p >= 1 && T[n] - T[p] <= (timed ? 44 : 27); hi = Math.max(hi, V[p]), lo = Math.min(lo, V[p]), p--) {   // away and back again
        if (Math.abs(V[n] - V[p]) > .1 || Math.max(hi - Math.min(V[n], V[p]), Math.max(V[n], V[p]) - lo) < .2 || !still(T, V, p, -1, rest)) continue; const w = T[n] - T[p];
        let m = 0; for (let j = p + 1; j < n; j++) m = Math.max(m, Math.abs(V[j] - V[p] - (V[n] - V[p]) * (T[j] - T[p]) / w));
        if (m >= (w > 27 ? .5 : quick ? .2 : .35)) { found = Math.max(found, m); break; }
      }
      const d = Math.abs(V[n] - V[n - 1]);                                                  // or one clean step from rest to rest
      if (quick && timed && d >= .35 && T[n] - T[n - 1] < 9 && still(T, V, n - 1, -1, 12)) found = Math.max(found, d); }
    return found;
  }
  function hit(k, i, t, size) {
    const a = st[k].ax[i]; if (t - a.at < 150) { a.at = t; return; }
    a.at = t; a.hits.push(t); while (t - a.hits[0] > 10 * MIN) a.hits.shift();
    if (snips.length < 40) snips.push({k, axis: i, min: +((t - first) / MIN).toFixed(2), size: +size.toFixed(2), dt: a.T.slice(-50).map((q, j, l) => j ? Math.round((q - l[j - 1]) * 10) / 10 : 0).join(' '), v: a.V.slice(-50).map(q => Math.round(q * 1000)).join(' ')});
    const n = a.hits.length;
    if (n >= 3) raise('glitch' + k + i, 2, 'drop2', W().side[k], n, W().axis[i]);
    else raise('glitch' + k + i, 1, 'drop1', W().side[k], W().axis[i]);
  }

  /* ---- the radio link ---- */
  function stall(t, ms) {                                  // one stall counts once, however many reports it held up
    const h = air.hits, q = h[h.length - 1]; if (q && t - air.at < 250) { air.at = t; q[1] = Math.max(q[1], ms); return; }
    air.at = t; h.push([t, ms]); while (t - h[0][0] > 10 * MIN) h.shift();
    const worst = Math.round(Math.max(...h.map(p => p[1])));
    if (h.length >= 20) raise('air', 2, 'air2', h.length, worst); else if (h.length >= 5) raise('air', 1, 'air1', h.length, worst);
  }

  /* ---- where the stick lies when nobody touches it ---- */
  function rest(k, q, t, x, y) {
    const r = Math.hypot(x, y); q.R.push([t, r]); while (t - q.R[0][0] > 80) q.R.shift();
    let top = 0; for (const p of q.R) top = Math.max(top, p[1]); if (top - r >= .4) q.fastAt = t;      // just snapped back
    const v = [x, y];
    if ([0, 1].some(i => Math.max(q.hi[i], v[i]) - Math.min(q.lo[i], v[i]) > .024)) { q.from = t; q.lo = v.slice(); q.hi = v.slice(); q.sum = [0, 0]; q.n = 0; q.evAt = 0; return; }
    for (const i of [0, 1]) { q.lo[i] = Math.min(q.lo[i], v[i]); q.hi[i] = Math.max(q.hi[i], v[i]); q.sum[i] += v[i]; } q.n++;
    const free = q.from - q.fastAt < 350;                  // let go, not led back: then a second is enough, else it has to lie dead still for five
    if (r > .6 || t - q.from < (free ? 800 : 5000) || (q.evAt && t - q.evAt < 20000)) return;
    q.ev.push({t, x: q.sum[0] / q.n, y: q.sum[1] / q.n, free: free && !q.evAt}); q.evAt = t; q.rests++;
    if (q.ev.length > 200) q.ev.shift();
    const o = offset(q), s = scatter(q), dz = opt.deadzone();
    if (o != null && q.ev.length >= 4) {
      if (o >= dz || o >= .2) raise('off' + k, 2, 'drift2', W().side[k], pc(o), W().dec(dz), k === 'L', W().dec(Math.ceil((o + .02) * 100) / 100));
      else if (o >= .7 * dz || o >= .12) raise('off' + k, 1, 'drift1', W().side[k], pc(o), W().dec(dz));
    }
    if (s != null && s > .15) raise('scat' + k, 2, 'scatter', W().side[k], pc(s));
  }
  const offset = q => {                                    // drift points the same way every time, a resting thumb does not
    const e = q.ev.slice(-6); if (!e.length) return null;
    return Math.min(pick(e.map(p => Math.max(Math.abs(p.x), Math.abs(p.y))), .25), Math.max(Math.abs(pick(e.map(p => p.x), .5)), Math.abs(pick(e.map(p => p.y), .5))));
  };
  function scatter(q) {
    const e = q.ev.filter(p => p.free).slice(-10); if (e.length < 6) return null;
    return Math.max(...['x', 'y'].map(i => { const s = e.map(p => p[i]).sort((a, b) => a - b); return s[s.length - 2] - s[1]; }));
  }

  /* ---- reach ---- */
  function reach(k, q, x, y) {
    [[-y, x], [x, y], [y, x], [-x, y]].forEach(([a, o], i) => {
      const p = q.push[i];
      if (a > .6 && Math.abs(o) < .45 * a) { p.on = true; p.peak = Math.max(p.peak, a); }
      else if (p.on && a < .5) {
        p.on = false; p.n++; p.list.push(p.peak); if (p.list.length > 40) p.list.shift(); if (p.peak >= .99) p.full++; p.peak = 0;
        const m = Math.max(...p.list);
        if (p.list.length >= 40 && m < .97 && q.push[(i + 2) % 4].full >= 5)
          raise('reach' + k + i, m < .92 ? 2 : 1, 'reach', W().side[k], W().dir[i], pc(m));
      }
    });
  }

  function pulls(i, z) {
    const q = trig[i]; q.low[0] = Math.min(q.low[0], z);
    if (z > .5) { q.on = true; q.peak = Math.max(q.peak, z); }
    else if (q.on && z < .3) { q.on = false; q.n++; q.pulls[0]++; q.list.push(q.peak); if (q.list.length > 20) q.list.shift(); q.peak = 0;
      const m = Math.max(...q.list); if (q.list.length >= 20 && m < .97) raise('trig' + i, 1, 'trig', TRIG[i], pc(m), i === 1); }
  }

  function buttons(t, b) {
    for (let i = 0; i < BUTTONS; i++) {
      if (i === 6 || i === 7) continue;
      const q = btn[i], d = !!(b >> i & 1), gap = t - q.held; if (d) q.held = t; if (d === q.down) continue; q.down = d;
      if (!d) continue; q.n++;                             // gap: since it was last seen pressed, so a pause in reading cannot fake a bounce
      if (gap >= 32 || rate < 100 || t - mud < 80) continue;
      q.hits.push(t); while (t - q.hits[0] > 30 * MIN) q.hits.shift();
      if (q.hits.length >= 3) raise('btn' + i, 2, 'btn2', opt.button(i), q.hits.length, i === 0);
      else raise('btn' + i, 1, 'btn1', opt.button(i));
    }
  }

  function everySecond(t) {
    for (const k of ['L', 'R']) { const q = st[k]; let shaky = 0;
      for (const a of q.ax) { if (a.sd.length >= 80 && pick(a.sd, .5) >= .009) shaky = 1; a.sd.length = 0; }
      if (shaky) { q.jit.push(t); while (t - q.jit[0] > 5 * MIN) q.jit.shift(); if (q.jit.length >= 8) raise('jit' + k, 2, 'jitter', W().side[k]); }
    }
    const b = Math.floor((t - first) / MIN); if (b !== bucket) { bucket = b;                 // did the trigger ever get back to zero?
      trig.forEach((q, i) => { const low = Math.min(...q.low), n = q.pulls[0] + q.pulls[1] + q.pulls[2];
        if (b >= 3 && n >= 10 && low > .02 && low < 1) raise('hang' + i, 2, 'hang', TRIG[i], pc(low), i === 1);
        q.low = [9, q.low[0], q.low[1]]; q.pulls = [0, q.pulls[0], q.pulls[1]]; }); }
  }

  function feed(s) {
    const t = s.t; if (first === null) { first = sec = activeAt = t; }
    const hole = last ? t - last : 0; if (s.exact) air.on = !!s.radio; timed = s.timed || cable;
    if (s.exact && !conn.goneAt && hole < 1000) {
      if (s.radio) { if (s.late > 40 || hole > 40) stall(t, Math.max(s.late, hole > 40 ? hole : 0)); }
      else if (hole > 40) { conn.gaps.push(t); while (t - conn.gaps[0] > 10 * MIN) conn.gaps.shift(); if (conn.gaps.length >= 5) raise('gaps', 1, 'gaps'); }
    }
    if (s.squeezed || (!timed && s.fresh && t - freshAt > 18)) mud = t;                  // a stall may lie right before this, nobody can tell
    if (last && t - last > 500) { activeAt = t; for (const k of ['L', 'R']) Object.assign(st[k], {from: t, lo: [9, 9], hi: [-9, -9], sum: [0, 0], n: 0, evAt: 0, R: []}); }
    last = t; if (s.fresh) { if (t - freshAt < 40) { chg.push(t - freshAt); if (chg.length > 400) chg.shift(); } freshAt = t; }
    if (t - sec >= 1000) { sec = t; if (chg.length > 60) { rate = 1000 / Math.max(.5, pick(chg, .15)); cable = chg.filter(d => Math.abs(d - 4 * Math.round(d / 4)) < .6).length > .8 * chg.length; } everySecond(t); }
    if (s.b || s.z[0] > .05 || s.z[1] > .05) activeAt = t;
    ['L', 'R'].forEach((k, j) => { const q = st[k], x = s.v[2 * j], y = s.v[2 * j + 1];
      if (s.fresh || rate >= 150) for (const i of [0, 1]) { const a = q.ax[i], v = s.v[2 * j + i], g = glitch(a, t, v), J = a.J; if (g && t - mud > 80) hit(k, i, t, g);
        if (J.length && t - J[J.length - 1][0] < 3.4) continue; J.push([t, v]); if (J.length > 3) J.shift();       // jitter: a look every 4 ms, however many there are
        if (J.length === 3 && J[2][0] - J[0][0] < 13) a.sd.push(Math.abs(J[1][1] - (J[0][1] + J[2][1]) / 2)); }
      rest(k, q, t, x, y); reach(k, q, x, y);
      if (Math.abs(x - q.anchor[0]) > .15 || Math.abs(y - q.anchor[1]) > .15) { q.anchor = [x, y]; activeAt = t; } });
    pulls(0, s.z[0]); pulls(1, s.z[1]); buttons(t, s.b);
  }
  function gone(t) { if (!conn.goneAt) conn.goneAt = t; }
  function back(t) { if (!conn.goneAt) return; const d = t - conn.goneAt; conn.goneAt = 0; conn.lost++; last = t;
    for (const k of ['L', 'R']) for (const a of st[k].ax) { a.T.length = a.V.length = a.J.length = 0; a.i = 0; }
    if (d < MIN) { level.conn = 0; raise('conn', 2, 'conn', Math.max(1, Math.round(d / 1000)), air.on); } }

  function state() {                                       // everything the board shows: value, how much it rests on, verdict
    const lv = (key, ok) => level[key] ? level[key] : ok ? 0 : -1, out = {hz: Math.round(rate), idle: last - activeAt, minutes: first === null ? 0 : (last - first) / MIN,
      conn: {lost: conn.lost, gaps: conn.gaps.length, late: air.hits.length, worst: air.hits.length ? Math.round(Math.max(...air.hits.map(p => p[1]))) : 0, level: Math.max(level.conn || 0, level.gaps || 0, level.air || 0)}};
    for (const k of ['L', 'R']) { const q = st[k], o = offset(q), g = q.ax[0].hits.length + q.ax[1].hits.length, m = out.minutes, ends = q.push.map(p => p.list.length ? Math.max(...p.list) : null);
      out[k] = {off: {v: o, n: q.rests, level: Math.max(lv('off' + k, q.ev.length >= 4), level['scat' + k] || -1)}, glitch: {v: g, level: Math.max(level['glitch' + k + 0] || 0, level['glitch' + k + 1] || 0) || (m >= 3 ? 0 : -1)}, jitter: {v: q.jit.length, level: lv('jit' + k, m >= 1 && rate >= 100)},
        reach: {v: ends.some(e => e == null) ? null : Math.min(...ends), n: q.push.reduce((a, p) => a + p.n, 0), level: Math.max(...[0, 1, 2, 3].map(i => level['reach' + k + i] || 0)) || (q.push.every(p => p.n >= 10) ? 0 : -1)}}; }
    out.trig = trig.map((q, i) => ({v: q.list.length ? Math.max(...q.list) : null, n: q.n, level: Math.max(level['trig' + i] || 0, level['hang' + i] || 0) || (q.n >= 20 ? 0 : -1)}));
    const bad = btn.map((q, i) => ({i, n: q.hits.length, level: level['btn' + i] || 0})).filter(q => q.level).sort((a, b) => b.level - a.level || b.n - a.n), all = btn.reduce((a, q) => a + q.n, 0);
    out.btn = {bad, n: all, level: bad.length ? bad[0].level : all >= 30 ? 0 : -1};
    return out;
  }
  const rests = k => st[k].ev.slice(-120).map(e => [+((e.t - first) / MIN).toFixed(1), Math.round(e.x * 1000), Math.round(e.y * 1000)]);
  return {feed, gone, back, state, detail: () => ({snips, rests: {L: rests('L').flat(), R: rests('R').flat()}})};
}
if (typeof module !== 'undefined') module.exports = {makeWatch};
