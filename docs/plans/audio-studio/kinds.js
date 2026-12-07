// The kinds of module a sound is built from, copied for the prototype from src/game/sim/sounds/kinds.ts in #1092
// (the sound format), as plain JavaScript so the page runs from a static server with no build. When the format
// changes, change it here too; the prototype goes once the studio is built in the game (#581).
//
// A wire into a knob works the same in every kind: an `input` replaces the knob's own value, and an LFO or an envelope
// adds to whatever the knob is then, as Web Audio adds what is wired into an AudioParam to its value.

export const KIND = {
  OSCILLATOR: 'oscillator',
  NOISE: 'noise',
  GAIN: 'gain',
  FILTER: 'filter',
  ENVELOPE: 'envelope',
  LFO: 'lfo',
  INPUT: 'input',
  // ahead of #1092's format, which has none of these two yet: the studio tries them before the format takes them
  DELAY: 'delay',
  SHAPER: 'shaper',
};

export const OUTPUT = { SIGNAL: 'signal', CONTROL: 'control' };

export const KNOB = {
  FREQUENCY_HZ: 'frequency-hz',
  DETUNE_CENTS: 'detune-cents',
  RATIO: 'ratio',
  GAIN: 'gain',
  CUTOFF_HZ: 'cutoff-hz',
  Q: 'q',
  RATE_HZ: 'rate-hz',
  DEPTH: 'depth',
  DELAY_S: 'delay-s',
  ATTACK_S: 'attack-s',
  HOLD_S: 'hold-s',
  RELEASE_S: 'release-s',
  TO_MIN: 'to-min',
  TO_MAX: 'to-max',
  SMOOTH_S: 'smooth-s',
  TIME_S: 'time-s',
  FEEDBACK: 'feedback',
  MIX: 'mix',
  DRIVE: 'drive',
};

export const WAVE = { SINE: 'sine', TRIANGLE: 'triangle', SAW: 'sawtooth', SQUARE: 'square' };
export const NOISE = { WHITE: 'white', PINK: 'pink', BROWN: 'brown' };
export const FILTER = { LOWPASS: 'lowpass', HIGHPASS: 'highpass', BANDPASS: 'bandpass' };
/** a low- or high-pass's resonance above this rings loudly (Web Audio reads its Q in dB: 4 is about 12 dB) */
export const SHELF_Q_MAX = 4;
/** a low- or high-pass reads its Q in dB, so a wire's plain numbers would land in the wrong unit: only a band-pass's takes one */
export const isShelfQ = (module, knob) =>
  module.kind === KIND.FILTER && knob === KNOB.Q && module.type !== FILTER.BANDPASS;
export const CURVE = { LINEAR: 'linear', EXPONENTIAL: 'exponential' };
/** each a share from 0 to 1, so a mapping means the same for every car */
export const GAME_INPUT = { REVS: 'revs', THROTTLE: 'throttle', SPEED: 'speed', DAMAGE: 'damage' };
export const BUS = { ENGINE: 'engine', EFFECTS: 'effects', VOICE: 'voice', AMBIENCE: 'ambience', UI: 'ui' };
/** where every patch ends: its bus */
export const OUT = 'out';

// in the unit of the knob a control is wired to; the studio draws its slider from that knob's range
const OF_THE_KNOB = { unit: 'of the knob', min: -20000, max: 20000, ofTheKnob: true };

const choice = (field, set, value, help) => ({ field, options: Object.values(set), default: value, help });

