// Impacts (#1192): a car hitting a wall or another car, a person knocked down, a prop knocked off its foot. One family
// (docs/plans/audio.md, "Sound families"): one recipe, and what each member is made of in the few things it names. How
// hard the hit was comes in once, as the sound starts (GAME_INPUT.IMPACT), and sets each layer's level: a light knock is
// a thud, a hard one adds the crunch and the rattle of loose parts or the debris; the metal rings briefly on every hit,
// and glass breaks when the hit cracks it. The envelopes' times are read as a sound is built, so a harder hit sounds
// longer by a long tail coming in, not by stretching the rest.
// Shaped by the sound designer from first guesses; to be tuned by ear. Plain data.

import { CRASH_COOL_S } from '#game/health';
import { HIT_MIN_MS } from '#game/sim/ragdoll';
import type { FurnitureKind } from '#world/furniture/definitions';
import { BoundaryKind } from '#world/plot-boundaries';
import {
  CURVE,
  type Curve,
  FILTER,
  GAME_INPUT,
  KIND,
  KNOB,
  type Knob,
  NOISE,
  type NoiseColour,
  WAVE,
  type Wave,
} from './kinds';
import { BUS, type Mix, type Module, OUT, type Patch, PRIORITY, type Variation, type Wire } from './patch';

/** A layer's level as the hit's hardness sets it: at hardness 0 and at 1. */
interface Depth {
  from: number;
  to: number;
  /** exponential keeps a layer near silent until the hit is hard: the rattle, a lamp's glass */
  curve?: Curve;
}

/** One ringing tone of a clang: a mode of the panel or pole that was hit. */
interface Tone {
  wave: Wave;
  hz: number;
  /** how long it rings (s): the higher a mode, the sooner it dies */
  releaseS: number;
  /** its level, before the clang's own */
  depth: number;
}

/** What one member of the family is made of. A layer left out isn't in its patch at all. */
export interface Impact {
  /** the weight of the hit: low noise through a band (Hz), dying away over `releaseS` */
  thud: { hz: number; q: number; colour: NoiseColour; releaseS: number; depth: Depth };
  /** the hit's band a phone plays, 150 to 300 Hz (Hz) */
  chest?: { hz: number; depth: Depth };
  /** a short tone under the noise, bent down into place as it lands: the mass of what was hit (Hz) */
  body?: { hz: number; bendHz: number; depth: number };
  /**
   * metal or plastic giving way: noise through a band whose middle rises with the hit (Hz), roughened by a shaper
   * and stuttered as it folds, then rung by `ring`, a comb as short as a panel is wide (s) and how long it rings. A
   * delay in a loop is at least a block of 128 samples, 2.9 ms at 44.1 kHz: shorter, rolls included (±20 %), rings the same
   */
  crunch?: {
    loHz: number;
    hiHz: number;
    q: number;
    drive: number;
    depth: Depth;
    ring?: { timeS: number; feedback: number; mix?: number };
    /**
     * sheet metal folding: the crunch broken into uneven bursts by two gates in a row, one at `bHz` and one whose rate
     * the hit sets, `loHz` to `hiHz`, and that starts `sweepHz` faster, slowing as the metal settles. Without it, one
     * steady gate
     */
    crumple?: { loHz: number; hiHz: number; sweepHz: number; bHz: number };
    /** a bumper's plastic cracking: the noise high up, through the crumple's second gate (needs `crumple`) */
    crack?: { depth: Depth };
    /** how long it dies away (s), for a tick rather than a crunch: 0.15 when left out, 0.2 with a crumple */
    releaseS?: number;
    /**
     * one unbroken burst, with no gate: glass going all at once, where a gate's stutter reads as plastic cracking. Not
     * with a crumple, which needs the gate
     */
    steady?: true;
  };
  /**
   * metal ringing as it is struck: up to four tones at a plate's uneven ratios, what makes a hit sound like metal
   * and not paper. They bend down `bendHz` into place as it lands, and their pitches are rolled together, so they stay
   * in ratio
   */
  clang?: { tones: readonly Tone[]; bendHz: number; level: Depth };
  /** loose parts clattering after the hit, stuttered `stutterHz` times a second: what makes a hard hit long */
  rattle?: { hz: number; stutterHz: number; releaseS: number; depth: Depth };
  /**
   * small bits skittering down after a hard hit: high noise broken by two slow gates and scattered by a short echo,
   * so the patter never repeats. What a crash has in place of a prop's rattle. `hz` is its band's middle (Hz): 3300 when
   * left out, a car's grit; higher for the fine bits of toughened glass
   */
  debris?: { depth: Depth; hz?: number };
  /** glass breaking: short high pings, shards landing one after another, after the click of the first break */
  glass?: { level: Depth };
  /** a cartoon spring for a person hit: a tone bent down from `hz + bendHz` with a wobble, never bones */
  boing?: { hz: number; bendHz: number; depth: number };
  mix: Mix;
}

/**
 * The recipe's modules, by the name `sound set` types (`sound set crash crunch-band.q 2`): each written once, here. A
 * member has only those of the layers it names.
 */
