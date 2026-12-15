// A repeating pattern of levels as a wave an oscillator can play (#1415): one cycle split into equal steps, each held
// at its level, as the harmonics Web Audio builds a custom wave from. An engine's cylinders are the use: one step a
// firing, the cycle one turn of the cam, so each cylinder (or each bank of a V8) gets its own loudness. A stepped wave's
// harmonics at whole multiples of its step count are all zero, so the pattern adds nothing at the firing rate itself,
// only the slower rumble under it. Plain maths, no Web Audio.

/** the most steps a pattern has: a V8's eight firings, and room for a V12 */
export const PATTERN_STEPS_MAX = 16;
/**
 * the harmonics a pattern is built from, as many a step: twice the step count, tapered (Lanczos), so the levels glide
 * from one firing to the next. Held in hard steps (64 harmonics), each step's jump moved the engine's level in a click,
 * heard as a digital crackle at every firing
 */
const HARMONICS_PER_STEP = 2;

/**
 * The cosine and sine terms of `levels` held in equal steps over one cycle, index 0 unused, as createPeriodicWave takes
 * them (with its normalising off). The pattern is its shape only: it is stretched to swing from −1 at its lowest level
 * to 1 at its highest, as a sawtooth does, and how deep it is heard is the gain after it (an engine's `pistons`).
 */
export function patternHarmonics(levels: readonly number[]): { real: Float32Array; imag: Float32Array } {
  const n = levels.length;
  const low = Math.min(...levels);
  const span = Math.max(...levels) - low;
  const shaped = levels.map(v => (2 * (v - low)) / span - 1);
  const mean = shaped.reduce((a, b) => a + b, 0) / n;
  const harmonics = HARMONICS_PER_STEP * n;
  const real = new Float32Array(harmonics + 1);
  const imag = new Float32Array(harmonics + 1);
  for (let k = 1; k <= harmonics; k++) {
    let a = 0;
    let b = 0;
    for (let j = 0; j < n; j++) {
      const level = shaped[j] - mean; // about 0, so the pattern adds no offset to the gain it moves
      const from = (2 * Math.PI * k * j) / n;
      const to = (2 * Math.PI * k * (j + 1)) / n;
      a += level * (Math.sin(to) - Math.sin(from));
      b += level * (Math.cos(from) - Math.cos(to));
    }
    // the taper: each harmonic by sinc(k / (harmonics + 1)), which takes the ringing out of a cut-off series
    const x = (Math.PI * k) / (harmonics + 1);
    const taper = Math.sin(x) / x;
    real[k] = (taper * a) / (Math.PI * k);
    imag[k] = (taper * b) / (Math.PI * k);
  }
  return { real, imag };
}

/** What is wrong with `levels` as a pattern, or null: 2 to PATTERN_STEPS_MAX steps of 0 to 1, not all alike. */
export function patternProblem(levels: unknown): string | null {
  if (!Array.isArray(levels) || levels.length < 2 || levels.length > PATTERN_STEPS_MAX)
    return `a pattern is 2 to ${PATTERN_STEPS_MAX} levels`;
  if (!levels.every(v => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1))
    return 'a pattern level is 0 to 1';
  if (levels.every(v => v === levels[0])) return 'a pattern with every level alike is silence';
  return null;
}
