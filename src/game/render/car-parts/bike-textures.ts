// The crosser's graphics and number textures (#1784), drawn once on a canvas and kept: a handful of small ones, shared by every bike.
// Each holds the part's own colour as its ground, so the material's colour stays white under it.
import * as THREE from 'three';

const PATTERN_W = 256,
  PATTERN_H = 128,
  PLATE_PX = 128;
const FLAME_RED = '#c4261b',
  FLAME_YELLOW = '#f6c21c';
const CAMO_TONES = ['#4b5a2f', '#2c3320', '#8a8460'];
const CAMO_BLOBS = 46;

/** The patterns a graphics kit draws. */
const Pattern = { STRIPES: 'stripes', FLAMES: 'flames', CAMO: 'camo' } as const;
export type BikePattern = (typeof Pattern)[keyof typeof Pattern];

const cache = new Map<string, THREE.CanvasTexture>();

function made(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  let tex = cache.get(key);
  if (!tex) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d')!);
    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace; // painted in sRGB colours: read as linear it shows paler (AGENTS.md, Colours)
    tex.anisotropy = 4;
    cache.set(key, tex);
  }
  return tex;
}

/** A stripe's colour on a ground: dark on a light one, light on a dark one, so it always shows. */
const inkFor = (ground: string) => (luminance(ground) > 0.55 ? '#14161a' : '#f2f3f5');
function luminance(css: string) {
  const n = Number.parseInt(css.slice(1), 16);
  return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
}

/** The pattern over a ground colour (`#rrggbb`); u runs towards the nose, v up. */
export function patternTexture(pattern: BikePattern, ground: string) {
  return made(`${pattern}:${ground}`, PATTERN_W, PATTERN_H, g => {
    g.fillStyle = ground;
    g.fillRect(0, 0, PATTERN_W, PATTERN_H);
    if (pattern === Pattern.STRIPES) {
      g.fillStyle = inkFor(ground);
      g.fillRect(0, PATTERN_H * 0.34, PATTERN_W, PATTERN_H * 0.11);
      g.fillRect(0, PATTERN_H * 0.55, PATTERN_W, PATTERN_H * 0.11);
    } else if (pattern === Pattern.FLAMES) {
      // tongues licking back from the nose edge (right), the red ones under the yellow
      for (const [colour, scale] of [
        [FLAME_RED, 1],
        [FLAME_YELLOW, 0.6],
      ] as const) {
        g.fillStyle = colour;
        for (let k = 0; k < 4; k++) {
          const y = PATTERN_H * (0.15 + 0.22 * k),
            len = PATTERN_W * (0.55 + 0.12 * ((k * 3) % 4)) * scale,
            half = PATTERN_H * 0.15 * scale;
          g.beginPath();
          g.moveTo(PATTERN_W, y - half);
          g.quadraticCurveTo(PATTERN_W - len * 0.5, y - half * 0.6, PATTERN_W - len, y + half * 0.2);
          g.quadraticCurveTo(PATTERN_W - len * 0.45, y + half * 0.5, PATTERN_W, y + half);
          g.closePath();
          g.fill();
        }
      }
    } else {
      // camo: blobs from a fixed little generator, so every load draws the same
      g.fillStyle = CAMO_TONES[2]!;
      g.fillRect(0, 0, PATTERN_W, PATTERN_H);
      let seed = 7;
      const next = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      };
      for (let k = 0; k < CAMO_BLOBS; k++) {
        g.fillStyle = CAMO_TONES[k % 2]!;
        g.beginPath();
        g.ellipse(next() * PATTERN_W, next() * PATTERN_H, 14 + next() * 22, 8 + next() * 14, next() * Math.PI, 0, 7);
        g.fill();
      }
    }
  });
}

/** A number plate: `ground` with the number in it, in the colour that shows. */
export function numberTexture(number: number, ground: string) {
  return made(`nr:${number}:${ground}`, PLATE_PX, PLATE_PX, g => {
    g.fillStyle = ground;
    g.fillRect(0, 0, PLATE_PX, PLATE_PX);
    g.fillStyle = inkFor(ground);
    g.font = `900 ${String(number).length > 1 ? 82 : 100}px Arial Black, Arial, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(number), PLATE_PX / 2, PLATE_PX / 2 + 4, PLATE_PX * 0.86);
  });
}