export const PART = {
  THUD: 'thud',
  THUD_BAND: 'thud-band',
  THUD_LEVEL: 'thud-level',
  THUD_AMP: 'thud-amp',
  THUD_HARD: 'thud-hard',
  /** the pink noise the chest, the crunch, the rattle and the glass's click share: one source, each through its own band */
  PINK: 'pink',
  CHEST_BAND: 'chest-band',
  CHEST_LEVEL: 'chest-level',
  CHEST_AMP: 'chest-amp',
  CHEST_HARD: 'chest-hard',
  BODY: 'body',
  BODY_BEND: 'body-bend',
  BODY_GRIT: 'body-grit',
  BODY_LEVEL: 'body-level',
  BODY_AMP: 'body-amp',
  CRUNCH_BAND: 'crunch-band',
  CRUNCH_BRIGHT: 'crunch-bright',
  CRUNCH_GRIT: 'crunch-grit',
  CRUMPLE: 'crumple',
  CRUMPLE_LFO: 'crumple-lfo',
  CRUMPLE_RATE: 'crumple-rate',
  CRUMPLE_SWEEP: 'crumple-sweep',
  CRUMPLE_B: 'crumple-b',
  CRUMPLE_B_LFO: 'crumple-b-lfo',
  CRACK_BAND: 'crack-band',
  CRACK_GATE: 'crack-gate',
  CRACK_LEVEL: 'crack-level',
  CRACK_AMP: 'crack-amp',
  CRACK_HARD: 'crack-hard',
  PANEL: 'panel',
  CRUNCH_LEVEL: 'crunch-level',
  CRUNCH_AMP: 'crunch-amp',
  CRUNCH_HARD: 'crunch-hard',
  CLANG_1: 'clang-1',
  CLANG_1_LEVEL: 'clang-1-level',
  CLANG_1_AMP: 'clang-1-amp',
  CLANG_2: 'clang-2',
  CLANG_2_LEVEL: 'clang-2-level',
  CLANG_2_AMP: 'clang-2-amp',
  CLANG_3: 'clang-3',
  CLANG_3_LEVEL: 'clang-3-level',
  CLANG_3_AMP: 'clang-3-amp',
  CLANG_4: 'clang-4',
  CLANG_4_LEVEL: 'clang-4-level',
  CLANG_4_AMP: 'clang-4-amp',
  CLANG_BEND: 'clang-bend',
  CLANG_SUM: 'clang-sum',
  CLANG_HARD: 'clang-hard',
  RATTLE_BAND: 'rattle-band',
  CLATTER: 'clatter',
  CLATTER_LFO: 'clatter-lfo',
  RATTLE_LEVEL: 'rattle-level',
  RATTLE_AMP: 'rattle-amp',
  RATTLE_HARD: 'rattle-hard',
  DEBRIS_BAND: 'debris-band',
  DEBRIS_GATE_1: 'debris-gate-1',
  DEBRIS_LFO_1: 'debris-lfo-1',
  DEBRIS_GATE_2: 'debris-gate-2',
  DEBRIS_LFO_2: 'debris-lfo-2',
  DEBRIS_SCATTER: 'debris-scatter',
  DEBRIS_LEVEL: 'debris-level',
  DEBRIS_AMP: 'debris-amp',
  DEBRIS_HARD: 'debris-hard',
  PING_1: 'ping-1',
  PING_1_LEVEL: 'ping-1-level',
  PING_1_AMP: 'ping-1-amp',
  PING_2: 'ping-2',
  PING_2_LEVEL: 'ping-2-level',
  PING_2_AMP: 'ping-2-amp',
  PING_3: 'ping-3',
  PING_3_LEVEL: 'ping-3-level',
  PING_3_AMP: 'ping-3-amp',
  PING_4: 'ping-4',
  PING_4_LEVEL: 'ping-4-level',
  PING_4_AMP: 'ping-4-amp',
  PING_5: 'ping-5',
  PING_5_LEVEL: 'ping-5-level',
  PING_5_AMP: 'ping-5-amp',
  GLASS_CLICK_BAND: 'glass-click-band',
  GLASS_CLICK_LEVEL: 'glass-click-level',
  GLASS_CLICK_AMP: 'glass-click-amp',
  GLASS_SUM: 'glass-sum',
  GLASS_HARD: 'glass-hard',
  BOING: 'boing',
  BOING_BEND: 'boing-bend',
  BOING_WOBBLE: 'boing-wobble',
  BOING_LEVEL: 'boing-level',
  BOING_AMP: 'boing-amp',
} as const;
type Part = (typeof PART)[keyof typeof PART];

/** A layer's level, the envelope that opens it and, when the hit's hardness sets how far, the input that gives it. */
interface Layer {
  level: Part;
  amp: Part;
  hard?: Part;
}

const LAYER = {
  THUD: { level: PART.THUD_LEVEL, amp: PART.THUD_AMP, hard: PART.THUD_HARD },
  CHEST: { level: PART.CHEST_LEVEL, amp: PART.CHEST_AMP, hard: PART.CHEST_HARD },
  BODY: { level: PART.BODY_LEVEL, amp: PART.BODY_AMP },
  CRUNCH: { level: PART.CRUNCH_LEVEL, amp: PART.CRUNCH_AMP, hard: PART.CRUNCH_HARD },
  RATTLE: { level: PART.RATTLE_LEVEL, amp: PART.RATTLE_AMP, hard: PART.RATTLE_HARD },
  CRACK: { level: PART.CRACK_LEVEL, amp: PART.CRACK_AMP, hard: PART.CRACK_HARD },
  DEBRIS: { level: PART.DEBRIS_LEVEL, amp: PART.DEBRIS_AMP, hard: PART.DEBRIS_HARD },
  BOING: { level: PART.BOING_LEVEL, amp: PART.BOING_AMP },
} as const satisfies Record<string, Layer>;

/** A tone of a clang or a ping of the glass: its oscillator, and the level its envelope opens. */
interface Voice {
  tone: Part;
  level: Part;
  amp: Part;
}

const CLANG_VOICES: readonly Voice[] = [
  { tone: PART.CLANG_1, level: PART.CLANG_1_LEVEL, amp: PART.CLANG_1_AMP },
  { tone: PART.CLANG_2, level: PART.CLANG_2_LEVEL, amp: PART.CLANG_2_AMP },
  { tone: PART.CLANG_3, level: PART.CLANG_3_LEVEL, amp: PART.CLANG_3_AMP },
  { tone: PART.CLANG_4, level: PART.CLANG_4_LEVEL, amp: PART.CLANG_4_AMP },
];

