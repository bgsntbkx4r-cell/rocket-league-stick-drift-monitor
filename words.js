/* Every text the app shows, once per language. To add a language, copy the English block, translate it and add it to the
   switch in index.html. "page" fills the elements that carry data-t in index.html. */
const WORDS = {
  en: {
    locale: undefined,                                      // dates the way the browser writes them
    pc: v => Math.round(v * 100) + '%',
    dec: v => v.toFixed(2),
    axis: ['left/right', 'up/down'], dir: ['up', 'right', 'down', 'left'], side: {L: 'Left stick', R: 'Right stick'},
    btn: ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'PS button', 'Touchpad'],
    btnXbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'Left stick click', 'Right stick click', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'Xbox button', 'Share'],
    page: {
      h1: 'Stick Drift Monitor', sub: 'for Rocket League', left: 'Left', right: 'Right',
      p1: 'Let go', p1s: 'Finds drift and jitter', p2: 'Snap back', p2s: 'Checks the way back to the center', p3: 'Circle', p3s: 'Finds dropouts and missing reach', p4: 'Click', p4s: 'Checks L3 and R3', both: 'both', pl: 'left', pr: 'right',
      bL: 'Left stick', bR: 'Right stick', bT: 'Triggers, buttons, connection', log: 'Messages', set: 'Settings', dz: 'Deadzone in Rocket League', sPause: 'Only speak up during breaks in play', sBuzz: 'Let the controller vibrate briefly', sTone: 'Play a sound', sAuto: 'Start watching as soon as a controller is there',
      app: 'Run it beside the game', copy: 'Copy values', again: 'Test again', past: 'Earlier sessions', read: 'How to read the numbers',
      read1: 'All percentages are measured from the center of the stick to its edge. Up to 6% off center at rest is normal, from 12% you feel drift in many games. The limits are rules of thumb, not figures from Sony.',
      read2: 'Live mode only reads the controller. It does not touch Rocket League, does not change any input and needs no mod.'
    },
    link: {none: 'No controller connected', sony: 'DualSense connected', other: 'Controller connected', bt: 'DualSense on Bluetooth', usb: 'DualSense on cable'},
    canvas: ['Position of the left stick', 'Position of the right stick', 'Resting positions after letting go, five times enlarged', 'Edge reached while circling'],
    xy: (x, y) => 'x ' + x + ', y ' + y, zoom: 'Enlarged 5 times, ',
    cue: {
      none: ['Getting ready', 'Connect your controller by USB and press any button.', 'Use a cable that carries data, not a charge-only one. Close DS4Windows first, it changes the readings.'],
      noneDirect: ['Getting ready', 'Connect your controller.', 'By cable: plug it in and press any button. Over Bluetooth: pair it in Windows first, then connect it here. Close DS4Windows, it changes the readings.'], radio: ' Playing over Bluetooth? Then use the button below first.',
      blocked: ['No access', 'This window is not allowed to read a controller.', 'Open the page in Chrome or Edge on your PC, then press a button on the controller.'],
      ready: ['Ready', 'Connected. Watch live or run a test?', 'Live runs beside the game and only speaks up when something is wrong. The guided test takes one to two minutes.'],
      done: ['Done', 'Your result is below.', 'After cleaning or calibrating, simply test again to see the difference.'],
      over: 'Session ended', step: (a, b) => 'Step ' + a + ' of ' + b, next: 'Good, moving on.'
    },
    go: 'Guided test', again: 'Test again', watch: 'Watch live', direct: 'Connect over Bluetooth', seen: 'Got it', stopLive: 'Stop', stopTest: 'Cancel', skip: 'Skip',
    note: {xbox: 'This pad shows up as an Xbox controller. If yours is a PlayStation pad, close DS4Windows, otherwise the readings are filtered.', plain: 'This browser maps the sticks differently. Chrome or Edge work best.', lost: 'The connection dropped in the middle of the test. Check the cable or the battery and press a button.',
      none: 'No controller chosen. It has to show as connected in the Bluetooth settings of Windows first.', taken: 'Windows does not release the controller. Close DS4Windows or HidHide and try again.', silent: 'The controller sends nothing. Press its PS button and try again.'},
    test: {
      rest: 'Put the controller down and let go of both sticks.', moved: 'Something still moved. ', starts: n => 'Measuring starts in ' + n + ' s.', still: 'Do not touch it, the resting position is being measured.',
      flick: {L: 'Push the left stick all the way out and let go so that it snaps back.', R: 'Push the right stick all the way out and let go so that it snaps back.'}, slow: 'Do not guide it back with your thumb, just let go.', twice: l => 'Twice each, in any order: ' + l,
      circle: {L: 'Roll the left stick slowly along the edge, three full turns.', R: 'Roll the right stick slowly along the edge, three full turns.'}, fast: 'A little slower, otherwise dropouts slip through.', hold: 'Stay at the edge. One turn can easily take two seconds.',
      click: {L: 'Press the left stick in firmly, five times.', R: 'Press the right stick in firmly, five times.'}, count: n => 'Counted: ' + n + ' of 5', noClick: 'The click does not register', stuck: 'Not working? Move on with the left button here, what was measured so far still counts.'
    },
    live: {
      since: t => 'Live since ' + t, waits: ', one message is waiting for the next break',
      gone: ['Controller is gone', 'Check the cable. Watching continues by itself once it is back.'],
      goneRadio: ['Controller is gone', 'Switch it on with the PS button or charge it. Watching continues by itself once it is back.'], radio: ' On Bluetooth, connect the controller directly first, because radio trouble can look the same.',
      known: 'Still watching', told: l => 'Already reported: ' + l + '.', toTest: ' After the match, the guided test shows in more detail what is wrong.', toLog: ' The messages below say what helps.',
      start: 'Watching. Just play.', free: 'You can minimize this window.', see: 'Keep this window visible, for example on your second monitor.', soon: ' The first verdict appears here after a few minutes.',
      ok: 'All good', okSoFar: 'All good so far', none: n => 'No fault found in ' + n + ' minutes.', eye: t => ' Keep an eye on: ' + t + '.', blind: n => ' ' + n + ' minutes are missing, the window was covered then.',
      level: ['collecting', 'good', 'watch', 'fault'],
      rest: 'Resting position', restNone: 'No safe resting phase seen yet', restAt: (p, n) => p + ' off center, from ' + n + (n === 1 ? ' resting phase' : ' resting phases'),
      drop: 'Dropouts', dropAt: n => n + ' in the last 10 minutes', nil: 'None', jit: 'Jitter', jitAt: n => n + ' s in the last 5 minutes', nilJit: 'None', few: 'Too few readings arrive for this',
      reach: 'Full throw', reachNone: 'Not moved in every direction yet', reachAt: p => 'At least ' + p + ' in every direction',
      trig: 'L2 and R2', trigNone: n => n + ' not pulled yet', trigAt: (n, p) => n + ' up to ' + p, btn: 'Buttons', btnBad: (b, n) => b + ' doubled ' + n + (n === 1 ? ' time' : ' times'), btnOk: n => n + ' presses, none doubled',
      conn: 'Connection', connLost: n => 'Lost ' + n + (n === 1 ? ' time' : ' times'), connGaps: n => n + ' short gaps', connLate: (n, ms) => n + (n === 1 ? ' delay' : ' delays') + ', up to ' + ms + ' ms', connOk: 'Steady', rate: 'Readings', rateAt: n => n + ' per second', rateNone: 'Not known yet',
      empty: ['Nothing found yet', 'Whatever the monitor finds is listed here with the time.'], covered: ['Window was covered', m => (m < 1 ? 'Briefly' : Math.round(m) + ' minutes') + ' without readings. Keep it visible while you play.'],
      short: 'Too short for a verdict', clean: 'No faults found', ran: m => m < 1 ? 'Watched for less than a minute. ' : m === 1 ? 'Watched for one minute. ' : 'Watched for ' + m + ' minutes. ', longer: 'Let it run for at least one match.', fine: 'The controller reported cleanly the whole time.', row: (m, t) => 'Live, ' + m + ' min: ' + t, rowNone: 'no faults'
    },
    find: {
      drop2: (s, n, a) => [s + ': signal drops out', n + ' dropouts on the ' + a + ' axis in the last few minutes. No thumb can move that fast.', 'Use your spare controller for the next match. Then clean or replace the potentiometer.'],
      drop1: (s, a) => [s + ': single dropout', 'One impossibly fast jump on the ' + a + ' axis. Three of them trigger a warning.', ''],
      drift2: (s, p, dz, left, dz2) => [s + ' drifts', 'It rests at ' + p + ' untouched, your deadzone is ' + dz + '. ' + (left ? 'Your car steers by itself.' : 'Your camera moves by itself.'), 'Quick fix: set the deadzone to ' + dz2 + ', then calibrate.'],
      drift1: (s, p, dz) => [s + ' is getting close to your deadzone', 'It rests at ' + p + ' untouched, your deadzone is ' + dz + '.', 'Calibrate soon.'],
      scatter: (s, p) => [s + ' does not find its center', 'After letting go it stops somewhere else each time, spread over ' + p + '.', 'Clean it and run the guided test.'],
      reach: (s, d, p) => [s + ' does not reach its edge', 'In 40 pushes ' + d + ' it never got past ' + p + ', the opposite direction reaches 100%.', 'Calibrate and check with the guided test.'],
      trig: (t, p, gas) => [t + ' only reaches ' + p, 'Not one full pull in 20 tries.' + (gas ? ' In Rocket League that costs you throttle.' : ''), 'Normal with trigger stops, otherwise have a look at it.'],
      hang: (t, p, gas) => [t + ' does not fully return', 'In the last three minutes it never went below ' + p + '.', gas ? 'Clean the trigger, otherwise you are always slightly on the throttle.' : 'Clean the trigger, otherwise you are always braking a little.'],
      btn2: (b, n, jump) => [b + ' double-fires', 'One press arrived twice, ' + n + ' times so far.' + (jump ? ' If it is your jump button, that causes unwanted double jumps.' : ''), 'Clean the button and use your spare controller for the next match.'],
      btn1: b => [b + ': doubled press', 'Released and pressed again faster than a finger can. Three of them trigger a warning.', ''],
      jitter: s => [s + ': signal jitters', 'The value flickers from reading to reading, even when the stick barely moves.', 'Clean or replace the potentiometer. Calibrating does not help here.'],
      gaps: () => ['Connection stutters', 'Several times no data arrived from the controller for more than 40 ms.', 'Try another cable or USB port.'],
      conn: (n, radio) => ['Connection was lost', 'The controller was unreachable for ' + n + ' s.', radio ? 'Charge it and check the distance to the PC before it happens in a match.' : 'Check the cable and the USB port before it happens in a match.'],
      air1: (n, ms) => ['Bluetooth: inputs arrive late', 'So far ' + n + ' times, by up to ' + ms + ' ms.', 'If it happens more often, a warning follows.'],
      air2: (n, ms) => ['Bluetooth stutters', n + ' times in the last ten minutes, your inputs arrived late, by up to ' + ms + ' ms. That is the radio link or a busy PC, not the stick.', 'Move closer, keep the Bluetooth adapter away from USB 3 ports and Wi-Fi antennas, or play by cable.']
    },
    result: {
      name: {off: 'Off center at rest', noise: 'Jitter at rest', ret: 'Spread after letting go', jump: 'Jumps while circling', miss: 'Missing to the edge'}, level: ['good', 'borderline', 'fault'], absent: 'missing', click: k => 'Click ' + k, of5: n => n + ' of 5',
      jumpTurn: (a, n) => 'While circling, the value on the ' + a + ' axis keeps breaking off (' + n + ' jumps).', jumpRest: (a, p) => 'The value on the ' + a + ' axis jitters by ' + p + ' although nobody touches the stick.', worn: ' That is typical of a worn or dirty potentiometer.',
      jump: ['Signal jumps', a => 'Clean or replace the potentiometer for ' + a + '. Calibrating does not help here.'],
      ret: ['Does not find its center', p => 'After letting go, the stick stops somewhere else each time, spread over ' + p + '. Usually that is wear in the potentiometer or a tired spring.', 'Clean it first and measure again. If it stays, replace the stick module.'],
      off: ['Center is shifted', (p, d) => 'At rest the stick sits ' + p + ' ' + d + ', but the signal is steady.', 'Calibrating will probably do, and that is free.', 'Calibrate first. With this much offset, the potentiometer or the stick module is often due anyway.'],
      miss: ['Does not reach its edge', (d, p) => 'It falls ' + p + ' short of a full throw ' + d + '.', 'Calibrate and measure again. If it stays, replace the stick module.'],
      clickNone: k => [k + ' does not respond', 'No click arrived.'], clickSome: (k, n) => [k + ' skips', 'Only ' + n + ' of 5 clicks arrived.'], clickTwice: k => [k + ' double-fires', 'Some presses arrive more than once.'], clickFix: 'The switch is part of the module, so replace the stick module.',
      soft: ['Slightly off', l => 'Borderline: ' + l + '. That is not a clear fault yet.', 'Calibrate or raise the deadzone in the game a little, and measure again later.'],
      nothing: ['Not measured', 'All exercises for this stick were skipped.', 'Run the test again.'], fine: ['Nothing wrong', 'Center, way back, reach and click are in the normal range.', 'What was measured is in the normal range. Skipped exercises are not part of the verdict.', 'Nothing to do. If it only happens in the game, check the deadzone there.'],
      head: {both: 'Both sticks have a problem', soft: 'No clear fault, only slight deviations', fine: 'Both sticks are fine'}, helps: 'What helps:', tool: 'Open DualShock Calibration GUI', at: (t, n) => 'Measured on ' + t + (n ? ', ' + n + ' readings per second' : ''), zoomed: 'Resting positions, enlarged 5 times', edge: 'Edge reached while circling', clock: (d, t) => d + ', ' + t
    },
    save: {busy: 'Saving …', local: 'Saved in this browser.', none: 'This window cannot save. Copy the values if you want to keep them.', copied: 'Copied', paste: 'Values to copy', file: 'Download recording'},
    host: {web: 'Live mode measures while this window is visible, for example on your second monitor. When it is minimized or fully covered, the browser stops passing on controller data.', link: 'With a direct connection it keeps measuring in the background, by cable and over Bluetooth. The browser asks once which controller it is.', connect: 'Connect directly', linked: 'The controller is connected directly. Live mode keeps measuring while this window is covered or minimized.'}
  },

  de: {
    locale: 'de-DE',
    pc: v => Math.round(v * 100) + '\u00a0%',
    dec: v => v.toFixed(2).replace('.', ','),
    axis: ['links/rechts', 'oben/unten'], dir: ['oben', 'rechts', 'unten', 'links'], side: {L: 'Linker Stick', R: 'Rechter Stick'},
    btn: ['Kreuz', 'Kreis', 'Quadrat', 'Dreieck', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', 'Steuerkreuz oben', 'Steuerkreuz unten', 'Steuerkreuz links', 'Steuerkreuz rechts', 'PS-Taste', 'Touchpad'],
    btnXbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Ansicht', 'Menü', 'Linker Stick-Klick', 'Rechter Stick-Klick', 'Steuerkreuz oben', 'Steuerkreuz unten', 'Steuerkreuz links', 'Steuerkreuz rechts', 'Xbox-Taste', 'Teilen'],
    page: {
      h1: 'Stick-Check', sub: 'für Rocket League', left: 'Links', right: 'Rechts',
      p1: 'Loslassen', p1s: 'Findet Drift und Zittern', p2: 'Schnippen', p2s: 'Prüft den Weg zurück zur Mitte', p3: 'Kreisen', p3s: 'Findet Aussetzer und fehlende Reichweite', p4: 'Klicken', p4s: 'Prüft L3 und R3', both: 'beide', pl: 'links', pr: 'rechts',
      bL: 'Linker Stick', bR: 'Rechter Stick', bT: 'Trigger, Tasten, Verbindung', log: 'Meldungen', set: 'Einstellungen', dz: 'Deadzone in Rocket League', sPause: 'Erst in der Spielpause melden', sBuzz: 'Controller dabei kurz vibrieren lassen', sTone: 'Ton abspielen', sAuto: 'Gleich mitlaufen, sobald ein Controller da ist',
      app: 'Neben dem Spiel laufen lassen', copy: 'Werte kopieren', again: 'Nochmal testen', past: 'Frühere Messungen', read: 'So liest du die Werte',
      read1: 'Alle Prozentwerte beziehen sich auf den Weg von der Mitte bis zum Anschlag. Bis 6 % Versatz in Ruhe sind normal, ab 12 % spürst du Drift in vielen Spielen. Die Grenzen sind Richtwerte aus Erfahrung, keine Angaben von Sony.',
      read2: 'Der Live-Modus liest nur den Controller. Er greift nicht in Rocket League ein, verändert keine Eingaben und braucht keine Mod.'
    },
    link: {none: 'Kein Controller verbunden', sony: 'DualSense verbunden', other: 'Controller verbunden', bt: 'DualSense per Bluetooth', usb: 'DualSense per Kabel'},
    canvas: ['Position des linken Sticks', 'Position des rechten Sticks', 'Ruhelagen nach dem Loslassen, fünffach vergrößert', 'Erreichter Rand beim Kreisen'],
    xy: (x, y) => 'x ' + x + ', y ' + y, zoom: '5-fach vergrößert, ',
    cue: {
      none: ['Vorbereitung', 'Schließ den Controller per USB an und drück eine beliebige Taste.', 'Das Kabel muss Daten übertragen, ein reines Ladekabel reicht nicht. Schließ vorher DS4Windows, das verändert die Werte.'],
      noneDirect: ['Vorbereitung', 'Verbinde deinen Controller.', 'Per Kabel: anschließen und eine beliebige Taste drücken. Per Bluetooth: erst in Windows koppeln, dann hier verbinden. Schließ vorher DS4Windows, das verändert die Werte.'], radio: ' Spielst du per Bluetooth? Dann nimm zuerst den Knopf hier unten.',
      blocked: ['Kein Zugriff', 'Dieses Fenster darf keinen Controller lesen.', 'Öffne die Seite am PC in Chrome oder Edge und drück dann eine Taste am Controller.'],
      ready: ['Bereit', 'Verbunden. Live mitlaufen oder gezielt testen?', 'Live läuft neben dem Spiel und meldet sich nur, wenn etwas nicht stimmt. Der geführte Test dauert ein bis zwei Minuten.'],
      done: ['Fertig', 'Das Ergebnis steht unten.', 'Nach dem Reinigen oder Kalibrieren einfach nochmal testen, dann siehst du den Unterschied.'],
      over: 'Sitzung beendet', step: (a, b) => 'Schritt ' + a + ' von ' + b, next: 'Passt, weiter geht es.'
    },
    go: 'Geführter Test', again: 'Nochmal testen', watch: 'Live mitlaufen', direct: 'Per Bluetooth verbinden', seen: 'Verstanden', stopLive: 'Beenden', stopTest: 'Abbrechen', skip: 'Überspringen',
    note: {xbox: 'Dieser Controller meldet sich als Xbox-Pad. Hast du ein PlayStation-Pad, schließ DS4Windows, sonst sind die Werte gefiltert.', plain: 'Dieser Browser ordnet die Sticks anders zu. Am besten gehen Chrome oder Edge.', lost: 'Die Verbindung ist mitten im Test abgebrochen. Prüf Kabel oder Akku und drück eine Taste.',
      none: 'Kein Controller ausgewählt. Er muss in den Bluetooth-Einstellungen von Windows erst als verbunden stehen.', taken: 'Windows gibt den Controller nicht frei. Schließ DS4Windows oder HidHide und versuch es nochmal.', silent: 'Der Controller sendet nichts. Drück die PS-Taste und versuch es nochmal.'},
    test: {
      rest: 'Leg den Controller hin und lass beide Sticks los.', moved: 'Da war noch Bewegung drin. ', starts: n => 'Die Messung startet in ' + n + ' s.', still: 'Nicht berühren, die Ruhelage wird gemessen.',
      flick: {L: 'Linken Stick ganz nach außen drücken und loslassen, damit er zurückschnellt.', R: 'Rechten Stick ganz nach außen drücken und loslassen, damit er zurückschnellt.'}, slow: 'Nicht mit dem Daumen zurückführen, einfach loslassen.', twice: l => 'Je zweimal, Reihenfolge egal: ' + l,
      circle: {L: 'Linken Stick langsam am Rand entlang drehen, drei volle Runden.', R: 'Rechten Stick langsam am Rand entlang drehen, drei volle Runden.'}, fast: 'Etwas langsamer, sonst gehen Aussetzer unter.', hold: 'Immer am Anschlag bleiben. Eine Runde darf ruhig zwei Sekunden dauern.',
      click: {L: 'Linken Stick fünfmal fest reindrücken.', R: 'Rechten Stick fünfmal fest reindrücken.'}, count: n => 'Gezählt: ' + n + ' von 5', noClick: 'Klick kommt nicht an', stuck: 'Klappt es nicht? Dann geh mit dem linken Knopf hier weiter, das bisher Gemessene zählt trotzdem.'
    },
    live: {
      since: t => 'Live seit ' + t, waits: ', eine Meldung wartet auf die Spielpause',
      gone: ['Controller ist weg', 'Prüf das Kabel. Die Überwachung geht von selbst weiter, sobald er wieder da ist.'],
      goneRadio: ['Controller ist weg', 'Schalte ihn mit der PS-Taste ein oder lade ihn. Die Überwachung geht von selbst weiter, sobald er wieder da ist.'], radio: ' Spielst du per Bluetooth, verbinde den Controller erst direkt, denn Funkstörungen können genauso aussehen.',
      known: 'Läuft weiter mit', told: l => 'Schon gemeldet: ' + l + '.', toTest: ' Der geführte Test zeigt nach dem Match genauer, was los ist.', toLog: ' Was hilft, steht unten bei den Meldungen.',
      start: 'Läuft mit. Spiel einfach los.', free: 'Du kannst dieses Fenster minimieren.', see: 'Lass dieses Fenster sichtbar, zum Beispiel auf dem zweiten Monitor.', soon: ' Nach ein paar Minuten steht hier das erste Urteil.',
      ok: 'Alles in Ordnung', okSoFar: 'Bisher alles in Ordnung', none: n => 'Seit ' + n + ' Minuten kein Defekt gefunden.', eye: t => ' Im Auge behalten: ' + t + '.', blind: n => ' ' + n + ' Minuten fehlen, da war das Fenster verdeckt.',
      level: ['sammelt noch', 'gut', 'beobachten', 'auffällig'],
      rest: 'Ruhelage', restNone: 'Noch keine sichere Ruhephase gesehen', restAt: (p, n) => p + ' neben der Mitte, aus ' + n + (n === 1 ? ' Ruhephase' : ' Ruhephasen'),
      drop: 'Aussetzer', dropAt: n => n + ' in den letzten 10 Minuten', nil: 'Keine', jit: 'Zittern', jitAt: n => n + ' s in den letzten 5 Minuten', nilJit: 'Keins', few: 'Dafür kommen zu wenige Messwerte an',
      reach: 'Anschlag', reachNone: 'Noch nicht in alle Richtungen bewegt', reachAt: p => 'Mindestens ' + p + ' in jede Richtung',
      trig: 'L2 und R2', trigNone: n => n + ' noch nicht gezogen', trigAt: (n, p) => n + ' bis ' + p, btn: 'Tasten', btnBad: (b, n) => b + ' ' + n + '-mal doppelt', btnOk: n => n + ' Drücke, keiner doppelt',
      conn: 'Verbindung', connLost: n => n + '-mal getrennt', connGaps: n => n + ' kurze Lücken', connLate: (n, ms) => n + (n === 1 ? ' Verzögerung' : ' Verzögerungen') + ', bis zu ' + ms + ' ms', connOk: 'Durchgehend da', rate: 'Messrate', rateAt: n => n + ' Werte pro Sekunde', rateNone: 'Noch nicht bekannt',
      empty: ['Noch nichts aufgefallen', 'Hier steht später mit Uhrzeit, was die Überwachung gefunden hat.'], covered: ['Fenster war verdeckt', m => (m < 1 ? 'Kurz' : Math.round(m) + ' Minuten lang') + ' ohne Messung. Lass es beim Spielen sichtbar.'],
      short: 'Zu kurz für ein Urteil', clean: 'Keine Auffälligkeiten', ran: m => (m < 1 ? 'Unter einer Minute' : m === 1 ? 'Eine Minute' : m + ' Minuten') + ' mitgelaufen. ', longer: 'Ein Match lang sollte es schon sein.', fine: 'Der Controller hat in dieser Zeit sauber gemeldet.', row: (m, t) => 'Live, ' + m + ' min: ' + t, rowNone: 'keine Auffälligkeiten'
    },
    find: {
      drop2: (s, n, a) => [s + ': Signal setzt aus', n + ' Aussetzer auf der Achse ' + a + ' in den letzten Minuten. So schnell kann kein Daumen springen.', 'Für das nächste Match den Ersatz-Controller nehmen. Danach das Potentiometer reinigen oder tauschen.'],
      drop1: (s, a) => [s + ': einzelner Aussetzer', 'Ein unmöglich schneller Sprung auf der Achse ' + a + '. Ab drei davon kommt eine Warnung.', ''],
      drift2: (s, p, dz, left, dz2) => [s + ' driftet', 'Er steht unberührt auf ' + p + ', deine Deadzone ist ' + dz + '. ' + (left ? 'Das Auto lenkt damit von selbst.' : 'Die Kamera wandert damit von selbst.'), 'Als Notlösung die Deadzone auf ' + dz2 + ' stellen, danach kalibrieren.'],
      drift1: (s, p, dz) => [s + ' nähert sich der Deadzone', 'Er steht unberührt auf ' + p + ', deine Deadzone ist ' + dz + '.', 'Bald kalibrieren.'],
      scatter: (s, p) => [s + ' findet die Mitte nicht', 'Nach dem Loslassen bleibt er jedes Mal woanders stehen, die Lage streut um ' + p + '.', 'Reinigen und den geführten Test machen.'],
      reach: (s, d, p) => [s + ' kommt nicht bis zum Anschlag', 'Nach ' + d + ' waren in 40 Versuchen höchstens ' + p + ' drin, in die Gegenrichtung 100\u00a0%.', 'Kalibrieren und mit dem geführten Test nachmessen.'],
      trig: (t, p, gas) => [t + ' kommt nur auf ' + p, 'In 20 Zügen war nie der volle Weg dabei.' + (gas ? ' In Rocket League fehlt dir damit Gas.' : ''), 'Mit Trigger-Stops ist das normal, sonst prüfen.'],
      hang: (t, p, gas) => [t + ' geht nicht ganz zurück', 'In den letzten drei Minuten lag er nie unter ' + p + '.', gas ? 'Trigger reinigen, sonst gibst du dauernd leicht Gas.' : 'Trigger reinigen, sonst bremst du dauernd leicht mit.'],
      btn2: (b, n, jump) => [b + ' prellt', 'Ein Druck kam ' + n + '-mal doppelt an.' + (jump ? ' Ist das deine Sprungtaste, löst das ungewollte Doppelsprünge aus.' : ''), 'Taste reinigen, für das nächste Match den Ersatz-Controller nehmen.'],
      btn1: b => [b + ': doppelter Druck', 'Losgelassen und sofort wieder gedrückt, schneller als ein Finger kann. Ab drei davon kommt eine Warnung.', ''],
      jitter: s => [s + ': Signal zittert', 'Der Wert flackert von Meldung zu Meldung, auch wenn sich der Stick kaum bewegt.', 'Potentiometer reinigen oder tauschen. Kalibrieren hilft hier nicht.'],
      gaps: () => ['Verbindung stockt', 'Mehrmals kamen über 40 ms lang keine Daten vom Controller.', 'Anderes Kabel oder anderen USB-Port probieren.'],
      conn: (n, radio) => ['Verbindung war weg', 'Der Controller war ' + n + ' s lang nicht erreichbar.', radio ? 'Akku laden und den Abstand zum PC prüfen, bevor es im Match passiert.' : 'Kabel und USB-Port prüfen, bevor es im Match passiert.'],
      air1: (n, ms) => ['Bluetooth: Eingaben kommen verspätet', 'Bisher ' + n + '-mal, um bis zu ' + ms + ' ms.', 'Häuft es sich, kommt eine Warnung.'],
      air2: (n, ms) => ['Bluetooth stockt', 'In den letzten zehn Minuten kamen deine Eingaben ' + n + '-mal verspätet an, um bis zu ' + ms + ' ms. Das liegt am Funk oder an einem überlasteten PC, nicht am Stick.', 'Näher ran, den Bluetooth-Stick weg von USB-3-Buchsen und WLAN-Antennen, oder per Kabel spielen.']
    },
    result: {
      name: {off: 'Versatz in Ruhe', noise: 'Zittern in Ruhe', ret: 'Streuung nach dem Loslassen', jump: 'Sprünge beim Kreisen', miss: 'Fehlt bis zum Anschlag'}, level: ['gut', 'grenzwertig', 'auffällig'], absent: 'fehlt', click: k => 'Klick ' + k, of5: n => n + ' von 5',
      jumpTurn: (a, n) => 'Beim Kreisen reißt der Wert auf der Achse ' + a + ' immer wieder ab (' + n + ' Sprünge).', jumpRest: (a, p) => 'Der Wert auf der Achse ' + a + ' zittert um ' + p + ', obwohl niemand den Stick berührt.', worn: ' Das ist typisch für ein verschlissenes oder verschmutztes Potentiometer.',
      jump: ['Signal springt', a => 'Das Potentiometer für ' + a + ' reinigen oder tauschen. Kalibrieren hilft hier nicht.'],
      ret: ['Findet die Mitte nicht', p => 'Nach dem Loslassen bleibt der Stick jedes Mal woanders stehen, die Lage streut um ' + p + '. Dahinter steckt meist Abrieb im Potentiometer oder eine müde Feder.', 'Erst reinigen und nochmal messen. Bleibt es dabei, das Stick-Modul tauschen.'],
      off: ['Mitte ist verschoben', (p, d) => 'In Ruhe steht der Stick ' + p + ' nach ' + d + ', das Signal ist dabei aber stabil.', 'Kalibrieren reicht wahrscheinlich, das kostet nichts.', 'Erst kalibrieren. Bei so viel Versatz ist danach trotzdem oft das Potentiometer oder das Stick-Modul fällig.'],
      miss: ['Kommt nicht bis zum Anschlag', (d, p) => 'Nach ' + d + ' fehlen ' + p + ' bis zum vollen Ausschlag.', 'Kalibrieren und nochmal messen. Bleibt es dabei, das Stick-Modul tauschen.'],
      clickNone: k => [k + ' reagiert nicht', 'Beim Drücken kam kein Klick an.'], clickSome: (k, n) => [k + ' setzt aus', 'Nur ' + n + ' von 5 Klicks kamen an.'], clickTwice: k => [k + ' prellt', 'Ein Druck kommt teilweise mehrfach an.'], clickFix: 'Der Taster sitzt fest im Modul, also das Stick-Modul tauschen.',
      soft: ['Leichte Abweichung', l => 'Grenzwertig: ' + l + '. Ein klarer Defekt ist das noch nicht.', 'Kalibrieren oder die Deadzone im Spiel etwas erhöhen und später nochmal messen.'],
      nothing: ['Nicht gemessen', 'Alle Übungen für diesen Stick wurden übersprungen.', 'Test nochmal starten.'], fine: ['Unauffällig', 'Mitte, Rückweg, Reichweite und Klick liegen im normalen Bereich.', 'Was gemessen wurde, liegt im normalen Bereich. Übersprungene Übungen fehlen in der Bewertung.', 'Nichts zu tun. Tritt der Fehler nur im Spiel auf, prüf dort die Deadzone.'],
      head: {both: 'Beide Sticks haben ein Problem', soft: 'Kein klarer Defekt, nur leichte Abweichungen', fine: 'Beide Sticks sind unauffällig'}, helps: 'Was hilft:', tool: 'DualShock Calibration GUI öffnen', at: (t, n) => 'Gemessen am ' + t + (n ? ', ' + n + ' Messwerte pro Sekunde' : ''), zoomed: 'Ruhelagen, 5-fach vergrößert', edge: 'Erreichter Rand beim Kreisen', clock: (d, t) => d + ', ' + t + ' Uhr'
    },
    save: {busy: 'Wird gespeichert …', local: 'In diesem Browser gespeichert.', none: 'Dieses Fenster kann nichts speichern. Kopier die Werte, wenn du sie behalten willst.', copied: 'Kopiert', paste: 'Messwerte zum Kopieren', file: 'Aufzeichnung herunterladen'},
    host: {web: 'Der Live-Modus misst, solange dieses Fenster sichtbar ist, zum Beispiel auf dem zweiten Monitor. Ist es minimiert oder ganz verdeckt, gibt der Browser keine Controller-Daten mehr weiter.', link: 'Mit einer direkten Verbindung misst er auch im Hintergrund weiter, per Kabel und per Bluetooth. Der Browser fragt einmal, welcher Controller es ist.', connect: 'Direkt verbinden', linked: 'Der Controller ist direkt verbunden. Der Live-Modus misst weiter, auch wenn dieses Fenster verdeckt oder minimiert ist.'}
  }
};
if (typeof module !== 'undefined') module.exports = {WORDS};
