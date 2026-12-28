// What several landmarks share (landmarks.ts, landmarks-works.ts, landmarks-civic.ts, landmarks-blocks.ts, landmarks-tallasen.ts): roof lights, flags, café tables, stacked timber and gates.
import * as THREE from 'three';
import { type LandmarkMass, massRoofAt, PACKAGE, WallSide } from '#world/landmarks';
import type { LandmarkModel, Paint, Wall } from './landmark-kit';
import type { Corner } from './shell-face';

export const SHEET_RED = '#8e2f2a',
  SHEET_BLACK = '#303437',
  RUST = '#9a6048',
  TIMBER = '#8f7452';

/** `n` places evenly along a wall from `a` to `b`, as far from its ends as half from each other. */
export const spread = (a: number, b: number, n: number) =>
  Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n);

/** The wall `by` m further out. */
export const outBy = (w: Wall, by: number): Wall => ({ ...w, at: (s, y, out) => w.at(s, y, out + by) });

/** A flat patch on a roof's slope towards `side`: from `s0` to `s1` along it and `in0` to `in1` in from the eave. */
export function roofPatch(
  m: LandmarkModel,
  mass: LandmarkMass,
  side: WallSide,
  k: Paint,
  s0: number,
  s1: number,
  in0: number,
  in1: number,
) {
  const w = m.wall(mass, side),
    at = (s: number, inM: number): Corner => {
      const [u, , v] = w.at(s, 0, -inM);
      return [u, m.base(mass) + massRoofAt(mass, u, v) + 0.26, v];
    };
  m.quad(k, [0, 1, 0], at(s0, in0), at(s1, in0), at(s1, in1), at(s0, in1));
}

/**
 * Solar panels on a roof's slope towards `side`: `cols` by `rows` of them between `s0` and `s1` along it and `in0` and
 * `in1` in from the eave, `gapM` apart, with the roof showing between them.
 */
export function solarPanels(
  m: LandmarkModel,
  mass: LandmarkMass,
  side: WallSide,
  [s0, s1, cols]: readonly [number, number, number],
  [in0, in1, rows]: readonly [number, number, number],
  k: Paint,
  gapM: number,
) {
  const [w, h] = [(s1 - s0) / cols, (in1 - in0) / rows];
  for (let c = 0; c < cols; c++)
    for (let r = 0; r < rows; r++)
      roofPatch(m, mass, side, k, s0 + c * w, s0 + (c + 1) * w - gapM, in0 + r * h, in0 + (r + 1) * h - gapM);
}

/** A flagpole with the Swedish flag out along the frame's u. */
export function flagpole(m: LandmarkModel, u: number, v: number, h: number) {
  const y = m.ground(u, v);
  m.cylinder('#f4f4f0', u, v, y - 0.3, y + h, 0.09, 0.05, 8);
  m.cylinder('#d9b24a', u, v, y + h, y + h + 0.16, 0.1, 0.1, 8);
  const top = y + h - 0.2,
    piece = (k: Paint, u0: number, u1: number, y0: number, y1: number, t: number) =>
      m.box(k, u + u0, u + u1, top - y1, top - y0, v - t, v + t);
  piece('#1f5fa8', 0.06, 2.3, 0, 1.4, 0.015);
  piece('#f2c230', 0.72, 1, 0, 1.4, 0.025);
  piece('#f2c230', 0.06, 2.3, 0.56, 0.84, 0.03);
}

export function parasol(m: LandmarkModel, u: number, v: number, y: number, k: Paint) {
  m.cylinder('#8b6a48', u, v, y, y + 2.3, 0.04, 0.04, 6);
  m.solid(k, new THREE.ConeGeometry(1.45, 0.5, 8), u, y + 2.4, v);
}

/** A table with a chair to each side, under a parasol. Its solids are the tables' `r` in `src/world/landmarks.ts`, which must cover the chairs. */
export function table(m: LandmarkModel, u: number, v: number, k: Paint) {
  const y = m.ground(u, v) + 0.05;
  m.box('#5a4a3c', u - 0.5, u + 0.5, y + 0.74, y + 0.8, v - 0.5, v + 0.5);
  for (const e of [-1, 1]) {
    m.box('#43484a', u + e * 0.8 - 0.27, u + e * 0.8 + 0.27, y, y + 0.5, v - 0.27, v + 0.27);
    m.box('#43484a', u + e * 1.05 - 0.03, u + e * 1.05 + 0.03, y + 0.5, y + 1.08, v - 0.27, v + 0.27);
  }
  parasol(m, u, v, y, k);
}

