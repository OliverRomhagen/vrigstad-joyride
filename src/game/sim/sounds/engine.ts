// The engine family (docs/plans/audio.md, "Sound families" and "How the engine would work"): one recipe, tuned in the
// sound studio's prototype, and the few things one car's engine differs from another's in. Plain data.
import { CURVE, FILTER, GAME_INPUT, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, type Module, OUT, type Patch, PRIORITY, type Wire } from './patch';

/** What tells one car's engine from another's: the rest of the sound is the same for all of them. */
export interface EngineVoice {
  /** the firing rate at idle (Hz): low is a big, slow engine */
  idleHz: number;
  /**
   * the firing rate at the top of the rev range (Hz), reached just before each change up; top gear cruises below it
   * (TOP_GEAR_REVS in revs.ts). An EPA-traktor's tops out near 105, a Volvo's near 120
   */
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
   * `pistons`. Left out, a sawtooth: each cylinder a little louder than the last
   */
  firing?: readonly number[];
  /** where the exhaust's boom rings (Hz): long pipes and a big silencer are low. 130 when left out */
  boomHz?: number;
  /**
   * the exhaust pipe's ring (s), the block's iron (Hz) and the rasp's band (Hz): each car's own, so two engines heard
   * at once don't ring one shared formant and beat against it. 0.009, 300 and 620 when left out (the Volvo)
   */
  pipeS?: number;
  blockHz?: number;
  raspHz?: number;
  /**
   * a sharp tick at each firing (a diesel's combustion knock, or an old pushrod engine's valves): its band (Hz), its
   * level with the throttle lifted and with it down (a diesel knocks hardest idling, at light load)
   */
  clatter?: { hz: number; idle: number; onLoad: number };
  /**
   * how sharp each bang is: the power of the triangle it is made from. 8 when left out (the Volvo): its spectrum bends
   * at about 2.5 × the firing rate, so nearly everything is under 150 Hz. 16 bends at about 5 ×, which lifts 500 to
   * 2000 Hz by some 10 dB, where an ear tells one engine from another (#1416)
   */
  sharpness?: 8 | 16;
  /** how loud the rasp's band is: 0.15 when left out. What a model's exhaust is told by above the boom */
  rasp?: number;
  /**
   * how far each firing lands off the even beat, by its step in `firing`, as a share of a firing's interval: a
   * cross-plane V8's two banks into one exhaust come unevenly, its gallop, where a difference in level alone reads as
   * tremolo. Left out, every firing on the beat
   */
  bankTiming?: number;
  /**
   * another car's engine heard as it passes (#1181), not the one you drive: darker (air and distance take the top),
   * no boost kick (it means nothing to you), 6 dB under yours from nearer, on a road rush from its speed
   */
  passing?: boolean;
}

/**
 * How much louder the bangs are than the tone they run into, by how fast they come (Hz): 3 at the Volvo's 21 Hz idle,
 * 1.1 at its 120 Hz at the top of the rev range, between and beyond on the same curve. By the firing rate, not the
 * revs' share, so a governed diesel at the top of its range, 78 Hz, still thuds, while an engine at 200 Hz would be a
 * tone.
 */
const evenAt = (hz: number) => Math.min(3, Math.max(0.8, 3 * (1.1 / 3) ** (Math.log(hz / 21) / Math.log(120 / 21))));

/** how much of its own sound above the throttle's low-pass a full boost lets through, beside the rest */
const BOOST_OPENS = 1.5;
/** how much of the engine's own pull is added again at the top of the boost's kick, its surge (revs.ts, boostKick) */
const KICK_PULL = 2.2;
/**
 * how the kick follows its input (s): set once a frame, it needs a glide of a frame or more at 30 fps, or its fall
 * steps at the frame rate and flutters
 */
const KICK_SMOOTH_S = 0.06;
/**
 * the bank timing's bend in Hz, set by the revs in a gain kept under 4 and scaled up after it, in two gains of
 * BANK_HZ_STEP as a gain stops at 4
 */
