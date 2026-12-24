// A voice: one play of a patch as Web Audio nodes (#580). Each kind of module has its builder here (kinds.ts declares
// the kinds), and the wires become connections. The nodes are made once, when the voice is; while it plays only
// parameters are written. docs/plans/audio.md has the design, and the studio's prototype tried it first.
import {
  FILTER,
  type FilterType,
  type GameInput,
  KIND,
  KNOB,
  type Knob,
  MODULE_KINDS,
  NOISE,
} from '#game/sim/sounds/kinds';
import { type EnvelopeModule, type InputModule, type Module, OUT, type Patch } from '#game/sim/sounds/patch';
import { patternHarmonics } from '#game/sim/sounds/pattern';
import { knobValue, mapInput, oneShotLengthS, shaperAt } from '#game/sim/sounds/play';
import { NOISE_LENGTH_S, type NoiseBank } from './noise';
import type { Placement, WorldPoint } from './place';

/** The game's values for a voice's inputs, each a share from 0 to 1; one left out is 0. */
export type InputShares = Partial<Record<GameInput, number>>;

/** a one-shot's nodes stop this long after its last envelope has fallen (s), so the fall isn't cut */
const TAIL_S = 0.05;
/** an attack is at least this long (s): a ramp of no length is a step, which clicks */
const MIN_ATTACK_S = 0.0005;
/** a loop stopped with no envelope to let fall fades this fast (s) */
const MIN_RELEASE_S = 0.03;
/** a voice cut short fades with this time constant (s), not in one step, which would click */
const CUT_S = 0.01;
// A fall is asked of Web Audio as a time constant, after which it is 63 % of the way: these say how many of them
// each fall is given before its nodes stop. After 5 it is within 1 % of the end, after 3 within 5 %.
/** a release's time constants: the envelope has all but fallen when its release time is up */
const RELEASE_CONSTANTS = 5;
/** the time constants in the longest release, for the fade of a stopped loop that no envelope closes */
const FADE_CONSTANTS = 4;
/** a cut voice's nodes stop after this many of its time constants */
const CUT_CONSTANTS = 6;
/** a game input's smoothing time is this many time constants (docs/webaudio.md) */
const SMOOTH_CONSTANTS = 3;
/** an input glides for at least this time constant (s), so a jump in the game's value doesn't click */
const MIN_SMOOTH_S = 0.005;
/** How long a cut voice takes to fall silent, in seconds: nothing should put the context to sleep before it has. */
export const CUT_FADE_S = CUT_S * CUT_CONSTANTS;
/** a knob moved while a sound plays glides with this time constant (s), so it doesn't click */
const GLIDE_S = 0.015;
/** the longest a delay can be asked for (s): the time knob's top, which the node is made to hold */
const MAX_DELAY_S = 2;
/** points in a shaper's curve, odd so the middle one is exactly 0 */
const SHAPER_POINTS = 1025;

const gainOf = (db: number) => 10 ** (db / 20);
// Web Audio reads a low- or high-pass's Q in dB; the format keeps one linear q (kinds.ts)
const webAudioQ = (type: FilterType, q: number) => (type === FILTER.BANDPASS ? q : 20 * Math.log10(q));

function shaperCurve(drive: number): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(SHAPER_POINTS);
  for (let i = 0; i < SHAPER_POINTS; i++) curve[i] = shaperAt(drive, (i / (SHAPER_POINTS - 1)) * 2 - 1);
  return curve;
}

/** A module as nodes: where sound goes in, where it comes out, and the parameters a wire can end at. */
interface Built {
  in?: AudioNode;
  out: AudioNode;
  params: Partial<Record<Knob, AudioParam>>;
  /**
   * moves a knob that isn't one parameter written as it is (a ratio, a low-pass's q, an echo's mix), at `at`, the
   * module already holding the new value. True when it is heard at once, false when only the next play has it, and
   * nothing when the knob is an ordinary parameter
   */
  set?(knob: Knob, value: number, at: number): boolean | undefined;
  /**
   * what a parameter keeps of its own when an input replaces its knob, 0 unless given: an oscillator's detune keeps
   * its ratio, which the same parameter holds
   */
  rest?(knob: Knob): number | undefined;
  /** follows a choice the module now holds (a wave, a filter's type) at `at`; true when it is heard at once */
  choose?(at: number): boolean;
}

