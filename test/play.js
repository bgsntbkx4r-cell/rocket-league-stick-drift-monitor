/* Simulated Rocket League play, used to check watch.js without a controller. A stick is modelled as mass, spring and friction with
   a round gate and 8-bit output. The thumb pushes, flicks, holds, wiggles and lets go the way players do. Faults are added on top.
   For Bluetooth, a radio link that stalls now and then lies in between. */
const {makeWatch} = require('../watch.js'), {WORDS} = require('../words.js'), {makeReader} = require('../direct.js');

function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function Stick(R, role, f, P) {                            // P: ms between two reports
  let x = 0, y = 0, vx = 0, vy = 0, mode = 'free', from = [0, 0], to = [0, 0], t0 = 0, dur = 50, next = 500, stop = [0, 0], wig = 0, wd = [1, 0], trem = .008, lastPause = false, restAt = [0, 0];
  const bias = [(R() - .5) * .05, (R() - .5) * .05], f1 = .0008 + R() * .002, slow = .004 + R() * .01;
  const g = () => (R() + R() + R() + R() - 2) / 1.15;       // about normal, sd ~ .5
  const go = (t, p, d) => { mode = 'thumb'; from = [x, y]; to = p; t0 = t; dur = d; };
  const free = () => { mode = 'free'; vx = vy = 0; const a = R() * 6.283, r = R() * (f.friction || .022); stop = [Math.cos(a) * r, Math.sin(a) * r]; };
  return (t, pause, hands) => {
    if (pause !== lastPause) { lastPause = pause; if (pause) { if (hands) { go(t, [bias[0] + g() * .05, bias[1] + g() * .05], 120); trem = .002 + R() * .006; } else free(); next = t + 1e9; } else next = t + 200 + R() * 600; }
    if (t >= next) {
      if (wig > 0) { wig--; wd = [-wd[0], -wd[1]]; go(t, [wd[0] * 1.08, wd[1] * 1.08], 32 + R() * 25); next = t + 60 + R() * 25; }
      else {
        const u = R(), a = role === 'steer' ? [0, 1.57, 3.14, 4.71][Math.floor(R() * 4)] + g() * .35 : R() * 6.283, busy = role === 'steer' ? 1 : 26;
        if (u < .5) { go(t, [Math.cos(a) * 1.08, Math.sin(a) * 1.08], 22 + R() * 110); next = t + 45 + R() * 700; trem = .004 + R() * .012; }
        else if (u < .7) { const r = .2 + R() * .75; go(t, [Math.cos(a) * r, Math.sin(a) * r], 40 + R() * 160); next = t + 80 + R() * 600; trem = .006 + R() * .014; }
        else if (u < .75 && role === 'steer') { wig = 3 + Math.floor(R() * 6); wd = [Math.cos(a), Math.sin(a)]; next = t; }
        else if (u < .86) { go(t, [bias[0] + g() * .04, bias[1] + g() * .04], 35 + R() * 130); next = t + 100 + R() * 900 * busy; trem = .003 + R() * .01; }
        else { free(); next = t + 150 + R() * 1600 * busy; }
      }
    }
    const n = 2 * P, h = P / 1000 / n;
    if (mode === 'free') for (let i = 0; i < n; i++) { const w = 2 * Math.PI * 14, z = .24; vx += (-w * w * (x - stop[0]) - 2 * z * w * vx) * h; vy += (-w * w * (y - stop[1]) - 2 * z * w * vy) * h; x += vx * h; y += vy * h; }
    else { const s = Math.min(1, (t - t0) / dur), e = s * s * s * (10 - 15 * s + 6 * s * s), q = Math.sin(t * .057 + 1) * trem + Math.sin(t * f1) * slow, q2 = Math.cos(t * .063) * trem + Math.cos(t * f1 * 1.3) * slow; x = from[0] + (to[0] - from[0]) * e + q; y = from[1] + (to[1] - from[1]) * e + q2; }
    const r = Math.hypot(x, y); if (r > 1.08) { x *= 1.08 / r; y *= 1.08 / r; vx *= -.2; vy *= -.2; }
    return [x, y];
  };
}
const q8 = v => Math.round((Math.max(-1, Math.min(1, v)) + 1) * 127.5) / 127.5 - 1;
/* One report the way a DualSense sends it: 'usb', 'bt' (full report 0x31) or 'bt-short' (report 0x01, what it starts with over
   Bluetooth). Layout as in the drivers of Linux (hid-playstation.c) and SDL (SDL_hidapi_ps5.c). */
