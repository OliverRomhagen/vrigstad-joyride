// The engine family (docs/plans/audio.md, "Sound families" and "How the engine would work"): one recipe, tuned in the
// sound studio's prototype, and the few things one car's engine differs from another's in. Plain data.
import { CURVE, FILTER, GAME_INPUT, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, type Module, OUT, type Patch, PRIORITY, type Wire } from './patch';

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
  /** how unlike each other the cylinders fire, 0 to 0.35: the pistons at work, the depth of `firing`. 0.12 when left out */
  pistons?: number;
  /** how many cylinders it has: 4 when left out. Sets the rumble under the firing note, which repeats each cam turn */
  cylinders?: 4 | 5 | 6 | 8;
  /**
   * the shape of each firing's loudness over one cam turn (one a cylinder, in the order they fire): a cross-plane V8's
   * banks, one louder than the other. Only its shape counts, stretched to its full swing; how deep it is heard is
   * `pistons`. Left out, a ramp: each cylinder a step louder than the last
   */
  firing?: readonly number[];
  /** where the exhaust's boom rings (Hz): long pipes and a big silencer are low. 130 when left out */
  boomHz?: number;
  /**
   * a sharp tick at each firing (a diesel's combustion knock, or an old pushrod engine's valves): its band (Hz), its
   * level with the throttle lifted and with it down (a diesel knocks hardest idling, at light load)
   */
  clatter?: { hz: number; idle: number; onLoad: number };
  /** a turbo's whistle: its pitch from idle to flat out (Hz), its level with the throttle down, and its spool (s) */
  whistle?: { fromHz: number; toHz: number; level: number; spoolS: number };
}

/**
 * How much louder the bangs are than the tone they run into, by how fast they come (Hz): 3 at the Volvo's 21 Hz idle,
 * 1.1 at its 120 Hz flat out, between and beyond on the same curve. By the firing rate, not the revs' share, so a
 * governed diesel flat out at 78 Hz still thuds and a V8 at 200 Hz is a tone.
 */
const evenAt = (hz: number) => Math.min(3, Math.max(0.8, 3 * (1.1 / 3) ** (Math.log(hz / 21) / Math.log(120 / 21))));

/** A ramp over the cam turn, each cylinder a step louder than the last: what a sawtooth did for a four. */
const rampFiring = (cylinders: number) => Array.from({ length: cylinders }, (_, i) => i / (cylinders - 1));

/** how much of its own sound above the throttle's low-pass a full boost lets through, beside the rest */
const BOOST_OPENS = 2;

