// The kinds of module a sound is built from (#580, docs/plans/audio.md): each declares its knobs, so the checks, the
// console and the studio can work with any kind without knowing it. A number knob is described as a tunable is (a unit,
// a range, a line of help); a choice is one of a fixed set. The audio player has a builder for each kind; a kind added
// here (a bit crusher, a follower) needs its builder there too. Pure data: no Web Audio.
//
// How a wire into a knob works, the same in every kind: an `input` replaces the knob's own value (the player sets the
// value itself to 0 and the input's mapping gives it), and an LFO or an envelope adds to whatever the knob is then, as
// Web Audio adds what is wired into an AudioParam to its value. So `input → filter.cutoff-hz` with 300..2500 Hz gives
// 300..2500, and an LFO of depth 110 on a 760 Hz tone swings it from 650 to 870.

/** Every kind of module, as a patch names it. */
export const KIND = {
  OSCILLATOR: 'oscillator',
  NOISE: 'noise',
  GAIN: 'gain',
  FILTER: 'filter',
  ENVELOPE: 'envelope',
  LFO: 'lfo',
  INPUT: 'input',
  DELAY: 'delay',
  SHAPER: 'shaper',
} as const;
export type Kind = (typeof KIND)[keyof typeof KIND];

/** What a module puts out: sound, or a value that moves a knob (an envelope, an LFO, a value from the game). */
export const OUTPUT = { SIGNAL: 'signal', CONTROL: 'control' } as const;
export type Output = (typeof OUTPUT)[keyof typeof OUTPUT];

/** The knobs a wire can end at, by the name people type (`sound set engine saw-a.frequency-hz 50`). */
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
} as const;
export type Knob = (typeof KNOB)[keyof typeof KNOB];

export const WAVE = { SINE: 'sine', TRIANGLE: 'triangle', SAW: 'sawtooth', SQUARE: 'square' } as const;
export type Wave = (typeof WAVE)[keyof typeof WAVE];

export const NOISE = { WHITE: 'white', PINK: 'pink', BROWN: 'brown' } as const;
export type NoiseColour = (typeof NOISE)[keyof typeof NOISE];

export const FILTER = { LOWPASS: 'lowpass', HIGHPASS: 'highpass', BANDPASS: 'bandpass' } as const;
export type FilterType = (typeof FILTER)[keyof typeof FILTER];

/** A low- or high-pass's resonance above this rings loudly (Web Audio reads its Q in dB: 4 is about 12 dB). */
export const SHELF_Q_MAX = 4;

/**
 * How an input maps the game's share onto its knob: in a line, or by ratio, which suits pitch. `exponential-below`
 * is by ratio and carries on below share 0, down to −1, past its low end: a pitch that the revs take under idle as the
 * starter turns the engine. An input opts in, so the rest of what the revs drive (a loudness, a gate) holds at its end.
 */
export const CURVE = { LINEAR: 'linear', EXPONENTIAL: 'exponential', EXPONENTIAL_BELOW: 'exponential-below' } as const;
export type Curve = (typeof CURVE)[keyof typeof CURVE];

/** The curve maps by ratio, so its ends must be above 0. Unknown, as checkPatch reads a patch it hasn't checked yet. */
export const isExponential = (curve: unknown) => curve === CURVE.EXPONENTIAL || curve === CURVE.EXPONENTIAL_BELOW;

/**
 * The values the game gives a patch each frame, each as a share from 0 to 1, so a patch's mapping means the same for
 * every car: revs as a share of the pretend rev range, throttle as pressed, speed as a share of the car's top speed,
 * damage as a share of a wreck. A patch can't read anything it isn't given. The revs alone go below 0, to −1, as the
 * starter turns an engine slower than its idle: an input whose curve is `exponential-below` follows them there.
 */
