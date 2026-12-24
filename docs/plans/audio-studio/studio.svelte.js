// fallow-ignore-file unused-class-member -- the components call the store through the studio prop, which Fallow cannot follow into .svelte files
// The studio's state and what its controls do, as one store the components read and call. The patch is reactive
// state, so both views (Simple and the board) redraws itself when it changes; the player gets a plain snapshot of it,
// as Web Audio needs plain data. In the game this becomes the studio's panel store (#581), on the panels store (#1084).
import { SvelteSet } from 'svelte/reactivity';
import { ENGINE_BY_CAR } from '#game/sim/sounds/library';
import { TOP_GEAR_REVS } from '#game/sim/sounds/revs';
import { TyreGround } from '#game/sim/sounds/tyres';
import { BOARDS } from './boards.js';
import { GAME_INPUT, isShelfQ, KIND, KNOB, knobValue, MODULE_KINDS, OUT, SHELF_Q_MAX } from './kinds.js';
import {
  controlFits,
  controlValues,
  fromShare,
  isReplaced,
  newModule,
  patchCode,
  scaleOf,
  TAPER,
  taperFor,
  toShare,
} from './logic.js';
import { followPatch, Player, patchLength, rollTakeWithFactors } from './player.js';
import { CarRig } from './rig.svelte.js';
import { deleteSequence, deleteSound, listSequences, listSounds, saveSequence, saveSound } from './saved.js';
import { buildSimplePatch, isSectionOff, SIMPLE_BOARDS, SIMPLE_SECTIONS } from './simple.js';

/** tuning a sound with sliders, building it on the board, and hearing sounds together in a sequence */
export const MODE = { SIMPLE: 'simple', BOARD: 'board', SEQUENCE: 'sequence' };

/** the sequencer: a lane's sound is the one being edited, a board, or a saved sound */
export const THIS_SOUND = 'this-sound';
/** the step lengths and counts the sequencer offers (ms, steps) */
export const SEQ_STEP_MS = { MIN: 20, MAX: 500, START: 100 };
export const SEQ_STEP_COUNTS = [8, 16, 32];
/** how far ahead the sequencer books its steps on the audio clock, and how often it looks (s, ms) */
const SEQ_LOOKAHEAD_S = 0.12;
const SEQ_TICK_MS = 25;
/** the sequencer keeps a booked voice this long after its start, to cut it on Stop (s), and this many playhead marks */
const SEQ_VOICE_KEEP_S = 4;
const SEQ_BOOKED_MAX = 64;
const steps = (count, on = []) => Array.from({ length: count }, (_, i) => on.includes(i));

/** where Mutate's amount starts: each unlocked knob moves at most this share of its slider, a gentle nudge */
const MUTATE_START = 0.06;
/** where Repeat's pause starts: a repeated one-shot waits this long after its end before it plays again (s) */
const REPEAT_GAP_S = 0.35;
/** the longest pause between repeats (s) */
export const REPEAT_GAP_MAX_S = 3;
/** the shortest: a log scale can't reach 0, and 5 ms is a minigun's rattle (s) */
export const REPEAT_GAP_MIN_S = 0.005;
/** the pause's slider, on a log scale, so the short pauses a rattle needs get most of it, not its first few pixels */
export const REPEAT_GAP_SCALE = { min: REPEAT_GAP_MIN_S, max: REPEAT_GAP_MAX_S, taper: TAPER.LOG, unit: 's' };
/**
 * where each game input starts when you open a board: an engine ticking over, a little throttle, the tyres gripping
 * on a hard road, a slide's own character halfway, and a siren wailing, neither coming nor going
 */
const START_INPUTS = {
  ...Object.fromEntries(Object.values(GAME_INPUT).map(input => [input, 0])),
  [GAME_INPUT.REVS]: 0.2,
  [GAME_INPUT.THROTTLE]: 0.15,
  [GAME_INPUT.OVERRUN]: 0.85,
  [GAME_INPUT.TREAD]: 0.5,
  [GAME_INPUT.HARD]: 1,
  [GAME_INPUT.APPROACH]: 0.5,
};
/** the pretend car of Drive: how fast it gains and loses speed (share of top speed per second) */
export const DRIVE = { ACCEL: 0.16, COAST: 0.05, GEARS: 3, TOP_KMH: 160 };
/** the drive's pedals, held on screen or with W, S and D */
export const PEDAL = { GAS: 'gas', BRAKE: 'brake', SLIDE: 'slide' };
const noPedals = () => ({ [PEDAL.GAS]: false, [PEDAL.BRAKE]: false, [PEDAL.SLIDE]: false });
/**
 * Drive's slide: how fast the tyres break loose and grip again (per second), and how long a held slide takes to charge
 * the mini-turbo to its orange spark (s); the blue spark comes at half of it
 */
const SLIDE = { GRIP_PER_S: 6, CHARGE_S: 2, BLUE_AT: 0.5, BLUE: 0.5 };
/** the game inputs Drive moves itself; the rest stay sliders while it drives */
export const DRIVEN_INPUTS = [
  GAME_INPUT.REVS,
  GAME_INPUT.THROTTLE,
  GAME_INPUT.OVERRUN,
  GAME_INPUT.SPEED,
  GAME_INPUT.SKID,
  GAME_INPUT.CHARGE,
  GAME_INPUT.SPARK,
];
/** the game input that says how much of the tyres is on each ground */
export const GROUND_INPUT = {
  [TyreGround.HARD]: GAME_INPUT.HARD,
  [TyreGround.GRAVEL]: GAME_INPUT.GRAVEL,
  [TyreGround.GRASS]: GAME_INPUT.GRASS,
};
/** a sound's parameters as faders or as knobs: a preference each viewer keeps in this browser */
export const CONTROL_STYLE = { SLIDER: 'slider', KNOB: 'knob' };
const CONTROL_STYLE_KEY = 'sound-studio:controls';
function savedControlStyle() {
  try {
    const style = localStorage.getItem(CONTROL_STYLE_KEY);
    return Object.values(CONTROL_STYLE).includes(style) ? style : CONTROL_STYLE.SLIDER;
  } catch {
    return CONTROL_STYLE.SLIDER; // storage blocked: sliders, and the choice lasts for the visit
  }
}

/**
 * The keys for the listen-tweak-listen loop: `key` is what KeyboardEvent.key gives (lower case), `label` what a
 * tooltip and the help show. Space plays from anywhere but a text field, so it never clicks the button last pressed.
 */
export const KEYS = {
  PLAY: { key: ' ', label: 'Space' },
  REPEAT: { key: 'r', label: 'R' },
  MUTATE: { key: 'm', label: 'M' },
  LOOP: { key: 'l', label: 'L' },
  SIMPLE: { key: '1', label: '1' },
  BOARD: { key: '2', label: '2' },
  SEQUENCE: { key: '3', label: '3' },
  UNDO: { key: 'z', label: 'Ctrl Z or ⌘ Z' },
  REDO: { key: 'z', label: 'Ctrl Shift Z or ⌘ Shift Z' },
  AB: { key: 'b', label: 'B' },
  TAKES: { key: 'v', label: 'V' },
};

/** Play ×5: how many rolls of the variation it plays in a row, and how long each take of a loop lasts (s) */
const TAKE_COUNT = 5;
const LOOP_TAKE_S = 1.2;
/** how many steps Undo can go back */
const HISTORY_MAX = 50;
/** A/B: the two sides. A is the reference (the sound as loaded or saved, until Keep as A), B your version */
export const SIDE = { A: 'a', B: 'b' };

/**
 * the context: a background heard under the sound, as in the game, made of the rack's own loops. `boards` are what
 * plays; the engine runs at a steady cruise
 */
