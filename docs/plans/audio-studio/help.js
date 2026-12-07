// The studio's help notes, which Help.svelte opens beside a question mark. The browser's own popover opens and closes
// them, so they need no script; where the browser can anchor a popover it sits by its button, elsewhere in the middle.

/** each note: the label a screen reader gives its question mark, and the note itself */
export const HELP = {
  sequence: {
    label: 'the sequencer',
    html: 'Hear sounds together, in time: a shot and its hit, a crash and the glass after it. Each <b>lane</b> is a sound and the steps it plays on; light a step to play it there. <b>This sound</b> is the one you are editing, as it is at each step, so a change in Simple or on the board is heard on the next pass. <b>Step</b> is how long each step lasts (four make a beat), and Play loops the pattern until Stop. A loop sound in a lane plays for one step.',
  },
  playback: {
    label: 'how it plays',
    html: '<b>One-shot</b> plays once and ends with its longest envelope: a click, a crash. <b>Loop</b> plays until Stop, its envelopes held at the top: an engine, a siren. For a one-shot, <b>pause</b> is how long Repeat waits after the sound ends before it plays again, so you can listen while you tweak.',
  },
  tabs: {
    label: 'the three tabs',
    html: '<b>Simple</b> tunes a sound with sliders: the synth’s own, or a sound’s main controls. <b>Board</b> builds it: its modules as boxes, wired by cables you drag, and every knob of the module you click in the panel beside it.',
  },
  transport: {
    label: 'Play, Repeat, Mutate and the keys',
    html: '<b>Play</b> plays the sound: a loop until you press Stop, a one-shot once. <b>Repeat</b> plays a one-shot over and over while you tune it, with the pause set in Playback. <b>Mutate</b> moves every unlocked knob a random distance, up to the amount beside it: a few percent tries variations of what you have, 100 % lands anywhere. A lock beside a knob keeps it as it is. <b>×5</b> plays the sound five times in a row, each play varied as Variation (or a knob’s dice on the board) sets: click a take to hear it again, and Keep makes it the sound. <b>Undo</b> goes back one step. Keys, from anywhere but a text field: <b>Space</b> plays and stops, <b>R</b> repeats, <b>M</b> mutates, <b>L</b> switches loop and one-shot, <b>V</b> plays ×5, <b>1</b>, <b>2</b> and <b>3</b> the tabs, <b>Ctrl Z</b> or <b>⌘ Z</b> undoes.',
  },

  mix: {
    label: 'the mix',
    html: 'How the sound sits among the game’s other sounds. <b>Bus</b>: the group it plays in (engine, effects, voice, ambience, menus), so a settings slider can turn a whole group down. <b>Priority</b>: which sounds the game keeps when too many play at once. <b>Level</b>: how loud it is against the rest of its bus. <b>On this page only Level changes what you hear.</b> Bus and priority are saved with the sound and go into Copy, for the game’s player to use.',
  },
  inputs: {
    label: 'the game inputs',
    html: 'Values the game sends the sound every frame, each from 0 to 100 %: how fast the engine turns (revs), how far the pedal is down (throttle), the speed and the damage. Move a slider to hear the sound follow it, or pick <b>Drive</b> and hold W (or the button) to accelerate through the gears, and S to brake.',
  },
  map: {
    label: 'the signal map',
    html: 'The whole sound at a glance. Each line is one chain of sound, from where it starts on the left to <b>out</b>, the speakers. Under a module, dashed: what moves one of its knobs, such as an envelope that opens a volume, or the throttle that opens a filter. Tap a name to open its module below.',
  },
  wiring: {
    label: 'how to wire',
    html: '<b>Sound:</b> open a module that takes sound (a gain, a filter) and pick a source under <b>In</b>. Nothing is heard until a chain reaches <b>out</b>, this row. <b>A knob:</b> press the plug beside it and pick what moves it: an envelope (once each play), an LFO (a repeating wobble) or a game input (it takes over the value). New modules come from <b>Add module</b>, below.',
  },
  board: {
    label: 'the board',
    html: 'The same sound as boxes and cables. Each box is a module; a cable runs from its output on the right to a socket on another box’s left. Solid gold cables carry sound, dashed ones move a knob. <b>To wire</b>, drag from an output to a socket: the sockets that can take it light up. <b>To move or remove a cable</b>, pick it up by the socket it plugs into and drop it on another socket, or anywhere else to unplug it. Click a box for its knobs in the panel; drag it by its name; its x removes it. The panel’s menus wire from the keyboard too.',
  },
};
