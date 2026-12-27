/* The page itself: reading the controller, drawing, the guided test and live mode.
   Texts are in words.js, the live detection in watch.js, saving and everything around the page in host.js. */
{
const $ = id => document.getElementById(id);
const clamp = v => Math.max(0, Math.min(1, v));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const r3 = v => Math.round(v * 1000) / 1000;
let W = WORDS.en;                                          // the texts in the language chosen
const pc = v => W.pc(v);
const sg = v => { const n = Math.round(v * 100); return (n < 0 ? '−' : n > 0 ? '+' : '') + W.pc(Math.abs(n) / 100); };
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const TAU = 2 * Math.PI;
const SIDE = {L: {ax: 0, bit: 10, key: 'L3'}, R: {ax: 2, bit: 11, key: 'R3'}};
// [good up to, clearly bad above, end of the scale]
const LIM = {off: [.06, .12, .24], noise: [.03, .08, .16], ret: [.08, .15, .3], jump: [.5, 2.5, 6], miss: [.03, .1, .2]};
const STEPS = [['rest', ''], ['flick', 'L'], ['circle', 'L'], ['click', 'L'], ['flick', 'R'], ['circle', 'R'], ['click', 'R']]
  .map(([kind, k]) => ({kind, k, id: k ? kind + '-' + k : kind}));

// Readings come from the browser (src 'pad') or from the raw reports that the host may offer (src 'hid'). via: 'usb', 'bt' or 'bt-short', if known.
let src = '', who = '', via = '', pad = null, now = null, stamp = 0, last = 0, got = 0, began = 0, lostAt = 0, grace = 0;
let at = -1, step = null, rec = null, raws = [], run = null, shown = null, timer = 0, note = '', over = null;
let live = null;
const trace = {L: [], R: []}, set = {dz: .1, pause: true, buzz: true, tone: true, auto: false};
const mode = () => document.body.dataset.state;

/* ---------- drawing ---------- */
const disc = (g, x, y, r, f) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fillStyle = f; g.fill(); };
const ring = (g, x, y, r, s, w = 1) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.strokeStyle = s; g.lineWidth = w; g.stroke(); };
function dial(c, o) {
  const w = c.clientWidth; if (!w) return;
  const q = Math.min(2, devicePixelRatio || 1), px = Math.round(w * q);
  if (c.width !== px) c.width = c.height = px;
  const g = c.getContext('2d'), m = w / 2, z = o.zoom || 1, U = m * .64 * z, X = x => m + x * U;
  g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, w, w);
  const bz = g.createLinearGradient(0, 0, w, w); bz.addColorStop(0, '#fdfdfc'); bz.addColorStop(1, '#878b90');
  disc(g, m, m, m - .5, bz); disc(g, m, m, m * .955, '#0f1011');
  g.save(); g.beginPath(); g.arc(m, m, m * .955, 0, TAU); g.clip();
  g.strokeStyle = '#ffffff1f'; g.lineWidth = 1; g.beginPath(); g.moveTo(m, 0); g.lineTo(m, w); g.moveTo(0, m); g.lineTo(w, m); g.stroke();
  ring(g, m, m, m * .64, '#ffffff4d'); ring(g, m, m, (o.tol || LIM.off[0]) * U, '#ffffff4d');
  if (o.cap && z === 1) {                                  // the stick itself
    const x = X(o.x), y = X(o.y), r = m * .33, lit = (a, b, s) => { const l = g.createLinearGradient(x - s, y - s, x + s, y + s); l.addColorStop(0, a); l.addColorStop(1, b); return l; };
    disc(g, x + m * .03, y + m * .05, r, '#00000080');
    disc(g, x, y, r, lit('#4b4f54', '#1b1d1f', r)); disc(g, x, y, r * .8, lit('#1c1e20', '#34373b', r * .8)); ring(g, x, y, r * .9, '#ffffff14', r * .05);
  }
  if (o.reach) {
    g.beginPath(); let first = true;
    o.reach.forEach((r, j) => { if (!r) return; const a = (j + .5) / 72 * TAU - Math.PI, x = X(Math.cos(a) * r), y = X(Math.sin(a) * r); first ? g.moveTo(x, y) : g.lineTo(x, y); first = false; });
    if (o.closed) { g.closePath(); g.fillStyle = '#ffffff14'; g.fill(); }
    g.strokeStyle = '#f4f4f2'; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke();
  }
  if (o.trace) { const T = o.trace, e = T.length; g.lineWidth = 2; g.lineCap = 'round'; g.strokeStyle = '#ff4f00';
    for (let j = 1; j < e; j++) { g.globalAlpha = j / e * .8; g.beginPath(); g.moveTo(X(T[j-1][1]), X(T[j-1][2])); g.lineTo(X(T[j][1]), X(T[j][2])); g.stroke(); } g.globalAlpha = 1; }
  const hold = (x, y) => { const r = Math.hypot(x, y) * U, k = r > m * .88 ? m * .88 / r : 1; return [m + x * U * k, m + y * U * k]; };
  (o.pts || []).forEach(p => { const [x, y] = hold(p[0], p[1]); disc(g, x, y, 5, '#f4f4f2'); });
  if (o.x != null) { const [x, y] = hold(o.x, o.y); g.strokeStyle = '#ff4f0066'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, w); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); disc(g, x, y, Math.max(5, m * .035), '#ff4f00'); }
  g.lineCap = 'butt'; g.lineWidth = Math.max(4, m * .045);
  (o.arcs || []).forEach(([a, b, on]) => { if (b <= a) return; g.beginPath(); g.arc(m, m, m * .885, a / 360 * TAU, b / 360 * TAU); g.strokeStyle = on ? '#ff4f00' : '#ffffff33'; g.stroke(); });
  g.restore();
}