function report(way, t, v, z, b, n) {
  const at = way === 'bt' ? 1 : 0, d = new DataView(new ArrayBuffer(way === 'usb' ? 63 : way === 'bt' ? 77 : 9)), bit = i => b >> i & 1;
  const u = bit(12), dn = bit(13), l = bit(14), r = bit(15), hat = u ? (r ? 1 : l ? 7 : 0) : dn ? (r ? 3 : l ? 5 : 4) : r ? 2 : l ? 6 : 8;
  const face = hat | bit(2) << 4 | bit(0) << 5 | bit(1) << 6 | bit(3) << 7, rest = b >> 4 & 255, [zAt, bAt] = way === 'bt-short' ? [7, 4] : [at + 4, at + 7];
  v.forEach((a, i) => d.setUint8(at + i, Math.round((a + 1) * 127.5))); z.forEach((a, i) => d.setUint8(zAt + i, Math.round(a * 255)));
  d.setUint8(bAt, face); d.setUint8(bAt + 1, rest); d.setUint8(bAt + 2, bit(16) | bit(17) << 1 | (way === 'bt-short' ? (n & 63) << 2 : 0));
  if (way !== 'bt-short') { d.setUint8(at + 6, n & 255); d.setUint32(at + 27, Math.round(t * 3000) % 4294967296, true); }   // its clock counts thirds of a microsecond
  return {id: way === 'bt' ? 0x31 : 1, d};
}
/* The radio link: usually 1.5 to 3 ms, but now and then nothing gets through for a while. Then either everything that has piled up
   arrives in one go, or only the newest reports do. */
function Radio(Q, {every = 20000, mean = 45, most = 220, keep = 'all', often = .01, small = 9} = {}) {
  let from = 3000 + Q() * every, to = from + 20, came = 0, count = 0, longest = 0;
  const plan = t => { from = t - Math.log(1 - Q()) * every; to = from + Math.min(most, 18 - Math.log(1 - Q()) * mean); };
  return {
    send(t, P) {                                            // when does the report of time t arrive? -1: never
      if (t >= to) plan(t + 200); if (t >= from && t < from + P) { count++; longest = Math.max(longest, to - from); }
      let at = t + 1.5 + Q() * 1.5 + (Q() < often ? Q() * small : 0);
      if (t >= from && t < to) { if (keep !== 'all' && t < to - 2.5 * P) return -1; at = to + 1.5; }
      return came = Math.max(came + .2, at);
    },
    get count() { return count; }, get longest() { return longest; }
  };
}

/* path: 'hid' delivers every report, 'browser' what a browser hands to a page (a look every 4 to 6 ms, sometimes a stall).
   'usb', 'bt' and 'bt-short' go through the raw reports and direct.js, 'bt-browser' is Bluetooth read the usual way. */