// A four-stroke four-cylinder fires twice a revolution, so its firing frequency is rpm / 30: 800 to 6000 rpm is 27 to
// 200 Hz. Each firing is one short bang, not a wave: a ramp at the firing rate raised to its eighth power is next to
// nothing but for a spike a twelfth of the cycle wide, where the ramp turns over. At idle those are separate thuds; flat
// out they run together into a tone with every harmonic in it. The same spike lets a burst of noise through, the
// combustion. What makes it a car is what the bangs ring in: fixed resonances for the exhaust's boom, the block and the
// rasp, and a short delay feeding back on itself for the pipe. They stay where they are while the revs climb, so the
// harmonics sweep through them, as a voice's do. (Sawtooth waves did the tone at first: a synthesizer with an engine's
// rhythm.) A slow uneven pulse at half the firing rate is the lope, and damage deepens it into a misfire.
// No two firings are alike: slow noise nudges the pitch by about half a hertz (2 % at idle, next to nothing flat out,
// as a real engine settles at high revs) and the loudness by a few percent, and faster noise varies each chuff. Grit
// comes in with the throttle, for the bite under load. Lifting off at high revs crackles: noise let through in short
// random bursts, about ten a second, by the eighth power of a low rumble (only its rare peaks stand above nothing),
// while the overrun input is up and the revs high, and played down the pipe. Overrun is the throttle lifted, except
// at a drift's step up, where it pops while the engine still half pulls (OVERRUN in kinds.ts).
// The pistons are heard because no two cylinders fire alike: a ramp a quarter as fast as the firing gives each of
// the four its own loudness, the same four again every two turns of the crank, which is the half-order rumble of a
// real engine. (A copy of the tone a little sharp, beating against it, did that job at first and sounded big, but as
// a chorus does: in the head, not in a car.) The chest lifts a broad band around 150 Hz (about 80 to 280) with the
// throttle: the lowest band a phone speaker still plays, above the sub, which a phone can't.
// Not every engine is a four (#1415). A four-stroke fires each cylinder once every two turns of the crank, so a
// cylinder count sets how the rumble under the firing note sits against it: the cylinders' own loudnesses repeat each
// cam turn (1/cylinders of the firing rate), the sub and the lope at the crank's own speed (2/cylinders). A five's
// crank orders fall between the firing note's harmonics and beat against them, its warble; a cross-plane V8's banks
// fire L R R L R L L R, and with one bank's pipe louder than the other's that is its burble (its 1.5 order strongest).
// A diesel's knock and a turbo's whistle are parts only the engines that have them carry.
export const engine = ({
  idleHz,
  topHz,
  roughness,
  brightHz,
  boom = 1.4,
  pistons = 0.12,
  cylinders = 4,
  firing,
  boomHz = 130,
  clatter,
  whistle,
}: EngineVoice): Patch => {
  const base = definePatch({
    modules: {
      revs: {
        kind: KIND.INPUT,
        input: GAME_INPUT.REVS,
        toMin: idleHz,
        toMax: topHz,
        curve: CURVE.EXPONENTIAL_BELOW, // under idle as the starter turns it (START in revs.ts)
        smoothS: 0.08,
      },
      throttle: {
        kind: KIND.INPUT,
        input: GAME_INPUT.THROTTLE,
        toMin: 450,
        toMax: brightHz,
        curve: CURVE.LINEAR,
        smoothS: 0.05,
      },
      // a boost opens the tone up past full throttle: the engine's own sound just above where the throttle's low-pass
      // closes, mixed in beside it, so the drift's mini-turbo is heard as the engine itself getting harder, where the
      // throttle is already down (the low-pass itself takes one input, the throttle's)
      'boost-open': {
        kind: KIND.INPUT,
        input: GAME_INPUT.BOOST,
        toMin: 0,
        toMax: BOOST_OPENS,
        curve: CURVE.LINEAR,
        smoothS: 0.1,
      },
      'boost-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: brightHz * 1.4, q: 0.7 },
      'boost-level': { kind: KIND.GAIN, gain: 0 },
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
      // the wind with speed: under the engine, felt more than heard, as in a playtest it was a whoosh on top of it
      speed: { kind: KIND.INPUT, input: GAME_INPUT.SPEED, toMin: 0, toMax: 0.085, curve: CURVE.LINEAR, smoothS: 0.2 },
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
      'throttle-grit': {
        kind: KIND.INPUT,
        input: GAME_INPUT.THROTTLE,
        toMin: 0,
        toMax: 0.3,
        curve: CURVE.LINEAR,
        smoothS: 0.08,
      },
      // the crackle's two gates: open with the throttle lifted (its own input, so a drift's step can pop while the
      // engine still pulls), and with the revs up
      lift: {
        kind: KIND.INPUT,
        input: GAME_INPUT.OVERRUN,
        toMin: 0.01,
        toMax: 1,
        curve: CURVE.EXPONENTIAL,
        smoothS: 0.15,
      },
      // from middling revs a little, as these old cars pop on a lift; a drift sits at 0.5 to 1 (#1186)
      'overrun-revs': {
        kind: KIND.INPUT,
        input: GAME_INPUT.REVS,
        toMin: 0.06,
        toMax: 1,
        curve: CURVE.EXPONENTIAL,
        smoothS: 0.1,
      },
      // separate thuds carry far less than the tone they run together into, so the bangs are louder the slower they come
      even: {
        kind: KIND.INPUT,
        input: GAME_INPUT.REVS,
        toMin: evenAt(idleHz),
        toMax: evenAt(topHz),
        curve: CURVE.EXPONENTIAL,
        smoothS: 0.08,
      },
      jitter: { kind: KIND.NOISE, colour: NOISE.PINK },
      'jitter-slow': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 10, q: 0.71 },
      'jitter-hz': { kind: KIND.GAIN, gain: 2.5 },
      'jitter-swell': { kind: KIND.GAIN, gain: 0.375 },
      'jitter-fast': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 80, q: 0.71 },
      'fire-jitter': { kind: KIND.GAIN, gain: 1 },
      // one turn of the ramp is one firing
      ramp: { kind: KIND.OSCILLATOR, wave: WAVE.SAW },
      // a gain fed its own signal into its gain squares it; three times is the eighth power: the bang
      'bang-sq': { kind: KIND.GAIN, gain: 0 },
      'bang-fourth': { kind: KIND.GAIN, gain: 0 },
      bang: { kind: KIND.GAIN, gain: 0 },
      // twice over, ahead of the level the revs set: a gain goes no higher than 4
      'bang-lift': { kind: KIND.GAIN, gain: 2 },
      'fire-level': { kind: KIND.GAIN, gain: 0.8 },
      // one cycle over a cam turn, a step a firing: each cylinder's own loudness
      cylinders: {
        kind: KIND.OSCILLATOR,
        wave: WAVE.SAW,
        ratio: 1 / cylinders,
        pattern: firing ?? rampFiring(cylinders),
      },
      'cylinders-depth': { kind: KIND.GAIN, gain: pistons },
      // a triangle: a square's hard edges under the tone were the most synthesizer-like thing in it
      sub: { kind: KIND.OSCILLATOR, wave: WAVE.TRIANGLE, ratio: 2 / cylinders },
      'sub-level': { kind: KIND.GAIN, gain: 0.12 },
      body: { kind: KIND.GAIN, gain: 1 },
      // the bangs all push one way, which a speaker can't play and the cylinders' unevenness would turn into a thump
      level: { kind: KIND.FILTER, type: FILTER.HIGHPASS, cutoffHz: 20, q: 0.71 },
      // an oscillator, not an LFO, as the firing chop below is: flat out it passes an LFO's 100 Hz. Its depth is the
      // damage, which is at least the engine's own roughness
      // once a turn of the crank (half the firing rate for a four), on the firing's own pitch and jitter, so it stays in
      // step with the bangs
      lope: { kind: KIND.OSCILLATOR, wave: WAVE.SQUARE, ratio: 2 / cylinders },
      'lope-depth': { kind: KIND.GAIN, gain: 0 },
      // no peak of its own at the cutoff (q 0.71): with one, flat out, it rang near 1000 Hz whatever the revs, an
      // electric shaver over the engine
      load: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 400, q: 0.71 },
      pull: { kind: KIND.GAIN, gain: 0.6 },
      // the chest: the lowest band a phone speaker still plays, above the sub, louder as the throttle opens
      chest: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 150, q: 0.8 },
      'chest-level': { kind: KIND.GAIN, gain: 0 },
      // 9 ms: its ring is at 111 Hz and its multiples, clear of the boom. On the boom's own note the two made one hum
      // that held half the level at mid revs and never moved with them
      pipe: { kind: KIND.DELAY, timeS: 0.009, feedback: 0.3, mix: 0.35 },
      grit: { kind: KIND.SHAPER, drive: 0.3 },
      'grit-level': { kind: KIND.GAIN, gain: 0 },
      // broad (q 1.4): a narrow one is a note of its own, a broad one colours whatever harmonics pass through it
      boom: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: boomHz, q: 1.4 },
      'boom-level': { kind: KIND.GAIN, gain: boom },
      // the block: iron ringing an octave above the boom
      block: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 300, q: 2 },
      'block-level': { kind: KIND.GAIN, gain: 0.3 },
      rasp: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 620, q: 1.5 },
      'rasp-level': { kind: KIND.GAIN, gain: 0.15 },
      crank: { kind: KIND.NOISE, colour: NOISE.PINK },
      'crank-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 450, q: 1.5 },
      // shut but for a leak: each bang opens it, so the combustion is a burst a firing
      chop: { kind: KIND.GAIN, gain: 0.05 },
      'fire-depth': { kind: KIND.GAIN, gain: 1 },
      'crank-level': { kind: KIND.GAIN, gain: 0 },
      air: { kind: KIND.NOISE, colour: NOISE.PINK },
      // wind and tyres are a low rush: around 900 Hz it was a hiss on top of the engine
      'air-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 300, q: 0.6 },
      'air-level': { kind: KIND.GAIN, gain: 0 },
      pops: { kind: KIND.NOISE, colour: NOISE.WHITE },
      // a pop from the exhaust, not paper crumpling by your ear: low and narrow enough to have a body (Hz)
      'pop-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 650, q: 1.6 },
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
      'crackle-level': { kind: KIND.GAIN, gain: 1 },
      // The starter motor, while the key is turned: built on the engine's own firing ramp, so each compression it
      // labours against is one of the engine's own, in step. A grind that never stops (the motor keeps turning between
      // compressions) and a body felt through the floor. A tone of its own, whose pitch and level never moved, was
      // heard as a beep.
      starter: {
        kind: KIND.INPUT,
        input: GAME_INPUT.STARTER,
        toMin: 0,
        toMax: 0.7, // a few dB under the crank, heard but not over it
        curve: CURVE.LINEAR,
        smoothS: 0.05,
      },
      // the ramp squared, once: a swell that peaks at each firing, in step with the bang, and dips between them. Not
      // the bang's eighth power, a click, nor a square, whose edges click and at 7 Hz sound like a beeper
      'starter-load': { kind: KIND.GAIN, gain: 0 },
      // above the engine's crank band (450 Hz), not on it
      'grind-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 900, q: 1.5 },
      'grind-depth': { kind: KIND.GAIN, gain: 0.65 },
      grind: { kind: KIND.GAIN, gain: 0.35 },
      'starter-thud': { kind: KIND.NOISE, colour: NOISE.BROWN },
      'starter-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 180, q: 1 },
      'starter-body-depth': { kind: KIND.GAIN, gain: 0.9 },
      'starter-body': { kind: KIND.GAIN, gain: 0.1 },
      'starter-level': { kind: KIND.GAIN, gain: 0 },
      hold: { kind: KIND.ENVELOPE, attackS: 0.15, releaseS: 0.3, depth: 1 },
      master: { kind: KIND.GAIN, gain: 0 },
    },
    wires: [
      { from: 'revs', to: 'ramp', knob: KNOB.FREQUENCY_HZ },
      { from: 'revs', to: 'sub', knob: KNOB.FREQUENCY_HZ },
      { from: 'ramp', to: 'bang-sq' },
      { from: 'ramp', to: 'bang-sq', knob: KNOB.GAIN },
      { from: 'bang-sq', to: 'bang-fourth' },
      { from: 'bang-sq', to: 'bang-fourth', knob: KNOB.GAIN },
      { from: 'bang-fourth', to: 'bang' },
      { from: 'bang-fourth', to: 'bang', knob: KNOB.GAIN },
      { from: 'bang', to: 'bang-lift' },
      { from: 'bang-lift', to: 'fire-level' },
      { from: 'even', to: 'fire-level', knob: KNOB.GAIN },
      { from: 'bang', to: 'fire-depth' },
      { from: 'sub', to: 'sub-level' },
      { from: 'fire-level', to: 'body' },
      { from: 'sub-level', to: 'body' },
      { from: 'revs', to: 'cylinders', knob: KNOB.FREQUENCY_HZ },
      { from: 'cylinders', to: 'cylinders-depth' },
      { from: 'cylinders-depth', to: 'body', knob: KNOB.GAIN },
      { from: 'revs', to: 'lope', knob: KNOB.FREQUENCY_HZ },
      { from: 'jitter-hz', to: 'lope', knob: KNOB.FREQUENCY_HZ },
      { from: 'lope', to: 'lope-depth' },
      { from: 'damage', to: 'lope-depth', knob: KNOB.GAIN },
      { from: 'lope-depth', to: 'body', knob: KNOB.GAIN },
      { from: 'jitter', to: 'jitter-slow' },
      { from: 'jitter-slow', to: 'jitter-hz' },
      { from: 'jitter-hz', to: 'ramp', knob: KNOB.FREQUENCY_HZ },
      { from: 'jitter-hz', to: 'sub', knob: KNOB.FREQUENCY_HZ },
      // the cylinders' pattern on the firing's jitter too: unlocked, it drifts off the bangs within seconds, and a V8's
      // bank rhythm averages into another, weaker one
      { from: 'jitter-hz', to: 'cylinders', knob: KNOB.FREQUENCY_HZ },
      { from: 'jitter-slow', to: 'jitter-swell' },
      { from: 'jitter-swell', to: 'body', knob: KNOB.GAIN },
      { from: 'jitter', to: 'jitter-fast' },
      { from: 'jitter-fast', to: 'fire-jitter' },
      { from: 'fire-jitter', to: 'chop', knob: KNOB.GAIN },
      { from: 'body', to: 'level' },
      { from: 'level', to: 'load' },
      { from: 'throttle', to: 'load', knob: KNOB.CUTOFF_HZ },
      { from: 'load', to: 'pull' },
      { from: 'level', to: 'boost-band' },
      { from: 'boost-band', to: 'boost-level' },
      { from: 'boost-open', to: 'boost-level', knob: KNOB.GAIN },
      { from: 'boost-level', to: 'pull' },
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
      { from: 'pipe', to: 'block' },
      { from: 'block', to: 'block-level' },
      { from: 'block-level', to: 'master' },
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
      { from: 'ramp', to: 'starter-load' },
      { from: 'ramp', to: 'starter-load', knob: KNOB.GAIN },
      { from: 'crank', to: 'grind-band' },
      { from: 'grind-band', to: 'grind' },
      { from: 'starter-load', to: 'grind-depth' },
      { from: 'grind-depth', to: 'grind', knob: KNOB.GAIN },
      { from: 'grind', to: 'starter-level' },
      { from: 'starter-thud', to: 'starter-band' },
      { from: 'starter-band', to: 'starter-body' },
      { from: 'starter-load', to: 'starter-body-depth' },
      { from: 'starter-body-depth', to: 'starter-body', knob: KNOB.GAIN },
      { from: 'starter-body', to: 'starter-level' },
      { from: 'starter', to: 'starter-level', knob: KNOB.GAIN },
      { from: 'starter-level', to: 'master' },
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
        targets: [{ module: 'cylinders-depth', knob: KNOB.GAIN, from: 0, to: 0.35 }],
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
    // -12 dB: flat out it averages about a tenth of full level, a bed under everything else and not the whole mix
    // 12 m: the camera follows a car from 10 to 13 m, so the car you drive is at full level and falls off only as you
    // zoom out; 150 m is where another car's engine would be stopped
    mix: {
      bus: BUS.ENGINE,
      gainDb: -12,
      positional: true,
      referenceM: 12,
      maxM: 150,
      maxVoices: 1,
      priority: PRIORITY.OWN_ACTION,
    },
  });
  // the parts only some engines have, added to the rest: an engine without them makes none of their nodes
  const parts: Record<string, Module> = {
    ...(clatter && {
      // white noise in the knock's band, let through only on each bang: a tick a firing
      // pink and broad: a knock with a body, where narrow white noise is a "tsk"
      knock: { kind: KIND.NOISE, colour: NOISE.PINK },
      'knock-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: clatter.hz, q: 0.9 },
      'knock-chop': { kind: KIND.GAIN, gain: 0 },
      'knock-level': { kind: KIND.GAIN, gain: 0 },
      'throttle-knock': {
        kind: KIND.INPUT,
        input: GAME_INPUT.THROTTLE,
        toMin: clatter.idle,
        toMax: clatter.onLoad,
        curve: CURVE.LINEAR,
        smoothS: 0.1,
      },
    }),
    ...(whistle && {
      // the turbo spools up behind the revs, and is heard as the throttle opens
      'whistle-pitch': {
        kind: KIND.INPUT,
        input: GAME_INPUT.REVS,
        toMin: whistle.fromHz,
        toMax: whistle.toHz,
        curve: CURVE.EXPONENTIAL,
        smoothS: whistle.spoolS,
      },
      'whistle-tone': { kind: KIND.OSCILLATOR, wave: WAVE.SINE },
      'whistle-level': { kind: KIND.GAIN, gain: 0 },
      'throttle-whistle': {
        kind: KIND.INPUT,
        input: GAME_INPUT.THROTTLE,
        toMin: 0,
        toMax: whistle.level,
        curve: CURVE.LINEAR,
        smoothS: whistle.spoolS,
      },
    }),
  };
  const partWires: Wire<string>[] = [
    ...(clatter
      ? [
          { from: 'knock', to: 'knock-band' },
          { from: 'knock-band', to: 'knock-chop' },
          // opened by the ramp's fourth power, wider than the bang's eighth: about 6 ms idling
          { from: 'bang-fourth', to: 'knock-chop', knob: KNOB.GAIN },
          { from: 'knock-chop', to: 'knock-level' },
          { from: 'throttle-knock', to: 'knock-level', knob: KNOB.GAIN },
          { from: 'knock-level', to: 'master' },
        ]
      : []),
    ...(whistle
      ? [
          { from: 'whistle-pitch', to: 'whistle-tone', knob: KNOB.FREQUENCY_HZ },
          { from: 'whistle-tone', to: 'whistle-level' },
          { from: 'throttle-whistle', to: 'whistle-level', knob: KNOB.GAIN },
          { from: 'whistle-level', to: 'master' },
        ]
      : []),
  ];
  return { ...base, modules: { ...base.modules, ...parts }, wires: [...base.wires, ...partWires] };
};
