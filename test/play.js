/* Simulated Rocket League play, used to check watch.js without a controller. A stick is modelled as mass, spring and friction with
   a round gate and 8-bit output. The thumb pushes, flicks, holds, wiggles and lets go the way players do. Faults are added on top. */
const {makeWatch} = require('../watch.js'), {WORDS} = require('../words.js');

function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function Stick(R, role, f) {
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
    const n = 8, h = .004 / n;
    if (mode === 'free') for (let i = 0; i < n; i++) { const w = 2 * Math.PI * 14, z = .24; vx += (-w * w * (x - stop[0]) - 2 * z * w * vx) * h; vy += (-w * w * (y - stop[1]) - 2 * z * w * vy) * h; x += vx * h; y += vy * h; }
    else { const s = Math.min(1, (t - t0) / dur), e = s * s * s * (10 - 15 * s + 6 * s * s), q = Math.sin(t * .057 + 1) * trem + Math.sin(t * f1) * slow, q2 = Math.cos(t * .063) * trem + Math.cos(t * f1 * 1.3) * slow; x = from[0] + (to[0] - from[0]) * e + q; y = from[1] + (to[1] - from[1]) * e + q2; }
    const r = Math.hypot(x, y); if (r > 1.08) { x *= 1.08 / r; y *= 1.08 / r; vx *= -.2; vy *= -.2; }
    return [x, y];
  };
}
const q8 = v => Math.round((Math.max(-1, Math.min(1, v)) + 1) * 127.5) / 127.5 - 1;
/* path: 'hid' delivers every report, 'browser' what a browser hands to a page (a look every 4 to 6 ms, sometimes a stall). */
function play({minutes, seed = 1, path = 'hid', fault = {}, deadzone = .1}) {
  const R = rng(seed), L = Stick(R, 'steer', fault.scatter ? {friction: .16} : {}), S = Stick(R, 'cam', {});
  const seen = [], W = makeWatch({deadzone: () => deadzone, words: () => WORDS.en, button: i => WORDS.en.btn[i], raise: i => seen.push({...i, min: +(i.t / 60000).toFixed(1)})});
  let z = [0, 0], zt = [0, 0], zn = [900, 1500], b = 0, bn = 1200, bq = [], pauseAt = 45000, pauseEnd = 0, pause = false, hands = false, drop = 0, dropN = 30000, dropL = 0;
  let pollAt = 0, lastFresh = -1, rep = null;
  const N = minutes * 60000 / 4;
  for (let i = 0; i < N; i++) {
    const t = i * 4, m = t / 60000;
    if (!pause && t > pauseAt) { pause = true; hands = R() < .5; pauseEnd = t + 5000 + R() * 6000; }
    if (pause && t > pauseEnd) { pause = false; pauseAt = t + 25000 + R() * 60000; }
    const l = L(t, pause, hands), s = S(t, pause, hands);
    for (const k of [0, 1]) { if (t > zn[k]) { zt[k] = zt[k] > .5 ? 0 : (R() < .8 ? 1.05 : .3 + R() * .6); zn[k] = t + (zt[k] ? 300 + R() * 4000 : 120 + R() * (k ? 900 : 5000)); } const goal = pause ? 0 : zt[k]; z[k] += (goal - z[k]) * .09; if (Math.abs(goal - z[k]) < .004) z[k] = goal; }
    if (!pause && t > bn) { const c = [0, 0, 0, 1, 2, 3, 4, 5, 10, 11][Math.floor(R() * 10)], p = 35 + R() * 60, dbl = R() < .35, gap = 40 + R() * 60; bq.push([t, t + p, c]); if (dbl) bq.push([t + p + gap, t + p + gap + p, c]); if (fault.bounce && c === 0 && R() < .15) bq.push([t + p + 9, t + p + 24, 0]); bn = Math.max(...bq.map(q => q[1])) + 60 + R() * 2500; }
    b = 0; bq = bq.filter(q => q[1] >= t); for (const q of bq) if (t >= q[0] && t < q[1]) b |= 1 << q[2];
    let v = [l[0], l[1], s[0], s[1]];
    if (fault.reach) { if (v[0] > 0) v[0] *= .84 / 1.08; }
    if (fault.drift) v[0] += Math.min(fault.drift, Math.max(0, (m - 5) * fault.drift / 2));
    if (fault.jitter && m > 3) v[2] += (R() - .5) * fault.jitter;
    if (fault.drop && t > dropN) { drop = 1 + Math.floor(R() * 5); dropN = t + 40000 + R() * 60000; }
    if (fault.longdrop && t > dropN) { drop = 12 + Math.floor(R() * 30); dropN = t + 40000 + R() * 60000; }
    if (drop > 0) { drop--; v[1] = v[1] > .3 || v[1] < -.3 ? v[1] * .1 : v[1] - .7; }
    v = v.map(a => q8(a + (R() - .5) * .006));
    let zz = z.map(a => Math.round(Math.max(0, Math.min(1, a)) * 255) / 255); if (fault.hang) zz[1] = Math.max(.063, zz[1]);
    rep = {v, z: zz, b};
    if (path === 'hid') W.feed({t: t + (R() - .5) * .6, v, z: zz, b, fresh: true, exact: true});
    else while (pollAt < t + 4) { const key = rep.v.join() + rep.z.join() + rep.b, fresh = key !== lastFresh; lastFresh = key; W.feed({t: pollAt, v: rep.v, z: rep.z, b: rep.b, fresh}); pollAt = Math.max(pollAt, t) + 4 + R() * 1.6 + (R() < .004 ? R() * 60 : 0); }
  }
  
  return {seen, st: W.state(), detail: W.detail()};
}

module.exports = {play};