const PING_VOICES: readonly Voice[] = [
  { tone: PART.PING_1, level: PART.PING_1_LEVEL, amp: PART.PING_1_AMP },
  { tone: PART.PING_2, level: PART.PING_2_LEVEL, amp: PART.PING_2_AMP },
  { tone: PART.PING_3, level: PART.PING_3_LEVEL, amp: PART.PING_3_AMP },
  { tone: PART.PING_4, level: PART.PING_4_LEVEL, amp: PART.PING_4_AMP },
  { tone: PART.PING_5, level: PART.PING_5_LEVEL, amp: PART.PING_5_AMP },
];

/**
 * The glass's shards, one after another over 150 ms (s after the hit), in no order of pitch: shards land as they
 * fall. Each rings briefly (s); levels small, as a sine cuts through more than noise of the same level.
 */
const PINGS = [
  { hz: 4890, delayS: 0.02, releaseS: 0.09, depth: 0.12 },
  { hz: 3170, delayS: 0.05, releaseS: 0.12, depth: 0.1 },
  { hz: 6610, delayS: 0.085, releaseS: 0.07, depth: 0.09 },
  { hz: 4020, delayS: 0.115, releaseS: 0.1, depth: 0.07 },
  { hz: 7480, delayS: 0.15, releaseS: 0.06, depth: 0.06 },
] as const;

/** the clang's tones are rolled together under this name, so they stay at the plate's ratios */
const CLANG_GROUP = 'clang';
/** the crumple's first gate's rate range is rolled under this name, so both ends move together */
const CRUMPLE_GROUP = 'crumple';

// The patch as the recipe builds it, a module and its wires at a time
class Builder {
  readonly modules: Partial<Record<Part, Module>> = {};
  readonly wires: Wire<Part>[] = [];
  readonly variation: Variation<Part>[] = [];

  add(part: Part, mod: Module) {
    this.modules[part] = mod;
  }

  wire(from: Part, to: Part | typeof OUT, knob?: Knob) {
    this.wires.push(knob ? { from, to, knob } : { from, to });
  }

  vary(module: Part, knob: Knob, share: number, group?: string) {
    this.variation.push(group ? { module, knob, share, group } : { module, knob, share });
  }

  // one layer: its source through to a level an envelope opens, the hit's hardness setting how far, or a fixed depth
  layer(
    layer: Layer,
    source: Part,
    env: { delayS?: number; attackS: number; holdS?: number; releaseS: number },
    depth: Depth | number,
  ) {
    const fixed = typeof depth === 'number';
    this.add(layer.level, { kind: KIND.GAIN, gain: 0 });
    this.add(layer.amp, { kind: KIND.ENVELOPE, ...env, depth: fixed ? depth : depth.to });
    this.wire(source, layer.level);
    this.wire(layer.amp, layer.level, KNOB.GAIN);
    this.wire(layer.level, OUT);
    if (fixed || !layer.hard) return;
    this.hardness(layer.hard, layer.amp, KNOB.DEPTH, depth);
  }

  // a sum of tones, its level set by the hit's hardness: one input for the whole set, not one for each tone
  sum(sum: Part, hard: Part, level: Depth) {
    this.add(sum, { kind: KIND.GAIN, gain: level.to });
    this.hardness(hard, sum, KNOB.GAIN, level);
    this.wire(sum, OUT);
  }

  // one tone into a sum, opened by an envelope of its own
  tone(voice: Voice, wave: Wave, hz: number, env: { delayS?: number; releaseS: number }, depth: number, sum: Part) {
    this.add(voice.tone, { kind: KIND.OSCILLATOR, wave, frequencyHz: hz });
    this.add(voice.level, { kind: KIND.GAIN, gain: 0 });
    this.add(voice.amp, { kind: KIND.ENVELOPE, attackS: 0.002, ...env, depth });
    this.wire(voice.tone, voice.level);
    this.wire(voice.amp, voice.level, KNOB.GAIN);
    this.wire(voice.level, sum);
  }

  // the hit's hardness, mapped onto a knob
  hardness(hard: Part, to: Part, knob: Knob, depth: Depth) {
    this.add(hard, {
      kind: KIND.INPUT,
      input: GAME_INPUT.IMPACT,
      toMin: depth.from,
      toMax: depth.to,
      curve: depth.curve ?? CURVE.LINEAR,
      smoothS: 0,
    });
    this.wire(hard, to, knob);
  }

  // a gain swung between 0 and 1 by a square wave: a sound broken into pieces
  stutter(gate: Part, lfo: Part, source: Part, rateHz: number) {
    this.add(gate, { kind: KIND.GAIN, gain: 0.5 });
    this.add(lfo, { kind: KIND.LFO, wave: WAVE.SQUARE, rateHz, depth: 0.5 });
    this.wire(source, gate);
    this.wire(lfo, gate, KNOB.GAIN);
  }

  // the pink noise, made the first time a layer asks for it
  pink(): Part {
    this.modules[PART.PINK] ??= { kind: KIND.NOISE, colour: NOISE.PINK };
    return PART.PINK;
  }
}