export interface VoiceDeps {
  ctx: BaseAudioContext;
  noise: Pick<NoiseBank, 'buffer'>;
  /** numbers in [0, 1), for where in the noise each play starts */
  rnd: () => number;
}

export class Voice {
  private readonly ctx: BaseAudioContext;
  private readonly output: GainNode;
  private readonly sources: { node: AudioScheduledSourceNode; offsetS?: number }[] = [];
  // beginsS and topS: when its attack starts and ends on the audio clock, set as the voice starts
  private readonly envelopes: { mod: EnvelopeModule; shape: AudioParam; beginsS: number; topS: number }[] = [];
  // `scheduled`: the value last asked of it, where a ramp set ahead (setInputAt) starts from
  private readonly inputs: { mod: InputModule; value: AudioParam; scheduled: number }[] = [];
  // each delay's feedback, a loop of nodes that holds itself up: undone as the voice ends, as the output alone may not free it
  private readonly loops: AudioNode[] = [];
  private readonly built = new Map<string, Built>();
  // `module.knob` of each knob a game input drives: the input's mapping is its value, so setting the knob changes nothing
  private readonly replaced = new Set<string>();
  private lastShares: InputShares = {};
  private stopping = false;
  private over = false;
  /** called once, when its nodes have stopped and are let go */
  ended: (() => void) | null = null;

  /**
   * Builds the nodes, silent until `start`. `modules` are the patch's as this play has them, its variation rolled
   * (rollTake); the wires and the mix are the patch's own.
   */
  constructor(
    private readonly patch: Patch,
    private readonly modules: Readonly<Record<string, Module>>,
    destination: AudioNode,
    private readonly deps: VoiceDeps,
    /** where in the world it sounds from, when it has a place: `destination` is then this one's way in */
    private readonly placement: Placement | null = null,
  ) {
    this.ctx = deps.ctx;
    this.output = this.ctx.createGain();
    this.output.gain.value = gainOf(patch.mix.gainDb);
    this.output.connect(destination);
    for (const [name, mod] of Object.entries(modules)) this.built.set(name, this.build(name, mod));
    this.wire(this.built);
  }

