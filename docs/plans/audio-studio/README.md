# Sound studio: a working prototype

A working prototype of the sound studio ([#581](https://github.com/OliverRomhagen/vrigstad-joyride/issues/581)), the lab panel where a sound is built from modules, played, nudged and copied as code. Pick a starting board, press Play, turn the knobs and hear it change. Every sound is made live in Web Audio from a patch, with no recordings. It follows the audio plan ([audio.md](../audio.md), "The studio") and the panels plan ([panels.md](../panels.md)), and plays patches in the format of [#1092](https://github.com/OliverRomhagen/vrigstad-joyride/pull/1092), so a sound tuned here pastes into the game's code. It is a tool for finding the sounds and trying the rack, not the game's studio: that one is a Svelte panel behind `?lab=sound-studio`, and this page goes once it exists.

It is a Svelte page, served by Vite from the repo's root, as the paintball pistol's drafts are (run `npm install` first):

```sh
npx vite --config docs/plans/audio-studio/vite.config.mjs   # then http://localhost:5198/docs/plans/audio-studio/
```

Start with the volume low: a soft clip stops anything past full scale, but headphones are loud.

## What it does

Three tabs under the title: **Simple** tunes a sound, the **Board** builds it, and **Sequence** plays sounds together, in time.

- **Simple:** sliders for every sound. A synth sound (Laser, Blip, Thud, Whoosh, Ping, Hum, Alarm, Plain) shows the synth: two tones and a noise with grit, a volume envelope, a pitch bend, a filter with a sweep, an echo, a wobble, how much each play varies, and a pitch that can follow a game value, built as an ordinary patch (`simple.js`). Each section is a header bar, as a synth's module is, with its help behind a question mark; the optional ones (bend, echo, wobble, variation, following the game) have an on/off switch, fold to their bar when off and come back as they were. The envelope, the bend, the filter's curve, the wobble and the echo's repeats each get a small picture drawn from their sliders (`pictures.js`). Any other sound shows its main controls, as Logic's Smart Controls do: each rack board has a handful (the engine's idle and top pitch, roughness, exhaust boom, combustion, wind…), each moving several knobs together and read back from the patch, so Simple and the board always agree. A sound built by hand gets each module's main knob.
- **Board:** the patch as modules on a board, a cable from each output to the socket it plugs into, solid for sound and dashed for what moves a knob. Drag from an output to a socket to wire, pick a cable up by its socket to move or unplug it; a card drags from anywhere but those connections. Hovering an output or a plugged socket lights its cables, and the sockets a cable can go to light up while it is in hand. **Click a module** (or pick it from the module menu above the board) and the panel beside the board shows it whole, its name in the title (click to rename it; a rack sound's Simple controls that pointed at the old name drop out): what feeds it, its choices, every knob with its value, a plug or menu to wire it, its lock for Mutate, a dice that makes it vary on each play (by ± 2 to 50 %), and a line saying what each wire does ("set by revs: 27 Hz to 200 Hz"). The panel's menus wire the patch from the keyboard as well as the cables do with a pointer. With nothing picked, the panel steps aside so the whole patch has the room. On a phone the board is too small to drag, so the panel alone builds the sound.

- **Sequence:** a step sequencer for hearing sounds together, such as the paintball's shot and its hit 200 ms later (the pattern it starts on). Each lane is a sound (a synth or rack board, a saved sound, or **This sound**, the one being edited, as it is at each step, so a change in Simple or on the board is heard on the next pass) and the steps it plays on; lanes mute, go and come. The step length (20 to 500 ms, shown as a tempo at four steps a beat) and 8, 16 or 32 steps; the deck plays the pattern again and again until Stop, booked ahead on the audio clock so the timing holds, and the playhead lights the step being heard. A loop sound in a lane plays for one step. The save button beside the steps keeps a sequence in this browser, as a sound is kept (a lane on a saved sound that is later deleted stays, silent).

Around all three:

- **One sound menu** for both tabs, with arrows to step through it as a synth's preset browser does (a one-shot plays as you step): Synth, Rack (Engine, Siren, No, Click, Crash, Gegga pop, Gegga splat, Kiosk bell, Empty) and My sounds. **New** starts from the plain synth tone in Simple, an empty patch on the board.
- **Keys**, from anywhere but a text field: **Space** plays and stops (and never clicks the button you last pressed), **R** repeats, **M** mutates, **L** switches loop and one-shot, **V** plays ×5, **B** switches A and B, **1**, **2** and **3** the tabs, **Ctrl Z** or **⌘ Z** undoes and with Shift redoes; W and S are Drive's pedals. Each button's tooltip names its key.
- **The deck:** Play, Stop, Repeat (its arrow sets the pause between repeats) and ∞ (loop or one-shot) as a player's icon buttons, as on Winamp or VLC; Play lights while the sound plays, and starts it again from the top when pressed again. The phone, which has no deck, keeps loop and the pause in a strip of their own. A loop plays until Stop, and a knob moves it while it plays. A one-shot plays once, and again each time you let go of a slider. Repeat plays it over and over while you tweak.
- **The game inputs.** A patch that reads the game (the engine) gets sliders for revs, throttle, speed and damage. Drive stands in for a car: hold the button, or W, to accelerate and S to brake, and the revs climb and drop through three gears.
- **Variation and Play ×5:** a sound can vary on each play, so one heard often doesn't repeat exactly: Simple's Variation sliders (pitch, filter, length, loudness) or a knob's dice on the board. Settings rolled together share one roll, so the synth's two tones move as one. **×5** plays five takes in a row, spaced by the repeat pause; click a take to hear it again, and **Keep** makes it the sound (the synth's own sliders move, for a synth sound).
- **Mutate** moves every unlocked number a random distance along its slider, up to its amount: a split button, its right half showing the amount and opening named steps (Nudge 3 %, Tweak 10 %, Vary 25 %, Shake 50 %, Anything 100 %) and a fine control. A game input's mapping starts locked, as it is the sound's contract with the game.
- **Knobs or sliders:** a switch in the tab row shows a sound's parameters (the synth's, a sound's main controls, the board panel's knobs) as faders or as knobs, a grid of dials as on a synth; the choice is kept in this browser. A knob turns by dragging up or down (Shift for fine) or by the arrow keys, on the same scales as the sliders, and fills from the middle for a value that goes both ways. The game inputs, the levels and the repeat pause stay faders: they are positions that move, where a knob is a setting you dial in.
- **Undo, edited and A/B.** Undo goes back up to 50 steps (a slider's drag is one), across loads too, and Shift redoes. **edited** beside the sound's name says it changed since it was loaded or saved; clicking it goes back to that, and Undo brings the edits back. Loading another sound over an edited one says that Undo brings it back. **A | B** (or the key) switches between the sound as loaded (A) and yours (B) and plays the one switched to, the way a sound designer judges "better"; either side can be changed while it is on, and the pin keeps what you hear as the new A.
- **The context**, a strip under Mix: hear the sound as a player will. A **background** plays under everything from the first Play until Stop (your engine at a cruise, a siren, a chase, from the rack's own loops), under the sound and left out of the meter. **Distance** puts a sound placed in the world that far away, quieter by its own distances (the format's `referenceM` and `maxM`, editable here and saved with it) and duller, as through air; a curve shows where you stand. The falloff curve (Web Audio's inverse) and the air are the studio's stand-ins: the format has no curve yet, and the game's player (#580) should settle both, with the distances as console tunables.
- **The level meter** beside the scope: a bar for the loudness now and a number for the peak since the last Play, both before the listening volume, so sounds compare whatever the page's volume. The number turns gold when the master's soft clip squashed the sound.
- **Copy** gives the patch as `definePatch` code, with the format's constants, to paste into a PR. **Save** keeps it in this browser.
- **The scope** in the transport draws the output's wave, with the sound's length in its corner; **question marks** explain each part. The listening volume is in the title bar: how loud the page plays, apart from a sound's own level.
- **Sliders stay quiet:** a pale track and thumb, gold only on what Mutate just moved, so gold keeps meaning something.

The mix strip (bus, priority, level) is kept with the patch and copied, but this page plays every sound flat through one master: the buses, distances, voices and priorities are the game's player's (#580).

## The files

The logic is plain JavaScript with no DOM, so the game's studio (#581) can take it as TypeScript; only `ui/` is Svelte.

- `kinds.js`: the module kinds, a copy of `src/game/sim/sounds/kinds.ts` from #1092 in plain JavaScript. Change both together while the prototype lives.
- `boards.js` and `simple.js`: the rack's starting boards, and the Simple synth with its own, both in the format.
- `player.js`: a sketch of #580's player: each kind's Web Audio nodes, wires into knobs (an input replaces the knob's value, an LFO or an envelope adds to it), envelopes, variation rolled per play, knob changes while a loop plays, and a soft clip on the master.
- `logic.js`: the studio's rules as pure functions of a patch: signal order, what may plug into what, each knob's slider and taper, what a wire does in words, the macros behind Simple's controls and the patch as code.
- `board.js`: the board's layout: sockets, sizes and the columns modules start in.
- `studio.svelte.js`: the store, a class with `$state` fields: the patch, the tab, the selected module, playing, Undo, Mutate, Drive, Save and Copy. Every view reads it and calls it.
- `ui/`: the components, one per part of the window (`App`, `Simple` with `SmartControls`, `Board` with `BoardPanel`, `KnobRow`, `InsRow` and `Choice`, `Playback`, `Mix`, `Inputs`, `Transport`, `Scope`, `SavePopover` for sounds and sequences, `Help`), and `studio.css`, one sheet for the page.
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
- **Saved in this browser only.** Save keeps a sound in IndexedDB under a name (the same name replaces it), with where each module sits on the board, and the board menu lists it under My sounds; the save popover loads and deletes them. Another browser, another device or cleared site data doesn't have them: Copy is still the way to put a sound in the game.
- **One stylesheet.** `studio.css` came over from the plain page whole; in the game each component keeps its own styles.
- **The phone drawer** shows Simple and the board's panel (not the board itself), Play, Mutate and Undo, and hides the input sliders: drive to move the engine. Repeat, Mutate's amount and the mix are desktop only.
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
9. **Kept out of the first version:** the free board with cables and a scope on any cable, more than one wire into a knob, saving in the browser (Copy is the way to save), the mix beyond bus, priority and level, several patches open at once, and a gamepad.
10. **Effects come when a sound needs them.** The first kinds are oscillator, noise, gain, filter, envelope, LFO and game input. A delay comes with the first sound that wants an echo, and reverb on a bus later, as the costliest node on a phone.
11. **The master's limiter is a soft clip, not a compressor.** Web Audio's compressor, tried first here, cut a 50 ms click to a third in Chrome even below its threshold, and raised the loops. #580's master needs a limiter that leaves short sounds alone; a soft clip does, at the cost of some distortion on a patch that runs past full scale.
