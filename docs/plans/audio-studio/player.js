// The prototype's player: turns a patch (#1092's format) into Web Audio nodes and plays it. A sketch of the player
// #580 builds in the game, written to hear the boards now; the game's own is TypeScript, with voices, buses and
// priorities, and this one is thrown away with the prototype.
import { FILTER, KIND, KNOB, knobValue, MODULE_KINDS, OUT } from './kinds.js';
import { falloffGain } from './logic.js';

/** a knob moved while a sound plays glides this fast (s, a time constant), so a slider drag doesn't click */
const GLIDE_S = 0.015;
/** a one-shot with no envelope has no end of its own: it plays this long */
const NO_ENVELOPE_S = 1;
/** a loop stopped with no envelope fades out this fast */
const MIN_RELEASE_S = 0.03;
/** long enough that a slow random gate (birdsong, lapping water) doesn't audibly repeat as the buffer loops */
const NOISE_SECONDS = 10;

const dB = db => 10 ** (db / 20);

/** Web Audio reads a low- or high-pass's Q in dB; the format keeps one linear Q (kinds.ts) */
const qFor = (type, q) => (type === FILTER.BANDPASS ? q : 20 * Math.log10(q));

/** the length of a one-shot: its longest envelope, start to end */
export function patchLength(patch) {
  let longest = 0;
  for (const m of Object.values(patch.modules))
    if (m.kind === KIND.ENVELOPE)
      longest = Math.max(
        longest,
        knobValue(m, KNOB.DELAY_S) +
          knobValue(m, KNOB.ATTACK_S) +
          knobValue(m, KNOB.HOLD_S) +
          knobValue(m, KNOB.RELEASE_S),
      );
  return longest || NO_ENVELOPE_S;
}

/** what a game input's share (0 to 1) becomes in the knob it drives */
function mapInput(m, share) {
  const lo = knobValue(m, KNOB.TO_MIN);
  const hi = knobValue(m, KNOB.TO_MAX);
  if (m.curve === 'exponential' && lo > 0 && hi > 0) return lo * (hi / lo) ** share;
  return lo + (hi - lo) * share;
}

/**
 * the shaper's curve: tanh(k·x) scaled back to ±1, so pushing harder rounds the loud parts off without getting louder.
 * Drive 0 is a straight line (clean), 1 is k = 50, a fuzz.
 */
function driveCurve(drive) {
  const curve = new Float32Array(1025);
  const k = 1 + drive * 49;
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    curve[i] = drive <= 0 ? x : Math.tanh(k * x) / Math.tanh(k);
  }
  return curve;
}