/** The impact recipe: one member's patch, a one-shot placed where the hit was. */
export function impact(i: Impact): Patch {
  const b = new Builder();

  const { thud } = i;
  b.add(PART.THUD, { kind: KIND.NOISE, colour: thud.colour });
  b.add(PART.THUD_BAND, { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: thud.hz, q: thud.q });
  b.wire(PART.THUD, PART.THUD_BAND);
  b.layer(LAYER.THUD, PART.THUD_BAND, { attackS: 0.002, holdS: 0.015, releaseS: thud.releaseS }, thud.depth);
  b.vary(PART.THUD_BAND, KNOB.CUTOFF_HZ, 0.12);

  if (i.chest) {
    b.add(PART.CHEST_BAND, { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: i.chest.hz, q: 0.9 });
    b.wire(b.pink(), PART.CHEST_BAND);
    b.layer(LAYER.CHEST, PART.CHEST_BAND, { attackS: 0.001, releaseS: 0.12 }, i.chest.depth);
  }

  if (i.body) {
    b.add(PART.BODY, { kind: KIND.OSCILLATOR, wave: WAVE.TRIANGLE, frequencyHz: i.body.hz });
    b.add(PART.BODY_BEND, { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.05, depth: i.body.bendHz });
    // a little grit on the peak only, as the door's thunk has; and short: a low tone left to ring is a plop
    b.add(PART.BODY_GRIT, { kind: KIND.SHAPER, drive: 0.08 });
    b.wire(PART.BODY_BEND, PART.BODY, KNOB.FREQUENCY_HZ);
    b.wire(PART.BODY, PART.BODY_GRIT);
    b.layer(LAYER.BODY, PART.BODY_GRIT, { attackS: 0.002, holdS: 0.01, releaseS: 0.07 }, i.body.depth);
    b.vary(PART.BODY, KNOB.FREQUENCY_HZ, 0.1);
  }

  if (i.crunch) {
    const { crunch } = i;
    b.add(PART.CRUNCH_BAND, { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: crunch.loHz, q: crunch.q });
    b.wire(b.pink(), PART.CRUNCH_BAND);
    b.hardness(PART.CRUNCH_BRIGHT, PART.CRUNCH_BAND, KNOB.CUTOFF_HZ, {
      from: crunch.loHz,
      to: crunch.hiHz,
      curve: CURVE.EXPONENTIAL,
    });
    let last: Part = PART.CRUNCH_BAND;
    if (crunch.drive > 0) {
      b.add(PART.CRUNCH_GRIT, { kind: KIND.SHAPER, drive: crunch.drive });
      b.wire(last, PART.CRUNCH_GRIT);
      last = PART.CRUNCH_GRIT;
    }
    const { crumple } = crunch;
    if (!crunch.steady || crumple) {
      b.stutter(PART.CRUMPLE, PART.CRUMPLE_LFO, last, crumple?.loHz ?? 23);
      last = PART.CRUMPLE;
    }
    if (crumple) {
      // the first gate's rate: the hit sets it, and a sweep starts it faster, the bursts slowing as the metal settles
      b.hardness(PART.CRUMPLE_RATE, PART.CRUMPLE_LFO, KNOB.RATE_HZ, { from: crumple.loHz, to: crumple.hiHz });
      b.add(PART.CRUMPLE_SWEEP, { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.22, depth: crumple.sweepHz });
      b.wire(PART.CRUMPLE_SWEEP, PART.CRUMPLE_LFO, KNOB.RATE_HZ);
      // the second at a rate that never lines up with the first: sound only while both are open, an uneven quarter
      b.stutter(PART.CRUMPLE_B, PART.CRUMPLE_B_LFO, last, crumple.bHz);
      last = PART.CRUMPLE_B;
      // on the input's ends, together: the hit sets the rate itself, so a roll of the rate would be overwritten
      b.vary(PART.CRUMPLE_RATE, KNOB.TO_MIN, 0.2, CRUMPLE_GROUP);
      b.vary(PART.CRUMPLE_RATE, KNOB.TO_MAX, 0.2, CRUMPLE_GROUP);
      b.vary(PART.CRUMPLE_B_LFO, KNOB.RATE_HZ, 0.2);
    }
    if (crunch.ring) {
      const { timeS, feedback, mix = 0.4 } = crunch.ring;
      b.add(PART.PANEL, { kind: KIND.DELAY, timeS, feedback, mix });
      b.wire(last, PART.PANEL);
      last = PART.PANEL;
      b.vary(PART.PANEL, KNOB.TIME_S, 0.2);
    }
    const env = crumple
      ? { attackS: 0.001, holdS: 0.03, releaseS: crunch.releaseS ?? 0.2 }
      : crunch.releaseS
        ? { attackS: 0.001, holdS: 0.002, releaseS: crunch.releaseS } // a tick holds next to nothing
        : { attackS: 0.001, holdS: 0.02, releaseS: 0.15 };
    b.layer(LAYER.CRUNCH, last, env, crunch.depth);
    b.vary(PART.CRUNCH_BAND, KNOB.Q, 0.15);
    if (crumple && crunch.crack) {
      // the bumper's plastic: high noise through a gate the crumple's second gate also swings, so it cracks in step
      b.add(PART.CRACK_BAND, { kind: KIND.FILTER, type: FILTER.HIGHPASS, cutoffHz: 2800, q: 0.71 });
      b.add(PART.CRACK_GATE, { kind: KIND.GAIN, gain: 0.5 });
      b.wire(b.pink(), PART.CRACK_BAND);
      b.wire(PART.CRACK_BAND, PART.CRACK_GATE);
      b.wire(PART.CRUMPLE_B_LFO, PART.CRACK_GATE, KNOB.GAIN);
      b.layer(LAYER.CRACK, PART.CRACK_GATE, { delayS: 0.005, attackS: 0.001, releaseS: 0.07 }, crunch.crack.depth);
    }
  }

  if (i.clang) {
    const { clang } = i;
    b.add(PART.CLANG_BEND, { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.035, depth: clang.bendHz });
    clang.tones.slice(0, CLANG_VOICES.length).forEach((t, k) => {
      const voice = CLANG_VOICES[k];
      b.tone(voice, t.wave, t.hz, { releaseS: t.releaseS }, t.depth, PART.CLANG_SUM);
      b.wire(PART.CLANG_BEND, voice.tone, KNOB.FREQUENCY_HZ);
      b.vary(voice.tone, KNOB.FREQUENCY_HZ, 0.08, CLANG_GROUP);
      b.vary(voice.amp, KNOB.DEPTH, 0.2); // each tone on its own: the balance of the ring differs from crash to crash
    });
    b.sum(PART.CLANG_SUM, PART.CLANG_HARD, clang.level);
  }

  if (i.rattle) {
    const { rattle } = i;
    b.add(PART.RATTLE_BAND, { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: rattle.hz, q: 0.8 });
    b.wire(b.pink(), PART.RATTLE_BAND);
    b.stutter(PART.CLATTER, PART.CLATTER_LFO, PART.RATTLE_BAND, rattle.stutterHz);
    const env = { delayS: 0.06, attackS: 0.01, holdS: 0.05, releaseS: rattle.releaseS };
    b.layer(LAYER.RATTLE, PART.CLATTER, env, rattle.depth);
    b.vary(PART.CLATTER_LFO, KNOB.RATE_HZ, 0.25);
  }

  if (i.debris) {
    b.add(PART.DEBRIS_BAND, { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: i.debris.hz ?? 3300, q: 3 });
    b.wire(b.pink(), PART.DEBRIS_BAND);
    // two slow gates at rates that never line up, then an echo that brings each bit back once more, unevenly
    b.stutter(PART.DEBRIS_GATE_1, PART.DEBRIS_LFO_1, PART.DEBRIS_BAND, 6.3);
    b.stutter(PART.DEBRIS_GATE_2, PART.DEBRIS_LFO_2, PART.DEBRIS_GATE_1, 10.9);
    b.add(PART.DEBRIS_SCATTER, { kind: KIND.DELAY, timeS: 0.037, feedback: 0.25, mix: 0.45 });
    b.wire(PART.DEBRIS_GATE_2, PART.DEBRIS_SCATTER);
    const env = { delayS: 0.09, attackS: 0.01, holdS: 0.08, releaseS: 0.6 };
    b.layer(LAYER.DEBRIS, PART.DEBRIS_SCATTER, env, i.debris.depth);
    b.vary(PART.DEBRIS_LFO_1, KNOB.RATE_HZ, 0.3);
    b.vary(PART.DEBRIS_LFO_2, KNOB.RATE_HZ, 0.3);
    b.vary(PART.DEBRIS_BAND, KNOB.CUTOFF_HZ, 0.15);
  }

  if (i.glass) {
    PINGS.forEach((p, k) => {
      const voice = PING_VOICES[k];
      b.tone(voice, WAVE.SINE, p.hz, { delayS: p.delayS, releaseS: p.releaseS }, p.depth, PART.GLASS_SUM);
      b.vary(voice.tone, KNOB.FREQUENCY_HZ, 0.12); // shards are each their own
      b.vary(voice.amp, KNOB.DELAY_S, 0.3); // so the patter never repeats
    });
    // the first break: a bright click of the shared noise, just before the shards
    b.add(PART.GLASS_CLICK_BAND, { kind: KIND.FILTER, type: FILTER.HIGHPASS, cutoffHz: 5000, q: 0.71 });
    b.add(PART.GLASS_CLICK_LEVEL, { kind: KIND.GAIN, gain: 0 });
    b.add(PART.GLASS_CLICK_AMP, { kind: KIND.ENVELOPE, delayS: 0.015, attackS: 0.001, releaseS: 0.012, depth: 0.5 });
    b.wire(b.pink(), PART.GLASS_CLICK_BAND);
    b.wire(PART.GLASS_CLICK_BAND, PART.GLASS_CLICK_LEVEL);
    b.wire(PART.GLASS_CLICK_AMP, PART.GLASS_CLICK_LEVEL, KNOB.GAIN);
    b.wire(PART.GLASS_CLICK_LEVEL, PART.GLASS_SUM);
    b.sum(PART.GLASS_SUM, PART.GLASS_HARD, i.glass.level);
  }

  if (i.boing) {
    const { boing } = i;
    b.add(PART.BOING, { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: boing.hz });
    b.add(PART.BOING_BEND, { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.15, depth: boing.bendHz });
    b.add(PART.BOING_WOBBLE, { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 14, depth: 35 });
    b.wire(PART.BOING_BEND, PART.BOING, KNOB.FREQUENCY_HZ);
    b.wire(PART.BOING_WOBBLE, PART.BOING, KNOB.FREQUENCY_HZ);
    b.layer(LAYER.BOING, PART.BOING, { attackS: 0.003, releaseS: 0.25 }, boing.depth);
    b.vary(PART.BOING, KNOB.FREQUENCY_HZ, 0.15);
  }

  const { modules, wires, variation } = b;
  // the parts a member doesn't name are left out: the patch's modules are the ones it added
  return { modules: modules as Record<Part, Module>, wires, isLoop: false, variation, mix: i.mix };
}