/* ---------- the four exercises of the guided test ---------- */
const lap = p => [[-90, 270, 0], [-90, -90 + 360 * p, 1]];
const span = a => Math.max(...a) - Math.min(...a);
function jumps(d, i) {                                     // separate glitches on one axis while circling
  const o = i & 2, gone = []; let from = null;             // spans in which the thumb let go are left out
  for (const s of d) { if (Math.hypot(s.v[o], s.v[o + 1]) < .5) from ??= s.t; else { if (from !== null && s.t - from > 250) gone.push([from - 150, s.t + 150]); from = null; } }
  if (from !== null) gone.push([from - 150, Infinity]);
  let n = 0, seen = -1e9;
  for (let a = 1; a < d.length; a++) {
    const t = d[a].t, dt = t - d[a-1].t; if (gone.some(q => t > q[0] && t < q[1])) continue;
    let hit = dt < 25 && Math.abs(d[a].v[i] - d[a-1].v[i]) > Math.max(.22, dt * .02);
    if (!hit) { const w = [];                               // compared with the middle value around it. That needs both sides, next to a gap it lies off
      for (let b = a; b >= 0 && t - d[b].t <= 35; b--) w.push(d[b].v[i]); const past = w.length; for (let b = a + 1; b < d.length && d[b].t - t <= 35; b++) w.push(d[b].v[i]);
      if (past > 2 && w.length > past + 1) { w.sort((p, q) => p - q); hit = Math.abs(d[a].v[i] - w[w.length >> 1]) > .14; } }
    if (hit) { if (t - seen > 120) n++; seen = t; }
  }
  return n;
}
const make = {
  rest() {
    let from = performance.now() + 4000, again = 0, lo, hi, sum, n;
    const zero = () => { lo = [9, 9, 9, 9]; hi = [-9, -9, -9, -9]; sum = [0, 0, 0, 0]; n = 0; }; zero();
    return {
      cue: () => W.test.rest,
      hint: t => t < from ? (again ? W.test.moved : '') + W.test.starts(Math.ceil((from - t) / 1000)) : W.test.still,
      part: t => clamp((t - from) / 5000), wait: t => t < from, arcs: t => lap(clamp((t - from) / 5000)),
      feed(s) {
        if (s.t < from) return;
        s.v.forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); sum[i] += v; }); n++;
        if (again < 2 && hi.some((h, i) => h - lo[i] > .5)) { again++; from = s.t + 3000; zero(); rec = []; return; }
        if (s.t - from < 5000) return;
        const q = o => ({rest: [r3(sum[o] / n), r3(sum[o+1] / n)], noise: [r3(hi[o] - lo[o]), r3(hi[o+1] - lo[o+1])]});
        done({L: q(0), R: q(2)});
      }
    };
  },
  flick(k) {
    const o = SIDE[k].ax, c = run[k].rest || [0, 0], hits = [0, 0, 0, 0], pts = [];
    let out = null, rel = 0, tail = [], slow = 0, slowAt = -1e9;
    const dir = (x, y) => Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : (y > 0 ? 2 : 0);
    const res = () => ({[k]: {pts, ret: [r3(span(pts.map(p => p[0]))), r3(span(pts.map(p => p[1])))]}});
    return {
      cue: () => W.test.flick[k],
      hint: t => t - slowAt < 2500 ? W.test.slow : W.test.twice(W.dir.map((d, i) => d + ' ' + hits[i] + '/2').join(', ')),
      part: () => hits.reduce((a, b) => a + b) / 8,
      arcs: () => hits.flatMap((h, i) => [[90 * i - 128, 90 * i - 93, h > 0], [90 * i - 87, 90 * i - 52, h > 1]]),
      partial: () => pts.length > 2 ? res() : null,
      feed(s) {
        const x = s.v[o] - c[0], y = s.v[o+1] - c[1], r = Math.hypot(x, y);
        if (rel) {
          if (r > .6) { out = {r, d: dir(x, y), t: s.t}; rel = 0; return; }
          tail.push(s); while (s.t - tail[0].t > 150) tail.shift();
          if (s.t - rel < 350) return;
          const xs = tail.map(q => q.v[o]), ys = tail.map(q => q.v[o+1]);
          if (Math.max(span(xs), span(ys)) > .06 && s.t - rel < 900) return;
          if (hits[out.d] < 2) { hits[out.d]++; pts.push([xs, ys].map(a => r3(a.reduce((p, q) => p + q) / a.length))); }
          out = null; rel = 0;
          if (hits.every(h => h > 1)) done(res());
        } else if (out) {
          if (r >= out.r - .12) { out.t = s.t; out.d = dir(x, y); out.r = Math.max(out.r, r); }
          else if (r < out.r - .45) {
            if (s.t - out.t > 110 && slow < 4) { slow++; slowAt = s.t; out = null; } else { rel = s.t; tail = []; }
          }
        } else if (r > .6) out = {r, d: dir(x, y), t: s.t};
      }
    };
  },
  circle(k) {
    const o = SIDE[k].ax, reach = Array(72).fill(0), ends = [0, 0, 0, 0], hist = [];
    let d = null, t0 = 0, a0 = null, sum = 0, fast = -1e9;
    const res = () => ({[k]: {reach: reach.map(r3), ends: ends.map(r3), jump: [jumps(d, o), jumps(d, o + 1)], lap: r3((d[d.length-1].t - d[0].t) / 1000 / Math.max(.1, Math.abs(sum) / TAU))}});
    return {
      cue: () => W.test.circle[k],
      hint: t => t - fast < 1500 ? W.test.fast : W.test.hold,
      part: () => clamp(Math.abs(sum) / 3 / TAU), arcs: () => lap(clamp(Math.abs(sum) / 3 / TAU)), reach,
      partial: () => d && d.length > 9 && d[d.length-1].t - d[0].t > 3000 ? res() : null,
      feed(s) {
        if (s.squeezed) return;                             // piled up over Bluetooth, would look like a jump
        const x = s.v[o], y = s.v[o+1], r = Math.hypot(x, y);
        if (!d) { if (r < .6) { t0 = 0; return; } t0 = t0 || s.t; if (s.t - t0 < 200) return; d = []; }
        if (d.length < 15000) d.push(s);
        [-y, x, y, -x].forEach((v, i) => { ends[i] = Math.max(ends[i], Math.min(1, v)); });
        if (r < .5) { a0 = null; return; }
        const a = Math.atan2(y, x), j = Math.floor((a + Math.PI) / TAU * 72) % 72;
        reach[j] = Math.max(reach[j], r);
        if (a0 !== null) { const q = a - a0; sum += q - Math.round(q / TAU) * TAU; }
        a0 = a;
        hist.push([s.t, sum]); while (s.t - hist[0][0] > 500) hist.shift();
        if (s.t - hist[0][0] > 400 && Math.abs(sum - hist[0][1]) / TAU / .5 > 1) fast = s.t;
        if (Math.abs(sum) >= 3 * TAU) done(res());
      }
    };
  },
  click(k) {
    const b = SIDE[k].bit, res = () => ({[k]: {click: [n, bounce]}});
    let n = 0, bounce = 0, was = false, up = -1e9;
    return {
      cue: () => W.test.click[k], hint: () => W.test.count(n), skipText: () => W.test.noClick,
      part: () => clamp(n / 5), arcs: () => [0, 1, 2, 3, 4].map(i => [72 * i - 87, 72 * i - 21, i < n]), partial: res,
      feed(s) {
        const d = !!(s.b >> b & 1);
        if (d && !was) { if (s.t - up < 45) bounce++; else n++; }
        if (!d && was) up = s.t;
        was = d;
        if (n >= 5 && !was && s.t - up > 600) done(res());
      }
    };
  }
};

