// The studio's help: a question mark beside a part of the panel opens a short note on what it is and how to use it.
// It uses the browser's own popover (`popovertarget`), so it opens, closes on Esc or a click outside, and keeps focus
// right with no script; where the browser can anchor a popover it sits by its button, elsewhere in the middle.

const HELP = {
  tabs: {
    label: 'the three tabs',
    html: '<b>Simple</b> is a ready-made synth: move the sliders, no wiring. <b>Full</b> shows the same sound as modules and the wires between them, and lets you change what goes where. <b>Board</b> draws those modules and wires as boxes and cables, and you wire by dragging cables. Knob values are set in Full.',
  },
  transport: {
    label: 'Play, Repeat and Mutate',
    html: '<b>Play</b> plays the sound: a loop until you press Stop, a one-shot once. <b>Repeat</b> plays a one-shot over and over while you tune it. <b>Mutate</b> moves every unlocked knob a random distance, up to the amount on the slider beside it: a few percent tries variations of what you have, 100 % lands anywhere, for something new. A lock beside a knob keeps it as it is. <b>Undo</b> goes back one step.',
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
    html: 'The same sound as boxes and cables. Each box is a module; a cable runs from its output on the right to a socket on another box’s left. Solid gold cables carry sound, dashed ones move a knob. <b>To wire</b>, drag from an output to a socket: the sockets that can take it light up. <b>To move or remove a cable</b>, pick it up by the socket it plugs into and drop it on another socket, or anywhere else to unplug it. Drag a box by its name; its x removes it.',
  },
};

/** a question mark that opens the note for `key`; the title is the fallback where popovers aren't supported */
export function help(key) {
  const { label, html } = HELP[key];
  const id = `help-${key}`;
  const plain = html.replace(/<[^>]+>/g, '');
  return `<button type="button" class="help" popovertarget="${id}" aria-label="Help: ${label}" title="${plain}" style="anchor-name: --${id}"><i data-lucide="circle-help"></i></button><div id="${id}" popover class="help-pop" style="position-anchor: --${id}">${html}</div>`;
}
