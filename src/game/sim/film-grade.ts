// The optional photographic grade over the finished picture (#140): four looks after film stocks, each a function from a
// colour on screen to a colour on screen. Artistic interpretations tuned to the game's own colours (falu red, dry grass,
// pale fields), not measurements of the films. render/film-grade.ts bakes one into a lookup table and draws through it.
import { clamp, smoothstep } from '#world/math';

/** `?grade=`: CHROME after Classic Chrome, NEGATIVE after Classic Negative, GOLD after Kodak Gold 200, PORTRAIT after Portra 400. OFF, or anything else, is the picture as it is. */
export const FilmLook = {
  OFF: 'off',
  CHROME: 'chrome',
  NEGATIVE: 'negative',
  GOLD: 'gold',
  PORTRAIT: 'portrait',
} as const;
export type FilmLook = (typeof FilmLook)[keyof typeof FilmLook];
/** a look that changes the picture */
export type GradedLook = Exclude<FilmLook, typeof FilmLook.OFF>;

type Rgb = readonly [number, number, number];

/** What a look does to one hue, in degrees round the colour wheel; between two it is blended. Greys have no hue, so none of it touches them. */
interface HueStep {
  hue: number;
  /** degrees the hue is moved, + from red towards yellow */
  shift: number;
  /** × its saturation and × its lightness */
  sat: number;
  light: number;
}

interface LookSpec {
  /** the black's colour, 0 to 1: how far the shadows are lifted, and their tint */
  black: Rgb;
  /** the white's colour, 0 to 1: the highlights' tint */
  white: Rgb;
  /** the midtones' extra contrast: 0 leaves them, 0.8 is hard, below 0 is soft; within ±1 the curve never turns back */
  contrast: number;
  /** × the midtones' brightness, by a gamma: above 1 lighter */
  mid: number;
  /** by rising hue, 0 to 360 */
  hues: readonly HueStep[];
}

const LOOKS: Record<GradedLook, LookSpec> = {
  // documentary, a grey Tuesday: muted, reds to brown, greens to olive, cool shadows
  [FilmLook.CHROME]: {
    black: [0.02, 0.028, 0.034],
    white: [0.97, 0.97, 0.955],
    contrast: 0.5,
    mid: 0.86,
    hues: [
      { hue: 0, shift: 6, sat: 0.76, light: 1.35 },
      { hue: 50, shift: -2, sat: 0.8, light: 0.99 },
      { hue: 90, shift: -18, sat: 0.62, light: 0.96 },
      { hue: 205, shift: -6, sat: 0.52, light: 0.92 },
      { hue: 230, shift: 0, sat: 0.8, light: 1 },
      { hue: 340, shift: 0, sat: 0.85, light: 1.06 },
    ],
  },
  // a 1990s family album: cyan-green shadows, warm pink highlights, crimson reds
  [FilmLook.NEGATIVE]: {
    black: [0.012, 0.044, 0.044],
    white: [1, 0.965, 0.945],
    contrast: 0.6,
    mid: 0.9,
    hues: [
      { hue: 0, shift: -7, sat: 1.02, light: 1.32 },
      { hue: 50, shift: -6, sat: 1, light: 1 },
      { hue: 90, shift: 18, sat: 0.66, light: 0.95 },
      { hue: 205, shift: -14, sat: 0.62, light: 0.96 },
      { hue: 225, shift: 0, sat: 0.95, light: 1 },
      { hue: 340, shift: 0, sat: 1, light: 1 },
    ],
  },
  // a raggare summer: warm brown shadows, cream highlights, amber yellows
  [FilmLook.GOLD]: {
    black: [0.045, 0.031, 0.022],
    white: [1, 0.955, 0.85],
    contrast: 0.35,
    mid: 0.98,
    hues: [
      { hue: 0, shift: 7, sat: 1.04, light: 1.25 },
      { hue: 50, shift: -4, sat: 1.3, light: 1.02 },
      { hue: 90, shift: -16, sat: 1.2, light: 0.96 },
      { hue: 205, shift: -8, sat: 0.9, light: 0.99 },
      { hue: 230, shift: 0, sat: 1, light: 1 },
      { hue: 340, shift: 3, sat: 1, light: 1.03 },
    ],
  },
  // the soft one: lifted shadows, creamy highlights, gentle greens and skin
  [FilmLook.PORTRAIT]: {
    black: [0.036, 0.032, 0.03],
    white: [1, 0.98, 0.945],
    contrast: -0.2,
    mid: 1.06,
    hues: [
      { hue: 0, shift: 5, sat: 0.8, light: 1.08 },
      { hue: 50, shift: -5, sat: 0.95, light: 1.03 },
      { hue: 90, shift: -8, sat: 0.75, light: 1.02 },
      { hue: 205, shift: 2, sat: 0.85, light: 1.03 },
      { hue: 230, shift: 0, sat: 0.9, light: 1 },
      { hue: 340, shift: 2, sat: 0.92, light: 1 },
    ],
  },
};

