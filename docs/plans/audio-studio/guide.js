// The guide beside the studio: a short note on each part of the window, for the tab that is open. A part of the
// window carries `data-guide="<id>"`, so pointing at it (or tabbing to it) lights its note. Plainer than the "?" notes,
// which go deeper on one part.
import { MODE } from './studio.svelte.js';

/** each part's name, as its note's id and as `data-guide` on the part in the markup: one string, two places */
export const GUIDE_PART = {
  TABS: 'tabs',
  SOUND: 'sound',
  MIX: 'mix',
  CONTEXT: 'context',
  INPUTS: 'inputs',
  SECTIONS: 'sections',
  BOARD: 'board',
  PANEL: 'panel',
  LANES: 'lanes',
  DECK: 'deck',
  TAKES: 'takes',
  MUTATE: 'mutate',
  METER: 'meter',
};

const ALL = Object.values(MODE);
const ONE_SOUND = [MODE.SIMPLE, MODE.BOARD];

/** each part: the tabs it shows in (and `needsInputs`: only for a sound that reads the game), its name, and one or two sentences on what it is for */
export const GUIDE = [
  {
    id: GUIDE_PART.TABS,
    modes: ALL,
    title: 'Tabs',
    text: 'Simple tunes a sound with sliders, Board builds it from modules and cables, Sequence plays sounds together in time. Keys 1, 2 and 3.',
  },
  {
    id: GUIDE_PART.SOUND,
    modes: ALL,
    title: 'The sound',
    text: 'Pick one, or step with the arrows. “edited” goes back to it as loaded; A | B plays that against yours, and the pin keeps yours as the new A.',
  },
  {
    id: GUIDE_PART.MIX,
    modes: ONE_SOUND,
    title: 'Mix',
    text: 'Its group and priority in the game’s mix, and its level. Only the level changes what you hear here.',
  },
  {
    id: GUIDE_PART.CONTEXT,
    modes: ALL,
    title: 'Context',
    text: 'Hear it as a player will: under your engine or a siren, and further away.',
  },
  {
    id: GUIDE_PART.INPUTS,
    modes: ALL,
    needsInputs: true,
    title: 'Game inputs',
    text: 'For a sound that follows the game, as the engine does: move revs, throttle and speed by hand, pick Drive and hold W, or pick Car rig to drive the game’s own car with all its sounds, W A S D and Space.',
  },
  {
    id: GUIDE_PART.SECTIONS,
    modes: [MODE.SIMPLE],
    title: 'Sections',
    text: 'Each part of the synth, in the order they shape the sound, or a sound’s own controls, grouped under its part names. A title folds its section; the switch turns the synth’s optional parts on and off; the pictures redraw as you drag.',
  },
  {
    id: GUIDE_PART.BOARD,
    modes: [MODE.BOARD],
    title: 'The board',
    text: 'Modules as cards, cables between them. Drag from an output (right) to a socket (left) to wire; click a card for its knobs.',
  },
  {
    id: GUIDE_PART.PANEL,
    modes: [MODE.BOARD],
    title: 'The panel',
    text: 'The module you picked: every knob, a lock that keeps Mutate off it, and a dice that varies it on each play.',
  },
  {
    id: GUIDE_PART.LANES,
    modes: [MODE.SEQUENCE],
    title: 'Lanes',
    text: 'Each lane is a sound and the steps it plays on: light a step. “This sound” is the one you are editing, as it is now. Save keeps the sequence.',
  },
  {
    id: GUIDE_PART.DECK,
    modes: ALL,
    title: 'Deck',
    text: 'Play, or Stop while something goes on (Space). Repeat plays a one-shot again and again; the arrow beside it sets the pause, by name, slider or typed ms. ∞ makes it a loop.',
  },
  {
    id: GUIDE_PART.TAKES,
    modes: ONE_SOUND,
    title: '×5',
    text: 'Five plays in a row, each varied. Click a take to hear it again; Keep makes it the sound.',
  },
  {
    id: GUIDE_PART.MUTATE,
    modes: ONE_SOUND,
    title: 'Mutate and Undo',
    text: 'Mutate moves every unlocked knob a random step, up to its amount. Undo steps back, up to 50 times; with Shift it steps forward.',
  },
  {
    id: GUIDE_PART.METER,
    modes: ALL,
    title: 'Meter',
    text: 'The wave, the sound’s length, and its loudest moment since Play, before your volume: gold when the output had to squash it.',
  },
];