// The props' mix: quieter and closer than a car's crash. Many may fall at once as a car ploughs through a row, so few
// of each play at once and not in quick succession: they would take the voices of the sounds that matter more
const PROP_MIX: Mix = {
  bus: BUS.EFFECTS,
  gainDb: -12,
  positional: true,
  referenceM: 5,
  maxM: 60,
  maxVoices: 2,
  cooldownS: 0.12,
  priority: PRIORITY.WORLD,
};

/** The family's members: what was hit. */
export const IMPACT = {
  CAR: 'car',
  /** a car's crash that cracked glass: the same crash with the glass breaking, so a crash that doesn't builds none */
  CAR_GLASS: 'car-glass',
  PERSON: 'person',
  TIN: 'tin',
  PLASTIC: 'plastic',
  POLE: 'pole',
  WOOD: 'wood',
  SOFT: 'soft',
  SPLASH: 'splash',
  /** an RC toy breaking: a hit by a car into it, or the toy into a wall, a tree or the ground */
  TOY: 'toy',
  /** an RC toy into the water */
  TOY_SPLASH: 'toy-splash',
  /** a pane of toughened glass bursting, a bus shelter's: by a car, a shot or a swing */
  GLASS: 'glass',
  /** a dive off the tower going in clean, and flat on the water (#2603); a bomben is the car's splash */
  DIVE: 'dive',
  MAGPLASK: 'magplask',
} as const;
export type ImpactMember = (typeof IMPACT)[keyof typeof IMPACT];

