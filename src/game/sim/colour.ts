// Colour maths for the colour picker (#1044): sRGB hex <-> OKLCH (lightness, chroma, hue), where equal steps look equally
// different, and the limits a use puts on the choice. Plain functions: no three.js, no DOM.

/** A colour in OKLCH: `l` 0–1, `c` from 0 (grey) to about 0.37 at the edge of sRGB, `h` in degrees from 0 to 360. */
export interface Oklch {
  l: number;
  c: number;
  h: number;
}

/** The most chroma any sRGB colour has (blue, magenta: about 0.32), a little over: the wheel's edge. */
export const MAX_CHROMA = 0.33;

const HEX_COLOUR = /^#[0-9a-f]{6}$/;
const RAD = Math.PI / 180;
const GAMUT_EPS = 1e-4; // linear sRGB slack, so a colour that is on the edge by rounding counts as inside
const CLAMP_STEPS = 18; // halvings of the chroma when searching for the edge of the gamut

/** Whether `s` is a #rrggbb colour in lower case, the form paints are kept in. */
export const isHexColour = (s: unknown): s is string => typeof s === 'string' && HEX_COLOUR.test(s);

/** Reads what a person types for a colour (`#C8A2C8`, `c8a2c8`, with spaces round it) as #rrggbb in lower case, or null. */
export function parseHexInput(text: string): string | null {
  const s = text.trim().toLowerCase(),
    hex = s.startsWith('#') ? s : `#${s}`;
  return isHexColour(hex) ? hex : null;
}

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const fromLinear = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

/** The colour in OKLCH. `hex` is #rrggbb. */
export function hexToOklch(hex: string): Oklch {
  const n = Number.parseInt(hex.slice(1), 16),
    r = toLinear((n >> 16) / 255),
    g = toLinear(((n >> 8) & 255) / 255),
    b = toLinear((n & 255) / 255),
    l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
    m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
    s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b),
    L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    c = Math.hypot(a, bb);
  return { l: L, c, h: c < 1e-4 ? 0 : (Math.atan2(bb, a) / RAD + 360) % 360 };
}

// linear sRGB of an OKLCH colour, not clamped: a value outside 0–1 is outside the gamut
function toLinearRgb({ l, c, h }: Oklch): [number, number, number] {
  const a = c * Math.cos(h * RAD),
    b = c * Math.sin(h * RAD),
    l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3,
    m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3,
    s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
}

/** Whether the colour can be shown in sRGB. */
export const inGamut = (o: Oklch): boolean => toLinearRgb(o).every(v => v >= -GAMUT_EPS && v <= 1 + GAMUT_EPS);

/** The nearest colour that sRGB can show: the same lightness and hue with less chroma, found by halving. */
export function clampToGamut(o: Oklch): Oklch {
  const l = Math.min(1, Math.max(0, o.l)),
    base = { l, c: Math.max(0, o.c), h: ((o.h % 360) + 360) % 360 };
  if (inGamut(base)) return base;
  let lo = 0,
    hi = base.c;
  for (let i = 0; i < CLAMP_STEPS; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut({ ...base, c: mid })) lo = mid;
    else hi = mid;
  }
  return { ...base, c: lo };
}

/** The colour as 0–255 sRGB channels, clipped, and whether it was inside the gamut as it was: for painting a wheel pixel by pixel. */
export function toSrgb255(o: Oklch): { rgb: [number, number, number]; inside: boolean } {
  const lin = toLinearRgb(o),
    inside = lin.every(v => v >= -GAMUT_EPS && v <= 1 + GAMUT_EPS),
    ch = (v: number) => Math.round(fromLinear(Math.min(1, Math.max(0, v))) * 255);
  return { rgb: [ch(lin[0]), ch(lin[1]), ch(lin[2])], inside };
}

/** #rrggbb of the colour, brought into the gamut first. */
export function oklchToHex(o: Oklch): string {
  return `#${toSrgb255(clampToGamut(o))
    .rgb.map(v => v.toString(16).padStart(2, '0'))
    .join('')}`;
}

/**
 * The region of colours a use allows. A car takes any colour (`CAR_COLOUR_LIMITS`). Later uses state theirs the same way,
 * none built yet: a person's clothes without the gegga-neon, which is the ammo's alone (#1043), and gegga's own colours,
 * bright and never blood-red at a person's chest (#1007). The picker shows what is out of bounds and clamps to the nearest
 * allowed colour, rather than refusing (#1044).
 */
export interface ColourLimits {
  minLightness: number; // 0–1
  maxLightness: number;
  maxChroma: number;
}

/** A car: any colour. */
export const CAR_COLOUR_LIMITS: ColourLimits = { minLightness: 0, maxLightness: 1, maxChroma: MAX_CHROMA };

/** Whether the limits allow the colour. */
export const allowedBy = (limits: ColourLimits, o: Oklch): boolean =>
  o.l >= limits.minLightness && o.l <= limits.maxLightness && o.c <= limits.maxChroma;

/** The nearest colour inside both the limits and the gamut. */
export function clampToLimits(limits: ColourLimits, o: Oklch): Oklch {
  const l = Math.min(limits.maxLightness, Math.max(limits.minLightness, o.l));
  return clampToGamut({ l, c: Math.min(limits.maxChroma, o.c), h: o.h });
}
