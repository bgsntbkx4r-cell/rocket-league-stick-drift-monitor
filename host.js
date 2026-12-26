/* What lies around the page: here, a plain web page. Results are kept in this browser, nothing is sent anywhere. */
const host = {
  asleep: false,                                            // true would stop the drawing
  background: false,                                        // true would mean: readings go on while the window is hidden
  read(key, empty) { try { return JSON.parse(localStorage.getItem(key)) || empty; } catch (e) { return empty; } },
  write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } },
  keep(key, item, most) {                                   // newest first, one entry per session, old ones drop out
    return this.write(key, [item, ...this.read(key, []).filter(x => x.id !== item.id)].slice(0, most));
  },
  tell() { this.app.history(this.read('stick-runs', []), this.read('stick-live', [])); },
  open(app) {
    this.app = app; app.settings(this.read('stick-set', {})); this.tell(); document.getElementById('autoRow').hidden = false;
    const file = document.getElementById('file'); file.hidden = false; file.onclick = () => this.download();
  },
  words(W) { document.getElementById('appText').textContent = W.host.web; document.getElementById('file').textContent = W.save.file; },
  async saveRun(run, raw) { this.latest = {run, raw}; const ok = this.keep('stick-runs', run, 8); this.tell(); return ok ? 'local' : 'none'; },
  async saveLive(doc) { this.latest = {live: doc}; const slim = Object.assign({}, doc); delete slim.detail; this.keep('stick-live', slim, 20); this.tell(); },
  async saveSet(set) { this.write('stick-set', set); },
  download() {                                              // raw data of the latest session, for a bug report
    const data = this.latest || {runs: this.read('stick-runs', []), live: this.read('stick-live', [])}, a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], {type: 'application/json'})); a.download = 'stick-recording.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  },
  notify() {}, status() {}
};