// A car into a wall or another car: the thud, sheet metal crumpling in uneven bursts, the panel's clang over them, and
// the bumper cracking and bits skittering down after. Bursts, not a steady band, keep it from paper; the clang makes
// it metal, held low so it doesn't ring like a pot lid
const CAR_CRASH = {
  thud: { hz: 130, q: 1, colour: NOISE.BROWN, releaseS: 0.18, depth: { from: 0.35, to: 1.6 } },
  chest: { hz: 220, depth: { from: 0.45, to: 1.4 } },
  body: { hz: 85, bendHz: 20, depth: 0.5 },
  // open only about a quarter of the time, so as loud as a steady crunch at about half this depth. Its comb rings
  // little: more, and it rang at a pitch of its own
  crunch: {
    loHz: 700,
    hiHz: 1900,
    q: 1.4,
    drive: 0.6,
    depth: { from: 0.25, to: 1.4 },
    ring: { timeS: 0.0061, feedback: 0.3, mix: 0.3 },
    crumple: { loHz: 19, hiHz: 31, sweepHz: 35, bHz: 41.7 },
    // low: on its own, with the debris, it read as a window cracking
    crack: { depth: { from: 0.003, to: 0.15, curve: CURVE.EXPONENTIAL } },
  },
  // a panel's modes at 1 : 1.58 : 2.13 : 2.64; the triangle's own overtones give the lowest a tinny edge. Heard on a
  // light knock too, as metal still rings; about 4 dB under where it was alone, which was a little too much clang
  clang: {
    tones: [
      { wave: WAVE.TRIANGLE, hz: 1130, releaseS: 0.38, depth: 0.22 },
      { wave: WAVE.SINE, hz: 1790, releaseS: 0.26, depth: 0.16 },
      { wave: WAVE.SINE, hz: 2410, releaseS: 0.17, depth: 0.12 },
      { wave: WAVE.SINE, hz: 2980, releaseS: 0.11, depth: 0.08 },
    ],
    bendHz: 60,
    level: { from: 0.2, to: 0.65 },
  },
  debris: { depth: { from: 0.005, to: 0.3, curve: CURVE.EXPONENTIAL } },
  // louder than the door and the tyres; under the engine you drive and the siren. At -6 dB it was too loud in play.
  // Your own action's tier for every car's crash, a police car's into traffic too: the tier is the patch's, and a
  // crash you aren't in taking a lower tier is #1388
  mix: {
    bus: BUS.EFFECTS,
    gainDb: -10,
    positional: true,
    referenceM: 8,
    maxM: 100,
    maxVoices: 2,
    cooldownS: 0.08,
    priority: PRIORITY.OWN_ACTION,
  },
} as const satisfies Impact;

// a car driving into water: a deep slap, the water thrown up, and its drops falling back
const SPLASH = {
  thud: { hz: 90, q: 1, colour: NOISE.BROWN, releaseS: 0.2, depth: { from: 0.4, to: 1.4 } },
  crunch: { loHz: 900, hiHz: 1500, q: 0.8, drive: 0, depth: { from: 0.2, to: 0.8 } },
  rattle: { hz: 3000, stutterHz: 19, releaseS: 0.6, depth: { from: 0.05, to: 0.5, curve: CURVE.EXPONENTIAL } },
  // the player's own moment, not a prop's: louder, and kept over the props
  mix: {
    ...PROP_MIX,
    gainDb: -8,
    referenceM: 6,
    maxM: 80,
    maxVoices: 1,
    cooldownS: 1,
    priority: PRIORITY.OWN_ACTION,
  },
} as const satisfies Impact;

/** a toy's crash and splash are heard from close by (m), as from the camera that follows it, and not far past that */
const TOY_MIX: Mix = {
  bus: BUS.EFFECTS,
  gainDb: -14,
  positional: true,
  referenceM: 2,
  maxM: 50,
  maxVoices: 2,
  cooldownS: 0.12,
  priority: PRIORITY.OWN_ACTION,
};