/** which of the frame's axes something long lies along */
export const Heading = { U: 'u', V: 'v' } as const;
export type Heading = (typeof Heading)[keyof typeof Heading];

/** A picnic table with its two benches, lengthwise along `heading`. */
export function picnicTable(m: LandmarkModel, u: number, v: number, heading: Heading, k: Paint, legs = k) {
  const y = m.ground(u, v) + 0.03,
    // `a` along the table and `b` across it, as a point of the frame
    at = (a: number, up: number, b: number): Corner =>
      heading === Heading.U ? [u + a, y + up, v + b] : [u + b, y + up, v + a],
    plank = (b: number, half: number, y0: number, y1: number) => {
      const [u0, lo, v0] = at(-0.9, y0, b - half),
        [u1, hi, v1] = at(0.9, y1, b + half);
      m.box(k, u0, u1, lo, hi, v0, v1);
    };
  plank(0, 0.38, 0.7, 0.76);
  for (const e of [-1, 1]) {
    plank(e * 0.68, 0.13, 0.42, 0.47);
    m.beam(legs, at(e * 0.6, -0.1, -0.7), at(e * 0.6, 0.72, 0.25), 0.08);
    m.beam(legs, at(e * 0.6, -0.1, 0.7), at(e * 0.6, 0.72, -0.25), 0.08);
  }
}

/** Packages of planed timber in their white wrapping, in stacks round (u, v): `rows` by `cols` of them, up to `high` packages tall. */
export function stacks(
  m: LandmarkModel,
  u: number,
  v: number,
  rows: number,
  cols: number,
  high: number,
  floor?: number,
) {
  const W = 1.2,
    H = 0.62,
    L = 4.6;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const cu = u + c * PACKAGE.lengthM,
        cv = v + r * PACKAGE.widthM,
        y = floor ?? m.ground(cu, cv),
        tall = Math.max(1, high - ((r * 5 + c * 3) % 3)); // uneven, as a yard is
      for (let i = 0; i < tall; i++) {
        const y0 = y + 0.12 + i * (H + 0.08);
        for (const e of [-1.5, 1.5]) m.box(TIMBER, cu + e - 0.05, cu + e + 0.05, y0 - 0.14, y0, cv - W / 2, cv + W / 2);
        m.box((r + c + i) % 5 ? '#e4e8e8' : '#d3dadc', cu - L / 2, cu + L / 2, y0, y0 + H, cv - W / 2, cv + W / 2);
      }
      // the wrapping is open at the ends, on some of them
      if ((r + c) % 2)
        m.box('#d8b57e', cu + L / 2 - 0.02, cu + L / 2 + 0.03, y + 0.16, y + 0.08 + H, cv - 0.52, cv + 0.52);
    }
}

/** A sheet-metal gate, closed, with its frame. */
export function gate(m: LandmarkModel, w: Wall, s: number, y: number, wide: number, h: number, k: Paint) {
  m.board('#d9dbd8', w, s - wide / 2 - 0.15, s + wide / 2 + 0.15, y - 1.5, y + h + 0.15, 0.06);
  m.board(k, w, s - wide / 2, s + wide / 2, y - 1.5, y + h, 0.1);
  for (let i = 1; i < 5; i++)
    m.board(SHEET_BLACK, w, s - wide / 2, s + wide / 2, y + (h * i) / 5, y + (h * i) / 5 + 0.05, 0.13);
}

/** The ground in front of a wall: the halls are long and the ground falls along them, so each way in is at its own height. */
export const groundBy = (m: LandmarkModel, w: Wall, s: number) => {
  const [u, , v] = w.at(s, 0, 1);
  return m.ground(u, v) + 0.06;
};

/** A sheet-metal gate down to the ground in front of its wall. */
export const gateIn = (m: LandmarkModel, w: Wall, s: number, wide: number, h: number, k: Paint) =>
  gate(m, w, s, groundBy(m, w, s), wide, h, k);

/** Roof lights in rows along a hall's two slopes. */
export function roofLights(
  m: LandmarkModel,
  mass: LandmarkMass,
  sides: readonly WallSide[],
  n: number,
  in0: number,
  in1: number,
) {
  const { u0, u1, v0, v1 } = mass;
  for (const side of sides) {
    const [a, b] = side === WallSide.WEST || side === WallSide.EAST ? [v0, v1] : [u0, u1];
    for (const s of spread(a + 2, b - 2, n)) roofPatch(m, mass, side, '#c9d2d4', s - 0.6, s + 0.6, in0, in1);
  }
}
