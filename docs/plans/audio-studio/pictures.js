// The small pictures over Simple's sections, as SVG paths drawn from the synth's settings: the volume's envelope, the
// filter's curve, the pitch bend, the wobble and the echo's repeats. Pure functions, so a slider redraws its picture
// as it moves, with no audio and no work per frame. Every path fits a box of PICTURE.W × PICTURE.H.
import { FILTER, WAVE } from './kinds.js';
import { falloffGain } from './logic.js';

export const PICTURE = { W: 200, H: 36 };
/** which picture a section shows */
export const PICTURE_KIND = {
  WAVE: 'wave',
  ENVELOPE: 'envelope',
  BEND: 'bend',
  FILTER: 'filter',
  WOBBLE: 'wobble',
  ECHO: 'echo',
};
const TOP = 4;
const BOTTOM = PICTURE.H - 2;
const SPAN = BOTTOM - TOP;
/** the sample rate the filter's curve is worked out at (Hz): the curve barely differs at 44.1 kHz */
const RATE = 48000;
/** the filter picture's axes: 20 Hz to 20 kHz on a log scale, and +18 dB down to -42 dB */
const F_MIN = 20;
const F_MAX = 20000;
const DB_TOP = 18;
const DB_RANGE = 60;
const N = 64;

const round = v => Math.round(v * 10) / 10;
const line = points => points.map(([x, y], i) => `${i ? 'L' : 'M'}${round(x)} ${round(y)}`).join('');

/** the volume over time: rise, hold, fall. A loop holds until Stop, so its hold is drawn as a fixed long stretch */
export function envelopePath({ attack, hold, release, level }, isLoop) {
  const holdS = isLoop ? Math.max(hold, (attack + release) * 1.5, 0.1) : hold;
  const total = Math.max(attack + holdS + release, 0.001);
  const x = t => (t / total) * PICTURE.W;
  const top = BOTTOM - SPAN * Math.min(1, Math.max(0, level));
  const fall = Array.from({ length: 16 }, (_, i) => {
    const s = (i + 1) / 16;
    return [x(attack + holdS + s * release), top + (BOTTOM - top) * (1 - (1 - s) ** 3)];
  });
  return line([[0, BOTTOM], [x(attack), top], [x(attack + holdS), top], ...fall]);
}

/**
 * a biquad's loudness at `hz` (dB). The synth's resonance is a plain (linear) Q for every type: the player turns it
 * into dB for Web Audio's low- and high-pass, which turns it back, so the curve is the textbook one on the linear Q
 */
function biquadDb(type, cutoff, q, hz) {
  const w0 = (2 * Math.PI * Math.min(cutoff, RATE / 2 - 1)) / RATE;
  const cos = Math.cos(w0);
  const qLinear = Math.max(q, 0.0001);
  const alpha = Math.sin(w0) / (2 * qLinear);
  let b;
  if (type === FILTER.HIGHPASS) b = [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2];
  else if (type === FILTER.BANDPASS) b = [alpha, 0, -alpha];
  else b = [(1 - cos) / 2, 1 - cos, (1 - cos) / 2];
  const a = [1 + alpha, -2 * cos, 1 - alpha];
  const w = (2 * Math.PI * hz) / RATE;
  const at = c => {
    const re = c[0] + c[1] * Math.cos(w) + c[2] * Math.cos(2 * w);
    const im = -(c[1] * Math.sin(w) + c[2] * Math.sin(2 * w));
    return Math.hypot(re, im);
  };
  return 20 * Math.log10(Math.max(at(b) / at(a), 1e-6));
}

/** the filter's curve: what passes (up) and what it cuts (down), over the hearing range on a log scale */
export function filterPath({ type, cutoff, resonance }) {
  const points = Array.from({ length: N + 1 }, (_, i) => {
    const hz = F_MIN * (F_MAX / F_MIN) ** (i / N);
    const db = biquadDb(type, cutoff, resonance, hz);
    return [(i / N) * PICTURE.W, Math.min(BOTTOM, Math.max(TOP / 2, ((DB_TOP - db) / DB_RANGE) * PICTURE.H))];
  });
  return line(points);
}