/* ---------- running the guided test ---------- */
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
function pack(id, d) {                                     // raw samples, small enough for one document
  const t = new Uint8Array(d.length), v = new Uint8Array(d.length * 5);
  d.forEach((s, j) => { t[j] = j ? Math.min(255, Math.round((s.t - d[j-1].t) * 2)) : 0;
    for (let a = 0; a < 4; a++) v[j * 5 + a] = Math.max(0, Math.min(255, Math.round((s.v[a] + 1) * 127.5)));
    v[j * 5 + 4] = s.b >> 10 & 3; });
  return {step: id, n: d.length, dt: b64(t), v: b64(v), fmt: 'dt u8 in 0.5 ms; v u8 x5: lx ly rx ry (0..255 = -1..1), buttons bit0 L3 bit1 R3'};
}
const pip = (id, s) => { const e = document.querySelector('[data-p="' + id + '"]'); if (e) e.dataset.s = s; };
// Not for PlayStation pads: a DualSense does not vibrate from Chrome on Windows, and over Bluetooth the command can take the controller away from the game.
const canBuzz = () => !!pad?.vibrationActuator && !/054c|dualsense|dualshock/i.test(pad.id);
const buzz = () => { if (canBuzz()) try { pad.vibrationActuator.playEffect?.('dual-rumble', {duration: 140, strongMagnitude: .5, weakMagnitude: .5})?.catch?.(() => {}); } catch (e) {} };
const radio = () => via.startsWith('bt');
const state = s => { document.body.dataset.state = s; paint(); };
function paint() {
  const s = mode(), loose = !!host.direct && src === 'pad', T = {none: host.direct ? W.cue.noneDirect : W.cue.none, blocked: W.cue.blocked, ready: W.cue.ready, done: W.cue.done, over: over && [W.cue.over, over.title, over.text]}[s];
  if (T) { $('num').textContent = T[0]; $('cue').textContent = T[1]; $('hint').textContent = (s !== 'over' && s !== 'blocked' && note && W.note[note]) || T[2] + (s === 'ready' && loose ? W.cue.radio : ''); }
  if (s === 'test') { $('num').textContent = W.cue.step(at + 1, STEPS.length); $('cue').textContent = step ? step.cue() : W.cue.next; if (!step) $('hint').textContent = ''; }
  const free = !!src && (s === 'ready' || s === 'done' || s === 'over');
  $('watch').hidden = $('go').hidden = !free; $('go').textContent = s === 'done' ? W.again : W.go; $('watch').textContent = W.watch; $('seen').textContent = W.seen;
  $('stop').hidden = s !== 'test' && s !== 'live'; $('stop').textContent = s === 'live' ? W.stopLive : W.stopTest;
  $('skip').hidden = !(s === 'test' && step && step.kind !== 'rest'); $('skip').textContent = step && step.skipText ? step.skipText() : W.skip;
  $('direct').hidden = !host.direct || !(s === 'none' || s === 'ready' && loose || s === 'live' && !src); $('direct').textContent = W.direct; $('direct').className = s === 'none' ? '' : 'quiet';
  $('buzzRow').hidden = !canBuzz(); $('seen').hidden = !(live && live.alarm); $('bar').hidden = s !== 'test';
  document.querySelector('.cue').classList.toggle('alarm', !!(live && live.alarm));
  $('board').hidden = s !== 'live' && s !== 'over'; $('result').hidden = !shown || s === 'live' || s === 'over' || s === 'test';
  for (const k of 'LR') $('fig' + k).classList.toggle('dim', !!(step && step.k && step.k !== k));
  $('link').className = src ? 'on' : ''; $('link').textContent = !src ? W.link.none : via ? (radio() ? W.link.bt : W.link.usb) : /054c|dualsense/i.test(who) ? W.link.sony : W.link.other;
  if (host.paint) host.paint();
}
function begin() {
  if (!src || step || live) return;
  clearTimeout(timer); note = ''; raws = []; at = -1; got = 0; began = performance.now();
  run = {id: Date.now().toString(36), at: new Date().toISOString(), pad: who, L: {}, R: {}, skip: []};
  STEPS.forEach(s => pip(s.id, '')); document.body.dataset.state = 'test'; next();
}
function next() {
  at++; if (at >= STEPS.length) return end();
  const p = STEPS[at]; rec = []; step = Object.assign(make[p.kind](p.k), p, {since: performance.now()});
  document.body.dataset.step = p.id; pip(p.id, 'on'); paint();
}
function done(res) {
  const s = step; step = null; raws.push(pack(s.id, rec)); rec = null;
  for (const k in res) Object.assign(run[k], res[k]);
  document.body.dataset.step = ''; pip(s.id, 'ok'); paint(); buzz(); timer = setTimeout(next, 900);
}
function skip() {
  if (!step || step.kind === 'rest') return;
  const r = step.partial && step.partial(); if (r) return done(r);
  run.skip.push(step.id); pip(step.id, 'no'); step = null; rec = null; document.body.dataset.step = ''; paint(); timer = setTimeout(next, 300);
}
function halt(why) { clearTimeout(timer); step = null; rec = null; run = null; note = why || ''; document.body.dataset.step = ''; STEPS.forEach(s => pip(s.id, '')); state(src ? 'ready' : 'none'); }
function end() {
  run.hz = Math.round(got / (performance.now() - began) * 1000);
  const r = run; run = null; note = ''; show(r); state('done'); minis(); save(r, raws);
  $('result').scrollIntoView({behavior: calm ? 'auto' : 'smooth', block: 'start'});
}