/** The look `?grade=` asks for, or null for the picture as it is. */
export const filmLookOf = (param: string | null): GradedLook | null =>
  param !== null && Object.hasOwn(LOOKS, param) ? (param as GradedLook) : null;

// The game's walls and nights are nearly black already (falu red in the shade, a road at night): a channel darker than
// the first is never made darker still, and the guard lets go by the second.
const DARK_KEPT = 20 / 255,
  DARK_FREE = 60 / 255;

/** One grey through the look's curve: contrast round the middle, then black to white, rising all the way. */
function tone(x: number, look: LookSpec, channel: number) {
  const bright = x ** (1 / look.mid),
    curved = bright + look.contrast * bright * (1 - bright) * (bright - 0.5) * 2,
    out = look.black[channel] + (look.white[channel] - look.black[channel]) * curved;
  return Math.max(out, x + (out - x) * smoothstep(DARK_KEPT, DARK_FREE, x));
}

/** The look's hue step at `hue`, blended between the two nearest. */
function hueStep(hues: readonly HueStep[], hue: number): HueStep {
  const after = hues.findIndex(h => h.hue > hue),
    b = hues[Math.max(after, 0)],
    a = hues.at(after < 0 ? -1 : after - 1) as HueStep, // round the wheel, from the last to the first
    t = ((hue - a.hue + 360) % 360) / ((b.hue - a.hue + 360) % 360),
    mix = (p: number, q: number) => p + (q - p) * t;
  return { hue, shift: mix(a.shift, b.shift), sat: mix(a.sat, b.sat), light: mix(a.light, b.light) };
}

/** A colour on screen (sRGB, 0 to 1 a channel) as the look shows it. */
export function gradeColour(name: GradedLook, r: number, g: number, b: number): [number, number, number] {
  const look = LOOKS[name],
    max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min;
  let rgb: [number, number, number] = [r, g, b];
  if (d > 0) {
    // hue, saturation and lightness (HSL), moved by the hue's step, and back
    const l = (max + min) / 2,
      sector = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4,
      step = hueStep(look.hues, sector * 60),
      s = Math.min(1, (d / (1 - Math.abs(2 * l - 1))) * step.sat),
      // the lightness moves with how much colour there is, so a near grey stays beside the greys
      lit = clamp(l * (1 + (step.light - 1) * smoothstep(0, 0.3, d)), 0, 1),
      h = (sector * 60 + step.shift + 360) % 360,
      a = s * Math.min(lit, 1 - lit),
      channel = (n: number) => {
        const k = (n + h / 30) % 12;
        return lit - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
      };
    rgb = [channel(0), channel(8), channel(4)];
  }
  const keep = [r, g, b];
  return rgb.map((v, i) =>
    clamp(Math.max(tone(v, look, i), Math.min(keep[i], 1) * (1 - smoothstep(DARK_KEPT, DARK_FREE, keep[i]))), 0, 1),
  ) as [number, number, number];
}

/** The look baked as a cube of `size`³ colours for a 3D texture: RGBA bytes, red fastest, then green, then blue. */
export function bakeGrade(look: GradedLook, size: number): Uint8Array {
  const out = new Uint8Array(size ** 3 * 4),
    top = size - 1;
  for (let b = 0, i = 0; b < size; b++)
    for (let g = 0; g < size; g++)
      for (let r = 0; r < size; r++, i += 4) {
        const c = gradeColour(look, r / top, g / top, b / top);
        for (let k = 0; k < 3; k++) out[i + k] = Math.round(c[k] * 255);
        out[i + 3] = 255;
      }
  return out;
}