/** The family's members' patches. */
export const IMPACTS = {
  [IMPACT.CAR]: impact(CAR_CRASH),
  // the glass breaks as you see it crack, at least half as loud as it can; one at a time, as glass cracks seldom
  [IMPACT.CAR_GLASS]: impact({
    ...CAR_CRASH,
    glass: { level: { from: 0.25, to: 0.5 } },
    mix: { ...CAR_CRASH.mix, maxVoices: 1 },
  }),
  // a person knocked down: a padded thump and a cartoon spring, no crunch, nothing that sounds like it hurt
  [IMPACT.PERSON]: impact({
    thud: { hz: 200, q: 0.9, colour: NOISE.BROWN, releaseS: 0.12, depth: { from: 0.6, to: 1.2 } },
    body: { hz: 150, bendHz: 20, depth: 0.5 },
    boing: { hz: 420, bendHz: 180, depth: 0.45 }, // in front of the thud: softer than a car's crash, and funny
    mix: {
      bus: BUS.EFFECTS,
      gainDb: -10,
      positional: true,
      referenceM: 6,
      maxM: 80,
      maxVoices: 2,
      cooldownS: 0.25,
      priority: PRIORITY.OWN_ACTION,
    },
  }),
  // a mailbox or a chain-link panel: thin sheet metal, a bright tinny crunch that rings, and a small high ting
  [IMPACT.TIN]: impact({
    thud: { hz: 260, q: 1, colour: NOISE.BROWN, releaseS: 0.12, depth: { from: 0.2, to: 0.5 } },
    crunch: {
      loHz: 1600,
      hiHz: 2400,
      q: 2,
      drive: 0.5,
      depth: { from: 0.2, to: 0.6 },
      ring: { timeS: 0.0038, feedback: 0.7 },
    },
    clang: {
      tones: [
        { wave: WAVE.SINE, hz: 1900, releaseS: 0.12, depth: 0.1 },
        { wave: WAVE.SINE, hz: 3150, releaseS: 0.08, depth: 0.06 },
      ],
      bendHz: 60,
      level: { from: 0.3, to: 1 },
    },
    rattle: { hz: 2600, stutterHz: 13, releaseS: 0.3, depth: { from: 0.01, to: 0.3, curve: CURVE.EXPONENTIAL } },
    mix: PROP_MIX,
  }),
  // a bin or a roadside post: a hollow box that gives, no grit and no ring, which would make it metal
  [IMPACT.PLASTIC]: impact({
    thud: { hz: 180, q: 1, colour: NOISE.BROWN, releaseS: 0.14, depth: { from: 0.4, to: 0.9 } },
    crunch: {
      loHz: 500,
      hiHz: 700,
      q: 1.5,
      drive: 0,
      depth: { from: 0.1, to: 0.3 },
      ring: { timeS: 0.006, feedback: 0.35 },
    },
    mix: PROP_MIX,
  }),
  // a street lamp: a hollow steel pole that rings low and long, and its head's glass on a hard hit
  [IMPACT.POLE]: impact({
    thud: { hz: 110, q: 1, colour: NOISE.BROWN, releaseS: 0.18, depth: { from: 0.6, to: 1.4 } },
    body: { hz: 70, bendHz: 15, depth: 0.5 },
    // the tones carry the ring now, so the comb rings less
    crunch: {
      loHz: 1400,
      hiHz: 1800,
      q: 1.2,
      drive: 0.5,
      depth: { from: 0.2, to: 0.5 },
      ring: { timeS: 0.004, feedback: 0.6 },
    },
    clang: {
      tones: [
        { wave: WAVE.SINE, hz: 520, releaseS: 0.5, depth: 0.15 },
        { wave: WAVE.SINE, hz: 1370, releaseS: 0.3, depth: 0.08 },
      ],
      bendHz: 30,
      level: { from: 0.4, to: 1 },
    },
    glass: { level: { from: 0.003, to: 0.25, curve: CURVE.EXPONENTIAL } },
    mix: { ...PROP_MIX, gainDb: -8 },
  }),
  // a picket or board panel: a wooden crack and its planks clattering down
  [IMPACT.WOOD]: impact({
    thud: { hz: 160, q: 1, colour: NOISE.BROWN, releaseS: 0.14, depth: { from: 0.4, to: 0.9 } },
    crunch: { loHz: 700, hiHz: 1100, q: 1, drive: 0.2, depth: { from: 0.3, to: 0.7 } },
    rattle: { hz: 1400, stutterHz: 17, releaseS: 0.35, depth: { from: 0.05, to: 0.6, curve: CURVE.EXPONENTIAL } },
    mix: { ...PROP_MIX, gainDb: -10 },
  }),
  // a silage bale: wrapped grass, nothing in it to break
  [IMPACT.SOFT]: impact({
    thud: { hz: 100, q: 1, colour: NOISE.BROWN, releaseS: 0.2, depth: { from: 0.5, to: 1.2 } },
    mix: { ...PROP_MIX, gainDb: -14 },
  }),
  [IMPACT.SPLASH]: impact(SPLASH),
  // An RC toy breaking: small, hollow and light. A thud high up for its little weight, its plastic shell cracking in a
  // bright band with no grit (a shaper would make it metal) and a comb too short to ring at a pitch of its own, and
  // its bits skittering off on a hard hit. No body and no clang: nothing in it is big or metal. Not a bin's (plastic),
  // which is lower and hollower; not a mailbox's (tin), which rings. The comb is 3 ms, as one shorter rings the same
  [IMPACT.TOY]: impact({
    thud: { hz: 380, q: 1, colour: NOISE.PINK, releaseS: 0.06, depth: { from: 0.2, to: 0.6 } },
    crunch: {
      loHz: 1800,
      hiHz: 2600,
      q: 1.5,
      drive: 0,
      depth: { from: 0.15, to: 0.5 },
      ring: { timeS: 0.003, feedback: 0.3 },
    },
    rattle: { hz: 3500, stutterHz: 23, releaseS: 0.25, depth: { from: 0.02, to: 0.4, curve: CURVE.EXPONENTIAL } },
    mix: TOY_MIX,
  }),
  // a toy into the water: the car's splash, small, its slap higher and both it and the drops over in half the time
  [IMPACT.TOY_SPLASH]: impact({
    ...SPLASH,
    thud: { ...SPLASH.thud, hz: 220, releaseS: SPLASH.thud.releaseS / 2 },
    rattle: { ...SPLASH.rattle, releaseS: SPLASH.rattle.releaseS / 2 },
    mix: { ...TOY_MIX, gainDb: -16, maxVoices: 1 },
  }),
  // A pane of toughened glass bursting: the click of the first break, a bright hiss as the whole pane goes at once, and
  // the fine grit tinkling down after, with little weight under it: a pane weighs a few kilos, and there is no metal in
  // it to ring. Not the car's glass (crash-glass), which cracks under a crash's crunch; this is the glass alone, longer
  [IMPACT.GLASS]: impact({
    // brown and narrow, higher than a prop's: an RC toy's thud is pink at 380 Hz, and glass on it read as a toy breaking
    thud: { hz: 550, q: 1.5, colour: NOISE.BROWN, releaseS: 0.06, depth: { from: 0.1, to: 0.3 } },
    chest: { hz: 250, depth: { from: 0.1, to: 0.4 } },
    crunch: {
      loHz: 3500,
      hiHz: 6000,
      q: 0.8,
      drive: 0,
      depth: { from: 0.6, to: 1.6 },
      releaseS: 0.25,
      steady: true,
    },
    debris: { depth: { from: 0.3, to: 1 }, hz: 5000 },
    glass: { level: { from: 0.3, to: 0.6 } },
    // your own doing, whatever broke it: heard over the props, and several panes in a row don't steal each other's voice
    // at -12 dB it measured 12 dB under a mailbox knocked over (prop-tin), all of it high up: -8 brings it near
    mix: {
      bus: BUS.EFFECTS,
      gainDb: -8,
      positional: true,
      referenceM: 6,
      maxM: 80,
      maxVoices: 2,
      cooldownS: 0.05,
      priority: PRIORITY.OWN_ACTION,
    },
  }),
  // a clean dive: a plopp, the slap high and over at once, little water thrown up and few drops falling back
  [IMPACT.DIVE]: impact({
    ...SPLASH,
    thud: { ...SPLASH.thud, hz: 260, releaseS: 0.07 },
    crunch: { ...SPLASH.crunch, depth: { from: 0.05, to: 0.2 } },
    rattle: { ...SPLASH.rattle, releaseS: 0.3, depth: { from: 0.02, to: 0.15, curve: CURVE.EXPONENTIAL } },
    mix: { ...SPLASH.mix, gainDb: -12 },
  }),
  // a magplask: a body flat on the water, a sharp slap of skin, bright and short, and the water thrown up
  [IMPACT.MAGPLASK]: impact({
    ...SPLASH,
    thud: { ...SPLASH.thud, hz: 160, colour: NOISE.PINK, releaseS: 0.05 },
    crunch: { loHz: 1200, hiHz: 2400, q: 1, drive: 0, depth: { from: 0.3, to: 0.7 } },
    mix: { ...SPLASH.mix, gainDb: -10 },
  }),
} as const satisfies Record<ImpactMember, Patch>;