/* ---------- readings ---------- */
function arrive(kind, id, plain, way) {
  src = kind; who = id; via = way || ''; lostAt = 0;
  if (live) { live.w.back(performance.now()); paint(); return beat(true); }
  note = /xinput|xbox/i.test(id) ? 'xbox' : plain ? 'plain' : '';
  if (mode() === 'none' || mode() === 'blocked') state('ready'); else paint();
  if (set.auto && mode() === 'ready') goLive();
}
function leave() {
  src = ''; now = null;
  if (live) { live.w.gone(performance.now()); paint(); return beat(true); }
  if (mode() === 'test') halt('lost');
  else if (mode() === 'ready') state('none'); else paint();
}
function take(s) {
  now = s; got++;
  if (live) return live.w.feed(s);
  for (const k of 'LR') { const o = SIDE[k].ax, T = trace[k]; if (T.length && s.t - T[T.length - 1][0] < 3) continue; T.push([s.t, s.v[o], s.v[o+1]]); while (s.t - T[0][0] > 900) T.shift(); }
  if (step) { if (rec.length < 12000 && !(step.wait && step.wait(s.t))) rec.push(s); step.feed(s); }
}
function tick() {
  if (document.hidden) return;                             // a browser stops updating then, what it returns is old
  let all; try { all = Array.from(navigator.getGamepads ? navigator.getGamepads() : []); } catch (e) { clearInterval(clock); if (!src) state('blocked'); return; }
  all = all.filter(p => p && p.connected && p.axes.length > 3);
  const p = all.find(p => /054c|dualsense|dualshock/i.test(p.id)) || all[0] || null, t = performance.now(); pad = p;
  if (src === 'hid') return;                               // the background reader is faster and does not need the window
  if (!p) { if (src === 'pad' && t > grace) { lostAt = lostAt || t; if (t - lostAt > 250) leave(); } return; }
  lostAt = 0; if (src !== 'pad' || who !== p.id) arrive('pad', p.id, p.mapping !== 'standard');
  const novel = p.timestamp !== stamp;                     // it moves only when a value changed, so every look counts as a reading
  let when = novel && Math.abs(p.timestamp - t) < 60 ? p.timestamp : t; if (when <= last) when = last + .01;
  stamp = p.timestamp; last = when;
  let b = 0; p.buttons.forEach((q, i) => { if (q.pressed && i < 18) b |= 1 << i; });
  take({t: when, v: [p.axes[0], p.axes[1], p.axes[2], p.axes[3]], z: [6, 7].map(i => p.buttons[i] ? p.buttons[i].value : 0), b, fresh: novel});
}
let slowText = 0;
function frame() {
  const t = performance.now(), z = step && step.kind === 'rest' ? 5 : 1;
  if (!document.hidden && !host.asleep) {
    for (const k of 'LR') {
      const o = SIDE[k].ax, x = now ? now.v[o] : 0, y = now ? now.v[o+1] : 0, mine = step && (!step.k || step.k === k);
      dial($('c' + k), {x, y, zoom: z, cap: true, tol: live && set.dz, trace: live ? null : trace[k], arcs: mine && step.arcs ? step.arcs(t) : [[-90, 270, 0]], reach: mine ? step.reach : null});
    }
    if (t - slowText > 100) { slowText = t;
      for (const k of 'LR') { const o = SIDE[k].ax; $('n' + k).textContent = (z > 1 ? W.zoom : '') + W.xy(sg(now ? now.v[o] : 0), sg(now ? now.v[o+1] : 0)); }
      if (step) { const h = t - step.since > 30000 && step.kind !== 'rest' ? W.test.stuck : step.hint(t); if ($('hint').textContent !== h) $('hint').textContent = h; }
    }
    if (step) $('bar').firstElementChild.style.width = step.part(t) * 100 + '%';
  }
  if (live) setTimeout(frame, 100); else requestAnimationFrame(frame);   // ten pictures a second beside a game are plenty
}

