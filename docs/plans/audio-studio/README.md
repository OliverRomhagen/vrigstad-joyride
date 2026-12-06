# Sound studio: a working prototype of the rack

A working prototype of the sound studio ([#581](https://github.com/OliverRomhagen/vrigstad-joyride/issues/581)), the lab panel where a sound is built from modules, played, nudged and copied as code. Pick a starting board, press Play, turn the knobs and hear it change. Every sound is made live in Web Audio from a patch, with no recordings. It follows the audio plan ([audio.md](../audio.md), "The studio") and the panels plan ([panels.md](../panels.md)), and plays patches in the format of [#1092](https://github.com/OliverRomhagen/vrigstad-joyride/pull/1092), so a sound tuned here pastes into the game's code. It is a tool for finding the sounds and trying the rack, not the game's studio: that one is a Svelte panel behind `?lab=sound-studio`, and this page goes once it exists.

It is a Svelte page, served by Vite from the repo's root, as the paintball pistol's drafts are (run `npm install` first):

```sh
npx vite --config docs/plans/audio-studio/vite.config.mjs   # then http://localhost:5198/docs/plans/audio-studio/
```

Start with the volume low: a soft clip stops anything past full scale, but headphones are loud.

## What it does

Three tabs under the title show the same sound three ways:

- **Simple:** sliders for every sound. A synth sound (Laser, Blip, Thud, Whoosh, Ping, Hum, Alarm, Plain) shows the synth: two tones and a noise with grit, a filter with a sweep, an echo, a volume envelope, a pitch bend, a wobble, and a pitch that can follow a game value, built as an ordinary patch (`simple.js`). Any other sound shows its main controls, as Logic's Smart Controls do: each rack board has a handful (the engine's idle and top pitch, roughness, exhaust boom, combustion, wind…), each moving several knobs together and read back from the patch, so Simple, Full and the board always agree. A sound built by hand gets each module's main knob. One board menu serves every tab: Synth, Rack, and My sounds.
- **Full:** the rack below, with every module and wire. Opening it from Simple keeps the sound, so it is also the way to see how the synth is wired and change it; going back to Simple returns to the synth's own sliders.
- **Board (early):** the patch drawn as modules on a board, with a cable from each output to the socket it plugs into, solid for sound and dashed for what moves a knob. Drag from an output to a socket to wire, pick a cable up by its socket to move or unplug it, drag a module by its name; the sockets a cable can go to light up while it is in hand. Knob values are set in Full, and wiring by dragging is pointer-only: Full wires the same patch from the keyboard.

The rest of this section is the Full tab.

- **Nine starting boards:** Engine, Siren, No, Click, Crash, Gegga pop, Gegga splat, Kiosk bell, and Empty. The engine and the siren are the audio plan's; the rest are first guesses, to tune by ear.
- **Play.** A loop (the engine, the siren) plays until Stop, and a knob moves it while it plays. A one-shot plays once, and again each time you let go of a knob, so you hear what you changed. Repeat plays it over and over while you turn the knobs.
- **The game inputs.** A patch that reads the game (the engine) gets sliders for revs, throttle, speed and damage. Drive stands in for a car: hold the button, or W, to accelerate and S to brake, and the revs climb and drop through three gears as the plan describes.
- **The signal map** at the top of the rack shows the patch at a glance: each chain of sound on one line, sources first, and under each module what moves its knobs (an envelope, an LFO, a game input), dashed. A chain that joins one already drawn ends with that module's name, dimmed. A name opens its module, and every board starts folded, so the map is the way in. It answers the first question someone new asks, "how does this tie together", from the UX designer's review.
- **A wired knob says what its wire does**, under its slider: "set by revs: 45 Hz to 180 Hz" when a game input replaces the value, "+ hold each play: 0 up to 1 and back" when an envelope adds to it. A knob with nothing wired shows a plug to wire one, in place of an empty menu.
- **What moves a knob looks apart from what makes sound:** game inputs, LFOs and envelopes have an icon (a gauge, a wave, a rising line) and a muted edge, and their row says what they move.
- **The rack** draws each module from its kind's declaration (`kinds.js`), in signal order: knobs as sliders, choices as menus, a "from" menu beside each knob that a wire can move, and "In" beside each module that takes sound. A source that would close a loop without a delay is listed, but off. A wave or a filter type is a row of buttons, each drawing its shape, as synth plugins show them. Add a module of any kind, remove one, or switch the patch between loop and one-shot with its tag.
- **Mutate** moves every unlocked number a random distance along its slider, up to the amount on the slider beside it: a few percent is a nudge, 100 % a new sound. Undo goes back one step. A game input's mapping starts locked, as it is the sound's contract with the game.
- **Copy** gives the patch as `definePatch` code, with the format's constants, to paste into a PR.
- **The scope** under the transport draws the output's wave.

The mix strip (bus, priority, level) is kept with the patch and copied, but this page plays every sound flat through one master: the buses, distances, voices and priorities are the game's player's (#580).

## The files

The logic is plain JavaScript with no DOM, so the game's studio (#581) can take it as TypeScript; only `ui/` is Svelte.

- `kinds.js`: the module kinds, a copy of `src/game/sim/sounds/kinds.ts` from #1092 in plain JavaScript. Change both together while the prototype lives.
- `boards.js` and `simple.js`: the rack's starting boards, and the Simple synth with its own, both in the format.
- `player.js`: a sketch of #580's player: each kind's Web Audio nodes, wires into knobs (an input replaces the knob's value, an LFO or an envelope adds to it), envelopes, variation rolled per play, knob changes while a loop plays, and a soft clip on the master.
- `logic.js`: the rack's rules as pure functions of a patch: signal order, what may plug into what, each knob's slider and taper, what a wire does in words, the signal map and the patch as code.
- `board.js`: the board's layout: sockets, sizes and the columns modules start in.
- `studio.svelte.js`: the store, a class with `$state` fields: the patch, the modes, playing, Undo, Mutate, Drive and Copy. Every view reads it and calls it.
- `ui/`: the components, one per part of the window (`App`, `Simple`, `Rack` with `SignalMap`, `Module` and `KnobRow`, `Board`, `Mix`, `Inputs`, `Transport`, `Scope`, `Help`), and `studio.css`, one sheet for the page.
- `help.js`: the notes the question marks open.
- `saved.js`: the sounds saved in this browser, in IndexedDB.
- The kinds include two the format doesn't have yet: **delay** (an echo with feedback, its time and feedback wireable, and a mix) and **shaper** (grit, a waveshaper with a drive). The siren's street slapback and the buzzer's rasp use them; #1092's format would take them as kinds of its own.

## How close the sounds get

The sound designer tuned every starting board toward the real thing, with the modules there are; each board's comment in `boards.js` says what it is modelled on. None of it is checked by ear yet: the numbers are reasoned, and the levels measured (every board peaks between 0.2 and 0.8 at full volume).

- **The engine** follows a four-cylinder's firing frequency (rpm / 30: 27 Hz at idle to 200 Hz flat out), with combustion noise chopped at that rate, two fixed exhaust resonances the harmonics sweep through, and a lope that damage turns into a misfire.
- **The siren** is a Swedish-style electronic wail, 600 to 1400 Hz over 4.3 s, through a horn speaker's band. From memory: compare it with a recording of a Polisen utryckning.
- **The crash** layers a crumple, a thump, metal ringing at a panel's inharmonic modes and glass after it; **the kiosk bell** is a two-note door chime with a chime bar's partials (1, 2.76 and 5.4 times the note) and a strike.

Where the modules stop: hits that should be random (a crumple, glass, an engine's grit) come from square LFOs at rates that don't divide into each other, which is regular if you listen for it, and Simple's fixed ranges can't reach a bell's 2.76 partial or a real rev range. **A delay with feedback, its time wireable, closes most of the gap:** a comb filter for metal and bells, a slapback echo between houses, and a moving delay for Doppler and chorus; a waveshaper adds grit. Both are here now as the `delay` and `shaper` kinds, ahead of #1092's format: the siren and the buzzer use them, and the rest of the boards don't yet.

## What it leaves out

- **No checks.** A patch built here isn't run through #1092's `checkPatch`, so the rack can make a knob go out of range through a wire, or a one-shot with no envelope (it plays for a second).
- **Not in the game.** It can't follow your car, and nothing it makes is heard in the game until the patch is pasted into the code.
- **Saved in this browser only.** Save keeps a sound in IndexedDB under a name (the same name replaces it), and the board menu lists it under My sounds; the save popover loads and deletes them. Another browser, another device or cleared site data doesn't have them: Copy is still the way to put a sound in the game.
- **One stylesheet.** `studio.css` came over from the plain page whole; in the game each component keeps its own styles.
- **The phone drawer** shows the rack, Play, Mutate and Undo, and hides the input sliders: drive to move the engine. Repeat, Mutate's amount and the mix are desktop only.
- **No commands.** In the game, every action in the rack runs a `sound` or `tune set` command (decision 1 below); here they change the patch directly.

## Decisions it raises

1. **Which commands the rack runs.** Every action in a panel runs a command with source `panel`. The plan says two things: a knob's number also goes in the tunables registry (`tune set sound.siren.tone.frequency-hz 800`) and the `sound` commands are for building, yet "every action runs a `sound` command". Proposed: a slider runs `tune set`, as the tune panel does, so the console's log folds a drag the same way for both; building runs `sound` commands, and the plan's `list`, `play`, `set`, `add`, `wire`, `copy` and `reset` gain new from a board, remove and unwire. Mutate and Randomize roll numbers, so a replay gets the same sound only if they run as the concrete `tune set` lines they rolled, from their own `makeRnd` stream (rule 5). Lock and Undo are the studio's own state, not the patch's, so they need no command. All of it belongs in #581.
2. **Priority as five named steps.** The plan's `priority` is a free number. The rack offers five, named by what they keep when the voices run out (9 warnings and the siren, 7 rewards, 5 your own actions, 3 other things happening, 1 hovers and ambience), so a siren is never put at "world". Fixed steps are a fixed set, which the format would declare as an `as const` map, or the rack shows a number with a hint instead.
3. **No reordering.** The plan's rack can reorder modules; this one sorts itself in signal order, so the order always says what feeds what, and reordering goes.
4. **The phone shows less.** Fine for tuning on a phone; building a sound stays a desktop job.
5. **Two windows want the same corner.** The panels plan puts the tune window top right too. The panels store decides what happens when both are open: tabs in one window, or one moves.
6. **A keyboard player can't get back to the game** without closing the window, since only a click on the game gives focus back. F6, which moves focus between parts of a page in browsers, would do it. It belongs in the panels store, not in the rack.
7. **Previewing the car's own engine while driving plays it twice.** The rack's preview should mute the game's voice of the same patch while it plays.
8. **The crash's impact as a game input.** The sim already has it: a crash counts from 7 m/s (`CRASH_MIN_MS` in `src/game/health.ts`) and gets the impact's speed. Only the audio wiring is new: read once, when the crash starts, 7 to 30 m/s.
9. **Kept out of the first version:** the free board with cables and a scope on any cable, more than one wire into a knob, saving in the browser (Copy is the way to save), undo past one step, editing the per-play variation and the mix beyond bus, priority and level, several patches open at once, and a gamepad.
10. **Effects come when a sound needs them.** The first kinds are oscillator, noise, gain, filter, envelope, LFO and game input. A delay comes with the first sound that wants an echo, and reverb on a bus later, as the costliest node on a phone.
11. **The master's limiter is a soft clip, not a compressor.** Web Audio's compressor, tried first here, cut a 50 ms click to a third in Chrome even below its threshold, and raised the loops. #580's master needs a limiter that leaves short sounds alone; a soft clip does, at the cost of some distortion on a patch that runs past full scale.