export const GAME_INPUT = {
  REVS: 'revs',
  THROTTLE: 'throttle',
  /**
   * how far the throttle is lifted: 1 less the throttle, except at a drift's step up (revs.ts, CHARGE_LET_OFF_S). It was
   * for the overrun crackle, which is gone (#1416): no sound reads it now, and #1423 decides whether it stays
   */
  OVERRUN: 'overrun',
  /**
   * the drift's mini-turbo running, 0 to 1 (revs.ts, boostShares): the engine opens up past its full throttle, as
   * the throttle is already down in a drift and can't brighten it any further
   */
  BOOST: 'boost',
  /**
   * the boost's kick as it fires, 1 at the moment it fires and gone within a third of a second (revs.ts, boostKick):
   * the engine's own pull surges through its own exhaust, so each car booms in its own voice
   */
  KICK: 'kick',
  SPEED: 'speed',
  DAMAGE: 'damage',
  /** the starter turning the engine over, 0 to 1: on from the key until it catches (revs.ts, START) */
  STARTER: 'starter',
  /** how hard the tyres are sliding (tyres.ts) */
  SKID: 'skid',
  /** how far a drift has charged its mini-turbo, 0 to 1 at the orange spark (tyres.ts) */
  CHARGE: 'charge',
  /** the mini-turbo's spark: 0 none yet, 0.5 the blue, 1 the orange (tyres.ts) */
  SPARK: 'spark',
  /** each slide's own character, a roll as it starts, so no two sound alike (tyres.ts) */
  TREAD: 'tread',
  /** what the tyres slide on, a share each, so a car on an edge hears both (tyres.ts): a road's hard top, */
  HARD: 'hard',
  /** loose gravel or sand, */
  GRAVEL: 'gravel',
  /** or grass, the open ground off the roads */
  GRASS: 'grass',
  /**
   * how hard a hit was, 0 to 1 (impacts.ts): given once as a one-shot starts, the first input that isn't followed
   * every frame, so the sound of one hit is set by that hit
   */
  IMPACT: 'impact',
  /** how fast a wheel turns, from 0 at one turn a second to 1 at 20 (wheels.ts): the flat tyre's thump keeps time with it */
  WHEEL: 'wheel',
  /**
   * how much of a place is around you, 0 to 1 (ambience.ts): the forest's trees, the lake's water, the open ground the
   * wind blows over
   */
  PRESENCE: 'presence',
  /** how busy the birds are at this hour, 0 at night to 1 in the dawn chorus (ambience.ts) */
  CHORUS: 'chorus',
  /** how hard the wind blows, 0 calm to 1 a gale (ambience.ts) */
  WIND: 'wind',
  /**
   * the music's note (music.ts): its pitch as a share of the piano's keys, A0 at 0 to C8 at 1, which an exponential
   * input from A0's 27.5 Hz to C8's 4186 Hz turns back into the note's own pitch. Set ahead on the audio clock, as the
   * music is scheduled, not once a frame
   */
  NOTE: 'note',
  /** the music's gate: 0 while no note sounds, the note's loudness (0 to 1) while one does. Set ahead, as the note is */
  GATE: 'gate',
  /** how fast a spinning gun's barrels turn, 0 still to 1 at full rate (weapons.ts, gun-heat.ts) */
  SPIN: 'spin',
  /** how hot a gun that overheats is, 0 cold to 1 overheated (weapons.ts, gun-heat.ts) */
  HEAT: 'heat',
  /** a gun's trigger, 1 while it fires and 0 let go (weapons.ts): the minigun's rattle sounds only while it fires */
  TRIGGER: 'trigger',
  /**
   * how fast a sound's source closes on the ears, as a Doppler shift: 0.5 at rest, above it coming and below it going
   * (siren.ts, approachShare)
   */
  APPROACH: 'approach',
  /** a siren's yelp, 1 while it yelps close in and 0 while it wails (siren.ts) */
  YELP: 'yelp',
} as const;
export type GameInput = (typeof GAME_INPUT)[keyof typeof GAME_INPUT];

