/* npm test: hours of healthy play must stay silent, every built-in fault must be found. */
const test = require('node:test'), assert = require('node:assert'), {play} = require('./play.js');

for (const path of ['hid', 'browser']) {
  test('healthy play raises no alarm (' + path + ')', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const alarms = play({minutes: 45, seed: seed * 17, path, deadzone: seed % 2 ? .05 : .1}).seen.filter(i => i.level === 2);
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
