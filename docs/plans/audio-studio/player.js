// The studio's player: the game's own voices (src/game/audio/voice.ts), so a sound is heard here as the game plays it,
// in a shell of the studio's own: a meter, a background bed, a stand-in for distance, a listening volume and a soft
// clip, none of which the game has in this form.
import { NoiseBank } from '#game/audio/noise';
import { Voice } from '#game/audio/voice';
import { knobValue, oneShotLengthS, rollTake as rollGameTake } from '#game/sim/sounds/play';
import { MODULE_KINDS } from './kinds.js';
import { falloffGain } from './logic.js';

/** a knob moved while a sound plays glides this fast (s, a time constant), so a slider drag doesn't click */
const GLIDE_S = 0.015;
/** a one-shot with no envelope has no end of its own: the studio waits this long before playing it again */
const NO_ENVELOPE_S = 1;

const dB = db => 10 ** (db / 20);

/** the length of a one-shot: its longest envelope, start to end */
export function patchLength(patch) {
  return oneShotLengthS(patch.modules) || NO_ENVELOPE_S;
}

/**
 * One play's roll of the variation, as the game rolls it, and each entry's factor (1 is the knob as set), read from
 * the knob as rolled against the knob as set, so a take can be kept.
 */
export function rollTakeWithFactors(patch, rnd = Math.random) {
  const modules = rollGameTake(patch, rnd);
  const factors = (patch.variation ?? []).map(v => {
    const was = patch.modules[v.module];
    if (!was || !MODULE_KINDS[was.kind].knobs[v.knob]) return 1;
    const set = knobValue(was, v.knob);
    return set === 0 ? 1 : knobValue(modules[v.module], v.knob) / set;
  });
  return { modules, factors };
}

/** the mix as a voice reads it once, as it starts: everything but its level, which a playing voice follows */
const mixAtStart = ({ gainDb: _gainDb, ...rest } = {}) => JSON.stringify(rest);

/**
 * Moves what plays `played` to sound as `patch`, knob by knob and choice by choice, then its level. `to` is a voice, or
 * the game's player for every playing voice of one sound. False when it has to start again instead: the wires, the
 * modules or the mix (its bus, its distances, its priority) differ, or a change is only read as a sound starts.
 */
export function followPatch(to, played, patch) {
  if (played.isLoop !== patch.isLoop || JSON.stringify(played.wires) !== JSON.stringify(patch.wires)) return false;
  if (mixAtStart(played.mix) !== mixAtStart(patch.mix)) return false;
  if (Object.keys(played.modules).length !== Object.keys(patch.modules).length) return false;
  for (const [name, m] of Object.entries(patch.modules)) {
    const was = played.modules[name];
    if (!was || was.kind !== m.kind) return false;
    const kind = MODULE_KINDS[m.kind];
    // knobs first: a filter's new type then writes its new q in the new type's unit, at once
    for (const knob of Object.keys(kind.knobs)) {
      const value = knobValue(m, knob);
      if (value !== knobValue(was, knob) && !to.setKnob(name, knob, value)) return false;
    }
    for (const { field } of Object.values(kind.choices))
      if (m[field] !== was[field] && !to.setChoice(name, field, m[field])) return false;
  }
  if (played.mix.gainDb !== patch.mix.gainDb) to.setLevel(patch.mix.gainDb);
  return true;
}

/**
 * a soft clip: straight up to this level, then rounded off so nothing passes 1. Not Web Audio's compressor, which in
 * Chrome cut a 50 ms click to a third even below its threshold: here a short sound plays as loud as it is.
 */
const CLIP_KNEE = 0.7;
function clipCurve() {
  const curve = new Float32Array(2049);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    const a = Math.abs(x);
    const y = a <= CLIP_KNEE ? a : CLIP_KNEE + (1 - CLIP_KNEE) * Math.tanh((a - CLIP_KNEE) / (1 - CLIP_KNEE));
    curve[i] = Math.sign(x) * y;
  }
  return curve;
}

/** how far the air dulls a sound: its highs halve in frequency every this many metres (the studio's stand-in) */
const AIR_HALF_M = 60;
const AIR_TOP_HZ = 20000;
/** the context's background plays this far under the sound (dB), as a bed heard beneath it, not over it */
const BED_DB = -10;

/**
 * The master. A flat sound goes into one bus; a positional one through the distance (quieter, and duller in the air)
 * when the context puts it away from you. Both are metered before that: the meter is the sound's own level. The
 * context's background has a bus of its own, unmetered. Then a volume and a soft clip, so a patch that runs away
 * can't hurt anyone's ears.
 */