/* ---------- live, beside the game ---------- */
const hm = d => d.toLocaleTimeString(W.locale, {hour: '2-digit', minute: '2-digit'});
let ac = null, beatAt = 0, chain = Promise.resolve();
function sound(quiet) { try { ac = ac || new AudioContext(); ac.resume(); if (quiet) return;
  [0, .24].forEach(d => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + d; o.frequency.value = 740; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .18); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .2); }); } catch (e) {} }
function goLive() {
  if (!src || step || live) return;
  clearTimeout(timer); if (set.tone) sound(true);
  live = {id: Date.now().toString(36), at: new Date(), log: [], wait: [], alarm: null, blind: 0, hidAt: 0, saved: performance.now(), dirty: false};
  live.w = makeWatch({deadzone: () => set.dz, words: () => W, button: i => (/xinput|xbox/i.test(who) ? W.btnXbox : W.btn)[i], raise: noticed}); trace.L = []; trace.R = [];
  drawLog(); state('live'); beat(true); scrollTo({top: 0});
}
function noticed(i) {
  if (host.direct && src === 'pad' && !i.timed && /^glitch/.test(i.key)) i.fix += W.live.radio;   // not clearly a cable, and read this way a stalling link looks the same
  live.log.unshift({at: new Date(), key: i.key, level: i.level, title: i.title, text: i.text, fix: i.fix}); live.dirty = true; drawLog();
  if (i.level > 1) { live.wait.push(Object.assign({since: performance.now()}, i)); if (!set.pause) tell(); }
}
function tell() {
  const l = live.wait.splice(0); if (!l.length) return;
  live.alarm = l[l.length - 1]; paint();
  if (set.buzz) { buzz(); setTimeout(buzz, 340); }
  if (set.tone) sound();
  host.notify(l.map(i => i.title + '. ' + i.fix).join(' ').slice(0, 290));
}
const onStick = l => l.some(i => /^(glitch|off|scat|reach|jit)/.test(i.key || ''));  // then the guided test can tell more
function beat(must) {                                      // twice a second: verdict, board, pause check
  if (!live) return; const t = performance.now(); if (must !== true && t - beatAt < 450) return; beatAt = t;
  const N = W.live, s = live.w.state(), min = Math.max(0, s.minutes - live.blind), blindRate = s.minutes > 1 && s.hz > 0 && s.hz < 100;
  if (live.wait.length && (s.idle > 3000 || t - live.wait[0].since > 360000 || !src)) tell();
  const row = (n, lv, sub) => '<li class="l' + lv + '"><span>' + n + '</span><em>' + W.live.level[lv + 1] + '</em><small>' + sub + '</small></li>';
  const put = (id, h) => { if ($(id).innerHTML !== h && $(id).dataset.h !== h) { $(id).innerHTML = h; $(id).dataset.h = h; } };
  for (const k of 'LR') { const q = s[k];
    put('b' + k, row(N.rest, q.off.level, q.off.v == null ? N.restNone : N.restAt(pc(q.off.v), q.off.n))
      + row(N.drop, q.glitch.level, q.glitch.v ? N.dropAt(q.glitch.v) : N.nil)
      + row(N.jit, q.jitter.level, blindRate ? N.few : q.jitter.v ? N.jitAt(q.jitter.v) : N.nilJit)
      + row(N.reach, q.reach.level, q.reach.v == null ? N.reachNone : N.reachAt(pc(q.reach.v)))); }
  const b = s.btn.bad, X = /xinput|xbox/i.test(who) ? W.btnXbox : W.btn;
  put('bT', row(X[6] + ' / ' + X[7], Math.max(...s.trig.map(q => q.level)), s.trig.map((q, i) => q.v == null ? N.trigNone(X[6 + i]) : N.trigAt(X[6 + i], pc(q.v))).join(', '))
    + row(N.btn, blindRate ? -1 : s.btn.level, blindRate ? N.few : b.length ? b.map(q => N.btnBad(X[q.i], q.n)).join(', ') : N.btnOk(s.btn.n))
    + row(N.conn, s.conn.level, s.conn.lost ? N.connLost(s.conn.lost) : s.conn.late ? N.connLate(s.conn.late, s.conn.worst) : s.conn.gaps ? N.connGaps(s.conn.gaps) : N.connOk)
    + row(N.rate, s.hz === 0 ? -1 : s.hz < 100 ? 1 : 0, s.hz ? N.rateAt(s.hz) : N.rateNone));
  const all = [s.L, s.R].flatMap(q => [q.off.level, q.glitch.level, q.jitter.level, q.reach.level]).concat(s.trig.map(q => q.level), s.btn.level), soft = live.log.find(i => i.level === 1), bad = live.log.filter(i => i.level > 1), a = live.alarm;
  $('num').textContent = N.since(hm(live.at)) + (live.wait.length ? N.waits : '');
  const say = !src ? (radio() ? N.goneRadio : N.gone)
    : a ? [a.title, a.text + ' ' + a.fix]
    : bad.length && !live.wait.length ? [N.known, N.told([...new Set(bad.map(i => i.title))].join(', ')) + (onStick(bad) ? N.toTest : N.toLog)]
    : min < 3 ? [N.start, (src === 'hid' || host.background ? N.free : N.see) + N.soon]
    : [all.every(v => v === 0) ? N.ok : N.okSoFar, N.none(Math.floor(min)) + (soft ? N.eye(soft.title) : '') + (live.blind >= 1 ? N.blind(Math.round(live.blind)) : '')];
  if ($('cue').textContent !== say[0]) $('cue').textContent = say[0]; if ($('hint').textContent !== say[1]) $('hint').textContent = say[1];
  if (live.dirty && t - live.saved > 60000 || t - live.saved > 600000) keep();
  host.status(!src ? 'gone' : a ? 'alarm' : 'ok', a ? a.title : '');
}
function drawLog() {
  const l = live ? live.log : []; $('log').textContent = '';
  const line = (time, lv, title, text) => { const li = document.createElement('li'), e = document.createElement('time'), d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); li.className = 'l' + lv; e.textContent = time; b.textContent = title; s.textContent = text; d.append(b, s); li.append(e, d); $('log').append(li); };
  if (!l.length) line('', 0, W.live.empty[0], W.live.empty[1]);
  l.slice(0, 30).forEach(i => line(hm(i.at), i.level, i.title, (i.text + ' ' + (i.fix || '')).trim()));
}
function keep() {                                          // summary plus the raw moments around each find, so that they can be checked later
  const l = live, s = l.w.state(); l.saved = performance.now(); l.dirty = false;
  const doc = {id: l.id, at: l.at.toISOString(), end: new Date().toISOString(), minutes: +s.minutes.toFixed(1), blind: +l.blind.toFixed(1), src, pad: who, dz: set.dz, state: s, log: l.log.slice(0, 60).map(i => ({at: i.at.toISOString(), key: i.key || '', level: i.level, title: i.title, text: i.text})), detail: l.w.detail()};
  chain = chain.then(() => host.saveLive(doc)).catch(() => {});
}
function stopLive() {
  if (!live) return; const N = W.live, s = live.w.state(), bad = live.log.filter(i => i.level > 1), m = Math.round(s.minutes);
  over = {title: bad.length ? [...new Set(bad.map(i => i.title))].slice(0, 2).join(', ') : s.minutes < 3 ? N.short : N.clean,
    text: N.ran(m) + (bad.length ? (onStick(bad) ? N.toTest : N.toLog).trim() : s.minutes < 3 ? N.longer : N.fine)};
  keep(); live = null; state('over'); host.status('off', '');
}
document.addEventListener('visibilitychange', () => {
  const t = performance.now(); if (document.hidden) { if (live) { live.hidAt = t; live.hidGot = got; } return; }
  grace = t + 1500; lostAt = 0; if (!live || !live.hidAt) return;
  const m = (t - live.hidAt) / 60000; live.hidAt = 0; if (m < .1 || !src || src === 'hid' && got - live.hidGot > m * 1200) return;   // raw reports keep coming in the background
  live.blind += m; live.log.unshift({at: new Date(), key: '', level: 0, title: W.live.covered[0], text: W.live.covered[1](m)}); drawLog(); beat(true);
});