export const BED = {
  NONE: { id: 'none', label: 'Nothing', boards: [] },
  ENGINE: { id: 'engine', label: 'Your engine, cruising', boards: [ENGINE_BY_CAR.volvo] },
  SIREN: { id: 'siren', label: 'A siren', boards: ['siren'] },
  CHASE: { id: 'chase', label: 'A chase: engine and siren', boards: [ENGINE_BY_CAR.volvo, 'siren'] },
};
const BED_INPUTS = {
  [GAME_INPUT.REVS]: 0.45,
  [GAME_INPUT.THROTTLE]: 0.3,
  [GAME_INPUT.OVERRUN]: 0.7,
  [GAME_INPUT.SPEED]: 0.5,
  [GAME_INPUT.DAMAGE]: 0,
  // the siren wailing, neither coming nor going
  [GAME_INPUT.APPROACH]: 0.5,
  [GAME_INPUT.YELP]: 0,
};

/** where a knob's variation starts when its dice is switched on on the board: ± this share of its value */
export const VARY_START = 0.1;

const SIMPLE_KNOBS = SIMPLE_SECTIONS.flatMap(sec => sec.knobs);
/** two patches make the same sound: the same modules, wires and loop, whatever their mix */
const sameSound = (a, b) =>
  JSON.stringify([a.modules, a.wires, a.isLoop, a.variation ?? []]) ===
  JSON.stringify([b.modules, b.wires, b.isLoop, b.variation ?? []]);