  private build(name: string, mod: Module): Built {
    const { ctx } = this;
    const value = (knob: Knob) => knobValue(mod, knob);
    switch (mod.kind) {
      case KIND.OSCILLATOR: {
        const osc = ctx.createOscillator();
        const shape = () => {
          if (mod.pattern) osc.setPeriodicWave(patternWave(ctx, mod.pattern));
          else osc.type = mod.wave;
        };
        shape();
        osc.frequency.value = value(KNOB.FREQUENCY_HZ);
        // the ratio scales whatever is wired into the frequency too, as a detune does (kinds.ts)
        const ratioCents = () => 1200 * Math.log2(value(KNOB.RATIO));
        // an input wired into the detune decides it, the ratio still added (rest)
        let isDetuneReplaced = false;
        const detune = () => (isDetuneReplaced ? 0 : value(KNOB.DETUNE_CENTS)) + ratioCents();
        osc.detune.value = detune();
        this.sources.push({ node: osc });
        return {
          out: osc,
          // a wire into the detune (an LFO's drift, a siren's Doppler) adds to the parameter, which holds the ratio too
          params: { [KNOB.FREQUENCY_HZ]: osc.frequency, [KNOB.DETUNE_CENTS]: osc.detune },
          set: (knob, _value, at) => {
            if (knob !== KNOB.DETUNE_CENTS && knob !== KNOB.RATIO) return undefined;
            osc.detune.setTargetAtTime(detune(), at, GLIDE_S);
            return true;
          },
          rest: knob => {
            if (knob !== KNOB.DETUNE_CENTS) return undefined;
            isDetuneReplaced = true;
            return ratioCents();
          },
          // a firing pattern is played in place of the wave, so a wave chosen for it isn't heard, now or next play
          choose: () => {
            if (mod.pattern) return false;
            shape();
            return true;
          },
        };
      }
      case KIND.NOISE: {
        const source = ctx.createBufferSource();
        source.buffer = this.deps.noise.buffer(mod.colour ?? NOISE.WHITE);
        source.loop = true;
        // each play starts somewhere else in the buffer, so a sound repeated isn't the same hiss
        this.sources.push({ node: source, offsetS: this.deps.rnd() * NOISE_LENGTH_S });
        return { out: source, params: {} };
      }
      case KIND.GAIN: {
        const gain = ctx.createGain();
        gain.gain.value = value(KNOB.GAIN);
        return { in: gain, out: gain, params: { [KNOB.GAIN]: gain.gain } };
      }
      case KIND.FILTER: {
        const filter = ctx.createBiquadFilter();
        filter.type = mod.type;
        filter.frequency.value = value(KNOB.CUTOFF_HZ);
        filter.Q.value = webAudioQ(mod.type, value(KNOB.Q));
        return {
          in: filter,
          out: filter,
          params: { [KNOB.CUTOFF_HZ]: filter.frequency, [KNOB.Q]: filter.Q },
          set: (knob, q, at) => {
            if (knob !== KNOB.Q) return undefined;
            filter.Q.setTargetAtTime(webAudioQ(mod.type, q), at, GLIDE_S);
            return true;
          },
          // a band-pass reads its q as it is and the others in dB, so the q is written again in the new type's unit,
          // unless an input gives it: at once, with the type, as a glide would read the old unit's q in the new one
          // for its length (a band-pass's q of 30 is a low-pass's 30 dB peak)
          choose: at => {
            filter.type = mod.type;
            if (!this.replaced.has(`${name}.${KNOB.Q}`)) {
              filter.Q.cancelScheduledValues(at);
              filter.Q.setValueAtTime(webAudioQ(mod.type, value(KNOB.Q)), at);
            }
            return true;
          },
        };
      }
      case KIND.ENVELOPE: {
        // a shape from 0 to 1, scaled by its depth into the unit of the knob it is wired to
        const shape = ctx.createConstantSource();
        shape.offset.value = 0;
        const depth = ctx.createGain();
        depth.gain.value = value(KNOB.DEPTH);
        shape.connect(depth);
        this.sources.push({ node: shape });
        this.envelopes.push({ mod, shape: shape.offset, beginsS: 0, topS: 0 });
        return { out: depth, params: { [KNOB.DEPTH]: depth.gain } };
      }
      case KIND.LFO: {
        const osc = ctx.createOscillator();
        osc.type = mod.wave;
        osc.frequency.value = value(KNOB.RATE_HZ);
        const depth = ctx.createGain();
        depth.gain.value = value(KNOB.DEPTH);
        osc.connect(depth);
        this.sources.push({ node: osc });
        return {
          out: depth,
          params: { [KNOB.RATE_HZ]: osc.frequency, [KNOB.DEPTH]: depth.gain },
          choose: () => {
            osc.type = mod.wave;
            return true;
          },
        };
      }
      case KIND.INPUT: {
        const source = ctx.createConstantSource();
        source.offset.value = mapInput(mod, 0);
        this.sources.push({ node: source });
        this.inputs.push({ mod, value: source.offset, scheduled: source.offset.value });
        return {
          out: source,
          params: {},
          // which value from the game, or its curve: where the game's values land moves with it
          choose: () => {
            this.setInputs(this.lastShares);
            return true;
          },
        };
      }
      case KIND.DELAY: {
        // the sound itself and its echo side by side; the echo feeds back into itself through a gain, a loop Web
        // Audio allows because the delay is in it
        const input = ctx.createGain();
        const out = ctx.createGain();
        const dry = ctx.createGain();
        const wet = ctx.createGain();
        const delay = ctx.createDelay(MAX_DELAY_S);
        const feedback = ctx.createGain();
        const mix = value(KNOB.MIX);
        dry.gain.value = 1 - mix;
        wet.gain.value = mix;
        delay.delayTime.value = value(KNOB.TIME_S);
        feedback.gain.value = value(KNOB.FEEDBACK);
        // all echo has no way round the delay at all: a loop wired back through this module is then a loop through
        // a delay, which Web Audio plays. It goes by the connections, not by a gain of 0, and mutes a loop without one
        if (mix < 1) input.connect(dry).connect(out);
        input.connect(delay).connect(wet).connect(out);
        delay.connect(feedback).connect(delay);
        this.loops.push(feedback);
        return {
          in: input,
          out,
          params: { [KNOB.TIME_S]: delay.delayTime, [KNOB.FEEDBACK]: feedback.gain },
          set: (knob, to, at) => {
            if (knob !== KNOB.MIX) return undefined;
            if (mix >= 1) return false; // built with no way round the delay: a new one comes with the next play
            dry.gain.setTargetAtTime(1 - to, at, GLIDE_S);
            wet.gain.setTargetAtTime(to, at, GLIDE_S);
            return true;
          },
        };
      }
      case KIND.SHAPER: {
        const shaper = ctx.createWaveShaper();
        const drive = value(KNOB.DRIVE);
        shaper.curve = shaperCurve(drive);
        // the bend makes overtones past what the sample rate holds, which fold back as a harsh ring: oversampling keeps
        // them out. At drive 0 there is no bend, only the clip that a random gate is built on, and nothing to pay for:
        // it was a quarter of an engine's cost
        if (drive > 0) shaper.oversample = '4x';
        return {
          in: shaper,
          out: shaper,
          params: {},
          set: (knob, to) => {
            if (knob !== KNOB.DRIVE) return undefined;
            shaper.curve = shaperCurve(to);
            shaper.oversample = to > 0 ? '4x' : 'none';
            return true;
          },
        };
      }
    }
  }