/* ---------- settings and language ---------- */
const FIELD = {dz: 'dz', pause: 'sPause', buzz: 'sBuzz', tone: 'sTone', auto: 'sAuto'}; let touched = false;
function fill(v) {
  if (!v) return; if (v.dz >= .01 && v.dz <= .9) set.dz = Number(v.dz);
  for (const k of ['pause', 'buzz', 'tone', 'auto']) if (typeof v[k] === 'boolean') set[k] = v[k];
  $('dz').value = set.dz.toFixed(2); for (const k of ['pause', 'buzz', 'tone', 'auto']) $(FIELD[k]).checked = set[k];
}
for (const k in FIELD) $(FIELD[k]).onchange = e => {
  touched = true; if (k === 'dz') { const v = e.target.valueAsNumber; if (v >= .01 && v <= .9) set.dz = v; e.target.value = set.dz.toFixed(2); } else set[k] = e.target.checked;
  if (k === 'tone' && set.tone) sound(); const copy = Object.assign({}, set); chain = chain.then(() => host.saveSet(copy)).catch(() => {});
};
function speak(lang) {
  W = WORDS[lang] || WORDS.en; document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = W.page[e.dataset.t]; });
  document.querySelectorAll('[data-lang]').forEach(e => { e.setAttribute('aria-pressed', e.dataset.lang === lang); });
  ['cL', 'cR'].forEach((id, i) => $(id).setAttribute('aria-label', W.canvas[i])); $('paste').setAttribute('aria-label', W.save.paste);
  document.querySelectorAll('[data-only]').forEach(e => { e.hidden = e.dataset.only !== lang; });
  if (shown) show(shown); drawLog(); drawPast(); host.words(W); paint(); if (live) beat(true);
}
document.querySelectorAll('[data-lang]').forEach(e => { e.onclick = () => { try { localStorage.setItem('stick-lang', e.dataset.lang); } catch (x) {} speak(e.dataset.lang); }; });

