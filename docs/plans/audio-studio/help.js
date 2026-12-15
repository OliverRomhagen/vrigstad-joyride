// The studio's help notes, which Help.svelte opens beside a question mark. The browser's own popover opens and closes
// them, so they need no script; where the browser can anchor a popover it sits by its button, elsewhere in the middle.

/** each note: the label a screen reader gives its question mark, and the note itself */
export const HELP = {
  sequence: {
    label: 'the sequencer',
    html: 'Hear sounds together, in time: a shot and its hit, a crash and the glass after it. Each <b>lane</b> is a sound and the steps it plays on; light a step to play it there. <b>This sound</b> is the one you are editing, as it is at each step, so a change in Simple or on the board is heard on the next pass. <b>Step</b> is how long each step lasts (four make a beat), and Play loops the pattern until Stop. A loop sound in a lane plays for one step. The save button keeps a sequence in this browser, to come back to.',
  },
  playback: {
    label: 'how it plays',
    html: '<b>One-shot</b> plays once and ends with its longest envelope: a click, a crash. <b>Loop</b> plays until Stop, its envelopes held at the top: an engine, a siren. For a one-shot, <b>pause</b> is how long Repeat waits after the sound ends before it plays again, so you can listen while you tweak.',
  },
  tabs: {
    label: 'the three tabs',
    html: '<b>Simple</b> tunes a sound with sliders: the synth’s own, in sections you switch on and off, or a sound’s own controls, in groups when it has many (the engine’s Running, Body, Exhaust and Noise). <b>Board</b> builds it: its modules as boxes, wired by cables you drag, and every knob of the module you click in the panel beside it. Both show the same sound. <b>Sequence</b> plays sounds together, in time: a shot and its hit.',
  },
  transport: {
    label: 'Play, Repeat, Mutate and the keys',
    html: '<b>Play</b> plays the sound: a loop until you stop it, a one-shot once. While something goes on until stopped (a loop, Repeat, the sequence, the takes, the context’s background), the same button is <b>Stop</b>. <b>Repeat</b> plays a one-shot over and over while you tune it, with the pause set under the arrow beside it: a named step from Minigun (20 ms) to Long (3 s), the slider, or a number typed in ms. <b>∞</b> makes the sound a loop, or a one-shot again. <b>Mutate</b> moves every unlocked knob a random distance, up to the amount beside it: a few percent tries variations of what you have, 100 % lands anywhere. A lock beside a knob keeps it as it is. <b>×5</b> plays the sound five times in a row, each play varied as Variation (or a knob’s dice on the board) sets: click a take to hear it again, and Keep makes it the sound. <b>Undo</b> goes back a step at a time, up to 50, and Shift with it redoes. A <b>dot</b> beside the sound’s name says it changed since it was loaded or saved; the turning arrow at the end of A | B goes back to that. <b>A | B</b> switches between the sound as loaded (A) and yours (B) and plays it, to judge by ear; the pin keeps what you hear as the new A. The number by the scope is the loudest the sound got since Play, before the listening volume: gold when the master had to squash it. Keys, from anywhere but a text field: <b>Space</b> plays and stops, <b>R</b> repeats, <b>M</b> mutates, <b>L</b> switches loop and one-shot, <b>V</b> plays ×5, <b>B</b> switches A and B, <b>1</b>, <b>2</b> and <b>3</b> the tabs, <b>Ctrl Z</b> or <b>⌘ Z</b> undoes, with Shift redoes.',
  },

  context: {
    label: 'the context',
    html: 'Hear the sound as a player will. <b>Background</b> plays a loop under everything you play, from the first Play until Stop: your engine at a cruise, a siren, a chase. It sits under the sound and the meter leaves it out. <b>Distance</b> puts a sound placed in the world that far away: quieter by its own distances, and duller, as through air. <b>Full within</b> and <b>silent past</b> are those distances, saved with the sound. A flat sound (your own car, the menus) is heard the same everywhere. The curve and the air are the studio’s stand-ins until the game’s player settles them.',
  },
  mix: {
    label: 'the mix',
    html: 'How the sound sits among the game’s other sounds. <b>Bus</b>: the group it plays in (engine, effects, voice, ambience, menus), so a settings slider can turn a whole group down. <b>Priority</b>: which sounds the game keeps when too many play at once. <b>Level</b>: how loud it is against the rest of its bus. <b>On this page only Level changes what you hear.</b> Bus and priority are saved with the sound and go into Copy, for the game’s player to use.',
  },
  inputs: {
    label: 'the game inputs',
    html: 'Values the game sends the sound every frame, each from 0 to 100 %: how fast the engine turns (revs), how far the pedal is down (throttle), how far it is lifted for the crackle (overrun, which Drive keeps at 1 less the throttle), the mini-turbo running (boost), the speed and the damage. Move a slider to hear the sound follow it, or pick <b>Drive</b> and hold W (or the button) to accelerate through the gears, and S to brake. <b>Car rig</b> drives the game’s own car instead, its engine, tyres and wheels together as the game plays them (<b>flat</b> bursts a tyre, <b>water</b> puts it in water): W and S for the throttle and reverse, A and D to steer, Space to brake (brake and steer at speed to drift). Turning the open engine’s or the tyres’ knobs changes what the car plays at once. <b>Chase</b> hears it from behind, as the camera does; <b>Driver’s seat</b> from inside, through the car’s body.',
  },
  wiring: {
    label: 'how to wire',
    html: '<b>Sound:</b> open a module that takes sound (a gain, a filter) and pick a source under <b>In</b>. Nothing is heard until a chain reaches <b>out</b>, this row. <b>A knob:</b> press the plug beside it and pick what moves it: an envelope (once each play), an LFO (a repeating wobble) or a game input (it takes over the value). New modules come from <b>Add module</b>, in the board’s bar.',
  },
  controls: {
    label: 'the controls',
    html: 'The sound’s own sliders. A synth sound shows the synth, part by part in the order it shapes the sound: the optional parts (bend, echo, wobble, variation, following the game) start off, bypassed: their switch, or a click on the title, turns them on. The pictures redraw as you drag. The wire on the left is the sound’s path to its output: a solid tap is a stage the sound passes through, a dashed one moves a knob in it, and a part switched off has none. Any other sound shows its own controls, each moving several knobs together, in groups when it has many; a sound built by hand gets each module’s main knob. A title folds its part.',
  },
  board: {
    label: 'the board',
    html: 'The same sound as boxes and cables. Each box is a module; a cable runs from its output on the right to a socket on another box’s left. Solid gold cables carry sound, dashed ones move a knob. <b>To wire</b>, drag from an output to a socket: the sockets that can take it light up. <b>To move or remove a cable</b>, pick it up by the socket it plugs into and drop it on another socket, or anywhere else to unplug it. Click a box for its knobs in the panel, or pick it in the module menu; drag a box anywhere on it to move it. Remove is in the panel, whose menus wire from the keyboard too.',
  },
};
