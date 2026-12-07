# Sound studio: wireframe of the rack

A clickable wireframe of the sound studio's rack ([#581](https://github.com/OliverRomhagen/vrigstad-joyride/issues/581)), the lab panel where a sound is built from modules, played, nudged and copied as code. It follows the audio plan ([audio.md](../audio.md), "The studio") and the panels plan ([panels.md](../panels.md)). Nothing in it plays: it shows what the panel would look like and do, before any of it is built. It is a draft to talk about, not decided.

To open it, serve the repo's root and open `/docs/plans/audio-studio/` (the fonts and icons come from `node_modules`, so run `npm install` first):

```sh
python3 -m http.server 8697   # then http://127.0.0.1:8697/docs/plans/audio-studio/
```

The card at the bottom left steps through its states, and "Show on a phone" shows the drawer at 390 × 844.

## What it shows

- **A panel in a window over the game,** top right on a desktop, 420 px wide, in the HUD's look (`src/index.html`'s tokens): the game keeps running behind it. On a phone it is a tab in the docked drawer across the top, half the screen high, so the joystick and the touch buttons stay free. The title row, the tabs, the close button and the grips are the host's (`Window.svelte` and the drawer in the panels plan), drawn here only so the panel has its frame; the host's resize grips aren't drawn. The panel registers one title, "Sound studio", and the "lab" badge would come from its registration as a lab experiment's panel.
- **The mix strip** at the top: the bus, the priority, the level as a balance in dB, never a loudness, and the length. The rest (distances, voices, cooldown) is folded under "Mix details", where bus effects will go once there are any.
- **The rack** lists the modules in signal order, sources first, so reading it top to bottom is the signal path. It ends with `out`, a fixed row and not a module, as the plan's format has it. Folded, a module is one line that says what feeds it and what it feeds. Open, each knob has a slider, its value, a "from" picker that wires it, and a lock.
- **A wire is made at the end that receives it,** with the "from" picker, and read at both ends. A module this one already feeds, directly or further on, is listed but off, as wiring it back would close a loop without a delay in it.
- **Playing a loop** shows the inputs it uses (revs, throttle, speed, damage) as sliders, or follows the car you drive. Play holds a loop until Stop.
- **Mutate** nudges every unlocked number and marks what changed, with a dot and in the text a screen reader reads. Undo goes back one step. Shapes, types and the game inputs are locked by default.
- **Copy** gives the patch as code to paste into a PR; if the browser refuses the clipboard, the code shows in a box, selected.

The mock rebuilds the rack on each click, so focus falls back to the page; the real rack keeps focus on the control you used.

## Where the content comes from

- **The boards and the engine patch** are the audio director's starting points, to tune by ear: Engine, Siren, No, Click, Crash, Gegga pop, Gegga splat, Kiosk bell, and Empty. The engine is the plan's (two detuned saws and a square an octave down on revs, a low-pass on throttle, noise on speed, a wobble on damage), written out as 16 modules and 18 wires.
- **The layout and the flow** are the UX designer's: the list that sorts itself, wiring at the receiving end, the states, and the phone's drawer.

## Decisions it raises

1. **Which commands the rack runs.** Every action in a panel runs a command with source `panel`. The plan says two things: a knob's number also goes in the tunables registry (`tune set sound.siren.tone.frequency-hz 800`) and the `sound` commands are for building, yet "every action runs a `sound` command". Proposed: a slider runs `tune set`, as the tune panel does, so the console's log folds a drag the same way for both; building runs `sound` commands, and the plan's `list`, `play`, `set`, `add`, `wire`, `copy` and `reset` gain new from a board, remove and unwire. Mutate and Randomize roll numbers, so a replay gets the same sound only if they run as the concrete `tune set` lines they rolled, from their own `makeRnd` stream (rule 5). Lock and Undo are the studio's own state, not the patch's, so they need no command. All of it belongs in #581.
2. **Priority as five named steps.** The plan's `priority` is a free number. The mock offers five, named by what they keep when the voices run out (9 warnings and the siren, 7 rewards, 5 your own actions, 3 other things happening, 1 hovers and ambience), so a siren is never put at "world". Fixed steps are a fixed set, which the format would declare as an `as const` map, or the rack shows a number with a hint instead.
3. **No reordering.** The plan's rack can reorder modules; this one sorts itself in signal order, so the order always says what feeds what, and reordering goes.
4. **The phone shows less.** The drawer leaves out the mix strip (no bus or priority on a phone), shows the inputs as one read-only line, and puts a knob's "from" picker and lock behind a "more" button. Fine for tuning on a phone; building a sound stays a desktop job.
5. **Two windows want the same corner.** The panels plan puts the tune window top right too. The panels store decides what happens when both are open: tabs in one window, or one moves.
6. **A keyboard player can't get back to the game** without closing the window, since only a click on the game gives focus back. F6, which moves focus between parts of a page in browsers, would do it. It belongs in the panels store, not in the rack.
7. **Previewing the car's own engine while driving plays it twice.** The rack's preview should mute the game's voice of the same patch while it plays.
8. **The crash's impact as a game input.** The sim already has it: a crash counts from 7 m/s (`CRASH_MIN_MS` in `src/game/health.ts`) and gets the impact's speed. Only the audio wiring is new: read once, when the crash starts, 7 to 30 m/s.
9. **Kept out of the first version:** the free board with cables and a scope, more than one wire into a knob, saving in the browser (Copy is the way to save), undo past one step, editing the per-play variation and the mix beyond bus, priority and level, several patches open at once, and a gamepad.
10. **Effects come when a sound needs them.** The first kinds are oscillator, noise, gain, filter, envelope, LFO and game input; the master's limiter is #580's. A delay comes with the first sound that wants an echo, and reverb on a bus later, as the costliest node on a phone.