const BANK_HZ_STEP = 4;
const BANK_HZ_SCALE = BANK_HZ_STEP * BANK_HZ_STEP;

/**
 * The ramp's bend for a bank timing: a firing pattern's loud steps land `share` of a firing early and its quiet ones as
 * late, so the change between firing j − 1 and firing j is a step of the pattern. The ramp's corners, the firings, fall
 * mid-step, so the change is held for the half step either side of the turn between them: twice the steps. `levels` is
 * that, as a pattern (stretched to swing ±1 when played), and `hzPerFiringHz` the bend at its full swing, per hertz of
 * firing rate. Over the time between two firings, 1 / f, a bend of δ Hz on the firing rate gains δ / f of a firing.
 */
export const bankShifts = (firing: readonly number[], share: number) => {
  const low = Math.min(...firing);
  const span = Math.max(...firing) - low;
  // +1 for the loudest step, −1 for the quietest: how early it lands, in shares
  const early = firing.map(v => (2 * (v - low)) / span - 1);
  const n = firing.length;
  // the change into firing j, held from the middle of step j − 1 to the middle of step j
  const change = early.map((e, j) => e - early[(j + n - 1) % n]);
  const halves = Array.from({ length: 2 * n }, (_, h) => change[Math.ceil(h / 2) % n]);
  const lowest = Math.min(...halves);
  const swing = Math.max(...halves) - lowest;
  return {
    levels: halves.map(c => (c - lowest) / swing),
    // played, the pattern spans ±1 over the changes' whole swing, which is a change of swing / 2 at its full
    hzPerFiringHz: (share * swing) / 2,
  };
};
/**
 * how much louder a sharper bang is at the top of the revs than the plain bang's curve: once the bangs run together
 * the narrower one carries less, and without this the engine grew quieter as it was floored
 */
const SHARP_TOP_LIFT = 1.35;

// A four-stroke four-cylinder fires twice a revolution, so its firing frequency is rpm / 30: 800 to 6000 rpm is 27 to
// 200 Hz. Each firing is one short bang, not a wave: a triangle at half the firing rate raised to its eighth power is
// next to nothing but for a spike a twelfth of a firing wide at each of its corners. At idle those are separate thuds; flat
// out they run together into a tone with every harmonic in it. The same spike lets a burst of noise through, the
// combustion. What makes it a car is what the bangs ring in: fixed resonances for the exhaust's boom, the block and the
// rasp, and a short delay feeding back on itself for the pipe. They stay where they are while the revs climb, so the
// harmonics sweep through them, as a voice's do. (Sawtooth waves did the tone at first: a synthesizer with an engine's
// rhythm.) A slow uneven pulse at half the firing rate is the lope, and damage deepens it into a misfire.
// No two firings are alike: slow noise nudges the pitch by up to a hertz (3 % at idle, next to nothing flat out, as a
// real engine settles at high revs) and the loudness by a few percent, and faster noise varies each firing's loudness
// and each chuff, and each firing lands a touch early or late. There is no grit: a waveshaper's bite under load was
// heard as a digital crackle (#1416). There are no pops on a lift-off: random bursts of noise down the pipe were heard as digital distortion (#1416).
// A straight pipe's pop is one clean bang instead, a one-shot beside the loop (exhaust.ts, #1819).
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
// A diesel's knock is a part only the engines that have it carry. (A turbo's whistle as a sine was tried and heard as
// a beep over the engine: a turbo is told by its smoother, brighter top instead.)
/** The exhaust's numbers an engine left without them has: the Volvo's (exhaust.ts steps from these too). */
export const ENGINE_DEFAULTS = { boom: 1.4, boomHz: 130, pipeS: 0.009, rasp: 0.15 } as const;