/** A number knob: the field it is in a module, and the description a tunable has. */
export interface NumberKnobSpec {
  /** the module's property: `frequencyHz` for `frequency-hz` */
  readonly field: string;
  readonly unit: string;
  readonly min: number;
  readonly max: number;
  /** the value when a module leaves it out */
  readonly default: number;
  readonly help: string;
  /**
   * a wire can drive it: it becomes a Web Audio parameter. The rest (an envelope's times, an input's range) are read
   * when the sound is built or started, so nothing can move them while it plays
   */
  readonly wireable: boolean;
}

/** A choice from a fixed set: a wave, a filter type. It can't be wired, and Mutate leaves it alone. */
export interface ChoiceSpec {
  readonly field: string;
  readonly options: readonly string[];
  readonly default: string;
  readonly help: string;
}

/** What a kind of module is: what it does, what goes in and out, and its knobs. */
export interface KindSpec {
  readonly help: string;
  /** it takes sound in (a filter, a gain); a source doesn't */
  readonly signalIn: boolean;
  /** a control goes only into a knob; a signal goes into a module, a knob, or out */
  readonly output: Output;
  readonly knobs: Readonly<Partial<Record<Knob, NumberKnobSpec>>>;
  readonly choices: Readonly<Record<string, ChoiceSpec>>;
}

const choice = <T extends Record<string, string>>(
  field: string,
  set: T,
  value: T[keyof T],
  help: string,
): ChoiceSpec => ({ field, options: Object.values(set), default: value, help });

// in the unit of the knob a control is wired to, so its range is as wide as any knob's; checkPatch checks it against
// the knob it is actually wired to
const OF_THE_KNOB = { unit: 'of the knob', min: -20000, max: 20000 } as const;

/**
 * The kinds a sound is built from: enough for a click, an engine with its exhaust, a siren in a street, a crash and
 * a forest, tried in the sound studio's prototype (docs/plans/audio-studio/).
 */
export const MODULE_KINDS: Readonly<Record<Kind, KindSpec>> = {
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
      // scales the oscillator's whole frequency, whatever is wired into it: the player builds it as a detune of
      // 1200·log2(ratio) cents, which Web Audio multiplies the frequency by, so it needs no node of its own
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
      // one linear Q in the format: Web Audio reads a low- or high-pass's Q in dB, so the player writes 20·log10(q) for
      // those. What a wire adds can't be converted that way, so checkPatch lets a wire into a band-pass's q only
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
      curve: choice(
        'curve',
        CURVE,
        CURVE.LINEAR,
        'exponential suits pitch, linear the rest; exponential-below follows the revs under idle',
      ),
    },
  },
  // the only way a patch feeds back: Web Audio closes a loop only through a delay, so the delay keeps its own
  // feedback loop inside it. A loop wired back through one needs it at mix 1, all echo: below that its dry sound
  // passes straight through beside the delay and closes the loop without one, which Web Audio mutes
  [KIND.DELAY]: {
    help: 'an echo: what comes in, again after a moment, and again quieter with feedback',
    signalIn: true,
    output: OUTPUT.SIGNAL,
    knobs: {
      // short times are a comb filter (metal, a tube, an exhaust); 0.08 to 0.15 s a slapback off a house; longer, an
      // echo. Web Audio makes a delay inside a loop at least one block (128 samples, 2.9 ms at 44.1 kHz), and this one
      // always has its feedback loop, so nothing shorter is heard: a comb rings at about 340 Hz at most, and its multiples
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
  // a waveshaper: tanh(k·x) / tanh(k), k = 50·drive, so pushing harder rounds the loud parts off without getting louder.
  // As k falls to 0 the curve straightens into y = x, which is what drive 0 is: the player draws the straight line
  // there, where the formula divides 0 by 0. It also clips at ±1, as Web Audio's shaper does with whatever goes past
  // its curve: at drive 0 it is a clean hard limit, which caps a random gate built from noise (a rumble's rare peaks) at 1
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
