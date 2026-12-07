// The engine family (docs/plans/audio.md, "Sound families" and "How the engine would work"): one recipe, tuned in the
// sound studio's prototype, and the few things one car's engine differs from another's in. Plain data.
import { CURVE, FILTER, GAME_INPUT, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, OUT } from './patch';

/** What tells one car's engine from another's: the rest of the sound is the same for all of them. */
export interface EngineVoice {
  /** the firing rate at idle (Hz): low is a big, slow engine */
  idleHz: number;
  /** the firing rate flat out (Hz): an EPA-traktor's tops out near 90, a Volvo's near 200 */
  topHz: number;
  /** how unevenly it runs before any damage, 0 to 0.45: a tractor lopes, a police car doesn't */
  roughness: number;
  /** how far the throttle opens the sound (Hz): the top of its brightness */
  brightHz: number;
  /** how loud the exhaust's low boom is, 0 to 2: the growl. 1.4 when left out */
  boom?: number;
  /** how unlike each other the cylinders fire, 0 to 0.3: the pistons at work. 0.12 when left out */
  pistons?: number;
}

// A four-stroke four-cylinder fires twice a revolution, so its firing frequency is rpm / 30: 800 to 6000 rpm is 27 to
// 200 Hz. The tone sits on that and its harmonics, phase-locked as cylinders are (no detuned beating); pink noise
// chopped at the firing rate is the combustion; two fixed exhaust resonances let the harmonics sweep through them as
// the revs climb; a slow uneven pulse at half the firing rate is the lope, and damage deepens it into a misfire.
// No two firings are alike: slow noise nudges the pitch by about half a hertz (2 % at idle, next to nothing flat out,
// as a real engine settles at high revs) and the loudness by a few percent, and faster noise varies each chuff. A short
// delay feeding back on itself is the exhaust pipe's ring, a comb that gives the tone its car; grit comes in with the
// throttle, for the bite under load. Lifting off at high revs crackles: noise let through in short random bursts,
// about ten a second, by the eighth power of a low rumble (only its rare peaks stand above nothing), only while the
// throttle is closed and the revs high, and played down the pipe.
// The pistons are heard because no two cylinders fire alike: a ramp a quarter as fast as the firing gives each of
// the four its own loudness, the same four again every two turns of the crank, which is the half-order rumble of a
// real engine. A copy of the tone a little sharp, beating against it, did that job at first and sounded big, but as
// a chorus does, in the head and not in a car; a trace of it is left as the size. The chest lifts a broad band around 190 Hz (about 100 to 350) with the throttle: the lowest
// band a phone speaker still plays, above the sub, which a phone can't.
export const engine = ({ idleHz, topHz, roughness, brightHz, boom = 1.4, pistons = 0.12 }: EngineVoice) =>
  definePatch({
    modules: {
      revs: {
        kind: KIND.INPUT,
        input: GAME_INPUT.REVS,
        toMin: idleHz,
        toMax: topHz,
        curve: CURVE.EXPONENTIAL,
        smoothS: 0.08,
      },
      // the lope beats at half the firing rate
      'lope-rate': {
        kind: KIND.INPUT,
        input: GAME_INPUT.REVS,
        toMin: idleHz / 2,
        toMax: topHz / 2,
        curve: CURVE.EXPONENTIAL,
        smoothS: 0.08,
      },
      throttle: {
        kind: KIND.INPUT,
        input: GAME_INPUT.THROTTLE,
        toMin: 330,
        toMax: brightHz,
        curve: CURVE.LINEAR,
        smoothS: 0.05,
      },
      'throttle-pull': {
        kind: KIND.INPUT,
        input: GAME_INPUT.THROTTLE,
        toMin: 0.6,
        toMax: 1,
        curve: CURVE.LINEAR,
        smoothS: 0.08,
      },
      'throttle-noise': {
        kind: KIND.INPUT,
        input: GAME_INPUT.THROTTLE,
        toMin: 0.05,
        toMax: 0.35,
        curve: CURVE.LINEAR,
        smoothS: 0.05,
      },
      speed: { kind: KIND.INPUT, input: GAME_INPUT.SPEED, toMin: 0, toMax: 0.35, curve: CURVE.LINEAR, smoothS: 0.2 },
      damage: {
        kind: KIND.INPUT,
        input: GAME_INPUT.DAMAGE,
        toMin: roughness,
        toMax: 0.6,
        curve: CURVE.LINEAR,
        smoothS: 0.3,
      },
      'throttle-chest': {
        kind: KIND.INPUT,
        input: GAME_INPUT.THROTTLE,
        toMin: 0.25,
        toMax: 0.65,
        curve: CURVE.LINEAR,
        smoothS: 0.08,
      },
      // a little only: more of it is a guitar pedal, not an engine
      'throttle-grit': {
        kind: KIND.INPUT,
        input: GAME_INPUT.THROTTLE,
        toMin: 0,
        toMax: 0.15,
        curve: CURVE.LINEAR,
        smoothS: 0.08,
      },
      // the crackle's two gates: open with the throttle shut, and with the revs up
      lift: {
        kind: KIND.INPUT,
        input: GAME_INPUT.THROTTLE,
        toMin: 1,
        toMax: 0.01,
        curve: CURVE.EXPONENTIAL,
        smoothS: 0.15,
      },
      'overrun-revs': {
        kind: KIND.INPUT,
        input: GAME_INPUT.REVS,
        toMin: 0.02,
        toMax: 1,
        curve: CURVE.EXPONENTIAL,
        smoothS: 0.1,
      },
      jitter: { kind: KIND.NOISE, colour: NOISE.PINK },
      'jitter-slow': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 10, q: 0.71 },
      'jitter-hz': { kind: KIND.GAIN, gain: 2.5 },
      'jitter-swell': { kind: KIND.GAIN, gain: 0.375 },
      'jitter-fast': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 80, q: 0.71 },
      'fire-jitter': { kind: KIND.GAIN, gain: 1 },
      'saw-a': { kind: KIND.OSCILLATOR, wave: WAVE.SAW },
      'fire-level': { kind: KIND.GAIN, gain: 0.3 },
      'saw-b': { kind: KIND.OSCILLATOR, wave: WAVE.SAW, ratio: 2 },
      h2: { kind: KIND.GAIN, gain: 0.22 },
      // size: a copy of the firing and octave tones 14 cents sharp, beating slowly against them as two engines would
      'unison-a': { kind: KIND.OSCILLATOR, wave: WAVE.SAW, detuneCents: 14 },
      'unison-a-level': { kind: KIND.GAIN, gain: 0.05 },
      'unison-b': { kind: KIND.OSCILLATOR, wave: WAVE.SAW, ratio: 2, detuneCents: 14 },
      'unison-b-level': { kind: KIND.GAIN, gain: 0.05 },
      // one ramp over four firings: each cylinder's own loudness
      cylinders: { kind: KIND.OSCILLATOR, wave: WAVE.SAW, ratio: 0.25 },
      'cylinders-depth': { kind: KIND.GAIN, gain: pistons },
      // a triangle: a square's hard edges under the tone were the most synthesizer-like thing in it
      sub: { kind: KIND.OSCILLATOR, wave: WAVE.TRIANGLE, ratio: 0.5 },
      'sub-level': { kind: KIND.GAIN, gain: 0.55 },
      body: { kind: KIND.GAIN, gain: 1 },
      // an oscillator, not an LFO, as the firing chop below is: flat out it passes an LFO's 100 Hz. Its depth is the
      // damage, which is at least the engine's own roughness
      lope: { kind: KIND.OSCILLATOR, wave: WAVE.SQUARE },
      'lope-depth': { kind: KIND.GAIN, gain: 0 },
      load: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 400, q: 1.5 },
      pull: { kind: KIND.GAIN, gain: 0.6 },
      // the chest: the lowest band a phone speaker still plays, above the sub, louder as the throttle opens
      chest: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 190, q: 0.8 },
      'chest-level': { kind: KIND.GAIN, gain: 0 },
      pipe: { kind: KIND.DELAY, timeS: 0.006, feedback: 0.45, mix: 0.4 },
      grit: { kind: KIND.SHAPER, drive: 0.3 },
      'grit-level': { kind: KIND.GAIN, gain: 0 },
      boom: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 160, q: 2.5 },
      'boom-level': { kind: KIND.GAIN, gain: boom },
      rasp: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 750, q: 3 },
      'rasp-level': { kind: KIND.GAIN, gain: 0.25 },
      crank: { kind: KIND.NOISE, colour: NOISE.PINK },
      'crank-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 450, q: 1.5 },
      chop: { kind: KIND.GAIN, gain: 0.5 },
      // chops the combustion at the firing rate. An oscillator, not an LFO: it runs to 200 Hz and more, past an LFO's 100
      fire: { kind: KIND.OSCILLATOR, wave: WAVE.SQUARE },
      'fire-depth': { kind: KIND.GAIN, gain: 0.5 },
      'crank-level': { kind: KIND.GAIN, gain: 0 },
      air: { kind: KIND.NOISE, colour: NOISE.PINK },
      'air-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 900, q: 0.8 },
      'air-level': { kind: KIND.GAIN, gain: 0 },
      pops: { kind: KIND.NOISE, colour: NOISE.WHITE },
      'pop-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1800, q: 0.9 },
      'pop-clock': { kind: KIND.NOISE, colour: NOISE.PINK },
      'pop-clock-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 60, q: 0.7 },
      'pop-drive': { kind: KIND.GAIN, gain: 3 },
      // a shaper at drive 0 is a hard clip at ±1: it caps the powers below at 1, so a rare loud peak can't open the gate
      // to hundreds of times
      'pop-clip': { kind: KIND.SHAPER, drive: 0 },
      // a gain fed its own signal into its gain squares it; three times is the eighth power
      'pop-sq': { kind: KIND.GAIN, gain: 0 },
      'pop-fourth': { kind: KIND.GAIN, gain: 0 },
      'pop-peaks': { kind: KIND.GAIN, gain: 0 },
      'pop-gate': { kind: KIND.GAIN, gain: 0 },
      overrun: { kind: KIND.GAIN, gain: 0 },
      'overrun-high': { kind: KIND.GAIN, gain: 0 },
      'crackle-level': { kind: KIND.GAIN, gain: 2 },
      hold: { kind: KIND.ENVELOPE, attackS: 0.15, releaseS: 0.3, depth: 1 },
      master: { kind: KIND.GAIN, gain: 0 },
    },
    wires: [
      { from: 'revs', to: 'saw-a', knob: KNOB.FREQUENCY_HZ },
      { from: 'revs', to: 'saw-b', knob: KNOB.FREQUENCY_HZ },
      { from: 'revs', to: 'sub', knob: KNOB.FREQUENCY_HZ },
      { from: 'revs', to: 'fire', knob: KNOB.FREQUENCY_HZ },
      { from: 'fire', to: 'fire-depth' },
      { from: 'saw-a', to: 'fire-level' },
      { from: 'saw-b', to: 'h2' },
      { from: 'sub', to: 'sub-level' },
      { from: 'fire-level', to: 'body' },
      { from: 'h2', to: 'body' },
      { from: 'sub-level', to: 'body' },
      { from: 'revs', to: 'unison-a', knob: KNOB.FREQUENCY_HZ },
      { from: 'revs', to: 'unison-b', knob: KNOB.FREQUENCY_HZ },
      { from: 'jitter-hz', to: 'unison-a', knob: KNOB.FREQUENCY_HZ },
      { from: 'jitter-hz', to: 'unison-b', knob: KNOB.FREQUENCY_HZ },
      { from: 'unison-a', to: 'unison-a-level' },
      { from: 'unison-b', to: 'unison-b-level' },
      { from: 'unison-a-level', to: 'body' },
      { from: 'unison-b-level', to: 'body' },
      { from: 'revs', to: 'cylinders', knob: KNOB.FREQUENCY_HZ },
      { from: 'cylinders', to: 'cylinders-depth' },
      { from: 'cylinders-depth', to: 'body', knob: KNOB.GAIN },
      { from: 'lope-rate', to: 'lope', knob: KNOB.FREQUENCY_HZ },
      { from: 'lope', to: 'lope-depth' },
      { from: 'damage', to: 'lope-depth', knob: KNOB.GAIN },
      { from: 'lope-depth', to: 'body', knob: KNOB.GAIN },
      { from: 'jitter', to: 'jitter-slow' },
      { from: 'jitter-slow', to: 'jitter-hz' },
      { from: 'jitter-hz', to: 'saw-a', knob: KNOB.FREQUENCY_HZ },
      { from: 'jitter-hz', to: 'saw-b', knob: KNOB.FREQUENCY_HZ },
      { from: 'jitter-hz', to: 'sub', knob: KNOB.FREQUENCY_HZ },
      { from: 'jitter-slow', to: 'jitter-swell' },
      { from: 'jitter-swell', to: 'body', knob: KNOB.GAIN },
      { from: 'jitter', to: 'jitter-fast' },
      { from: 'jitter-fast', to: 'fire-jitter' },
      { from: 'fire-jitter', to: 'chop', knob: KNOB.GAIN },
      { from: 'body', to: 'load' },
      { from: 'throttle', to: 'load', knob: KNOB.CUTOFF_HZ },
      { from: 'load', to: 'pull' },
      { from: 'throttle-pull', to: 'pull', knob: KNOB.GAIN },
      { from: 'pull', to: 'pipe' },
      { from: 'pull', to: 'chest' },
      { from: 'chest', to: 'chest-level' },
      { from: 'throttle-chest', to: 'chest-level', knob: KNOB.GAIN },
      { from: 'chest-level', to: 'pipe' },
      { from: 'pipe', to: 'master' },
      { from: 'pipe', to: 'boom' },
      { from: 'boom', to: 'boom-level' },
      { from: 'boom-level', to: 'master' },
      { from: 'pipe', to: 'rasp' },
      { from: 'rasp', to: 'rasp-level' },
      { from: 'rasp-level', to: 'master' },
      // grit on the engine's body only, before the pipe: a shaper lifts quiet sounds, so the crackle stays out of it
      { from: 'pull', to: 'grit' },
      { from: 'grit', to: 'grit-level' },
      { from: 'throttle-grit', to: 'grit-level', knob: KNOB.GAIN },
      { from: 'grit-level', to: 'pipe' },
      { from: 'crank', to: 'crank-band' },
      { from: 'crank-band', to: 'chop' },
      { from: 'fire-depth', to: 'chop', knob: KNOB.GAIN },
      { from: 'chop', to: 'crank-level' },
      { from: 'throttle-noise', to: 'crank-level', knob: KNOB.GAIN },
      { from: 'crank-level', to: 'master' },
      { from: 'air', to: 'air-band' },
      { from: 'air-band', to: 'air-level' },
      { from: 'speed', to: 'air-level', knob: KNOB.GAIN },
      { from: 'air-level', to: 'master' },
      { from: 'pops', to: 'pop-band' },
      { from: 'pop-band', to: 'pop-gate' },
      { from: 'pop-clock', to: 'pop-clock-band' },
      { from: 'pop-clock-band', to: 'pop-drive' },
      { from: 'pop-drive', to: 'pop-clip' },
      { from: 'pop-clip', to: 'pop-sq' },
      { from: 'pop-clip', to: 'pop-sq', knob: KNOB.GAIN },
      { from: 'pop-sq', to: 'pop-fourth' },
      { from: 'pop-sq', to: 'pop-fourth', knob: KNOB.GAIN },
      { from: 'pop-fourth', to: 'pop-peaks' },
      { from: 'pop-fourth', to: 'pop-peaks', knob: KNOB.GAIN },
      { from: 'pop-peaks', to: 'pop-gate', knob: KNOB.GAIN },
      { from: 'pop-gate', to: 'overrun' },
      { from: 'lift', to: 'overrun', knob: KNOB.GAIN },
      { from: 'overrun', to: 'overrun-high' },
      { from: 'overrun-revs', to: 'overrun-high', knob: KNOB.GAIN },
      { from: 'overrun-high', to: 'crackle-level' },
      { from: 'crackle-level', to: 'pipe' },
      { from: 'hold', to: 'master', knob: KNOB.GAIN },
      { from: 'master', to: OUT },
    ],
    isLoop: true,
    controls: [
      {
        label: 'idle pitch',
        group: 'Running',
        help: 'the firing rate at idle: low is a big engine',
        targets: [{ module: 'revs', knob: KNOB.TO_MIN, from: 18, to: 45 }],
      },
      {
        label: 'top pitch',
        group: 'Running',
        help: 'the firing rate flat out: an EPA tops out near 90 Hz, a Volvo near 250',
        targets: [{ module: 'revs', knob: KNOB.TO_MAX, from: 80, to: 300 }],
      },
      {
        label: 'brightness',
        group: 'Body',
        help: 'how far the throttle opens the sound',
        targets: [{ module: 'throttle', knob: KNOB.TO_MAX, from: 700, to: 4000 }],
      },
      {
        label: 'roughness',
        group: 'Running',
        help: 'how unevenly it runs, before any damage',
        targets: [{ module: 'damage', knob: KNOB.TO_MIN, from: 0, to: 0.45 }],
      },
      {
        label: 'exhaust boom',
        group: 'Exhaust',
        help: 'the low resonance of the exhaust',
        targets: [{ module: 'boom-level', knob: KNOB.GAIN, from: 0, to: 2 }],
      },
      {
        label: 'rasp',
        group: 'Exhaust',
        help: 'the exhaust’s higher, buzzing resonance',
        targets: [{ module: 'rasp-level', knob: KNOB.GAIN, from: 0, to: 1.2 }],
      },
      {
        label: 'combustion',
        group: 'Noise',
        help: 'the chuff of the explosions, louder with throttle',
        targets: [
          { module: 'throttle-noise', knob: KNOB.TO_MIN, from: 0, to: 0.15 },
          { module: 'throttle-noise', knob: KNOB.TO_MAX, from: 0, to: 0.8 },
        ],
      },
      {
        label: 'wind',
        group: 'Noise',
        help: 'wind and tyres at speed',
        targets: [{ module: 'speed', knob: KNOB.TO_MAX, from: 0, to: 0.8 }],
      },
      {
        label: 'wobble',
        group: 'Running',
        help: 'how unsteady the pitch and loudness are, most at idle: 0 is a machine',
        targets: [
          { module: 'jitter-hz', knob: KNOB.GAIN, from: 0, to: 4 },
          { module: 'jitter-swell', knob: KNOB.GAIN, from: 0, to: 0.6 },
        ],
      },
      {
        label: 'exhaust pipe',
        group: 'Exhaust',
        help: 'the ring of the pipe, which makes it a car',
        targets: [{ module: 'pipe', knob: KNOB.MIX, from: 0, to: 0.8 }],
      },
      {
        label: 'grit',
        group: 'Body',
        help: 'the bite under load, louder with throttle',
        targets: [{ module: 'throttle-grit', knob: KNOB.TO_MAX, from: 0, to: 1.2 }],
      },
      {
        label: 'pistons',
        group: 'Running',
        help: 'how unlike each other the cylinders fire: 0 is a turbine',
        targets: [{ module: 'cylinders-depth', knob: KNOB.GAIN, from: 0, to: 0.3 }],
      },
      {
        label: 'size',
        group: 'Body',
        help: 'a second engine a hair out of tune beside the first: 0 is one clean engine',
        targets: [
          { module: 'unison-a-level', knob: KNOB.GAIN, from: 0, to: 0.3 },
          { module: 'unison-b-level', knob: KNOB.GAIN, from: 0, to: 0.3 },
        ],
      },
      {
        label: 'chest',
        group: 'Body',
        help: 'the low-mid weight a phone can still play, more with throttle',
        targets: [
          { module: 'throttle-chest', knob: KNOB.TO_MIN, from: 0, to: 0.3 },
          { module: 'throttle-chest', knob: KNOB.TO_MAX, from: 0, to: 0.9 },
        ],
      },
      {
        label: 'crackle',
        group: 'Exhaust',
        help: 'the pops when you lift off at high revs',
        targets: [{ module: 'crackle-level', knob: KNOB.GAIN, from: 0, to: 4 }],
      },
    ],
    // above the menus and the ambience, under the siren: with the voices full, the car you drive is among the last to go
    // -10 dB: flat out it averages about a tenth of full level, a bed under everything else and not the whole mix
    mix: { bus: BUS.ENGINE, gainDb: -10, positional: false, maxVoices: 1, priority: 8 },
  });
