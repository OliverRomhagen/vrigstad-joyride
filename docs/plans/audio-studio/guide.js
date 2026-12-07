// The guide beside the studio: a short note on each part of the window, for the tab that is open. A part of the
// window carries `data-guide="<id>"`, so pointing at it (or tabbing to it) lights its note. Plainer than the "?" notes,
// which go deeper on one part.
import { MODE } from './studio.svelte.js';

const ALL = Object.values(MODE);
const ONE_SOUND = [MODE.SIMPLE, MODE.BOARD];

/** each part: the tabs it shows in (and `needsInputs`: only for a sound that reads the game), its name, and one or two sentences on what it is for */
export const GUIDE = [
  {
    id: 'tabs',
    modes: ALL,
    title: 'Tabs',
    text: 'Simple tunes a sound with sliders, Board builds it from modules and cables, Sequence plays sounds together in time. Keys 1, 2 and 3.',
  },
  {
    id: 'sound',
    modes: ALL,
    title: 'The sound',
    text: 'Pick one, or step with the arrows. “edited” goes back to it as loaded; A | B plays that against yours, and the pin keeps yours as the new A.',
  },
  {
    id: 'mix',
    modes: ONE_SOUND,
    title: 'Mix',
    text: 'Its group and priority in the game’s mix, and its level. Only the level changes what you hear here.',
  },
  {
    id: 'context',
    modes: ALL,
    title: 'Context',
    text: 'Hear it as a player will: under your engine or a siren, and further away.',
  },
  {
    id: 'inputs',
    modes: ALL,
    needsInputs: true,
    title: 'Game inputs',
    text: 'For a sound that follows the game, as the engine does: move revs, throttle and speed by hand, or pick Drive and hold W.',
  },
  {
    id: 'sections',
    modes: [MODE.SIMPLE],
    title: 'Sections',
    text: 'Each part of the synth, top to bottom as they shape the sound. The switch turns the optional ones on and off; the pictures redraw as you drag.',
  },
  {
    id: 'board',
    modes: [MODE.BOARD],
    title: 'The board',
    text: 'Modules as cards, cables between them. Drag from an output (right) to a socket (left) to wire; click a card for its knobs.',
  },
  {
    id: 'panel',
    modes: [MODE.BOARD],
    title: 'The panel',
    text: 'The module you picked: every knob, a lock that keeps Mutate off it, and a dice that varies it on each play.',
  },
  {
    id: 'lanes',
    modes: [MODE.SEQUENCE],
    title: 'Lanes',
    text: 'Each lane is a sound and the steps it plays on: light a step. “This sound” is the one you are editing, as it is now. Save keeps the sequence.',
  },
  {
    id: 'deck',
    modes: ALL,
    title: 'Deck',
    text: 'Play, or Stop while something goes on (Space). Repeat plays a one-shot again and again, with its pause under the arrow; ∞ makes it a loop.',
  },
  {
    id: 'takes',
    modes: ONE_SOUND,
    title: '×5',
    text: 'Five plays in a row, each varied. Click a take to hear it again; Keep makes it the sound.',
  },
  {
    id: 'mutate',
    modes: ONE_SOUND,
    title: 'Mutate and Undo',
    text: 'Mutate moves every unlocked knob a random step, up to its amount. Undo steps back, up to 50 times; with Shift it steps forward.',
  },
  {
    id: 'meter',
    modes: ALL,
    title: 'Meter',
    text: 'The wave, the sound’s length, and its loudest moment since Play, before your volume: gold when the output had to squash it.',
  },
];