const noiseBuffers = new WeakMap();
function noiseBuffer(ctx, colour) {
  let byColour = noiseBuffers.get(ctx);
  if (!byColour) {
    byColour = {};
    noiseBuffers.set(ctx, byColour);
  }
  if (byColour[colour]) return byColour[colour];
  const buffer = ctx.createBuffer(1, NOISE_SECONDS * ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // seeded, so a crash sounds the same in every browser that opens the page
  let seed = 0x9e3779b9;
  const white = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
  };
  let b0 = 0,
    b1 = 0,
    b2 = 0,
    brown = 0;
  for (let i = 0; i < data.length; i++) {
    const w = white();
    if (colour === 'pink') {
      // Paul Kellet's economy pink filter
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.963 * b1 + w * 0.2965164;
      b2 = 0.57 * b2 + w * 1.0526913;
      data[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2;
    } else if (colour === 'brown') {
      brown = (brown + 0.02 * w) / 1.02;
      data[i] = brown * 3.5;
    } else data[i] = w;
  }
  byColour[colour] = buffer;
  return buffer;
}

/**
 * rolls each variation once per play, kept inside the knob's range. Entries with the same `group` share one roll, so
 * two tones that vary in pitch move together instead of drifting apart. Gives the modules as played, and each
 * entry's factor (1 is the knob as set), so a take can be kept.
 */
export function rollTake(patch, roll = Math.random) {
  const modules = structuredClone(patch.modules);
  const byGroup = {};
  const factors = [];
  for (const v of patch.variation ?? []) {
    const m = modules[v.module];
    const spec = m && MODULE_KINDS[m.kind].knobs[v.knob];
    if (v.group && !(v.group in byGroup)) byGroup[v.group] = roll();
    const r = v.group ? byGroup[v.group] : roll();
    const factor = 1 + v.share * (r * 2 - 1);
    factors.push(factor);
    if (!spec) continue;
    m[spec.field] = Math.min(spec.max, Math.max(spec.min, knobValue(m, v.knob) * factor));
  }
  return { modules, factors };
}

/** One playing sound: its nodes, built from the patch when it starts. */
class Voice {
  constructor(ctx, patch, destination, inputs, roll) {
    this.ctx = ctx;
    this.patch = patch;
    this.isLoop = patch.isLoop;
    this.modules = rollTake(patch, roll).modules;
    this.nodes = {};
    this.sources = [];
    this.envelopes = [];
    this.inputs = [];
    /** `module.knob` of each knob a game input drives: its own value is replaced, so a slider doesn't move it */
    this.replaced = new Set();
    this.output = new GainNode(ctx, { gain: dB(patch.mix.gainDb) });
    this.output.connect(destination);
    for (const [name, m] of Object.entries(this.modules)) this.nodes[name] = this.build(m);
    this.wire(inputs);
  }

  build(m) {
    const ctx = this.ctx;
    const val = knob => knobValue(m, knob);
    switch (m.kind) {
      case KIND.OSCILLATOR: {
        const osc = new OscillatorNode(ctx, {
          type: m.wave,
          frequency: val(KNOB.FREQUENCY_HZ),
          detune: val(KNOB.DETUNE_CENTS) + 1200 * Math.log2(val(KNOB.RATIO)),
        });
        this.sources.push(osc);
        return { out: osc, params: { [KNOB.FREQUENCY_HZ]: osc.frequency, [KNOB.DETUNE_CENTS]: osc.detune }, osc };
      }
      case KIND.NOISE: {
        const src = new AudioBufferSourceNode(ctx, { buffer: noiseBuffer(ctx, m.colour ?? 'white'), loop: true });
        // start each play somewhere else in the buffer, so a repeated crash isn't the same hiss
        src.offsetS = Math.random() * NOISE_SECONDS;
        this.sources.push(src);
        return { out: src, params: {} };
      }
      case KIND.GAIN: {
        const g = new GainNode(ctx, { gain: val(KNOB.GAIN) });
        return { in: g, out: g, params: { [KNOB.GAIN]: g.gain } };
      }
      case KIND.FILTER: {
        const f = new BiquadFilterNode(ctx, {
          type: m.type,
          frequency: val(KNOB.CUTOFF_HZ),
          Q: qFor(m.type, val(KNOB.Q)),
        });
        return { in: f, out: f, params: { [KNOB.CUTOFF_HZ]: f.frequency, [KNOB.Q]: f.Q }, filter: f };
      }
      case KIND.ENVELOPE: {
        // a 0..1 shape, scaled by its depth in the unit of the knob it is wired to
        const shape = new ConstantSourceNode(ctx, { offset: 0 });
        const depth = new GainNode(ctx, { gain: val(KNOB.DEPTH) });
        shape.connect(depth);
        this.sources.push(shape);
        this.envelopes.push({ m, shape });
        return { out: depth, params: { [KNOB.DEPTH]: depth.gain } };
      }
      case KIND.LFO: {
        const osc = new OscillatorNode(ctx, { type: m.wave, frequency: val(KNOB.RATE_HZ) });
        const depth = new GainNode(ctx, { gain: val(KNOB.DEPTH) });
        osc.connect(depth);
        this.sources.push(osc);
        return { out: depth, params: { [KNOB.RATE_HZ]: osc.frequency, [KNOB.DEPTH]: depth.gain }, osc };
      }
      case KIND.INPUT: {
        const value = new ConstantSourceNode(ctx, { offset: 0 });
        this.sources.push(value);
        this.inputs.push({ m, value });
        return { out: value, params: {} };
      }
      case KIND.DELAY: {
        // dry and wet side by side; the echo feeds back into itself through a gain, which Web Audio allows only
        // with a delay in the loop, as here
        const input = new GainNode(ctx);
        const out = new GainNode(ctx);
        const mix = val(KNOB.MIX);
        const dry = new GainNode(ctx, { gain: 1 - mix });
        const wet = new GainNode(ctx, { gain: mix });
        const delay = new DelayNode(ctx, { maxDelayTime: 2, delayTime: val(KNOB.TIME_S) });
        const feedback = new GainNode(ctx, { gain: val(KNOB.FEEDBACK) });
        input.connect(dry).connect(out);
        input.connect(delay).connect(wet).connect(out);
        delay.connect(feedback).connect(delay);
        return {
          in: input,
          out,
          params: { [KNOB.TIME_S]: delay.delayTime, [KNOB.FEEDBACK]: feedback.gain },
          dry,
          wet,
        };
      }
      case KIND.SHAPER: {
        const input = new GainNode(ctx);
        const shaper = new WaveShaperNode(ctx, { curve: driveCurve(val(KNOB.DRIVE)), oversample: '4x' });
        input.connect(shaper);
        return { in: input, out: shaper, params: {}, shaper };
      }
    }
    throw new Error(`no builder for the kind ${m.kind}`);
  }

  wire(inputs) {
    for (const w of this.patch.wires) {
      const from = this.nodes[w.from];
      if (!from) continue;
      if (w.to === OUT) {
        from.out.connect(this.output);
        continue;
      }
      const to = this.nodes[w.to];
      if (!to) continue;
      if (!w.knob) {
        if (to.in) from.out.connect(to.in);
        continue;
      }
      const param = to.params[w.knob];
      if (!param) continue; // a knob read only when the sound starts: nothing can move it
      if (this.modules[w.from].kind === KIND.INPUT) {
        param.value = 0; // an input replaces the knob's own value (kinds.ts)
        this.replaced.add(`${w.to}.${w.knob}`);
      }
      from.out.connect(param);
    }
    for (const input of this.inputs) input.value.offset.value = mapInput(input.m, inputs[input.m.input] ?? 0);
  }

  start(at) {
    for (const s of this.sources) s.start(at, s.offsetS);
    for (const { m, shape } of this.envelopes) {
      const o = shape.offset;
      const t1 = at + knobValue(m, KNOB.DELAY_S);
      const top = t1 + Math.max(knobValue(m, KNOB.ATTACK_S), 0.0005);
      o.setValueAtTime(0, t1);
      o.linearRampToValueAtTime(1, top);
      if (this.isLoop) continue; // a loop stays at the top until it is stopped
      const fall = top + knobValue(m, KNOB.HOLD_S);
      const release = knobValue(m, KNOB.RELEASE_S);
      o.setValueAtTime(1, fall);
      // a curve that sounds natural, then a hard 0 at the end so nothing is left over
      if (release > 0) o.setTargetAtTime(0, fall, release / 5);
      o.setValueAtTime(0, fall + release);
    }
    if (!this.isLoop) this.end(at + patchLength({ modules: this.modules }) + 0.05);
  }

  /** a loop lets its envelopes fall, then ends; a one-shot already knows its end */
  /** lets a loop's envelopes fall, now or at `at` (the sequencer stops a loop at the end of its step) */
  stop(at = this.ctx.currentTime) {
    if (!this.isLoop || this.stopping) return;
    this.stopping = true;
    const now = Math.max(at, this.ctx.currentTime);
    const later = now > this.ctx.currentTime + 0.001;
    let longest = MIN_RELEASE_S;
    for (const { m, shape } of this.envelopes) {
      const release = knobValue(m, KNOB.RELEASE_S);
      longest = Math.max(longest, release);
      // hold the envelope where it is at the stop, its attack kept when the stop is booked before the attack ends;
      // a browser without cancelAndHoldAtTime finds a later stop at the top, where a loop holds it
      if (shape.offset.cancelAndHoldAtTime) shape.offset.cancelAndHoldAtTime(now);
      else {
        shape.offset.cancelScheduledValues(now);
        shape.offset.setValueAtTime(later ? 1 : shape.offset.value, now);
      }
      shape.offset.setTargetAtTime(0, now, Math.max(release, MIN_RELEASE_S) / 5);
    }
    // what no envelope holds (a siren without one) fades with the longest release
    this.output.gain.setTargetAtTime(0, now, longest / 4);
    this.end(now + longest + 0.05);
  }

  /** silences it at once, a loop or a one-shot, even one booked to start later (Stop during Play ×5) */
  cancel() {
    const now = this.ctx.currentTime;
    this.stopping = true;
    this.output.gain.cancelScheduledValues(now);
    this.output.gain.setTargetAtTime(0, now, 0.01);
    this.end(now + 0.06);
  }

  end(at) {
    for (const s of this.sources) s.stop(at);
    this.sources[0]?.addEventListener('ended', () => this.output.disconnect());
    if (!this.sources.length) this.output.disconnect();
  }

  /** moves a knob while it plays; false when it can only change on the next play */
  setKnob(name, knob, value) {
    const node = this.nodes[name];
    const m = this.modules[name];
    if (!node || !m) return false;
    m[MODULE_KINDS[m.kind].knobs[knob].field] = value;
    const now = this.ctx.currentTime;
    if (m.kind === KIND.INPUT) {
      // its mapping: the next read of the game value uses it
      for (const input of this.inputs)
        if (input.m === m)
          input.value.offset.setTargetAtTime(mapInput(m, this.lastShare?.[m.input] ?? 0), now, GLIDE_S);
      return true; // smoothing is read at each move of the game value, so it applies live too
    }
    if (this.replaced.has(`${name}.${knob}`)) return true; // the input decides it, not the slider
    if (m.kind === KIND.OSCILLATOR && (knob === KNOB.DETUNE_CENTS || knob === KNOB.RATIO)) {
      const cents = knobValue(m, KNOB.DETUNE_CENTS) + 1200 * Math.log2(knobValue(m, KNOB.RATIO));
      node.osc.detune.setTargetAtTime(cents, now, GLIDE_S);
      return true;
    }
    if (knob === KNOB.MIX && node.wet) {
      node.dry.gain.setTargetAtTime(1 - value, now, GLIDE_S);
      node.wet.gain.setTargetAtTime(value, now, GLIDE_S);
      return true;
    }
    if (knob === KNOB.DRIVE && node.shaper) {
      node.shaper.curve = driveCurve(value);
      return true;
    }
    const param = node.params[knob];
    if (!param) return false;
    param.setTargetAtTime(knob === KNOB.Q ? qFor(m.type, value) : value, now, GLIDE_S);
    return true;
  }

  /** a wave or a filter type, while it plays; a noise's colour changes on the next play */
  setChoice(name, field, value) {
    const node = this.nodes[name];
    const m = this.modules[name];
    if (!node || !m) return false;
    m[field] = value;
    if (node.osc && field === 'wave') node.osc.type = value;
    else if (node.filter && field === 'type') {
      node.filter.type = value;
      node.filter.Q.value = qFor(value, knobValue(m, KNOB.Q));
    } else return false;
    return true;
  }

  setInputs(shares) {
    this.lastShare = shares;
    const now = this.ctx.currentTime;
    for (const { m, value } of this.inputs) {
      const tau = Math.max(knobValue(m, KNOB.SMOOTH_S) / 3, 0.005); // within about its smoothing time
      // Drive writes every frame: drop the glide still pending so events don't pile up (Firefox lacks cancelAndHold)
      value.offset.cancelAndHoldAtTime?.(now);
      value.offset.setTargetAtTime(mapInput(m, shares[m.input] ?? 0), now, tau);
    }
  }

  setLevel(db) {
    this.output.gain.setTargetAtTime(dB(db), this.ctx.currentTime, GLIDE_S);
  }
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

  /** starts a patch now (or at `at`); the game inputs are shares from 0 to 1 */
  play(patch, inputs = {}, at = this.ctx.currentTime + 0.01) {
    const place = patch.mix?.positional ? this.#place(patch.mix) : null;
    const voice = new Voice(this.ctx, patch, place?.input ?? this.bus, inputs, Math.random);
    voice.lastShare = inputs;
    voice.start(at);
    // its way out is let go once the voice has ended (a voice with no sources plays nothing, so it goes at once)
    if (place) {
      if (voice.sources.length) voice.sources[0].addEventListener('ended', () => this.#forget(place));
      else this.#forget(place);
    }
    return voice;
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
    const voice = new Voice(this.ctx, patch, this.beds, inputs, Math.random);
    voice.lastShare = inputs;
    voice.start(this.ctx.currentTime + 0.01);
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