/* ---------- diagnosis of the guided test ---------- */
const arr = a => Array.isArray(a) ? a.map(Number) : null;
function values(m) {
  const rest = arr(m.rest), noise = arr(m.noise), ret = arr(m.ret), jump = arr(m.jump), ends = arr(m.ends);
  return {off: rest && Math.hypot(...rest), noise: noise && Math.max(...noise), ret: ret && Math.max(...ret), jump: jump && jump[0] + jump[1], miss: ends && Math.max(0, ...ends.map(e => 1 - e))};
}
const level = (k, v) => v == null ? -1 : v > LIM[k][1] ? 2 : v > LIM[k][0] ? 1 : 0;
const ROWS = Object.keys(LIM);
function judge(m, k) {
  const D = W.result, v = values(m), l = {}, out = [], c = arr(m.click), big = a => Math.abs(a[0]) >= Math.abs(a[1]) ? 0 : 1, find = (t, s, f, cal) => out.push({t, s, f, cal});
  for (const q of ROWS) l[q] = level(q, v[q]);
  if (l.jump === 2 || l.noise === 2) {
    const j = l.jump === 2, a = W.axis[big(arr(j ? m.jump : m.noise))]; find(D.jump[0], (j ? D.jumpTurn(a, v.jump) : D.jumpRest(a, pc(v.noise))) + D.worn, D.jump[1](a));
  } else if (l.ret === 2) find(D.ret[0], D.ret[1](pc(v.ret)), D.ret[2]);
  else if (l.off === 2) { const r = arr(m.rest), a = big(r), d = W.dir[a ? (r[1] > 0 ? 2 : 0) : (r[0] > 0 ? 1 : 3)]; find(D.off[0], D.off[1](pc(Math.abs(r[a])), d), v.off > .3 ? D.off[3] : D.off[2], 1); }
  if (l.miss === 2) { const e = arr(m.ends), d = e.indexOf(Math.min(...e)); find(D.miss[0], D.miss[1](W.dir[d], pc(1 - e[d])), D.miss[2], 1); }
  if (c && (c[0] < 5 || c[1] > 1)) { const key = SIDE[k].key, q = c[0] === 0 ? D.clickNone(key) : c[0] < 5 ? D.clickSome(key, c[0]) : D.clickTwice(key); find(q[0], q[1], D.clickFix); }
  if (out.length) return {bad: 2, list: out, v, l};
  const soft = ROWS.filter(q => l[q] === 1);
  if (soft.length) { find(D.soft[0], D.soft[1](soft.map(q => D.name[q]).join(', ')), D.soft[2], 1); return {bad: 1, list: out, v, l}; }
  if (Object.values(l).every(q => q < 0)) find(...D.nothing); else find(D.fine[0], c && Object.values(l).every(q => q === 0) ? D.fine[1] : D.fine[2], D.fine[3]);
  return {bad: 0, list: out, v, l};
}
const when = s => { const d = new Date(s); return isNaN(d) ? '' : W.result.clock(d.toLocaleDateString(W.locale, {day: '2-digit', month: '2-digit', year: 'numeric'}), hm(d)); };
const headline = (a, b) => { const H = W.result.head; return a.bad > 1 && b.bad > 1 ? H.both : a.bad > 1 ? W.side.L + ': ' + a.list[0].t : b.bad > 1 ? W.side.R + ': ' + b.list[0].t : a.bad || b.bad ? H.soft : H.fine; };
function show(r) {
  shown = r; const J = {L: judge(r.L || {}, 'L'), R: judge(r.R || {}, 'R')};
  $('head').textContent = headline(J.L, J.R);
  $('meta').textContent = W.result.at(when(r.at), Number(r.hz) || 0);
  $('pair').innerHTML = ['L', 'R'].map(k => {
    const D = W.result, j = J[k], m = r[k] || {}, c = arr(m.click), V = D.level, tool = ' <a href="https://dualshock-tools.github.io/">' + esc(D.tool) + '</a>';
    return '<article' + (j.bad > J[k === 'L' ? 'R' : 'L'].bad ? ' class="first"' : '') + '><h3>' + W.side[k] + '</h3>' + j.list.map(f => '<p class="found' + (j.bad > 1 ? ' bad' : '') + '">' + esc(f.t) + '</p><p>' + esc(f.s) + '</p><p class="fix">' + (j.bad ? '<b>' + D.helps + '</b> ' : '') + esc(f.f) + (f.cal ? tool : '') + '</p>').join('')
      + '<div class="mini"><figure><canvas id="z' + k + '" role="img" aria-label="' + W.canvas[2] + '"></canvas><figcaption>' + D.zoomed + '</figcaption></figure><figure><canvas id="e' + k + '" role="img" aria-label="' + W.canvas[3] + '"></canvas><figcaption>' + D.edge + '</figcaption></figure></div><ul class="rows">'
      + ROWS.map(q => { const v = j.v[q], l = j.l[q], L = LIM[q]; return '<li class="l' + l + '"><span>' + D.name[q] + '</span><b>' + (v == null ? '–' : q === 'jump' ? v : pc(v)) + '</b><em>' + (l < 0 ? D.absent : V[l]) + '</em><i class="scale" style="--a:' + L[0] / L[2] * 100 + '%;--b:' + L[1] / L[2] * 100 + '%">' + (v == null ? '' : '<u style="left:' + clamp(v / L[2]) * 100 + '%"></u>') + '</i></li>'; }).join('')
      + '<li class="l' + (c && (c[0] < 5 || c[1] > 1) ? 2 : 0) + '"><span>' + D.click(SIDE[k].key) + '</span><b>' + (c ? D.of5(Math.min(5, c[0])) : '–') + '</b><em>' + (c ? V[c[0] < 5 || c[1] > 1 ? 2 : 0] : D.absent) + '</em></li></ul></article>';
  }).join('');
  $('paste').hidden = true; paint(); minis();
}
function minis() {
  if (!shown) return;
  for (const k of ['L', 'R']) { const m = shown[k] || {}, r = arr(m.rest), z = $('z' + k), e = $('e' + k); if (!z) continue;
    dial(z, {zoom: 5, x: r ? r[0] : null, y: r ? r[1] : null, pts: (m.pts || []).map(arr)}); dial(e, {reach: arr(m.reach) || [], closed: true}); }
}
function text(r) {                                         // plain English on purpose: it ends up in chats and bug reports
  const p = a => a ? 'x ' + Math.round(a[0] * 100) + '% y ' + Math.round(a[1] * 100) + '%' : '-', e = WORDS.en, keep = W; W = e;
  const out = ['Stick Drift Monitor, ' + r.at + ', ' + r.pad + ', ' + r.hz + ' readings/s'].concat(['L', 'R'].map(k => { const m = r[k] || {}, j = judge(m, k);
    return e.side[k] + ': ' + j.list.map(f => f.t).join(' + ') + ' | rest ' + p(m.rest) + ' | jitter ' + p(m.noise) + ' | spread ' + p(m.ret) + ' | jumps ' + (m.jump ? 'x ' + m.jump[0] + ' y ' + m.jump[1] : '-') + ' | reach up/right/down/left ' + (m.ends ? m.ends.map(v => Math.round(v * 100) + '%').join(' ') : '-') + ' | clicks ' + (m.click ? m.click[0] + '/5, doubled ' + m.click[1] : '-'); })).join('\n');
  W = keep; return out;
}