export const engine = ({
  idleHz,
  topHz,
  roughness,
  brightHz,
  boom = ENGINE_DEFAULTS.boom,
  pistons = 0.12,
  cylinders = 4,
  firing,
  boomHz = ENGINE_DEFAULTS.boomHz,
  pipeS = ENGINE_DEFAULTS.pipeS,
  blockHz = 300,
  raspHz = 620,
  clatter,
  sharpness = 8,
  rasp = ENGINE_DEFAULTS.rasp,
  bankTiming,
  passing = false,
}: EngineVoice): Patch => {
  if (bankTiming && !firing) throw new Error('engine: a bank timing needs a firing pattern to time');
  const bank = bankTiming && firing ? bankShifts(firing, bankTiming) : null;
  const sharp = sharpness === 16;
  // one step a cylinder: the pattern plays once a cam turn, so a shorter one repeats and its rhythm is never heard
  if (firing && firing.length !== cylinders)
    throw new Error(`engine: a firing pattern of ${firing.length} steps for ${cylinders} cylinders`);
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
        toMax: passing ? Math.max(600, brightHz * 0.55) : brightHz,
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
        // over a third of a second: at a tenth it was heard as a sudden jump in level
        smoothS: 0.35,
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
        // a swell of combustion with each firing, not a burst: chopped harder, mid-band noise is a mower's
        toMin: 0.04,
        toMax: passing ? 0.1 : 0.2,
        curve: CURVE.LINEAR,
        smoothS: 0.05,
      },
      // the wind with speed: under the engine, felt more than heard, as in a playtest it was a whoosh on top of it
      // a passing car rolls on its tyres' road rush, the engine under it
      speed: {
        kind: KIND.INPUT,
        input: GAME_INPUT.SPEED,
        toMin: 0,
        toMax: passing ? 0.2 : 0.085,
        curve: CURVE.LINEAR,
        smoothS: 0.2,
      },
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
      // separate thuds carry far less than the tone they run together into, so the bangs are louder the slower they come
      even: {
        kind: KIND.INPUT,
        input: GAME_INPUT.REVS,
        toMin: evenAt(idleHz),
        toMax: evenAt(topHz) * (sharp ? SHARP_TOP_LIFT : 1),
        curve: CURVE.EXPONENTIAL,
        smoothS: 0.08,
      },
      jitter: { kind: KIND.NOISE, colour: NOISE.PINK },
      'jitter-slow': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 10, q: 0.71 },
      'jitter-hz': { kind: KIND.GAIN, gain: 4 },
      'jitter-swell': { kind: KIND.GAIN, gain: 0.375 },
      'jitter-fast': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 80, q: 0.71 },
      // each firing a touch early or late too, about half a percent of the firing rate at any revs, so the harmonics
      // aren't a perfect comb: the fast jitter scaled by the revs, then onto every pitch kept in step with the firing
      'timing-by-revs': {
        kind: KIND.INPUT,
        input: GAME_INPUT.REVS,
        toMin: Math.min(4, 0.03 * idleHz),
        toMax: Math.min(4, 0.03 * topHz),
        curve: CURVE.EXPONENTIAL_BELOW,
        smoothS: 0.08,
      },
      'timing-jitter': { kind: KIND.GAIN, gain: 0 },
      'fire-jitter': { kind: KIND.GAIN, gain: 0.4 },
      // each firing a little louder or softer than the last, at random: every firing alike, an engine is heard as a
      // synthesizer's unison, however rough its lope
      'firing-swell': { kind: KIND.GAIN, gain: 0.7 },
      // half a turn of the ramp is one firing
      // a triangle at half the firing rate: its two corners a cycle are the firings, where the eighth power below makes
      // the bangs. A sawtooth's reset passed through 0 in a sample in the middle of every bang, a click a firing,
      // heard as digital crackle
      ramp: { kind: KIND.OSCILLATOR, wave: WAVE.TRIANGLE, ratio: 0.5 },
      // a gain fed its own signal into its gain squares it; three times is the eighth power: the bang
      'bang-sq': { kind: KIND.GAIN, gain: 0 },
      'bang-fourth': { kind: KIND.GAIN, gain: 0 },
      bang: { kind: KIND.GAIN, gain: 0 },
      // ahead of the level the revs set. 0.6, where the sawtooth's bang had 2: the band-limited sawtooth's normalised
      // overshoot kept its straight part under full, and its reset dipped mid-bang, about 11 dB lost at idle that the
      // triangle's corner doesn't lose, so the engine keeps the level it was tuned at. Flat out, where the saw lost a
      // little more, the bangs may now stand a touch prouder against idle: one to tune by ear
      // more for a sharper bang (`sharpness`), half as wide, so its low end stays near where it was
      'bang-lift': { kind: KIND.GAIN, gain: sharp ? 0.75 : 0.6 },
      'fire-level': { kind: KIND.GAIN, gain: 0.8 },
      // one cycle over a cam turn, a step a firing: each cylinder's own loudness
      // left without a firing pattern, the sawtooth the Volvo was tuned by ear on
      cylinders: { kind: KIND.OSCILLATOR, wave: WAVE.SAW, ratio: 1 / cylinders, ...(firing && { pattern: firing }) },
      'cylinders-depth': { kind: KIND.GAIN, gain: pistons },
      // a triangle: a square's hard edges under the tone were the most synthesizer-like thing in it
      sub: { kind: KIND.OSCILLATOR, wave: WAVE.TRIANGLE, ratio: 2 / cylinders },
      // half what it was: a clean tone at the crank's speed, below hearing idling, only taking headroom
      'sub-level': { kind: KIND.GAIN, gain: 0.06 },
      body: { kind: KIND.GAIN, gain: 1 },
      // the bangs all push one way, which a speaker can't play and the cylinders' unevenness would turn into a thump
      level: { kind: KIND.FILTER, type: FILTER.HIGHPASS, cutoffHz: 20, q: 0.71 },
      // an oscillator, not an LFO, as the firing chop below is: flat out it passes an LFO's 100 Hz. Its depth is the
      // damage, which is at least the engine's own roughness
      // once a turn of the crank (half the firing rate for a four), on the firing's own pitch and jitter, so it stays in
      // step with the bangs
      lope: { kind: KIND.OSCILLATOR, wave: WAVE.TRIANGLE, ratio: 2 / cylinders },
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
      // fed back gently: at 0.3 and 0.35 its comb was a second, fixed pitch under every engine
      pipe: { kind: KIND.DELAY, timeS: pipeS, feedback: 0.15, mix: 0.25 },
      // broad (q 1.4): a narrow one is a note of its own, a broad one colours whatever harmonics pass through it
      boom: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: boomHz, q: 1.4 },
      'boom-level': { kind: KIND.GAIN, gain: boom },
      // the block: iron ringing an octave above the boom
      block: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: blockHz, q: 2 },
      'block-level': { kind: KIND.GAIN, gain: 0.3 },
      rasp: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: raspHz, q: 1.5 },
      'rasp-level': { kind: KIND.GAIN, gain: passing ? rasp / 2 : rasp },
      crank: { kind: KIND.NOISE, colour: NOISE.PINK },
      'crank-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 350, q: 0.8 },
      // shut but for a leak: each bang opens it, so the combustion is a burst a firing
      chop: { kind: KIND.GAIN, gain: 0.2 },
      'fire-depth': { kind: KIND.GAIN, gain: 1 },
      'crank-level': { kind: KIND.GAIN, gain: 0 },
      air: { kind: KIND.NOISE, colour: NOISE.PINK },
      // wind and tyres are a low rush: around 900 Hz it was a hiss on top of the engine
      'air-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 300, q: 0.6 },
      'air-level': { kind: KIND.GAIN, gain: 0 },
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
      // above the engine's crank band, not on it: the crank's is 350 Hz at q 0.8, about 200 to 630 Hz at half power,
      // and this one about 650 to 1250 Hz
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
      { from: 'jitter-fast', to: 'timing-jitter' },
      { from: 'timing-by-revs', to: 'timing-jitter', knob: KNOB.GAIN },
      { from: 'timing-jitter', to: 'ramp', knob: KNOB.FREQUENCY_HZ },
      { from: 'timing-jitter', to: 'sub', knob: KNOB.FREQUENCY_HZ },
      { from: 'timing-jitter', to: 'lope', knob: KNOB.FREQUENCY_HZ },
      { from: 'timing-jitter', to: 'cylinders', knob: KNOB.FREQUENCY_HZ },
      { from: 'jitter-slow', to: 'jitter-swell' },
      { from: 'jitter-swell', to: 'body', knob: KNOB.GAIN },
      { from: 'jitter', to: 'jitter-fast' },
      { from: 'jitter-fast', to: 'fire-jitter' },
      { from: 'jitter-fast', to: 'firing-swell' },
      { from: 'firing-swell', to: 'body', knob: KNOB.GAIN },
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
        targets: [{ module: 'revs', knob: KNOB.TO_MIN, from: 15, to: 45 }],
      },
      {
        label: 'top pitch',
        group: 'Running',
        help: 'the firing rate at the top of the rev range: an EPA tops out near 105 Hz, a Volvo near 120',
        targets: [{ module: 'revs', knob: KNOB.TO_MAX, from: 70, to: 300 }],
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
          // both at their tuned levels at the top of the slider, so it moves them together: a gain stops at 4
          { module: 'jitter-hz', knob: KNOB.GAIN, from: 0, to: 4 },
          { module: 'jitter-swell', knob: KNOB.GAIN, from: 0, to: 0.375 },
        ],
      },
      {
        label: 'exhaust pipe',
        group: 'Exhaust',
        help: 'the ring of the pipe, which makes it a car',
        targets: [{ module: 'pipe', knob: KNOB.MIX, from: 0, to: 0.8 }],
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
    ],
    // above the menus and the ambience, under the siren: with the voices full, the car you drive is among the last to go
    // -12 dB: flat out it averages about a tenth of full level, a bed under everything else and not the whole mix
    // 12 m: the camera follows a car from 10 to 13 m, so the car you drive is at full level and falls off only as you
    // zoom out; 150 m is where another car's engine would be stopped
    mix: {
      bus: BUS.ENGINE,
      // -15: -12 was a little loud against everything else. Another car 3 dB under that: at 6 dB under it was lost
      // under your own engine as it passed. 10 m from the camera, beside your car, it now sits about 7 dB under yours
      // in the band they share (150–500 Hz), and falls away quickly past that
      gainDb: passing ? -18 : -15,
      positional: true,
      referenceM: passing ? 6 : 12,
      maxM: 150,
      maxVoices: 1,
      priority: PRIORITY.OWN_ACTION,
    },
  });
  // the parts only some engines have, added to the rest: an engine without them makes none of their nodes
  const parts: Record<string, Module> = {
    // No grit: a waveshaper on the body, the bite under load, held the firings' loudest peaks at its ends, and a
    // playtest heard those now and then as a digital crackle. The overtones come from the bangs and the rasp instead
    ...(!passing && {
      // the boost's kick as it fires (revs.ts, boostKick), in the car you drive only: its own firings surging, in its
      // own rhythm and pitch, through its own pipe and boom. A boom of its own beside the engine, at the engine's
      // loudness and in its band, was lost under it; a noise thump in the pipe was heard as a thud beside the car
      kick: {
        kind: KIND.INPUT,
        input: GAME_INPUT.KICK,
        toMin: 0,
        toMax: KICK_PULL,
        curve: CURVE.LINEAR,
        smoothS: KICK_SMOOTH_S,
      },
      'kick-pull': { kind: KIND.GAIN, gain: 0 },
    }),
    ...(clatter && {
      // a tight band let through for a moment each firing: a metallic tick inside the engine. Broad pink noise, opened
      // wider, was heard as a "paper fart" on top of it
      knock: { kind: KIND.NOISE, colour: NOISE.PINK },
      'knock-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: clatter.hz, q: 2.5 },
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
    ...(sharp && { 'bang-sharp': { kind: KIND.GAIN, gain: 0 } }),
    ...(bank && {
      // The ramp's pitch bent by how far each firing moves from the one before (bankShifts): between two firings it
      // runs fast by as much as the second lands earlier than the first, so a loud bank's firings come early and a
      // quiet one's late. The shifts sum to nothing over a cam turn, so no firing drifts further than its own. A
      // pattern of its own, at half steps, as the change falls between two firings, where the cylinders' steps
      // turn over at a firing. In Hz on the firing rate, so the shift keeps its share of a firing at any revs. Only
      // the ramp: the sub and the lope are too low to be heard as late or early
      'bank-wave': { kind: KIND.OSCILLATOR, wave: WAVE.SAW, ratio: 1 / cylinders, pattern: bank.levels },
      'bank-by-revs': {
        kind: KIND.INPUT,
        input: GAME_INPUT.REVS,
        toMin: (bank.hzPerFiringHz * idleHz) / BANK_HZ_SCALE,
        toMax: (bank.hzPerFiringHz * topHz) / BANK_HZ_SCALE,
        curve: CURVE.EXPONENTIAL_BELOW,
        smoothS: 0.08,
      },
      'bank-shift': { kind: KIND.GAIN, gain: 0 },
      'bank-up': { kind: KIND.GAIN, gain: BANK_HZ_STEP },
      'bank-hz': { kind: KIND.GAIN, gain: BANK_HZ_STEP },
    }),
  };
  const partWires: Wire<string>[] = [
    ...(passing
      ? []
      : [
          // the surge: the pull again, beside itself, as an input sets the pull's own gain outright
          { from: 'pull', to: 'kick-pull' },
          { from: 'kick', to: 'kick-pull', knob: KNOB.GAIN },
          { from: 'kick-pull', to: 'pipe' },
        ]),
    ...(clatter
      ? [
          { from: 'knock', to: 'knock-band' },
          { from: 'knock-band', to: 'knock-chop' },
          // opened only by the bang itself, about 3 ms idling
          { from: 'fire-depth', to: 'knock-chop', knob: KNOB.GAIN },
          { from: 'knock-chop', to: 'knock-level' },
          { from: 'throttle-knock', to: 'knock-level', knob: KNOB.GAIN },
          { from: 'knock-level', to: 'master' },
        ]
      : []),
    ...(sharp
      ? [
          // squared once more, between the bang and its lift: the sixteenth power. The chuff and the knock still open
          // on the eighth (fire-depth), so they keep their length
          { from: 'bang', to: 'bang-sharp' },
          { from: 'bang', to: 'bang-sharp', knob: KNOB.GAIN },
          { from: 'bang-sharp', to: 'bang-lift' },
        ]
      : []),
    ...(bank
      ? [
          // on the cylinders' own pitch and jitter, so the two patterns turn together
          { from: 'revs', to: 'bank-wave', knob: KNOB.FREQUENCY_HZ },
          { from: 'jitter-hz', to: 'bank-wave', knob: KNOB.FREQUENCY_HZ },
          { from: 'timing-jitter', to: 'bank-wave', knob: KNOB.FREQUENCY_HZ },
          { from: 'bank-wave', to: 'bank-shift' },
          { from: 'bank-by-revs', to: 'bank-shift', knob: KNOB.GAIN },
          { from: 'bank-shift', to: 'bank-up' },
          { from: 'bank-up', to: 'bank-hz' },
          { from: 'bank-hz', to: 'ramp', knob: KNOB.FREQUENCY_HZ },
        ]
      : []),
  ];
  // the sharper bang takes the plain bang's place ahead of the lift
  const wires = sharp ? base.wires.filter(w => !(w.from === 'bang' && w.to === 'bang-lift')) : base.wires;
  return { ...base, modules: { ...base.modules, ...parts }, wires: [...wires, ...partWires] };
};