  // a wire checkPatch would refuse (no such module, a knob nothing can move) is left out, so the rest still plays
  private wire(built: Map<string, Built>) {
    for (const w of this.patch.wires) {
      const from = built.get(w.from);
      if (!from) continue;
      if (w.to === OUT) {
        from.out.connect(this.output);
        continue;
      }
      const to = built.get(w.to);
      if (!to) continue;
      if (!w.knob) {
        if (to.in) from.out.connect(to.in);
        continue;
      }
      const param = to.params[w.knob];
      if (!param) continue;
      // an input replaces the knob's own value; an LFO or an envelope is added to it (kinds.ts)
      if (this.modules[w.from].kind === KIND.INPUT) {
        param.value = to.rest?.(w.knob) ?? 0;
        this.replaced.add(`${w.to}.${w.knob}`);
      }
      from.out.connect(param);
    }
  }

  /** Starts it at `at` on the audio clock. A one-shot plays its envelopes once and ends; a loop plays until `stop`. */
  start(at: number, shares: InputShares = {}) {
    this.lastShares = shares;
    for (const input of this.inputs) {
      input.scheduled = mapInput(input.mod, shares[input.mod.input] ?? 0);
      input.value.setValueAtTime(input.scheduled, at);
    }
    for (const { node, offsetS } of this.sources)
      if (offsetS === undefined) node.start(at);
      else (node as AudioBufferSourceNode).start(at, offsetS);
    for (const envelope of this.envelopes) {
      const { mod, shape } = envelope;
      const begins = at + knobValue(mod, KNOB.DELAY_S);
      const top = begins + Math.max(knobValue(mod, KNOB.ATTACK_S), MIN_ATTACK_S);
      envelope.beginsS = begins;
      envelope.topS = top;
      shape.setValueAtTime(0, begins);
      shape.linearRampToValueAtTime(1, top);
      if (this.patch.isLoop) continue; // held at the top until it is stopped
      const falls = top + knobValue(mod, KNOB.HOLD_S);
      const releaseS = knobValue(mod, KNOB.RELEASE_S);
      shape.setValueAtTime(1, falls);
      // a fall that slows as it nears 0, as a struck thing dies away, then 0 itself at the end so nothing is left
      if (releaseS > 0) shape.setTargetAtTime(0, falls, releaseS / RELEASE_CONSTANTS);
      shape.setValueAtTime(0, falls + releaseS);
    }
    if (!this.patch.isLoop) this.endAt(at + oneShotLengthS(this.modules) + TAIL_S);
  }