/* ---------- earlier sessions ---------- */
let runs = [], lives = [];
async function save(r, raw) {
  $('saved').textContent = W.save.busy; let how = 'none'; try { how = await host.saveRun(r, raw); } catch (e) {}
  $('saved').textContent = W.save[how] || W.save.none;
}
function drawPast() {
  const all = runs.map(r => ({at: r.at, r})).concat(lives.map(l => ({at: l.at, l}))).sort((a, b) => a.at < b.at ? 1 : -1).slice(0, 10);
  $('past').hidden = !all.length; $('runs').textContent = '';
  for (const q of all) {
    const li = document.createElement('li'), b = document.createElement(q.r ? 'button' : 'div'), add = (tag, t) => { const e = document.createElement(tag); e.textContent = t; b.append(e); };
    add('time', when(q.at));
    if (q.r) { add('span', W.page.left + ': ' + judge(q.r.L, 'L').list[0].t); add('span', W.page.right + ': ' + judge(q.r.R, 'R').list[0].t);
      b.onclick = () => { if (live || step) return; if (mode() === 'over') state(src ? 'ready' : 'none'); show(q.r); $('saved').textContent = ''; $('result').scrollIntoView({behavior: calm ? 'auto' : 'smooth'}); }; }
    else { const bad = [...new Set((Array.isArray(q.l.log) ? q.l.log : []).filter(i => i.level > 1).map(i => String(i.title)))]; add('span', W.live.row(Math.max(1, Math.round(Number(q.l.minutes) || 0)), bad.length ? bad.join(', ') : W.live.rowNone)); }
    li.append(b); $('runs').append(li);
  }
}

async function link() { note = ''; paint(); note = await host.direct.ask(); paint(); if (note) scrollTo({top: 0}); }
$('direct').onclick = link; $('watch').onclick = goLive; $('go').onclick = begin; $('again').onclick = () => { scrollTo({top: 0}); begin(); };
$('skip').onclick = skip; $('stop').onclick = () => live ? stopLive() : halt();
$('seen').onclick = () => { if (live) { live.alarm = null; paint(); beat(true); } };
$('copy').onclick = async () => { if (!shown) return; const t = text(shown);
  try { await navigator.clipboard.writeText(t); $('copy').textContent = W.save.copied; setTimeout(() => { $('copy').textContent = W.page.copy; }, 1800); }
  catch (e) { $('paste').hidden = false; $('paste').value = t; $('paste').focus(); $('paste').select(); } };
const size = new ResizeObserver(minis); size.observe($('result'));

/* ---------- start ---------- */
let lang = ''; try { lang = localStorage.getItem('stick-lang') || ''; } catch (e) {}
speak(WORDS[lang] ? lang : /^de/i.test(navigator.language) ? 'de' : 'en');
host.open({                                                // what the host may ask of the page
  history(r, l) { runs = r.filter(x => x && x.L && x.R); lives = l.filter(x => x && x.at); drawPast(); if (!shown && runs[0]) show(runs[0]); },
  settings(v) { if (!touched) fill(v); if (src && set.auto && mode() === 'ready') goLive(); },
  watch: goLive, stop: stopLive, watching: () => !!live, source: () => src, arrive, leave, take, beat, link
});
const clock = setInterval(tick, 4); setInterval(beat, 500);
requestAnimationFrame(frame);
}