/** where a frequency sits across the filter picture, for the sweep's mark */
export function filterX(hz) {
  const f = Math.min(F_MAX, Math.max(F_MIN, hz));
  return round((Math.log(f / F_MIN) / Math.log(F_MAX / F_MIN)) * PICTURE.W);
}

/** the pitch over time: it starts `bend` away and slides back to the pitch, on a log scale between the two */
export function bendPath({ pitch, bend, bendTime }) {
  const from = Math.max(20, pitch + bend);
  const lo = Math.log(Math.min(pitch, from));
  const hi = Math.log(Math.max(pitch, from));
  const window = Math.max(bendTime * 1.4, 0.02);
  const y = f => (hi - lo < 1e-6 ? PICTURE.H / 2 : BOTTOM - ((Math.log(f) - lo) / (hi - lo)) * SPAN);
  const points = Array.from({ length: N + 1 }, (_, i) => {
    const t = (i / N) * window;
    // the envelope falls as the player's does: most of the way in its release time
    const f = pitch + (from - pitch) * Math.exp((-5 * t) / Math.max(bendTime, 0.001));
    return [(i / N) * PICTURE.W, y(Math.max(20, f))];
  });
  return line(points);
}

/** the tone's wave, two cycles of it, as an oscilloscope shows a held note */
export function wavePath({ wave }) {
  const mid = PICTURE.H / 2;
  const amp = SPAN / 2;
  const cycles = 2;
  // one cycle's shape from 0 to 1, as -1..1
  const shape = {
    [WAVE.SINE]: t => Math.sin(2 * Math.PI * t),
    [WAVE.TRIANGLE]: t => 1 - 4 * Math.abs(((t + 0.25) % 1) - 0.5),
    [WAVE.SAW]: t => 2 * ((t + 0.5) % 1) - 1,
    [WAVE.SQUARE]: t => (t % 1 < 0.5 ? 1 : -1),
  }[wave];
  if (!shape) return '';
  // dense enough that a square's and a saw's jumps draw as straight edges
  const steps = N * cycles * 4;
  return line(
    Array.from({ length: steps + 1 }, (_, i) => [(i / steps) * PICTURE.W, mid - amp * shape((i / steps) * cycles)]),
  );
}

/** the wobble over one second: its rate, and how far it swings */
export function wobblePath({ rate, depth }) {
  const mid = PICTURE.H / 2;
  const amp = (SPAN / 2) * Math.min(1, Math.max(0, depth));
  const steps = Math.max(N, Math.ceil(rate * 12));
  return line(
    Array.from({ length: steps + 1 }, (_, i) => [
      (i / steps) * PICTURE.W,
      mid - amp * Math.sin(2 * Math.PI * rate * (i / steps)),
    ]),
  );
}

/** the echo's repeats: the sound, then each repeat at its time, quieter by the feedback each time */
export function echoTaps({ echo, echoTime, echoFeedback }) {
  const window = Math.max(echoTime * 6, 0.3);
  const taps = [{ x: 0, h: SPAN }];
  for (let k = 1, level = echo; k <= 12 && k * echoTime < window && level > 0.01; k++, level *= echoFeedback)
    taps.push({ x: round(((k * echoTime) / window) * PICTURE.W), h: round(SPAN * level) });
  return taps.map(t => ({ ...t, y: round(BOTTOM - t.h) }));
}

/** how loud a positional sound is out to `rangeM` (the slider's reach): full near, falling, then silent past its max */
export function falloffPath(referenceM, maxM, rangeM) {
  return line(
    Array.from({ length: N + 1 }, (_, i) => {
      const m = (i / N) * rangeM;
      return [(i / N) * PICTURE.W, BOTTOM - SPAN * falloffGain(m, referenceM, maxM)];
    }),
  );
}
