/* npm test: hours of healthy play must stay silent, every built-in fault must be found, by cable and over Bluetooth. */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), {play, report} = require('./play.js'), {makeReader} = require('../direct.js');

const PATHS = ['hid', 'browser', 'bt', 'bt-short'];
for (const path of PATHS) {
  test('healthy play raises no alarm (' + path + ')', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const alarms = play({minutes: 45, seed: seed * 17, path, deadzone: seed % 2 ? .05 : .1, radio: {keep: seed > 2 ? 'last' : 'all'}}).seen.filter(i => i.level === 2 && i.key !== 'air');
      assert.deepEqual(alarms.map(i => i.title), []);
    }
  });
  const faults = {
    drift: [{drift: .13}, /drifts/], dropouts: [{drop: 1}, /drops out/], 'long dropouts': [{longdrop: 1}, /drops out/], jitter: [{jitter: .08}, /jitters/],
    'short reach': [{reach: 1}, /does not reach its edge/], 'bouncing button': [{bounce: 1}, /double-fires/], 'hanging trigger': [{hang: 1}, /does not fully return/], 'lost center': [{scatter: 1}, /center|drifts/]
  };
  for (const [name, [fault, title]] of Object.entries(faults)) test('finds ' + name + ' (' + path + ')', () => {
    const alarms = play({minutes: 20, seed: 11, path, fault}).seen.filter(i => i.level === 2);
    assert.ok(alarms.some(i => title.test(i.title)), 'found only: ' + alarms.map(i => i.title).join(', '));
  });
}

test('a stalling Bluetooth link is reported as such, a good one is not', () => {
  for (const path of ['bt', 'bt-short']) {
    const bad = play({minutes: 20, seed: 5, path, radio: {every: 12000}}).seen, good = play({minutes: 20, seed: 5, path, radio: {every: 600000, mean: 20}}).seen;
    assert.ok(bad.some(i => i.key === 'air' && i.level === 2), path); assert.deepEqual(good.filter(i => i.key === 'air'), []);
  }
});

test('raw reports are read correctly in all three formats', () => {
  for (const way of ['usb', 'bt', 'bt-short']) { const r = makeReader();
    for (let i = 0; i < 3000; i++) {
      const v = [0, 1, 2, 3].map(k => i * (k + 3) % 256 / 127.5 - 1), z = [i % 256 / 255, (255 - i % 256) / 255]; let b = Math.imul(i, 2654435761) & 0x3ffff;
      if (b >> 12 & 1) b &= ~(1 << 13); if (b >> 14 & 1) b &= ~(1 << 15);
      const q = report(way, i * 4, v, z, b, i), s = r.read(q.id, q.d, 1000 + i * 4 + 2);
      assert.equal(r.way, way); assert.equal(s.b, b); s.v.forEach((a, k) => assert.ok(Math.abs(a - v[k]) < 1e-9)); s.z.forEach((a, k) => assert.ok(Math.abs(a - z[k]) < 1e-9));
    } }
  assert.equal(makeReader().read(0x31, new DataView(new ArrayBuffer(12)), 0), null); assert.equal(makeReader().read(5, new DataView(new ArrayBuffer(40)), 0), null);
});

test('nothing is ever sent to the controller', () => {      // over Bluetooth that could take it away from the game, see direct.js
  const code = fs.readFileSync(require.resolve('../direct.js'), 'utf8');
  for (const word of ['sendReport', 'sendFeatureReport', 'receiveFeatureReport']) assert.ok(!code.includes(word), word);
});