const clone = v => structuredClone(v);
/** JSON with every object's keys in order, so a sound back to its values reads the same whatever was renamed or moved */
const stableJson = v =>
  JSON.stringify(v, (_key, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : value,
  );
/** the longest distance a sound's own distances take (m) */
const DISTANCE_MAX_M = 2000;
/** a saved sound's id in the board menu, apart from the boards' own */
export const SAVED = 'saved:';
/** what Simple can fold, so a synth section and a group of controls of the same name fold apart */
export const FOLD = { SECTION: 'section', GROUP: 'group' };
const foldKey = (kind, title) => `${kind}:${title}`;
/** how long a toast stays before it fades (ms): long enough to read a short line */
const TOAST_MS = 2600;
const NO_STORAGE =
  'This browser keeps nothing for this page (a private window, or site data blocked): Copy is the way to keep a sound.';

export class Studio {
  mode = $state(MODE.SIMPLE);
  /** a short confirmation (saved, copied, deleted), shown as a toast that fades on its own; the footer keeps its line */
  toast = $state('');
  #toastTimer = 0;
  boardId = $state(SIMPLE_BOARDS[0].id);
  /** the Simple board the synth started from, kept while the board picks its own */
  simpleId = $state(SIMPLE_BOARDS[0].id);
  /** the sound is the Simple synth's, built from its settings; otherwise it is a rack patch */
  isSynth = $state(true);
  /** the rack board a sound came from, saved or not: a sound saved before controls were in the patch takes its board's */
  originId = $state(null);
  /** the sounds saved in this browser, newest first */
  saved = $state.raw([]);
  /** the Simple synth's settings; its patch is built from them after every change */
  simple = $state(clone(SIMPLE_BOARDS[0].params));
  patch = $state(buildSimplePatch(SIMPLE_BOARDS[0].params));
  /** Simple's sections and groups folded to their header, by `foldKey`: a choice of the page, not the sound's, so it
   * stays across sounds */
  #folded = new SvelteSet();
  /** `module.knob` Mutate leaves alone */
  locks = new SvelteSet();
  /** `module.knob`, or a Simple slider's key, that the last Mutate moved */
  changed = new SvelteSet();
  /** the module the board's panel shows, or `out`, or null */
  selected = $state(null);
  /** `module.knob` whose "from" menu is open though nothing is wired yet */
  wiring = new SvelteSet();
  /** where each module was dragged on the board, kept while the board stays */
  boardPos = $state({});
  /** how many steps Undo and Redo can take: the steps themselves are plain snapshots, kept out of the state */
  undoDepth = $state(0);
  redoDepth = $state(0);
  #history = [];
  #future = [];
  /** a slider or knob is being dragged: the drag is one step for Undo, taken when it starts */
  #dragging = false;
  /** the sound as it was loaded or last saved, as JSON: what "edited" compares against, and what Revert brings back */
  #base = $state('');
  #baseState = null;
  /** A/B: which side is the one on screen and heard, and the other side, waiting (null: A is the sound as loaded) */
  abSide = $state(SIDE.B);
  #otherSide = null;
  inputs = $state({ ...START_INPUTS });
  driving = $state(false);
  gear = $state(1);
  /** a loop is playing (a one-shot plays and ends by itself) */
  looping = $state(false);
  repeat = $state(false);
  status = $state('');
  copied = $state(false);
  /** the browser refused the clipboard: the code shows in a box to copy by hand */
  copyText = $state('');
  mapOpen = $state(true);
  mixOpen = $state(false);
  inputsOpen = $state(true);
  /** the tab's main strip (Controls, Modules, Lanes) open */
  mainOpen = $state(true);
  /** back in Simple with a synth sound the board changed: Simple can't show it, so it says so instead of rebuilding it */
  simpleChanged = $state(false);
  amount = $state(Math.round(MUTATE_START * 100));
  controlStyle = $state(savedControlStyle());
  /**
   * the sequence: a step length and lanes, each a sound and the steps it plays on. It starts on the paintball's shot
   * and its hit 200 ms later, to hear the two together.
   */
  sequence = $state({
    stepMs: SEQ_STEP_MS.START,
    count: 16,
    lanes: [
      { id: 1, source: 'gegga-pop', muted: false, steps: steps(16, [0, 8]) },
      { id: 2, source: 'gegga-splat', muted: false, steps: steps(16, [2, 10]) },
    ],
  });
  /** the sequences saved in this browser, newest first, and the name the open one was saved or loaded under */
  savedSequences = $state.raw([]);
  sequenceName = $state('');
  /** the sequence is playing, and the step the playhead is on (-1 when stopped) */
  seqPlaying = $state(false);
  seqStep = $state(-1);
  #seq = null;
  /** the pause between repeats of a one-shot (s), read at each repeat, so a change is heard on the next one */
  repeatGap = $state(REPEAT_GAP_S);
  /**
   * Play ×5's takes: each roll of the variation as played (its modules, and each variation entry's factor), the take
   * being heard, and the one last picked to hear again, which Keep makes the sound. Null until Play ×5.
   */
  takes = $state.raw(null);
  takeNow = $state(-1);
  takePicked = $state(-1);
  #takeTimers = [];
  /** the variation the open takes were rolled from: Keep reads their factors against it, in its order */
  #takesVariation = [];
  /** the name of an edited sound a load just replaced, for the status line's word that Undo brings it back */
  #leftEdits = null;
  /** what each Simple section was before its switch turned it off, by title */
  #switchedOff = {};
  /** the takes' voices, booked ahead on the audio clock, so Stop silences the ones not heard yet */
  #takeVoices = [];
  volume = $state(50);

  /** the context: what plays under the sound, and how far away the sound is (m) */
  context = $state({ bed: BED.NONE.id, distanceM: 0 });
  contextOpen = $state(false);
  /** the background is playing: Stop has something to stop after a one-shot has ended */
  bedPlaying = $state(false);
  #bedVoices = [];
  /** made on the first Play: a browser starts sound only after a click or a key */
  player = $state.raw(null);
  /** counts the plays that start a fresh reading of the meter's peak (a play, Play ×5, the sequence): the meter starts
   * drawing again on each */
  meterEpoch = $state(0);
  /** the game's voice playing the sound (src/game/audio/voice.ts) */
  voice = null;
  /** the patch the voice plays, as it was started or last followed: a playing loop moves to match each edit from it */
  #voicePatch = null;
  /** the Drive buttons and keys held down */
  pedals = $state(noPedals());
  /** what Drive's tyres slide on */
  ground = $state(TyreGround.HARD);
  #repeatTimer = 0;
  #lastFrame = 0;
  /** a knob moved that the playing loop couldn't follow: it starts again when the knob is let go */
  #pendingRestart = false;
  /** the car rig: the game's own car, its engine and tyres, driven from the keys (rig.svelte.js) */
  rig = new CarRig();

  constructor() {
    this.loadBoard(SIMPLE_BOARDS[0].id);
    this.forgetHistory();
    this.refreshSaved();
    this.refreshSequences();
  }
  /** confirms something done, in a toast that leaves by itself, so the footer's line stays put */
  notify(text) {
    this.toast = text;
    clearTimeout(this.#toastTimer);
    this.#toastTimer = setTimeout(() => {
      this.toast = '';
    }, TOAST_MS);
  }
  /** a fresh start for Undo: the page opening (on its first sound, or the one the address names) isn't a step */
  forgetHistory() {
    this.#history = [];
    this.#future = [];
    this.#setDepths();
  }

  /** every board, the synth's and the rack's, in one list for every tab */
  get boards() {
    return [...SIMPLE_BOARDS, ...BOARDS];
  }
  get board() {
    return this.boards.find(b => b.id === this.boardId);
  }
  /** the Simple controls of a sound: the patch's own, those whose knobs are all still in it */
  get controls() {
    return (this.patch.controls ?? []).filter(c => controlFits(this.patch, c));
  }
  get usedInputs() {
    return Object.values(GAME_INPUT).filter(i =>
      Object.values(this.patch.modules).some(m => m.kind === KIND.INPUT && m.input === i),
    );
  }
  get length() {
    return this.patch.isLoop ? null : patchLength(this.patch);
  }
  /** the sound varies from play to play: Play ×5 has something to show */
  get varies() {
    return !!this.patch.variation?.length;
  }
  /** the sound differs from how it was loaded or last saved */
  get isEdited() {
    return stableJson(this.patch) !== this.#base;
  }
  get canUndo() {
    return this.undoDepth > 0;
  }
  get canRedo() {
    return this.redoDepth > 0;
  }
  get playing() {
    if (this.mode === MODE.SEQUENCE) return this.seqPlaying;
    return this.patch.isLoop ? this.looping : this.repeat;
  }
  /**
   * something goes on until Stop: a loop, Repeat, the sequence, Play ×5's takes or the context's background. The deck's
   * one Play/Stop button stops it then; otherwise it plays. A single one-shot ends by itself, so it never counts
   */
  get sounding() {
    return this.looping || this.repeat || this.seqPlaying || this.takeNow >= 0 || this.bedPlaying || this.rig.running;
  }
  /** the deck's Play/Stop button, and Space: stops what goes on until Stop, or plays */
  playStop() {
    if (this.sounding) this.stop();
    else this.playButton();
  }

  // ---------- undo and redo, the edited mark, and A/B ----------
  /** the sound as it stands: what Revert and A/B keep and bring back */
  #soundState() {
    return $state.snapshot({
      patch: this.patch,
      boardId: this.boardId,
      simple: this.simple,
      simpleId: this.simpleId,
      isSynth: this.isSynth,
      originId: this.originId,
    });
  }
  /**
   * an Undo step: the sound, and what belongs to it, so Undo across a load brings it all back: its board layout, its
   * locks, what "edited" compares with, and its A/B sides
   */
  #snapshot() {
    return {
      sound: this.#soundState(),
      boardPos: $state.snapshot(this.boardPos),
      locks: [...this.locks],
      base: this.#base,
      baseState: this.#baseState,
      otherSide: this.#otherSide,
      abSide: this.abSide,
      switchedOff: { ...this.#switchedOff },
    };
  }
  /** the synth's sliders still make this sound: no board edit has changed it */
  #synthMatches() {
    return (
      this.isSynth &&
      sameSound($state.snapshot(this.patch), buildSimplePatch(this.simple, $state.snapshot(this.patch.mix)))
    );
  }
  /** puts a kept sound back, whichever tab is open; gives what was playing, for #resume */
  #restoreSound(sound) {
    const was = { looping: this.looping, repeat: this.repeat };
    this.stopAll(); // the sound it goes back to may be the other kind, loop or one-shot
    Object.assign(this, structuredClone(sound));
    this.simpleChanged = this.isSynth && !this.#synthMatches();
    this.changed.clear();
    this.closeTakes();
    return was;
  }
  #restore(step) {
    const was = this.#restoreSound(step.sound);
    this.boardPos = clone(step.boardPos);
    this.locks.clear();
    for (const key of step.locks) this.locks.add(key);
    this.#base = step.base;
    this.#baseState = step.baseState;
    this.#otherSide = step.otherSide;
    this.abSide = step.abSide;
    this.#switchedOff = { ...step.switchedOff };
    return was;
  }
  /** after a sound came back: a loop or Repeat that was playing goes on, a one-shot plays once */
  #resume({ looping, repeat }) {
    if (looping && this.patch.isLoop) this.play();
    else if (repeat && !this.patch.isLoop) this.toggleRepeat();
    else this.audition();
  }
  #setDepths() {
    this.undoDepth = this.#history.length;
    this.redoDepth = this.#future.length;
  }
  /** before a change: the sound as it was becomes a step Undo can go back to, and Redo's steps are dropped */
  remember() {
    this.#history.push(this.#snapshot());
    if (this.#history.length > HISTORY_MAX) this.#history.shift();
    this.#future = [];
    this.#setDepths();
  }
  undo() {
    if (!this.#history.length) return;
    this.#future.push(this.#snapshot());
    const was = this.#restore(this.#history.pop());
    this.#setDepths();
    this.edited(`Back one step${this.#history.length ? ` (${this.#history.length} more)` : ''}. Redo with Shift.`);
    this.#resume(was);
  }
  redo() {
    if (!this.#future.length) return;
    this.#history.push(this.#snapshot());
    const was = this.#restore(this.#future.pop());
    this.#setDepths();
    this.edited('Forward one step.');
    this.#resume(was);
  }
  /** a drag of a slider or knob: one step for Undo, taken as it starts; released() ends it */
  #startDrag() {
    if (this.#dragging) return;
    this.#dragging = true;
    this.rig.dragging = true;
    this.remember();
    this.closeTakes(); // takes were rolled from the sound before the drag
  }
  /** what "edited" compares against from now on: the sound as it is (after a load or a save) */
  #setBase() {
    this.#baseState = this.#soundState();
    this.#base = stableJson(this.#baseState.patch);
  }
  /** back to the sound as it was loaded or last saved, as one step for Undo */
  revert() {
    if (!this.#baseState || !this.isEdited) return;
    this.remember();
    const was = this.#restoreSound(this.#baseState);
    this.edited('Back to the sound as it was loaded. Undo brings your edits back.');
    this.#resume(was);
  }
  /**
   * A/B: swaps the sound for the other side and plays it, to judge which is better by ear. A starts as the sound as
   * loaded (or saved); either side can be edited while it is on.
   */
  toggleAB() {
    const other = this.#otherSide ?? this.#baseState;
    if (!other) return;
    this.#otherSide = this.#soundState();
    const was = this.#restoreSound(other);
    this.abSide = this.abSide === SIDE.A ? SIDE.B : SIDE.A;
    this.edited(
      this.abSide === SIDE.A ? 'Hearing A, the reference. B (or the key) goes back.' : 'Hearing B, your version.',
    );
    this.#resume(was);
  }
  /** the sound you hear becomes A, the reference, and you go on changing it as B */
  keepAsA() {
    // on A, the sound heard already is A, and B waits as it was: nothing to keep
    if (this.abSide === SIDE.A) {
      this.status = 'This is A already. B, waiting, is kept as it was.';
      return;
    }
    this.#otherSide = this.#soundState();
    this.status = 'Kept as A. Change it, then A/B compares with this.';
  }

  /** after any change to the patch: old copied code is out of date, and a playing loop takes the change */
  edited(status) {
    // no drag calls this: one still on missed its release (a slider let go where it began fires no change), and the
    // rig would hold every sound it must start again until the next drag ends
    if (this.#dragging) {
      this.#dragging = false;
      this.rig.released();
    }
    if (status !== undefined) this.status = status;
    this.copied = false;
    this.copyText = '';
    this.closeTakes(); // takes were rolled from the sound before the change
    if (this.looping && !this.syncLoop()) this.restart();
  }

  // ---------- playing ----------
  /** made on the first press: a browser lets a page start sound only after a click or a key */
  #ensurePlayer() {
    if (!this.player) {
      this.player = new Player();
      this.player.setVolume(this.volume / 100);
      this.#applyDistance();
    }
    if (this.player.ctx.state !== 'running') this.player.ctx.resume();
    return this.player;
  }
  play() {
    if (this.rig.running && this.rigSoundId) {
      // the rig plays it already: the deck's voice would play it twice
      this.status = 'The car rig plays this sound: drive to hear it, and turn its knobs as you go.';
      return;
    }
    this.#ensurePlayer();
    this.#startBed();
    this.meterEpoch++;
    this.#voicePatch = $state.snapshot(this.patch);
    this.voice = this.player.play(this.#voicePatch, $state.snapshot(this.inputs));
    this.looping = this.patch.isLoop;
  }
  restart() {
    this.voice?.stop();
    this.play();
  }
  stopAll() {
    // a loop lets its release fall; a one-shot, which stop() leaves alone, is cut, so it doesn't ring over what comes next
    this.voice?.stop();
    if (this.voice && !this.voice.isEnding) this.voice.cut();
    this.voice = null;
    this.#voicePatch = null;
    this.looping = false;
    this.repeat = false;
    clearTimeout(this.#repeatTimer);
    for (const t of this.#takeTimers) clearTimeout(t);
    for (const v of this.#takeVoices) v.cut();
    this.#takeTimers = [];
    this.#takeVoices = [];
    this.takeNow = -1;
  }

  // ---------- the context: a background under the sound, and its distance ----------
  /** the background plays from the first sound until Stop, so it is there under every play, as in the game */
  #startBed() {
    if (this.#bedVoices.length || !this.player) return;
    const bed = Object.values(BED).find(b => b.id === this.context.bed) ?? BED.NONE;
    for (const id of bed.boards) {
      const board = BOARDS.find(b => b.id === id);
      if (board) this.#bedVoices.push(this.player.playBed(clone(board.patch), BED_INPUTS));
    }
    this.bedPlaying = this.#bedVoices.length > 0;
  }
  #stopBed() {
    for (const v of this.#bedVoices) v.stop();
    this.#bedVoices = [];
    this.bedPlaying = false;
  }
  setBed(id) {
    this.context.bed = id;
    const wasOn = this.#bedVoices.length > 0 || this.playing;
    this.#stopBed();
    if (wasOn) this.#startBed();
  }
  /** the sound's own distances when it is placed in the world; null when it is flat, heard the same everywhere */
  get distances() {
    const mix = this.patch.mix;
    return mix.positional ? { referenceM: mix.referenceM, maxM: mix.maxM } : null;
  }
  setDistance(m) {
    this.context.distanceM = m;
    this.#applyDistance();
  }
  #applyDistance() {
    this.player?.setDistance(this.context.distanceM);
  }
  /** a positional sound's own distances (format fields): full within the first, stopped past the second (m) */
  setReferenceM(m) {
    if (!Number.isFinite(m) || m <= 0) return;
    this.remember();
    this.patch.mix.referenceM = Math.min(DISTANCE_MAX_M, Math.max(1, Math.round(m)));
    if (this.patch.mix.maxM < this.patch.mix.referenceM) this.patch.mix.maxM = this.patch.mix.referenceM;
    this.#applyDistance();
    this.edited();
  }
  setMaxM(m) {
    if (!Number.isFinite(m) || m <= 0) return;
    this.remember();
    this.patch.mix.maxM = Math.min(DISTANCE_MAX_M, Math.max(this.patch.mix.referenceM, Math.round(m)));
    this.#applyDistance();
    this.edited();
  }

  // ---------- variation: Play ×5 and keeping a take ----------
  /** plays five rolls of the variation in a row, spaced by Repeat's pause, and keeps them to hear again or keep */
  playTakes() {
    if (this.mode === MODE.SEQUENCE) return;
    if (!this.varies) {
      this.status = this.isSynth
        ? 'Nothing varies yet: turn up a slider in Variation, then Play ×5.'
        : 'Nothing varies yet: switch on a knob’s dice on the board, then Play ×5.';
      return;
    }
    this.stopAll();
    const player = this.#ensurePlayer();
    this.#startBed();
    this.meterEpoch++;
    const patch = $state.snapshot(this.patch);
    const inputs = $state.snapshot(this.inputs);
    const step = patch.isLoop ? LOOP_TAKE_S : patchLength(patch) + this.repeatGap;
    const list = Array.from({ length: TAKE_COUNT }, () => rollTakeWithFactors(patch));
    const start = player.ctx.currentTime + 0.05;
    list.forEach((take, i) => {
      const at = start + i * step;
      const voice = player.play({ ...patch, modules: take.modules, variation: [] }, inputs, at);
      if (patch.isLoop) voice.stop(at + LOOP_TAKE_S);
      this.#takeVoices.push(voice);
      this.#takeTimers.push(setTimeout(() => (this.takeNow = i), (at - player.ctx.currentTime) * 1000));
    });
    this.#takeTimers.push(
      setTimeout(() => (this.takeNow = -1), (start + TAKE_COUNT * step - player.ctx.currentTime) * 1000),
    );
    this.takes = list;
    this.#takesVariation = patch.variation ?? [];
    this.takePicked = -1;
    this.status = `Playing ${TAKE_COUNT} takes: click one to hear it again, and Keep makes it the sound.`;
  }
  /** hears one take again, and picks it for Keep */
  playTake(i) {
    const take = this.takes?.[i];
    if (!take) return;
    this.stopAll();
    const patch = $state.snapshot(this.patch);
    const voice = this.#ensurePlayer().play(
      { ...patch, modules: take.modules, variation: [] },
      $state.snapshot(this.inputs),
    );
    if (patch.isLoop) voice.stop(this.player.ctx.currentTime + LOOP_TAKE_S);
    this.#takeVoices.push(voice); // so the next take, or Stop, cuts it
    this.takePicked = i;
    this.status = `Take ${i + 1}. Keep makes it the sound; each play still varies around it.`;
  }
  /** makes the picked take the sound: the synth's own settings move for a synth sound, the knobs for any other */
  keepTake() {
    const take = this.takes?.[this.takePicked];
    if (!take) return;
    this.remember();
    // the variation the takes were rolled from, whose order their factors follow
    const variation = this.#takesVariation;
    if (this.#synthMatches()) {
      const done = new Set();
      variation.forEach((v, i) => {
        const spec = SIMPLE_KNOBS.find(k => k.key === v.group);
        if (!spec || done.has(v.group)) return;
        done.add(v.group);
        const value = this.simple[v.group] * take.factors[i];
        if (Number.isFinite(value)) this.simple[v.group] = Math.min(spec.max, Math.max(spec.min, value));
      });
      this.patch = buildSimplePatch(this.simple, $state.snapshot(this.patch.mix));
    } else {
      for (const v of variation) {
        const m = this.patch.modules[v.module];
        const field = m && MODULE_KINDS[m.kind].knobs[v.knob]?.field;
        const value = field && take.modules[v.module]?.[field];
        if (Number.isFinite(value)) m[field] = value;
      }
    }
    const n = this.takePicked + 1;
    this.takes = null;
    this.takePicked = -1;
    this.edited(`Kept take ${n}: it is the sound now. Undo brings back the one before.`);
  }
  closeTakes() {
    this.takes = null;
    this.takePicked = -1;
  }
  /** how much a knob varies each play (± share of its value), 0 when it doesn't */
  varyShare(module, knob) {
    return this.patch.variation?.find(v => v.module === module && v.knob === knob)?.share ?? 0;
  }
  /** sets a knob's variation; 0 stops it varying. One step for Undo */
  setVariation(module, knob, share) {
    this.remember();
    const all = this.patch.variation ?? [];
    const was = all.find(v => v.module === module && v.knob === knob);
    // a knob that already varies keeps its group (the synth's two tones move together) and its place in the list
    const entry = { ...was, module, knob, share };
    const variation =
      share <= 0 ? all.filter(v => v !== was) : was ? all.map(v => (v === was ? entry : v)) : [...all, entry];
    if (variation.length) this.patch.variation = variation;
    else delete this.patch.variation;
    this.edited(
      share > 0
        ? `${module} ${knob} varies by ± ${Math.round(share * 100)} % each play.`
        : `${module} ${knob} no longer varies.`,
    );
  }
  togglePlay() {
    if (this.mode === MODE.SEQUENCE) return this.seqPlaying ? this.stopSequence() : this.startSequence();
    if (this.patch.isLoop) {
      if (this.looping) {
        this.stopAll();
        this.status = 'Stopped.';
      } else {
        this.play();
        this.status = this.usedInputs.length
          ? 'Playing: move the game inputs, or pick Drive and hold W.'
          : 'Playing: turn the knobs while it plays.';
      }
    } else if (this.repeat) {
      this.stopAll();
      this.status = 'Stopped repeating.';
    } else {
      this.play();
      this.status = 'Played once. Repeat plays it again and again while you turn the knobs.';
    }
  }
  /** the deck's Play: starts the sound, or starts it again from the top when it is already playing */
  playButton() {
    if (this.mode === MODE.SEQUENCE) return this.startSequence();
    if (this.patch.isLoop && this.looping) this.restart();
    else this.play();
    this.status = this.patch.isLoop ? 'Playing until Stop.' : 'Played once.';
  }
  /** the deck's Stop: everything, a held loop and a repeating one-shot */
  stop() {
    this.stopAll();
    this.stopSequence();
    this.#stopBed();
    this.setRig(false);
    this.status = 'Stopped.';
  }

  // ---------- the sequencer ----------
  /** a lane's sound as it is now: the one being edited follows every change, on the next step it plays */
  lanePatch(source) {
    if (source === THIS_SOUND) return $state.snapshot(this.patch);
    if (source.startsWith(SAVED)) return clone(this.saved.find(x => SAVED + x.name === source)?.patch ?? null);
    const board = this.boards.find(b => b.id === source);
    if (!board) return null;
    return board.params ? buildSimplePatch(board.params) : clone(board.patch);
  }
  /** plays the sequence from its first step, again and again until Stop; Play while it plays starts it over */
  startSequence() {
    this.stopSequence();
    this.stopAll();
    const ctx = this.#ensurePlayer().ctx;
    this.#startBed();
    this.meterEpoch++;
    const seq = { next: ctx.currentTime + 0.05, step: 0, booked: [], voices: [], timer: 0, frame: 0 };
    this.#seq = seq;
    this.seqPlaying = true;
    const book = () => {
      const { stepMs, count, lanes } = this.sequence;
      // a background tab slows the timer while the audio clock runs on: skip the steps missed, don't play them at once
      if (seq.next < ctx.currentTime) {
        const missed = Math.ceil((ctx.currentTime - seq.next) / (stepMs / 1000));
        seq.next += missed * (stepMs / 1000);
        seq.step += missed;
      }
      seq.voices = seq.voices.filter(v => v.at > ctx.currentTime - SEQ_VOICE_KEEP_S);
      if (seq.booked.length > SEQ_BOOKED_MAX) seq.booked.splice(0, seq.booked.length - SEQ_BOOKED_MAX);
      while (seq.next < ctx.currentTime + SEQ_LOOKAHEAD_S) {
        const step = seq.step % count;
        for (const lane of lanes) {
          if (lane.muted || !lane.steps[step]) continue;
          const patch = this.lanePatch(lane.source);
          if (!patch || !Object.keys(patch.modules).length) continue;
          const voice = this.player.play(patch, $state.snapshot(this.inputs), seq.next);
          // a loop in a lane plays for its step, then lets go
          if (patch.isLoop) voice.stop(seq.next + stepMs / 1000);
          seq.voices.push({ voice, at: seq.next });
        }
        seq.booked.push({ at: seq.next, step });
        seq.next += stepMs / 1000;
        seq.step = step + 1;
      }
    };
    // the playhead follows the audio clock, so it lights the step that is being heard
    const follow = () => {
      if (this.#seq !== seq) return;
      while (seq.booked.length > 1 && seq.booked[1].at <= ctx.currentTime) seq.booked.shift();
      if (seq.booked[0]?.at <= ctx.currentTime) this.seqStep = seq.booked[0].step;
      seq.frame = requestAnimationFrame(follow);
    };
    book();
    seq.timer = setInterval(book, SEQ_TICK_MS);
    seq.frame = requestAnimationFrame(follow);
    this.status = 'Playing the sequence until Stop. Change a step, a lane or This sound while it plays.';
  }
  stopSequence() {
    const seq = this.#seq;
    if (!seq) return;
    clearInterval(seq.timer);
    cancelAnimationFrame(seq.frame);
    // what is booked ahead, or still ringing, stops with it
    for (const { voice } of seq.voices) voice.cut();
    this.#seq = null;
    this.seqPlaying = false;
    this.seqStep = -1;
  }
  toggleStep(laneId, step) {
    const lane = this.sequence.lanes.find(l => l.id === laneId);
    lane.steps[step] = !lane.steps[step];
  }
  setLaneSound(laneId, source) {
    this.sequence.lanes.find(l => l.id === laneId).source = source;
  }
  toggleMute(laneId) {
    const lane = this.sequence.lanes.find(l => l.id === laneId);
    lane.muted = !lane.muted;
  }
  addLane() {
    const id = Math.max(0, ...this.sequence.lanes.map(l => l.id)) + 1;
    this.sequence.lanes.push({ id, source: THIS_SOUND, muted: false, steps: steps(this.sequence.count) });
  }
  removeLane(laneId) {
    this.sequence.lanes = this.sequence.lanes.filter(l => l.id !== laneId);
  }
  setStepMs(ms) {
    this.sequence.stepMs = Math.round(Math.min(SEQ_STEP_MS.MAX, Math.max(SEQ_STEP_MS.MIN, ms)));
  }
  /** more steps keep the pattern and add empty ones; fewer cut it */
  setStepCount(count) {
    this.sequence.count = count;
    for (const lane of this.sequence.lanes)
      lane.steps = Array.from({ length: count }, (_, i) => lane.steps[i] ?? false);
  }
  setAmount(percent) {
    this.amount = Math.round(Math.min(100, Math.max(1, percent)));
  }
  setControlStyle(style) {
    this.controlStyle = style;
    try {
      localStorage.setItem(CONTROL_STYLE_KEY, style);
    } catch {
      // storage blocked: the choice holds for this visit
    }
  }
  toggleRepeat() {
    if (this.repeat) {
      this.stopAll();
      this.status = 'Stopped repeating.';
      return;
    }
    this.repeat = true;
    this.status = 'Repeating: each play uses the knobs as they are then.';
    const again = () => {
      if (!this.repeat) return;
      this.play();
      this.#repeatTimer = setTimeout(again, (patchLength(this.patch) + this.repeatGap) * 1000);
    };
    again();
  }
  /** a one-shot plays again when you let go of a knob, so you hear what you changed */
  audition() {
    if (!this.patch.isLoop && !this.repeat) this.play();
  }
  setVolume(v) {
    this.volume = v;
    this.player?.setVolume(v / 100);
  }

  /** moves a playing loop to match the patch, knob by knob; false when it has to start again */
  syncLoop() {
    const v = this.voice;
    const played = this.#voicePatch;
    if (!v || !played || !this.looping) return true;
    const patch = $state.snapshot(this.patch);
    if (!followPatch(v, played, patch)) return false;
    this.#voicePatch = patch;
    return true;
  }

  // ---------- boards, saved sounds and modes ----------
  /** loads a board, or a saved sound, into whichever tab is open: a synth board or a rack board, in any tab */
  loadBoard(id) {
    if (id.startsWith(SAVED)) return this.loadSaved(id.slice(SAVED.length));
    const board = this.boards.find(b => b.id === id);
    if (!board) return;
    const synth = !!board.params;
    this.#load({
      boardId: id,
      isSynth: synth,
      originId: synth ? null : id,
      simple: synth ? clone(board.params) : null,
      patch: synth ? buildSimplePatch(board.params) : clone(board.patch),
    });
    this.status = `${board.name}: ${board.what}. ${this.patch.isLoop ? 'A loop: Play holds it until Stop.' : 'A one-shot: it plays again each time you let go of a slider.'}${this.#leftWord()}`;
  }
  #load({ boardId, isSynth, originId, simple, patch, boardPos = {} }) {
    const name = this.boardId.startsWith(SAVED) ? `“${this.boardId.slice(SAVED.length)}”` : this.board?.name;
    const leaving = this.#base && this.isEdited ? (name ?? 'sound') : null;
    this.remember();
    // what went on until Stop (a loop, or Repeat) goes on with the new sound: as a loop if it is one, else repeating
    const wasGoing = this.looping || this.repeat;
    this.stopAll();
    // a sound saved before controls were part of the patch takes its board's
    const origin = BOARDS.find(b => b.id === originId);
    if (!patch.controls && origin?.patch.controls) patch.controls = clone(origin.patch.controls);
    Object.assign(this, { boardId, isSynth, originId, patch, boardPos });
    if (simple) {
      this.simple = simple;
      this.simpleId = boardId;
    }
    // a saved synth sound may carry board edits its sliders can't show
    this.simpleChanged = isSynth && !this.#synthMatches();
    this.changed.clear();
    this.closeTakes();
    this.#switchedOff = {};
    this.selected = null;
    this.wiring.clear();
    // a game input's mapping is the sound's contract with the game: Mutate leaves it alone until you unlock it
    this.locks.clear();
    for (const [n, m] of Object.entries(this.patch.modules))
      if (m.kind === KIND.INPUT) for (const k of Object.keys(MODULE_KINDS[m.kind].knobs)) this.locks.add(`${n}.${k}`);
    this.copied = false;
    this.copyText = '';
    this.#setBase();
    this.#applyDistance();
    this.#otherSide = null;
    this.abSide = SIDE.B;
    this.#leftEdits = leaving;
    if (wasGoing && this.mode !== MODE.SEQUENCE) {
      if (this.patch.isLoop) this.play();
      else this.toggleRepeat();
    }
  }
  /** every sound the menu lists that makes a sound, in its order: the synth's, the rack's, then the saved ones */
  get soundIds() {
    const audible = this.boards.filter(b => b.params || Object.keys(b.patch.modules).length);
    return [...audible.map(b => b.id), ...this.saved.map(x => SAVED + x.name)];
  }
  /** the menu's arrows: the next sound up or down the list (the empty patch left out), round at the ends, heard at once when it is a one-shot */
  stepSound(by) {
    const ids = this.soundIds;
    const at = ids.indexOf(this.boardId);
    // from a sound the list doesn't hold (the empty patch, a deleted saved sound): the first or the last
    const next = at < 0 ? (by > 0 ? 0 : ids.length - 1) : (at + by + ids.length) % ids.length;
    this.loadBoard(ids[next]);
    this.audition();
  }
  /** the status line's word after a load replaced an edited sound: nothing is lost, Undo brings it back */
  #leftWord() {
    return this.#leftEdits ? ` Your edited ${this.#leftEdits}: Undo brings it back.` : '';
  }
  /** a fresh start: the plain synth tone in Simple, an empty patch on the board */
  newSound() {
    const simple = this.mode === MODE.SIMPLE;
    this.loadBoard(simple ? 'plain' : 'empty');
    this.status = simple
      ? 'New sound: one plain tone, every slider at its start. Build from here.'
      : 'New sound: an empty patch. Add a module and wire it into out.';
  }

  async refreshSaved() {
    try {
      this.saved = await listSounds();
    } catch {
      this.saved = [];
    }
  }
  /** saves the sound under a name, in this browser; the same name again replaces it */
  async save(name) {
    const clean = name.trim();
    if (!clean) return;
    const synthOwn = this.#synthMatches();
    try {
      await saveSound({
        name: clean,
        savedAt: Date.now(),
        isSynth: synthOwn,
        originId: this.originId,
        simple: synthOwn ? $state.snapshot(this.simple) : null,
        patch: $state.snapshot(this.patch),
        // where each module sits on the board, so a saved sound opens with its layout
        boardPos: $state.snapshot(this.boardPos),
      });
      await this.refreshSaved();
      this.boardId = SAVED + clean;
      this.#setBase();
      this.notify(`Saved “${clean}” in this browser, under My sounds.`);
    } catch {
      this.status = NO_STORAGE;
    }
  }
  loadSaved(name) {
    const sound = this.saved.find(x => x.name === name);
    if (!sound) return;
    this.#load({
      boardId: SAVED + name,
      isSynth: sound.isSynth,
      originId: sound.originId,
      simple: sound.isSynth ? clone(sound.simple) : null,
      patch: clone(sound.patch),
      boardPos: clone(sound.boardPos ?? {}),
    });
    this.status = `“${name}”, saved ${new Date(sound.savedAt).toLocaleString()}.${this.#leftWord()}`;
  }
  async deleteSaved(name) {
    try {
      await deleteSound(name);
      await this.refreshSaved();
      this.notify(`Deleted “${name}” from this browser.`);
    } catch {
      this.status = NO_STORAGE;
    }
  }

  // ---------- saved sequences ----------
  async refreshSequences() {
    try {
      this.savedSequences = await listSequences();
    } catch {
      this.savedSequences = [];
    }
  }
  /** keeps the sequence under a name in this browser; the same name again replaces it */
  async saveSequence(name) {
    const clean = name.trim();
    if (!clean) return;
    try {
      await saveSequence({ name: clean, savedAt: Date.now(), sequence: $state.snapshot(this.sequence) });
      await this.refreshSequences();
      this.sequenceName = clean;
      this.notify(`Saved the sequence “${clean}” in this browser.`);
    } catch {
      this.status = NO_STORAGE;
    }
  }
  /** opens a saved sequence; a lane whose saved sound has since been deleted stays, silent, until you pick another */
  loadSequence(name) {
    const saved = this.savedSequences.find(x => x.name === name);
    if (!saved) return;
    const wasPlaying = this.seqPlaying;
    this.stopSequence();
    this.sequence = clone(saved.sequence);
    this.sequenceName = name;
    this.status = `The sequence “${name}”, saved ${new Date(saved.savedAt).toLocaleString()}.`;
    if (wasPlaying) this.startSequence();
  }
  async deleteSequence(name) {
    try {
      await deleteSequence(name);
      await this.refreshSequences();
      if (this.sequenceName === name) this.sequenceName = '';
      this.notify(`Deleted the sequence “${name}” from this browser.`);
    } catch {
      this.status = NO_STORAGE;
    }
  }

  /** Simple shows any sound: the synth's own sliders for a synth sound, its main controls for any other */
  switchMode(mode) {
    if (mode === this.mode) return;
    this.stopAll();
    this.stopSequence();
    const from = this.mode;
    this.mode = mode;
    this.changed.clear();
    this.closeTakes();
    if (mode === MODE.SIMPLE) {
      if (this.isSynth) {
        const synth = buildSimplePatch(this.simple, $state.snapshot(this.patch.mix));
        this.simpleChanged = !sameSound($state.snapshot(this.patch), synth);
        if (!this.simpleChanged) this.patch = synth;
      }
      this.status = this.simpleChanged
        ? 'This synth sound was changed on the board: Simple shows its main controls.'
        : this.isSynth
          ? 'Simple: the synth as you left it.'
          : 'Simple: the main controls of this sound, each moving several of its knobs.';
    } else if (mode === MODE.SEQUENCE) {
      this.status = 'Sequence: light the steps a lane plays on, and press Play (Space).';
    } else {
      this.wiring.clear();
      this.status = 'Board: the same sound, as modules and cables.';
    }
    if (from === MODE.SIMPLE && this.isSynth) this.locks.clear();
  }

  /** a Simple control: every knob it moves, each along its own slider; a playing loop follows */
  setControl(control, share) {
    this.#startDrag();
    for (const { module, knob, value } of controlValues($state.snapshot(this.patch), control, share))
      this.setKnob(module, knob, value);
  }

  /** loop or one-shot, from the Playback bar's switch */
  setLoop(isLoop) {
    if (this.patch.isLoop !== isLoop) this.toggleLoop();
  }
  toggleLoop() {
    this.remember();
    this.stopAll();
    this.patch.isLoop = !this.patch.isLoop;
    this.simple.isLoop = this.patch.isLoop;
    this.edited(
      this.patch.isLoop ? 'Now a loop: it plays until Stop.' : 'Now a one-shot: it ends with its longest envelope.',
    );
  }

  // ---------- Simple: the synth's sliders ----------
  /** Simple's way back from a synth sound the board changed: the synth's own sliders again, as one step for Undo */
  startFromSliders() {
    this.remember();
    this.stopAll();
    this.simpleChanged = false;
    this.isSynth = true;
    this.originId = null;
    this.boardId = this.simpleId;
    this.patch = buildSimplePatch(this.simple, $state.snapshot(this.patch.mix));
    this.edited('Back to the synth’s own sliders. Undo brings the changed sound back.');
  }

  /** a Simple slider moving: a playing loop follows it, or starts again when it is let go */
  setSimple(key, value) {
    this.#startDrag();
    this.simple[key] = value;
    this.changed.delete(key);
    this.patch = buildSimplePatch(this.simple, $state.snapshot(this.patch.mix));
    this.copied = false;
    this.copyText = '';
    if (this.looping && !this.syncLoop()) this.#pendingRestart = true;
  }
  /** whether a Simple section or group (`FOLD`) shows only its header */
  isFolded(kind, title) {
    return this.#folded.has(foldKey(kind, title));
  }
  /** folds a Simple section or group to its header, or opens it again */
  toggleFold(kind, title) {
    const key = foldKey(kind, title);
    if (this.#folded.has(key)) this.#folded.delete(key);
    else this.#folded.add(key);
  }
  /**
   * a Simple section's switch: off sets what silences it and keeps what it was, so on brings it back; the first time,
   * on starts from the section's own start. One step for Undo, and heard at once
   */
  toggleSection(section) {
    if (!section.power) return;
    this.remember();
    if (isSectionOff(section, this.simple)) {
      Object.assign(this.simple, this.#switchedOff[section.title] ?? section.power.on);
      this.#folded.delete(foldKey(FOLD.SECTION, section.title));
    } else {
      this.#switchedOff[section.title] = Object.fromEntries(
        Object.keys(section.power.off).map(key => [key, this.simple[key]]),
      );
      Object.assign(this.simple, section.power.off);
    }
    this.patch = buildSimplePatch(this.simple, $state.snapshot(this.patch.mix));
    this.edited(`${section.title} ${isSectionOff(section, this.simple) ? 'off' : 'on'}.`);
    this.audition();
  }
  /** a wave, a filter type, what the wobble moves: one step for Undo, and heard at once */
  setSimpleChoice(key, value) {
    this.remember();
    this.simple[key] = value;
    this.patch = buildSimplePatch(this.simple, $state.snapshot(this.patch.mix));
    this.edited();
    this.audition();
  }

  // ---------- the board: the selected module, knobs, choices and wires ----------
  select(name) {
    this.selected = name;
  }
  /** moves a knob; a playing loop follows (or starts again when you let go, for a knob it can't move while playing) */
  setKnob(name, knob, value) {
    this.#startDrag();
    const m = this.patch.modules[name];
    m[MODULE_KINDS[m.kind].knobs[knob].field] = value;
    this.changed.delete(`${name}.${knob}`);
    this.copied = false;
    this.copyText = '';
    if (this.looping && !this.voice.setKnob(name, knob, value)) this.#pendingRestart = true;
  }
  /** after a slider is let go: a loop that couldn't follow starts again, a one-shot plays */
  released() {
    this.#dragging = false;
    this.rig.released();
    if (this.#pendingRestart && this.looping) this.restart();
    this.#pendingRestart = false;
    this.audition();
  }

  // ---------- the mix ----------
  setBus(bus) {
    this.remember();
    this.patch.mix.bus = bus;
    this.edited();
  }
  setPriority(priority) {
    this.remember();
    this.patch.mix.priority = priority;
    this.edited();
  }
  /** the level's fader: one step for Undo per drag, as a knob's */
  setLevel(db) {
    this.#startDrag();
    this.copied = false;
    this.copyText = '';
    this.patch.mix.gainDb = db;
    this.voice?.setLevel(db);
  }

  // ---------- the board ----------
  moveNode(name, x, y) {
    this.boardPos[name] = { x, y };
  }
  setChoice(name, field, value) {
    this.remember();
    const m = this.patch.modules[name];
    m[field] = value;
    if (isShelfQ(m, KNOB.Q)) {
      // a low- or high-pass: its q stays under the format's limit and takes no wire
      if ((m.q ?? 0) > SHELF_Q_MAX) m.q = SHELF_Q_MAX;
      this.patch.wires = this.patch.wires.filter(w => !(w.to === name && w.knob === KNOB.Q));
    }
    this.edited();
    this.audition();
  }
  toggleLock(key) {
    if (this.locks.has(key)) this.locks.delete(key);
    else this.locks.add(key);
  }

  addModule(kind) {
    this.remember();
    let i = 1;
    while (this.patch.modules[`${kind}-${i}`]) i++;
    const name = `${kind}-${i}`;
    this.patch.modules[name] = newModule(kind);
    this.selected = name;
    this.edited(
      `Added ${name}. ${MODULE_KINDS[kind].output === 'signal' ? 'Wire it into a module or out to hear it.' : 'Plug it into a knob to use it.'}`,
    );
  }
  /**
   * renames a module, wherever its name is used: its wires, its variation, its Simple controls, where it sits on the
   * board, the panel and its locks. A name is kebab-case, as a tunable's key has it.
   */
  renameModule(from, typed) {
    const to = typed
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!to || to === from) return;
    if (!/^[a-z]/.test(to) || to === OUT || this.patch.modules[to]) {
      this.status = `“${to}” can’t be a name here: it is taken, or doesn’t start with a letter.`;
      return;
    }
    this.remember();
    const rename = n => (n === from ? to : n);
    const was = $state.snapshot(this.patch);
    const modules = {};
    for (const [n, m] of Object.entries(was.modules)) modules[rename(n)] = m;
    this.patch = {
      ...was,
      modules,
      wires: was.wires.map(w => ({ ...w, from: rename(w.from), to: rename(w.to) })),
      ...(was.variation ? { variation: was.variation.map(v => ({ ...v, module: rename(v.module) })) } : {}),
      ...(was.controls
        ? {
            controls: was.controls.map(c => ({
              ...c,
              targets: c.targets.map(t => ({ ...t, module: rename(t.module) })),
            })),
          }
        : {}),
    };
    if (this.boardPos[from]) {
      this.boardPos[to] = this.boardPos[from];
      delete this.boardPos[from];
    }
    if (this.selected === from) this.selected = to;
    for (const keys of [this.locks, this.changed, this.wiring])
      for (const key of [...keys])
        if (key.startsWith(`${from}.`)) {
          keys.delete(key);
          keys.add(to + key.slice(from.length));
        }
    this.edited(`Renamed ${from} to ${to}.`);
  }
  removeModule(name) {
    this.remember();
    delete this.patch.modules[name];
    this.patch.wires = this.patch.wires.filter(w => w.from !== name && w.to !== name);
    if (this.patch.variation) this.patch.variation = this.patch.variation.filter(v => v.module !== name);
    // a control keeps the knobs it still has; one left with none goes
    if (this.patch.controls)
      this.patch.controls = this.patch.controls
        .map(c => ({ ...c, targets: c.targets.filter(t => t.module !== name) }))
        .filter(c => c.targets.length);
    delete this.boardPos[name];
    if (this.selected === name) this.selected = null;
    this.edited(`Removed ${name} and its wires. Undo brings it back.`);
  }
  /** plugs `from` into `to`: its sound input (`in`) or one of its knobs; a knob takes one wire, so it replaces the old */
  connect(from, to, socket, moved = null) {
    this.remember();
    this.wiring.delete(`${to}.${socket}`);
    this.patch.wires = this.patch.wires.filter(
      w =>
        !(moved && w.from === moved.from && w.to === moved.to && w.knob === moved.knob) &&
        !(socket !== 'in' && w.to === to && w.knob === socket),
    );
    this.patch.wires.push(socket === 'in' ? { from, to } : { from, to, knob: socket });
    const replaces = socket !== 'in' && this.patch.modules[from]?.kind === KIND.INPUT;
    this.edited(
      socket === 'in'
        ? `Wired ${from} into ${to === OUT ? 'out' : to}.`
        : `${from} now moves ${socket} of ${to}${replaces ? ', in place of its own value' : ''}.`,
    );
  }
  disconnect(wire) {
    this.remember();
    this.patch.wires = this.patch.wires.filter(
      w => !(w.from === wire.from && w.to === wire.to && w.knob === wire.knob),
    );
    this.edited(`Unplugged ${wire.from} from ${wire.to}${wire.knob ? ` · ${wire.knob}` : ''}. Undo plugs it back.`);
  }
  unwireKnob(name, knob) {
    const wire = this.patch.wires.find(w => w.to === name && w.knob === knob);
    if (wire) this.disconnect(wire);
  }

  // ---------- Mutate: a random step for every unlocked number, up to the amount ----------
  mutate() {
    this.remember();
    this.changed.clear();
    const reach = this.amount / 100;
    const step = (value, sc) =>
      fromShare(Math.min(1, Math.max(0, toShare(value, sc) + (Math.random() * 2 - 1) * reach)), sc);
    let locked = 0;
    if (this.mode === MODE.SIMPLE && this.isSynth && !this.simpleChanged) {
      for (const spec of SIMPLE_KNOBS) {
        if (spec.percent) continue;
        const value = step(this.simple[spec.key], taperFor(spec));
        if (value === this.simple[spec.key]) continue;
        this.simple[spec.key] = value;
        this.changed.add(spec.key);
      }
      this.patch = buildSimplePatch(this.simple, $state.snapshot(this.patch.mix));
    } else
      for (const [name, m] of Object.entries(this.patch.modules))
        for (const knob of Object.keys(MODULE_KINDS[m.kind].knobs)) {
          const key = `${name}.${knob}`;
          if (this.locks.has(key)) {
            locked++;
            continue;
          }
          if (isReplaced(this.patch, name, knob)) continue;
          const value = step(knobValue(m, knob), scaleOf(this.patch, name, knob));
          if (value === knobValue(m, knob)) continue;
          m[MODULE_KINDS[m.kind].knobs[knob].field] = value;
          this.changed.add(key);
        }
    this.edited(
      `Mutated ${this.changed.size} ${this.mode === MODE.SIMPLE && this.isSynth ? 'sliders' : 'knobs'} by up to ${this.amount} %${locked ? `, ${locked} locked` : ''}. Undo goes back.`,
    );
    this.audition();
  }

  // ---------- the game inputs, and Drive: a pretend car, as the game would derive the revs ----------
  setInput(name, share) {
    this.inputs[name] = share;
    this.voice?.setInputs($state.snapshot(this.inputs));
  }
  setDriving(on) {
    this.setRig(false);
    this.driving = on;
    this.pedals = noPedals();
    this.#lastFrame = 0;
    if (!on) return;
    if (this.patch.isLoop && !this.looping) this.togglePlay();
    requestAnimationFrame(t => this.#driveFrame(t));
  }
  pedal(which, down) {
    if (this.driving) this.pedals[which] = down;
  }
  /** puts all four tyres on one ground: its share is 1, the others' 0 */
  setGround(ground) {
    this.ground = ground;
    for (const [each, input] of Object.entries(GROUND_INPUT)) this.inputs[input] = each === ground ? 1 : 0;
    this.voice?.setInputs($state.snapshot(this.inputs));
  }
  /**
   * the car rig on or off, in place of Drive's stand-in: the deck's own voice stops, as the rig plays the car's sounds
   * and would be heard twice; the rig's mix goes through the page's meter and volume
   */
  setRig(on) {
    if (on === this.rig.running) return;
    if (!on) {
      this.rig.stop();
      this.status = 'The car rig is parked.';
      return;
    }
    this.setDriving(false);
    this.stopAll();
    const player = this.#ensurePlayer();
    this.rig.start(player.ctx, player.bus);
    this.meterEpoch++;
    this.status = 'Car rig: W and S drive, A and D steer, Space brakes; brake and steer at speed to drift.';
  }
  /** the open sound's id in the game, when the rig plays it: a game sound, or a saved sound made from one */
  get rigSoundId() {
    if (this.rig.plays(this.boardId)) return this.boardId;
    return this.originId && this.rig.plays(this.originId) ? this.originId : null;
  }
  #driveFrame(now) {
    if (!this.driving) return;
    const dt = Math.min(0.1, (now - (this.#lastFrame || now)) / 1000);
    this.#lastFrame = now;
    const i = this.inputs;
    i.throttle += ((this.pedals[PEDAL.GAS] ? 1 : 0) - i.throttle) * Math.min(1, dt * 8);
    i.overrun = 1 - i.throttle; // as the game's engineShares has it
    const pull = i.throttle * DRIVE.ACCEL * (1 - i.speed) * (1.2 - i.speed);
    const drag = (DRIVE.COAST + (this.pedals[PEDAL.BRAKE] ? 0.6 : 0)) * i.speed;
    i.speed = Math.max(0, Math.min(1, i.speed + (pull - drag) * dt));
    // revs climb with speed inside a gear and drop at each change; at a standstill the throttle revs it
    const geared = i.speed * DRIVE.GEARS;
    const gear = Math.min(DRIVE.GEARS - 1, Math.floor(geared));
    const within = geared - gear;
    // top gear ends at the game's cruise, not the limiter, as players hear it at top speed (revs.ts)
    const top = gear === DRIVE.GEARS - 1 ? TOP_GEAR_REVS : 1;
    i.revs =
      i.speed < 0.02 ? 0.15 + i.throttle * 0.35 : gear === 0 ? 0.15 + 0.85 * within : 0.35 + (top - 0.35) * within;
    this.gear = gear + 1;
    // a held slide breaks the tyres loose and charges the mini-turbo, which sparks blue, then orange
    const sliding = this.pedals[PEDAL.SLIDE];
    i.skid += ((sliding ? 1 : 0) - i.skid) * Math.min(1, dt * SLIDE.GRIP_PER_S);
    i.charge = sliding ? Math.min(1, i.charge + dt / SLIDE.CHARGE_S) : 0;
    i.spark = i.charge >= 1 ? 1 : i.charge >= SLIDE.BLUE_AT ? SLIDE.BLUE : 0;
    this.voice?.setInputs($state.snapshot(i));
    requestAnimationFrame(t => this.#driveFrame(t));
  }

  // ---------- copy as code ----------
  async copy() {
    const code = patchCode($state.snapshot(this.patch), this.boardId.replace(SAVED, ''));
    const asked = this.patch;
    try {
      await navigator.clipboard.writeText(code);
      if (this.patch !== asked) return; // another board was picked while the browser answered
      this.copied = true;
      this.copyText = '';
      this.notify('Copied the patch as code: paste it into a PR.');
    } catch {
      if (this.patch !== asked) return;
      this.copied = false;
      this.copyText = code;
      this.status = 'The browser refused the clipboard: the code is below, selected, to copy by hand.';
    }
  }
}