  /** It is on its way out or gone: stopped, cut, or played to its end. Whoever holds a loop asks, since its voice can be taken. */
  get isEnding(): boolean {
    return this.stopping || this.over;
  }

  /**
   * Lets a loop's envelopes fall, now or at `at` on the audio clock, and ends it when they have. A one-shot ends by
   * itself.
   */
  stop(at = this.ctx.currentTime) {
    if (!this.patch.isLoop || this.stopping) return;
    this.stopping = true;
    const now = Math.max(at, this.ctx.currentTime);
    let longestS = MIN_RELEASE_S;
    for (const { mod, shape, beginsS, topS } of this.envelopes) {
      const releaseS = Math.max(knobValue(mod, KNOB.RELEASE_S), MIN_RELEASE_S);
      longestS = Math.max(longestS, releaseS);
      // a loop's envelope is at the top, or still on its way there when the stop comes inside its attack
      const level = topS > beginsS ? Math.min(1, Math.max(0, (now - beginsS) / (topS - beginsS))) : 1;
      holdAt(shape, now, level);
      shape.setTargetAtTime(0, now, releaseS / RELEASE_CONSTANTS);
    }
    // what no envelope holds (a siren without one) fades with the longest release
    this.output.gain.setTargetAtTime(0, now, longestS / FADE_CONSTANTS);
    this.endAt(now + longestS + TAIL_S);
  }

  /** Silences it within a few milliseconds, a loop or a one-shot: its voice was taken, or sound was switched off. */
  cut() {
    if (this.over) return;
    this.stopping = true;
    const now = this.ctx.currentTime;
    this.output.gain.cancelScheduledValues(now);
    this.output.gain.setTargetAtTime(0, now, CUT_S);
    this.endAt(now + CUT_FADE_S);
  }

  /** Moves its inputs to the game's values now, each within about its own smoothing time. Called every frame for a loop. */
  setInputs(shares: InputShares) {
    this.lastShares = shares;
    const now = this.ctx.currentTime;
    for (const input of this.inputs) {
      const { mod, value } = input;
      input.scheduled = mapInput(mod, shares[mod.input] ?? 0);
      // written every frame: the glide the last frame asked for is dropped where the browser can, so they don't
      // pile up on the parameter. Where it can't, the new glide starts from where the old one has got to all the same
      holdAt(value, now);
      value.setTargetAtTime(
        input.scheduled,
        now,
        Math.max(knobValue(mod, KNOB.SMOOTH_S) / SMOOTH_CONSTANTS, MIN_SMOOTH_S),
      );
    }
  }

  /**
   * Sets one input ahead, at `at` on the audio clock, as the music does a note: in one step, or in a straight ramp of
   * `rampS` from the value last asked of it. Calls for one input come in the order of their times, and nothing
   * scheduled is dropped, so a voice played this way isn't also given setInputs every frame.
   */
  setInputAt(input: GameInput, share: number, at: number, rampS = 0) {
    for (const entry of this.inputs) {
      if (entry.mod.input !== input) continue;
      const to = mapInput(entry.mod, share);
      if (rampS > 0) {
        entry.value.setValueAtTime(entry.scheduled, at);
        entry.value.linearRampToValueAtTime(to, at + rampS);
      } else entry.value.setValueAtTime(to, at);
      entry.scheduled = to;
    }
  }

  /** Moves a sound that has a place to where its thing is now; one without stays the same in both ears. */
  moveTo(at: Readonly<WorldPoint>) {
    this.placement?.moveTo(at);
  }