export class Player {
  constructor(ctx = new AudioContext()) {
    this.ctx = ctx;
    this.noise = new NoiseBank(ctx);
    this.bus = new GainNode(ctx, { gain: 1 });
    this.volume = new GainNode(ctx, { gain: 0.5 });
    this.bus.connect(this.volume);
    /** how far away the context puts positional sounds (m); each one fades by its own distances */
    this.distanceM = 0;
    this.#placed = new Set();
    this.beds = new GainNode(ctx, { gain: dB(BED_DB) });
    this.beds.connect(this.volume);
    this.meter = 'createAnalyser' in ctx ? new AnalyserNode(ctx, { fftSize: 2048 }) : null;
    if (this.meter) this.bus.connect(this.meter);
    this.#meterData = new Float32Array(this.meter?.fftSize ?? 0);
    this.#outData = new Float32Array(1024);
    // a WaveShaper clips what reaches ±1 at its input, so the curve spans ±1 and the volume keeps a patch inside it
    this.limiter = new WaveShaperNode(ctx, { curve: clipCurve(), oversample: '2x' });
    this.analyser = 'createAnalyser' in ctx ? new AnalyserNode(ctx, { fftSize: 1024 }) : null;
    this.volume.connect(this.limiter);
    this.limiter.connect(ctx.destination);
    if (this.analyser) this.limiter.connect(this.analyser);
  }

  /**
   * starts a patch now (or at `at`), its variation rolled for this play; the game inputs are shares from 0 to 1. Gives
   * the game's voice
   */
  play(patch, inputs = {}, at = this.ctx.currentTime + 0.01) {
    const place = patch.mix?.positional ? this.#place(patch.mix) : null;
    const voice = this.#voice(patch, place?.input ?? this.bus);
    // its way out is let go once the voice has ended
    if (place) voice.ended = () => this.#forget(place);
    voice.start(at, inputs);
    return voice;
  }

  #voice(patch, destination) {
    return new Voice(patch, rollGameTake(patch, Math.random), destination, {
      ctx: this.ctx,
      noise: this.noise,
      rnd: Math.random,
    });
  }

  #placed;
  /**
   * a positional sound's own way out: metered as it is, then quieter by its own distances and duller, as through air,
   * at the context's distance. Each sound has its own, so a crash heard to 400 m and a pop silent past 60 m each fade
   * as they should in one sequence
   */
  #place(mix) {
    const input = new GainNode(this.ctx, { gain: 1 });
    // Q in dB for a low-pass: -3 dB is a plain, flat roll-off with no bump at the cutoff
    const place = {
      input,
      gain: new GainNode(this.ctx, { gain: 1 }),
      air: new BiquadFilterNode(this.ctx, { type: 'lowpass', frequency: AIR_TOP_HZ, Q: -3 }),
      referenceM: mix.referenceM ?? 1,
      maxM: mix.maxM ?? Number.POSITIVE_INFINITY,
    };
    input.connect(place.gain).connect(place.air).connect(this.volume);
    if (this.meter) input.connect(this.meter);
    this.#setPlace(place, 0);
    this.#placed.add(place);
    return place;
  }
  #forget(place) {
    this.#placed.delete(place);
    place.input.disconnect();
    place.air.disconnect();
  }
  #setPlace(place, glideS) {
    const now = this.ctx.currentTime;
    const gain = falloffGain(this.distanceM, place.referenceM, place.maxM);
    const hz = AIR_TOP_HZ * 0.5 ** (this.distanceM / AIR_HALF_M);
    if (glideS) {
      place.gain.gain.setTargetAtTime(gain, now, glideS);
      place.air.frequency.setTargetAtTime(hz, now, glideS);
    } else {
      place.gain.gain.value = gain;
      place.air.frequency.value = hz;
    }
  }

  #meterData;
  #outData;
  /**
   * the level now: the sound's peak and RMS (0 to 1, before the listening volume), and whether the master's soft clip
   * is bending the wave at the speakers
   */
  // fallow-ignore-next-line unused-class-member -- ui/Scope.svelte calls it, and Fallow can't follow into .svelte files
  levels() {
    if (!this.meter) return { peak: 0, rms: 0, clipping: false };
    this.meter.getFloatTimeDomainData(this.#meterData);
    let peak = 0;
    let sum = 0;
    for (const v of this.#meterData) {
      const a = Math.abs(v);
      if (a > peak) peak = a;
      sum += v * v;
    }
    let clipping = false;
    if (this.analyser) {
      this.analyser.getFloatTimeDomainData(this.#outData);
      for (const v of this.#outData) if (Math.abs(v) > CLIP_KNEE) clipping = true;
    }
    return { peak, rms: Math.sqrt(sum / this.#meterData.length), clipping };
  }

  /** a loop under everything, as the context's background: its own bus, under the sound and left out of the meter */
  playBed(patch, inputs = {}) {
    const voice = this.#voice(patch, this.beds);
    voice.start(this.ctx.currentTime + 0.01, inputs);
    return voice;
  }

  /** puts positional sounds `distanceM` away, the playing ones too: each quieter by its own distances, and duller */
  setDistance(distanceM) {
    this.distanceM = distanceM;
    for (const place of this.#placed) this.#setPlace(place, GLIDE_S);
  }

  setVolume(share) {
    this.volume.gain.setTargetAtTime(share, this.ctx.currentTime, GLIDE_S);
  }
}