function play({minutes, seed = 1, path = 'hid', fault = {}, deadzone = .1, radio, P = 4}) {
  const R = rng(seed), Q = rng(seed * 7919 + 3), L = Stick(R, 'steer', fault.scatter ? {friction: .16} : {}, P), S = Stick(R, 'cam', {}, P);
  const seen = [], W = makeWatch({deadzone: () => deadzone, words: () => WORDS.en, button: i => WORDS.en.btn[i], raise: i => seen.push({...i, min: +(i.t / 60000).toFixed(1)})});
  let z = [0, 0], zt = [0, 0], zn = [900, 1500], b = 0, bn = 1200, bq = [], pauseAt = 45000, pauseEnd = 0, pause = false, hands = false, drop = 0, dropN = 30000, dropL = 0;
  let pollAt = 0, lastFresh = -1, rep = null, flicker = 0, lastT = 0;
  const N = minutes * 60000 / P, per4 = 4 / P, ease = P === 4 ? .09 : 1 - Math.pow(.91, P / 4), air = path.startsWith('bt') ? Radio(Q, radio) : null, reader = makeReader(), come = [];
  for (let i = 0; i < N; i++) {
    const t = i * P, m = t / 60000;
    if (!pause && t > pauseAt) { pause = true; hands = R() < .5; pauseEnd = t + 5000 + R() * 6000; }
    if (pause && t > pauseEnd) { pause = false; pauseAt = t + 25000 + R() * 60000; }
    const l = L(t, pause, hands), s = S(t, pause, hands);
    for (const k of [0, 1]) { if (t > zn[k]) { zt[k] = zt[k] > .5 ? 0 : (R() < .8 ? 1.05 : .3 + R() * .6); zn[k] = t + (zt[k] ? 300 + R() * 4000 : 120 + R() * (k ? 900 : 5000)); } const goal = pause ? 0 : zt[k]; z[k] += (goal - z[k]) * ease; if (Math.abs(goal - z[k]) < .004) z[k] = goal; }
    if (!pause && t > bn) { const c = [0, 0, 0, 1, 2, 3, 4, 5, 10, 11][Math.floor(R() * 10)], p = 35 + R() * 60, dbl = R() < .35, gap = 40 + R() * 60; bq.push([t, t + p, c]); if (dbl) bq.push([t + p + gap, t + p + gap + p, c]); if (fault.bounce && c === 0 && R() < .15) bq.push([t + p + 9, t + p + 24, 0]); bn = Math.max(...bq.map(q => q[1])) + 60 + R() * 2500; }
    b = 0; bq = bq.filter(q => q[1] >= t); for (const q of bq) if (t >= q[0] && t < q[1]) b |= 1 << q[2];
    let v = [l[0], l[1], s[0], s[1]];
    if (fault.reach) { if (v[0] > 0) v[0] *= .84 / 1.08; }
    if (fault.drift) v[0] += Math.min(fault.drift, Math.max(0, (m - 5) * fault.drift / 2));
    if (fault.jitter && m > 3) { if (i % per4 === 0) flicker = (R() - .5) * fault.jitter; v[2] += flicker; }
    if (fault.drop && t > dropN) { drop = (1 + Math.floor(R() * 5)) * per4; dropN = t + 40000 + R() * 60000; }
    if (fault.longdrop && t > dropN) { drop = (12 + Math.floor(R() * 30)) * per4; dropN = t + 40000 + R() * 60000; }
    if (drop > 0) { drop--; v[1] = v[1] > .3 || v[1] < -.3 ? v[1] * .1 : v[1] - .7; }
    v = v.map(a => q8(a + (R() - .5) * .006));
    let zz = z.map(a => Math.round(Math.max(0, Math.min(1, a)) * 255) / 255); if (fault.hang) zz[1] = Math.max(.063, zz[1]);
    rep = {v, z: zz, b};
    if (path === 'hid') W.feed({t: t + (R() - .5) * .6, v, z: zz, b, fresh: true, exact: true, timed: true});
    else if (path === 'browser') while (pollAt < t + 4) { const key = rep.v.join() + rep.z.join() + rep.b, fresh = key !== lastFresh; lastFresh = key; lastT = Math.max(lastT + .01, fresh ? t + (Q() - .5) * .4 : pollAt); W.feed({t: lastT, v: rep.v, z: rep.z, b: rep.b, fresh}); pollAt = Math.max(pollAt, t) + 4 + R() * 1.6 + (R() < .004 ? R() * 60 : 0); }
    else {
      const at = air ? air.send(t, P) : t + Q() * .4; if (at < 0) continue;
      if (path !== 'bt-browser') { const r = report(path, t, v, zz, b, i); W.feed(reader.read(r.id, r.d, at + 50000)); continue; }
      come.push([at, rep]);
      while (pollAt <= t) { while (come.length > 1 && come[1][0] <= pollAt) come.shift();
        const [when, q] = come[0], key = q.v.join() + q.z.join() + q.b, fresh = when <= pollAt && key !== lastFresh; if (when <= pollAt) { lastFresh = key; lastT = Math.max(lastT + .01, fresh ? when : pollAt); W.feed({t: lastT, v: q.v, z: q.z, b: q.b, fresh}); }
        pollAt += 4 + Q() * 1.6 + (Q() < .004 ? Q() * 60 : 0); }
    }
  }
  return {seen, st: W.state(), detail: W.detail(), air: air && {stalls: air.count, longest: Math.round(air.longest)}};
}

module.exports = {play, report, rng};
