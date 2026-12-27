/* Reads a DualSense from its raw reports, over Bluetooth or a cable (WebHID, so Chrome and Edge only). The browser's usual gamepad
   interface has two gaps: it stops as soon as the window is covered, and over Bluetooth it sees nothing any more once another
   program, Steam for example, has switched the controller to its full report. It also cannot tell a stalling radio link from a
   broken stick.
   This file only listens and never sends anything. Over Bluetooth, a single command makes the controller switch to the full report,
   and there is no way back until it reconnects. A game that reads the short report would lose the controller in mid-match. */

const DUALSENSE = [{vendorId: 0x054c, productId: 0x0ce6}, {vendorId: 0x054c, productId: 0x0df2}];     // DualSense, DualSense Edge

/* Turns reports into readings for watch.js. way is 'usb', 'bt' (full report) or 'bt-short' (what a DualSense starts with). */
function makeReader() {
  let way = '', tick = 0, clock = 0, started = false, last = 0, came = 0, slope = 0, usual = 4, num = 0, trust = 0, tail = false; const lows = [];

  /* Full reports carry the controller's own clock. So the time of each reading is known exactly, however long it was held up on the
     way, and the delay itself can be measured: against the quickest reports of the last ten seconds. */
  function undelayed(at, lag) {
    const q = lows[lows.length - 1];
    if (q && at - q.from < 1000) { if (lag < q.lag) { q.lag = lag; q.at = at; } }
    else {
      lows.push({from: at, at, lag}); if (lows.length > 11) lows.shift();
      const g = []; for (let i = 5; i < lows.length - 1; i++) g.push((lows[i].lag - lows[i - 5].lag) / (lows[i].at - lows[i - 5].at));
      if (g.length) slope = Math.max(-.03, Math.min(.03, g.sort((a, b) => a - b)[g.length >> 1]));  // no two clocks run at the same speed
    }
    return Math.min(...lows.map(p => p.lag + slope * (at - p.at)));
  }

  return {
    get way() { return way; },
    read(id, d, at) {                                       // d: DataView without the report number, at: when it arrived. Null if it is something else
      const n = d.byteLength, s = id === 0x31 && n >= 32 ? 1 : id === 1 && n === 63 ? 0 : -1;       // where the sticks start
      if (s < 0 && (id !== 1 || n < 9)) return null;
      const u = i => d.getUint8(i), short = s < 0, o = short ? 0 : s, z = short ? 7 : o + 4, f = u(short ? 4 : o + 7), g = u(short ? 5 : o + 8), h = u(short ? 6 : o + 9), hat = f & 15;
      way = short ? 'bt-short' : s ? 'bt' : 'usb';
      const b = (f >> 5 & 1) | (f >> 6 & 1) << 1 | (f >> 4 & 1) << 2 | (f >> 7 & 1) << 3 | g << 4
        | [7, 0, 1].includes(hat) << 12 | [3, 4, 5].includes(hat) << 13 | [5, 6, 7].includes(hat) << 14 | [1, 2, 3].includes(hat) << 15 | (h & 3) << 16;
      let t = at, late = 0, squeezed = false;
      if (!short) {
        const now = d.getUint32(o + 27, true), step = ((now - tick) >>> 0) / 3000; tick = now;      // thirds of a microsecond
        if (!started || step > 2000 || at - came > 2000) { clock = at; lows.length = 0; slope = 0; } else clock += step;
        const lag = at - clock, best = undelayed(at, lag); late = Math.max(0, lag - best); t = clock + best;
      } else {                                              // no clock in here, but the reports are numbered from 0 to 63
        const gap = at - came, steps = (h >> 2) - num & 63; num = h >> 2;
        if (!started || gap > 2000) { trust = 0; tail = false; }
        else if (gap > Math.max(25, usual * 3)) { late = gap - usual; tail = squeezed = true; }      // a stall, and the rush after it
        else if (tail && gap < usual * .4) squeezed = true;
        else {
          usual += (Math.min(gap, usual * 2) - usual) * .02; trust = steps === 1 ? Math.min(200, trust + 1) : Math.max(0, trust - 20);
          if (!tail && trust > 50) { t = last + steps * usual; t = t > at ? at : t + (at - t) * .02; }                       // evens out small delays
          tail = false;
        }
      }
      came = at; started = true; t = last = Math.max(t, last + .01);
      return {t, v: [0, 1, 2, 3].map(i => u(o + i) / 127.5 - 1), z: [u(z) / 255, u(z + 1) / 255], b, fresh: true, exact: true, timed: !short || trust > 50, radio: s !== 0, late, squeezed};
    }
  };
}

/* The connection. The browser asks once which controller this page may open and usually remembers the answer. */
const direct = {
  able: typeof navigator !== 'undefined' && !!navigator.hid,
  device: null, reader: null, up: false, heard: 0, looked: 0,
  async start(app) {
    this.app = app; if (!this.able) return;
    const mine = d => DUALSENSE.some(q => q.vendorId === d.vendorId && q.productId === d.productId);
    navigator.hid.addEventListener('connect', e => { if (mine(e.device) && !this.up) this.open(e.device); });
    navigator.hid.addEventListener('disconnect', e => { if (e.device === this.device) this.lost(true); });
    setInterval(() => {                                     // silence means it is gone, unless the page itself was held up
      const t = performance.now(), held = t - this.looked > 1000; this.looked = t; if (this.up && !held && !document.hidden && t - this.heard > 1500) this.lost();
    }, 500);
    try { for (const d of await navigator.hid.getDevices()) if (mine(d) && await this.open(d)) break; } catch (e) {}
  },
  async ask() {                                             // needs a click. Says '' when it worked, otherwise what went wrong
    let list = []; try { list = await navigator.hid.requestDevice({filters: DUALSENSE}); } catch (e) {}
    if (!list.length) return 'none';
    for (const d of list) if (await this.open(d)) { for (let i = 0; i < 20 && !this.up; i++) await new Promise(ok => setTimeout(ok, 100)); return this.up ? '' : 'silent'; }
    return 'taken';
  },
  async open(d) {
    try { if (!d.opened) await d.open(); } catch (e) { return false; }
    if (this.device && this.device !== d) { const old = this.device; old.oninputreport = null; this.lost(true); old.close().catch(() => {}); }
    this.device = d; this.reader = makeReader(); d.oninputreport = e => this.report(e); return true;
  },
  report(e) {
    const r = this.reader.read(e.reportId, e.data, e.timeStamp || performance.now()); if (!r) return;
    if (document.hidden) r.late = 0;                        // a page in the background may be the one that is late
    this.heard = performance.now(); if (!this.up) { this.up = true; this.app.arrive('hid', 'DualSense 054c', false, this.reader.way); }
    this.app.take(r); this.app.beat();
  },
  lost(gone) { if (gone) this.device = null; if (!this.up) return; this.up = false; this.app.leave(); }
};
if (typeof module !== 'undefined') module.exports = {makeReader};