  /**
   * Moves one knob while it plays, as `sound set` does. True when the change is heard at once; false when only the
   * next play has it (an envelope's times, a noise's place in the mix that was never built) or it has no such knob.
   */
  setKnob(name: string, knob: Knob, value: number): boolean {
    const mod = this.modules[name];
    const built = this.built.get(name);
    const spec = mod && MODULE_KINDS[mod.kind].knobs[knob];
    if (!mod || !built || !spec) return false;
    (mod as unknown as Record<string, number>)[spec.field] = value;
    const now = this.ctx.currentTime;
    if (mod.kind === KIND.INPUT) {
      this.setInputs(this.lastShares); // its mapping changed: where the game's values land moves with it
      return true;
    }
    if (this.replaced.has(`${name}.${knob}`)) return true; // the input decides it; the next play has it too
    const moved = built.set?.(knob, value, now);
    if (moved !== undefined) return moved;
    const param = built.params[knob];
    if (!param) return false;
    param.setTargetAtTime(value, now, GLIDE_S);
    return true;
  }

  /**
   * Changes one choice while it plays (`field` as the module names it: an oscillator's or an LFO's `wave`, a filter's
   * `type`, an input's `input` or `curve`). True when it is heard at once; false when only the next play has it (a
   * noise's colour, whose buffer is picked as the voice is built), when it isn't heard at all (the wave of an oscillator
   * that plays a firing pattern instead), or the module has no such choice or option.
   */
  setChoice(name: string, field: string, value: string): boolean {
    const mod = this.modules[name];
    const built = this.built.get(name);
    const spec = mod && Object.values(MODULE_KINDS[mod.kind].choices).find(c => c.field === field);
    if (!mod || !built || !spec?.options.includes(value)) return false;
    (mod as unknown as Record<string, string>)[field] = value;
    return built.choose?.(this.ctx.currentTime) ?? false;
  }

  /** Moves its loudness in the mix while it plays, in dB; false once it is on its way out, whose fade it keeps. */
  setLevel(db: number): boolean {
    if (this.isEnding) return false;
    this.output.gain.setTargetAtTime(gainOf(db), this.ctx.currentTime, GLIDE_S);
    return true;
  }

  // every source stops at `at`; a later call with an earlier time moves the stop, as Web Audio lets it
  private endAt(at: number) {
    for (const { node } of this.sources) node.stop(at);
    const first = this.sources[0]?.node;
    if (first) first.onended = this.release;
    else this.release(); // nothing in it makes a sound or a value: there is nothing to wait for
  }

  private release = () => {
    if (this.over) return;
    this.over = true;
    this.output.disconnect(); // out of the graph, so the browser can let the nodes go
    for (const loop of this.loops) loop.disconnect();
    this.placement?.release();
    this.ended?.();
  };
}

// Holds a parameter where it is at `at` and drops what was scheduled after. Firefox has no cancelAndHoldAtTime, and
// its `value` doesn't follow what was scheduled, so it can't be asked where the parameter is: the caller says, as
// `level`, when something scheduled after `at` has to go. With no level nothing is dropped there.
function holdAt(param: AudioParam, at: number, level?: number) {
  if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(at);
  else if (level !== undefined) {
    param.cancelScheduledValues(at);
    param.setValueAtTime(level, at);
  }
}

// a pattern's wave, made once a context: an engine's voice is made each time you get in, and its pattern never changes
const patternWaves = new WeakMap<BaseAudioContext, Map<string, PeriodicWave>>();
function patternWave(ctx: BaseAudioContext, levels: readonly number[]): PeriodicWave {
  let made = patternWaves.get(ctx);
  if (!made) {
    made = new Map();
    patternWaves.set(ctx, made);
  }
  const key = levels.join(',');
  let wave = made.get(key);
  if (!wave) {
    const { real, imag } = patternHarmonics(levels);
    // not normalised: patternHarmonics already swings it −1 to 1 as a sawtooth does, and Web Audio's normalising would
    // rescale it by the wave's peak, which differs from shape to shape
    wave = ctx.createPeriodicWave(real, imag, { disableNormalization: true });
    made.set(key, wave);
  }
  return wave;
}
