// The notes of the current Swedish series, as the game draws them: each value its own colour and width, with a copper
// foil patch. Stylised: a generic silhouette, no real person, no bank's name. The shower of notes (banknotes.ts) and
// the money you pick up (drop-props.ts) both draw from here, so a value looks the same wherever it shows.
import * as THREE from 'three';

const REAL_H_MM = 66; // every note of the series is this tall; its width grows with its value
const TEX_H_PX = 128; // the canvas's height; its width follows the note's
export const FOIL_W = 0.15,
  FOIL_H = 0.28; // the foil patch, as shares of the note's width and height
export const FOIL_X = 0.36,
  FOIL_Y = 0.08; // its centre from the note's middle, as shares of its width and height (right of the portrait)

/**
 * The notes of the current series, smallest first: the value, the colour of the glow round a pickup of it (a
 * rupee's: pale, each its own hue), its colour, the tint of its ground, its width in mm,
 * its value in words, and how often it falls in a shower (the shares add up to 1).
 */
export const DENOMINATIONS = [
  { kr: 20, glow: '#b48cff', ink: '#7a5a9e', ground: '#c9b6dc', widthMm: 120, words: 'TJUGO KRONOR', share: 0.3 },
  { kr: 50, glow: '#f5e08a', ink: '#e08a3c', ground: '#f3d39c', widthMm: 126, words: 'FEMTIO KRONOR', share: 0.25 },
  {
    kr: 100,
    glow: '#7a96ff',
    ink: '#3f73c4',
    ground: '#a9c2e8',
    widthMm: 133,
    words: 'ETT HUNDRA KRONOR',
    share: 0.22,
  },
  {
    kr: 200,
    glow: '#a6e06a',
    ink: '#6aa33a',
    ground: '#bcd9a0',
    widthMm: 140,
    words: 'TVÅ HUNDRA KRONOR',
    share: 0.13,
  },
  {
    kr: 500,
    glow: '#ff7a85',
    ink: '#c8323a',
    ground: '#e8a6a8',
    widthMm: 147,
    words: 'FEM HUNDRA KRONOR',
    share: 0.07,
  },
  {
    kr: 1000,
    glow: '#ff9a5a',
    ink: '#b8642a',
    ground: '#e3b48c',
    widthMm: 154,
    words: 'ETT TUSEN KRONOR',
    share: 0.03,
  },
] as const;

export type Denomination = (typeof DENOMINATIONS)[number];

/** Which note (an index into the series) a roll in [0, 1) gives: small notes fall far more often than big ones. */
export function pickDenomination(roll: number) {
  let sum = 0;
  for (let i = 0; i < DENOMINATIONS.length; i++) {
    sum += DENOMINATIONS[i]!.share;
    if (roll < sum) return i;
  }
  return DENOMINATIONS.length - 1; // a roll of 1, or the shares' rounding
}

/**
 * The notes that make up an amount, biggest first, as a till would hand them over, at most `most` of them: the smallest
 * note when the amount is less than it. What is under 20 kr shows no note of its own.
 */
export function notesFor(kr: number, most: number) {
  const notes: number[] = [];
  let left = kr;
  for (let i = DENOMINATIONS.length - 1; i >= 0 && notes.length < most; i--)
    while (left >= DENOMINATIONS[i]!.kr && notes.length < most) {
      notes.push(i);
      left -= DENOMINATIONS[i]!.kr;
    }
  return notes.length ? notes : [0];
}

/** A note's width over its height: the series is one height and grows wider with its value. */
export function noteAspect(d: Denomination) {
  return d.widthMm / REAL_H_MM;
}

const textures = new Map<number, THREE.CanvasTexture>();
/** The face of a note (an index into the series), drawn once for the page's life and shared. */
export function noteTexture(k: number, doc: Pick<Document, 'createElement'>) {
  let t = textures.get(k);
  if (!t) {
    t = drawNote(DENOMINATIONS[k]!, doc);
    textures.set(k, t);
  }
  return t;
}

// one note of the series: tinted ground, numeral, silhouette, words, value box with crowns, foil patch
function drawNote(d: Denomination, doc: Pick<Document, 'createElement'>) {
  const cv = doc.createElement('canvas'),
    H = TEX_H_PX,
    W = Math.round((H * d.widthMm) / REAL_H_MM);
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d');
  if (!c) {
    const blank = new THREE.CanvasTexture(cv); // no 2D context (a test's stand-in): a blank face
    blank.colorSpace = THREE.SRGBColorSpace;
    return blank;
  }
  c.fillStyle = d.ground;
  c.fillRect(0, 0, W, H);
  // faint fine diagonal lines over the ground
  c.save();
  c.globalAlpha = 0.25;
  c.strokeStyle = d.ink;
  c.lineWidth = 1;
  c.beginPath();
  for (let x = -H; x < W; x += 5) {
    c.moveTo(x, H);
    c.lineTo(x + H, 0);
  }
  c.stroke();
  c.restore();
  // a soft head and shoulders in a darker tint, in the middle: nobody in particular
  c.save();
  c.globalAlpha = 0.45;
  c.fillStyle = d.ink;
  const px = W * 0.42;
  c.beginPath();
  c.ellipse(px, H * 0.42, H * 0.15, H * 0.19, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.ellipse(px, H * 1.02, H * 0.34, H * 0.36, 0, Math.PI, 0);
  c.fill();
  c.restore();
  // a thin frame in the note's colour
  c.strokeStyle = d.ink;
  c.globalAlpha = 0.5;
  c.lineWidth = 2;
  c.strokeRect(4, 4, W - 8, H - 8);
  c.globalAlpha = 1;
  // the big numeral, top left
  c.fillStyle = d.ink;
  c.textBaseline = 'top';
  c.textAlign = 'left';
  c.font = 'bold 40px sans-serif';
  c.fillText(String(d.kr), 12, 10);
  // the value in words, top right
  c.textAlign = 'right';
  c.font = 'bold 11px sans-serif';
  c.fillText(d.words, W - 12, 12);
  // the foil patch, upper right (the glinting plane goes over it; this is what shows at its edges)
  const fw = W * FOIL_W,
    fh = H * FOIL_H,
    fx = W * (0.5 + FOIL_X) - fw / 2,
    fy = H * (0.5 - FOIL_Y) - fh / 2;
  c.fillStyle = '#b07a3a';
  c.fillRect(fx, fy, fw, fh);
  // the value box, bottom right, with three small crowns above it
  const bw = 62,
    bh = 30,
    bx = W - bw - 10,
    by = H - bh - 10;
  c.fillStyle = d.ink;
  c.fillRect(bx, by, bw, bh);
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 22px sans-serif';
  c.fillText(String(d.kr), bx + bw / 2, by + bh / 2 + 1);
  c.fillStyle = d.ink;
  for (let i = 0; i < 3; i++) crown(c, bx + bw / 2 + (i - 1) * 13, by - 4);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// a small crown, centred on (x, y) at its base
function crown(c: CanvasRenderingContext2D, x: number, y: number) {
  c.beginPath();
  c.moveTo(x - 5, y);
  c.lineTo(x - 5, y - 6);
  c.lineTo(x - 2.5, y - 3);
  c.lineTo(x, y - 8);
  c.lineTo(x + 2.5, y - 3);
  c.lineTo(x + 5, y - 6);
  c.lineTo(x + 5, y);
  c.closePath();
  c.fill();
}