/** What each piece of street furniture a car can knock over sounds like. */
export const FURNITURE_IMPACT: Readonly<Record<FurnitureKind, ImpactMember>> = {
  'street-lamp': IMPACT.POLE,
  bench: IMPACT.WOOD,
  'waste-bin': IMPACT.PLASTIC,
  'wheelie-bin': IMPACT.PLASTIC,
  mailbox: IMPACT.TIN,
  'mailbox-stand': IMPACT.TIN,
  'street-cabinet': IMPACT.TIN,
  'roadside-post': IMPACT.PLASTIC,
  'silage-bale': IMPACT.SOFT,
  'utility-pole': IMPACT.WOOD,
  'football-goal': IMPACT.POLE,
  'small-goal': IMPACT.POLE,
  'corner-flag': IMPACT.PLASTIC,
  'team-shelter': IMPACT.TIN,
  'pitch-rail': IMPACT.POLE, // no member is stone: the pole's weight, and the pipe's ring
  'rail-post': IMPACT.POLE,
  'tennis-net': IMPACT.SOFT,
  'court-fence': IMPACT.TIN,
  'ad-board': IMPACT.WOOD,
  'bus-shelter': IMPACT.TIN,
  'bus-stop-sign': IMPACT.POLE,
  'palm-planter': IMPACT.SOFT,
};

/** What a fence panel knocked off its posts sounds like; a hedge and a wall don't come off. */
export const PANEL_IMPACT: Readonly<Partial<Record<BoundaryKind, ImpactMember>>> = {
  [BoundaryKind.PICKET]: IMPACT.WOOD,
  [BoundaryKind.BOARD]: IMPACT.WOOD,
  [BoundaryKind.MESH]: IMPACT.TIN,
};

const share = (v: number) => Math.min(1, Math.max(0, v));

/** a car's hit is heard from this hard (m/s): slower is a car resting against something */
const CRASH_HEARD_MS = 1.5;
/** a crash's hardness: 0 at 2 m/s, full from 30 m/s; damage begins at 7 m/s, about 0.18 */
const CRASH_SOFT_MS = 2,
  CRASH_FULL_MS = 30;
/** a person thrown hardest from this speed (m/s), as the ragdolls' launch stops growing there */
const PERSON_FULL_MS = 22;
/** a prop knocked over at this speed (m/s) or more sounds at full */
const PROP_FULL_MS = 20;

/** How hard a crash at `impactMs` (the speed into the hit, m/s) sounds, 0 to 1. */
export const crashHardness = (impactMs: number) => share((impactMs - CRASH_SOFT_MS) / (CRASH_FULL_MS - CRASH_SOFT_MS));
/** How hard a person hit by a car at `speedMs` sounds, 0 to 1: 0 at the slowest speed that knocks anyone over. */
export const personHardness = (speedMs: number) => share((speedMs - HIT_MIN_MS) / (PERSON_FULL_MS - HIT_MIN_MS));
/** a toy breaking at this speed (m/s) or more sounds at full: about the plane flat out */
const TOY_FULL_MS = 12;
/** How hard an RC toy breaking at `impactMs` (the speed into the hit, m/s) sounds, 0 to 1. */
export const toyHardness = (impactMs: number) => share(Math.abs(impactMs) / TOY_FULL_MS);
/** How hard a prop knocked over by a car at `speedMs` sounds, 0 to 1. */
export const propHardness = (speedMs: number) => share(speedMs / PROP_FULL_MS);
/**
 * How hard a pane bursting sounds (IMPACT.GLASS) when a shot or a swing broke it, 0 to 1; a car's is propHardness of its
 * speed, and never under CAR_LEAST: a car through glass is no softer than a fist. Panes one hit broke together sound
 * once, MORE_PANES harder
 */
export const GLASS_HARDNESS = { SHOT: 0.7, SWING: 0.5, CAR_LEAST: 0.5, MORE_PANES: 0.2 } as const;

/**
 * The game reports a crash every step two cars touch, so a car scraping along a wall would sound a crash sixty times
 * a second. A car's next crash is heard only as long after its last as a crash's damage waits (health.ts)
 */
export const CRASH_AGAIN_S = CRASH_COOL_S;
/** or sooner, when it hits this many times harder than the last: a scrape that ends in a head-on */
const CRASH_HARDER = 1.5;

/** A car's last crash that was heard. */
export interface HeardCrash {
  atS: number;
  impactMs: number;
}

/** Whether a crash at `impactMs`, at `nowS`, is heard, given the car's last one heard. */
export function crashHeard(last: HeardCrash | undefined, nowS: number, impactMs: number): boolean {
  if (impactMs < CRASH_HEARD_MS) return false;
  return !last || nowS - last.atS >= CRASH_AGAIN_S || impactMs > last.impactMs * CRASH_HARDER;
}
