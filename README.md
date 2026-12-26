# Stick Drift Monitor for Rocket League

**Free live controller test for Rocket League players. It watches your PS5 DualSense while you play and tells you when stick drift, signal dropouts, jitter or a double-firing button is getting in your way.**

### [▶ Start it in your browser](https://bgsntbkx4r-cell.github.io/rocket-league-stick-drift-monitor/)

No install, no mod, no account. For Chrome and Edge on a PC, in English and German.

![Live mode of the Stick Drift Monitor: both sticks of a PS5 DualSense and a warning that the left stick signal drops out](docs/live.png)

## Is it you or your controller?

- Your **car turns by itself** when you only hold accelerate.
- Your **camera moves by itself** although you do not touch the right stick.
- Your **car randomly double jumps** instead of flipping.
- Flips go the wrong way, or steering cuts out for a split second.
- You keep raising your **controller deadzone** to hide it.

All of this can come from a worn controller. The monitor tells you which part it is and whether calibrating, cleaning or replacing helps.

## What it finds

| Fault | What you notice in Rocket League | How the monitor spots it |
| --- | --- | --- |
| **Stick drift** | Car steers or camera moves by itself | The untouched stick keeps resting off center, compared with your in-game deadzone |
| **Signal dropouts** | Steering cuts out, flips go wrong | The value jumps faster than any thumb can move |
| **Jitter** | Shaky steering, restless camera | The value flickers although the stick barely moves |
| **Short reach** | Slower turns to one side | Forty pushes in one direction never reach the edge |
| **Double-firing button** | Unwanted double jumps | A press comes back faster than a finger can |
| **Weak or sticky trigger** | Not full throttle, or never quite off it | R2 and L2 do not travel all the way |
| **Loose cable** | Input freezes | The connection drops for a moment |

## How to use it

1. Connect the controller by USB and close DS4Windows, which changes the readings.
2. [Open the page](https://bgsntbkx4r-cell.github.io/rocket-league-stick-drift-monitor/) in Chrome or Edge and press any button on the controller.
3. Pick a mode:
   - **Watch live** runs beside the game. Enter your Rocket League deadzone and play. If something is wrong, it waits for the next break in play, lets the controller vibrate briefly and shows what helps. Keep the window visible, for example on a second monitor. The browser stops passing on controller data when it is minimized or fully covered.
   - **Guided test** takes one to two minutes and gives a full diagnosis for both sticks. Good before a match, or to compare before and after cleaning.

![Result of the guided test: the right stick signal jumps, which points to a worn potentiometer](docs/guided-test.png)

*The screenshots show a simulated controller.*

## Questions players ask

### Why does my car turn by itself in Rocket League?

Almost always because the left stick no longer rests in the middle and your deadzone is smaller than that offset. The game then sees steering input that you never gave. Raising the deadzone just above the resting position is a quick fix. After that, calibrate the stick or clean its potentiometer.

### What is the best controller deadzone for Rocket League?

The smallest one your controller can hold. The game starts at 0.30, many competitive players use 0.05 to 0.10. That only works while the stick rests inside that value. In live mode, the monitor warns you before drift gets there.

### Why does my car randomly double jump?

If the jump button bounces, one press arrives as two. The monitor counts presses that come back faster than a finger can. If nothing shows up there, look at your dodge deadzone.

### How do I test a PS5 controller for stick drift on PC?

Connect it by USB, open the page, press any button and start the guided test.

### Does calibrating fix stick drift?

Only if the center has moved and the signal is steady. The free [DualShock Calibration GUI](https://dualshock-tools.github.io/) does that for the DualSense. If the signal jumps or drops out, the potentiometer inside the stick is worn or dirty, and calibrating does not help. The guided test tells the two apart.

### Can I use it online with Easy Anti-Cheat?

It reads the controller the same way any online controller test does. It is not a mod, never touches the game and sends no input. We have not found an official statement from Psyonix about companion tools like this, so ask the tournament admin before official matches.

### Does it work with Xbox and PS4 controllers, or on the PS5?

It is built for the PS5 DualSense on a PC. Other controllers that the browser recognizes as a standard gamepad should work as well, but have not been tested yet. On the PS5 itself, no other program can reach the controller.

## How reliable is it?

This is an early version. In 60 simulated hours of healthy play it raised no false alarm, and it found every fault built into the simulation. Testing with real controllers has only just begun. The limits are rules of thumb, not figures from Sony.

**Got a false alarm, or did it miss something?** Please [open an issue](https://github.com/bgsntbkx4r-cell/rocket-league-stick-drift-monitor/issues) and attach the file you get from **Download recording**. It holds the stick readings, not your name or your matches.

## Privacy

Everything stays in your browser. No tracking, no ads, nothing is uploaded.

## For developers

Plain HTML and JavaScript, no build step. Open `index.html` in Chrome or Edge, or serve the folder with any web server.

| File | What it does |
| --- | --- |
| `watch.js` | The live detection. Takes readings, reports faults, knows nothing about the page |
| `app.js` | The page: reading the controller, drawing, guided test, live mode |
| `words.js` | All texts in English and German. Translations are welcome |
| `host.js` | Where results are kept |
| `test/` | A simulated player on a mechanical model of a stick, with built-in faults |

Run the checks with `npm test` (Node 20 or newer, nothing to install).

## License

[MIT](LICENSE). The Geist typeface in `fonts/` is under the [SIL Open Font License](fonts/OFL.txt).

Not affiliated with Psyonix, Epic Games or Sony. Rocket League, PlayStation and DualSense are trademarks of their owners.