export const MODULE_KINDS = {
  [KIND.OSCILLATOR]: {
    help: 'a tone with a wave shape',
    signalIn: false,
    output: OUTPUT.SIGNAL,
    knobs: {
      [KNOB.FREQUENCY_HZ]: {
        field: 'frequencyHz',
        unit: 'Hz',
        min: 1,
        max: 20000,
        default: 440,
        help: 'the pitch; an input wired here replaces it',
        wireable: true,
      },
      [KNOB.DETUNE_CENTS]: {
        field: 'detuneCents',
        unit: 'ct',
        min: -1200,
        max: 1200,
        default: 0,
        help: 'a nudge to the pitch: 100 is a semitone',
        wireable: true,
      },
      [KNOB.RATIO]: {
        field: 'ratio',
        unit: '×',
        min: 0.125,
        max: 8,
        default: 1,
        help: 'times its whole frequency: 0.5 is an octave down',
        wireable: false,
      },
    },
    choices: { wave: choice('wave', WAVE, WAVE.SINE, 'the wave shape') },
  },
  [KIND.NOISE]: {
    help: 'hiss: wind, tyres, a crash, a consonant',
    signalIn: false,
    output: OUTPUT.SIGNAL,
    knobs: {},
    choices: { colour: choice('colour', NOISE, NOISE.WHITE, 'white is bright, brown is a rumble') },
  },
  [KIND.GAIN]: {
    help: 'a volume: several wires into it are added up',
    signalIn: true,
    output: OUTPUT.SIGNAL,
    knobs: {
      [KNOB.GAIN]: {
        field: 'gain',
        unit: '×',
        min: 0,
        max: 4,
        default: 1,
        help: 'how much of what comes in goes on; 0 when an envelope opens it',
        wireable: true,
      },
    },
    choices: {},
  },
  [KIND.FILTER]: {
    help: 'lets part of the sound through',
    signalIn: true,
    output: OUTPUT.SIGNAL,
    knobs: {
      [KNOB.CUTOFF_HZ]: {
        field: 'cutoffHz',
        unit: 'Hz',
        min: 10,
        max: 20000,
        default: 1000,
        help: 'where it starts cutting, or the middle of a band-pass',
        wireable: true,
      },
      [KNOB.Q]: {
        field: 'q',
        unit: '',
        min: 0.1,
        max: 30,
        default: 0.71,
        help: 'how sharp the edge is: 0.71 is flat, above 1 rings; a band-pass narrows as it rises',
        wireable: true,
      },
    },
    choices: { type: choice('type', FILTER, FILTER.LOWPASS, 'which part it lets through') },
  },
  [KIND.ENVELOPE]: {
    help: 'a value that rises, holds and falls once per play, added to the knob it is wired to',
    signalIn: false,
    output: OUTPUT.CONTROL,
    knobs: {
      [KNOB.DELAY_S]: {
        field: 'delayS',
        unit: 's',
        min: 0,
        max: 5,
        default: 0,
        help: 'how long it waits before it starts',
        wireable: false,
      },
      [KNOB.ATTACK_S]: {
        field: 'attackS',
        unit: 's',
        min: 0,
        max: 5,
        default: 0.005,
        help: 'how long it takes to rise: under 0.004 clicks',
        wireable: false,
      },
      [KNOB.HOLD_S]: {
        field: 'holdS',
        unit: 's',
        min: 0,
        max: 30,
        default: 0,
        help: 'how long a one-shot stays up; a loop stays up until it is stopped',
        wireable: false,
      },
      [KNOB.RELEASE_S]: {
        field: 'releaseS',
        unit: 's',
        min: 0,
        max: 10,
        default: 0.1,
        help: 'how long it takes to fall',
        wireable: false,
      },
      [KNOB.DEPTH]: {
        field: 'depth',
        ...OF_THE_KNOB,
        default: 1,
        help: 'how far it moves the knob: 1 opens a gain whose own gain is 0, -25 drops a pitch by 25 Hz',
        wireable: true,
      },
    },
    choices: {},
  },
  [KIND.LFO]: {
    help: 'a slow wave added to a knob: vibrato, tremolo, a siren swinging between two tones',
    signalIn: false,
    output: OUTPUT.CONTROL,
    knobs: {
      [KNOB.RATE_HZ]: {
        field: 'rateHz',
        unit: 'Hz',
        min: 0.01,
        max: 100,
        default: 1,
        help: 'how often it swings',
        wireable: true,
      },
      [KNOB.DEPTH]: {
        field: 'depth',
        ...OF_THE_KNOB,
        default: 1,
        help: 'how far it swings the knob each way',
        wireable: true,
      },
    },
    choices: { wave: choice('wave', WAVE, WAVE.SINE, 'the shape of the swing') },
  },
  [KIND.INPUT]: {
    help: "a value from the game, mapped onto the knob it is wired to, replacing the knob's own value",
    signalIn: false,
    output: OUTPUT.CONTROL,
    knobs: {
      [KNOB.TO_MIN]: {
        field: 'toMin',
        ...OF_THE_KNOB,
        default: 0,
        help: 'what the game value 0 becomes',
        wireable: false,
      },
      [KNOB.TO_MAX]: {
        field: 'toMax',
        ...OF_THE_KNOB,
        default: 1,
        help: 'what the game value 1 becomes',
        wireable: false,
      },
      [KNOB.SMOOTH_S]: {
        field: 'smoothS',
        unit: 's',
        min: 0,
        max: 5,
        default: 0.05,
        help: 'how slowly it follows the game, so it doesn’t jump',
        wireable: false,
      },
    },
    choices: {
      input: choice('input', GAME_INPUT, GAME_INPUT.SPEED, 'which value from the game'),
      curve: choice('curve', CURVE, CURVE.LINEAR, 'exponential suits pitch, linear the rest'),
    },
  },
  [KIND.DELAY]: {
    help: 'an echo: what comes in, again after a moment, and again quieter with feedback',
    signalIn: true,
    output: OUTPUT.SIGNAL,
    knobs: {
      // short times are a comb filter (metal, a tube); 0.08 to 0.15 s a slapback off a house; longer, an echo. Web
      // Audio makes a delay inside a loop at least one block (128 samples, 2.9 ms at 44.1 kHz), and this one always
      // has its feedback loop, so nothing shorter is heard: a comb rings at about 340 Hz at most, and its multiples
      [KNOB.TIME_S]: {
        field: 'timeS',
        unit: 's',
        min: 0.003,
        max: 2,
        default: 0.25,
        help: 'how long until it comes back: 3 to 10 ms ring like metal or a tube, 0.1 s is a wall, 0.4 s an echo',
        wireable: true,
      },
      [KNOB.FEEDBACK]: {
        field: 'feedback',
        unit: '×',
        min: 0,
        max: 0.95,
        default: 0.35,
        help: 'how much of each echo comes back again: 0 is one echo, near 1 rings on',
        wireable: true,
      },
      [KNOB.MIX]: {
        field: 'mix',
        unit: '×',
        min: 0,
        max: 1,
        default: 0.3,
        help: 'how much echo against the sound itself: 0 is dry, 1 is only the echo',
        wireable: false,
      },
    },
    choices: {},
  },
  [KIND.SHAPER]: {
    help: 'grit: rounds the loud parts off, so the sound gets rough and buzzy',
    signalIn: true,
    output: OUTPUT.SIGNAL,
    knobs: {
      [KNOB.DRIVE]: {
        field: 'drive',
        unit: '×',
        min: 0,
        max: 1,
        default: 0.3,
        help: 'how hard it is pushed: 0 leaves it clean, 1 is a fuzz',
        wireable: false,
      },
    },
    choices: {},
  },
};

/** a module's value for a knob, or the kind's default when the module leaves it out */
export function knobValue(module, knob) {
  const spec = MODULE_KINDS[module.kind].knobs[knob];
  return module[spec.field] ?? spec.default;
}

/** the module and knob a control's output is wired into, for drawing its depth or mapping in that knob's unit */
export function targetOf(patch, name) {
  const wire = patch.wires.find(w => w.from === name && w.knob);
  if (!wire) return null;
  const module = patch.modules[wire.to];
  return module ? { module, spec: MODULE_KINDS[module.kind].knobs[wire.knob] } : null;
}
