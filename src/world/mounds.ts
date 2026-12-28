// Earthworks on the terrain. Mounds: earth heaped up, rounded and a little uneven, as a bank heaped by hand and grassed
// over for decades looks, such as the shooting range's backstop and side banks (src/game/sim/range-hills.ts). Pads:
// ground levelled flat for a building to stand on, such as the range's pavilion, its edges eased into the slope round it.
// Each is laid out in a frame of its own (a point and the way "down" it runs), so it can lie at any angle. `withMounds`
// and `withPads` work them into any TerrainCut, so the drawn terrain, `heightAt` and everything standing on it follow
// them; `moundBox` and `padBox` give the world box each stands in, where the physics world builds its ground from the
// refined cells (PhysicsWorld's `fineGround`).
import type { TerrainCut } from './heightfield';

/** A frame on the ground: its origin (x, z), and `down`, the unit vector its "down" runs along; across is to the left of it. */
export interface MoundFrame {
  x: number;
  z: number;
  down: { x: number; z: number };
}

/**
 * A mound in its frame: its top over the core from across `acrossFromM` to `acrossToM` and down `downFromM` to
 * `downToM`, `heightM` high, rounding down to the ground over `flankAcrossM` beside it and `flankDownM` at its ends (m),
 * with `seed` setting where its lumps fall. A core 1 m wide makes a ridge rather than a flat top.
 */
export interface Mound {
  frame: MoundFrame;
  acrossFromM: number;
  acrossToM: number;
  downFromM: number;
  downToM: number;
  heightM: number;
  flankAcrossM: number;
  flankDownM: number;
  seed: number;
}

/** how much a mound's height wanders, up or down, as a share of it, and how much its flanks widen or narrow */
const LUMP_SHARE = 0.18,
  FLANK_WOBBLE_SHARE = 0.2;
/** samples per side of a 25 m grid cell a mound or a pad touches: about a metre apart, as the streams' (water-shapes.ts) */
const MOUND_DETAIL = 24;

/** The world point `acrossM` across and `downM` down `frame` from its origin (m). */
export function frameAt(frame: MoundFrame, acrossM: number, downM: number) {
  const { down } = frame;
  return { x: frame.x + down.z * acrossM + down.x * downM, z: frame.z - down.x * acrossM + down.z * downM };
}

/** The world point (x, z) in `frame`: how far across and down it from the origin (m). */
export function frameLocal(frame: MoundFrame, x: number, z: number) {
  const dx = x - frame.x,
    dz = z - frame.z,
    { down } = frame;
  return { acrossM: dx * down.z - dz * down.x, downM: dx * down.x + dz * down.z };
}

/**
 * Slow waves across a mound, the same for a seed wherever it is asked: a share of 1 up or down, never more than `share`.
 * Two of them, at angles to each other, so the lumps don't line up along it.
 */
function lumps(acrossM: number, downM: number, seed: number, share: number) {
  return (
    share *
    (0.6 * Math.sin(acrossM * 0.21 + downM * 0.13 + seed * 2.3) +
      0.4 * Math.sin(downM * 0.37 - acrossM * 0.29 + seed * 4.1))
  );
}

/** How high `mound` stands at the world point (x, z) (m): 0 past its foot. */
export function moundHeight(mound: Mound, x: number, z: number) {
  const { acrossM, downM } = frameLocal(mound.frame, x, z),
    wobble = 1 + lumps(downM, acrossM, mound.seed + 7, FLANK_WOBBLE_SHARE),
    outA = Math.max(mound.acrossFromM - acrossM, 0, acrossM - mound.acrossToM) / (mound.flankAcrossM * wobble),
    outD = Math.max(mound.downFromM - downM, 0, downM - mound.downToM) / (mound.flankDownM * wobble),
    out = Math.hypot(outA, outD);
  if (out >= 1) return 0;
  return mound.heightM * (1 + lumps(acrossM, downM, mound.seed, LUMP_SHARE)) * 0.5 * (1 + Math.cos(Math.PI * out));
}

/** How far the highest of `mounds` stands above the ground at the world point (x, z) (m): 0 off them all. */
export function moundsAt(mounds: readonly Mound[], x: number, z: number) {
  let top = 0;
  for (const m of mounds) top = Math.max(top, moundHeight(m, x, z));
  return top;
}

/** A mound's foot as a rectangle in its frame, with room for its flanks at their widest (m): nothing it stands on is outside. */
export function moundFoot(m: Mound) {
  const a = m.flankAcrossM * (1 + FLANK_WOBBLE_SHARE),
    d = m.flankDownM * (1 + FLANK_WOBBLE_SHARE);
  return { a0: m.acrossFromM - a, a1: m.acrossToM + a, d0: m.downFromM - d, d1: m.downToM + d };
}

/** A mound's foot as a box in the world (x0, z0, x1, z1), for finding the grid cells it touches. */
export function moundBox(m: Mound) {
  const { a0, a1, d0, d1 } = moundFoot(m),
    corners = [frameAt(m.frame, a0, d0), frameAt(m.frame, a1, d0), frameAt(m.frame, a1, d1), frameAt(m.frame, a0, d1)];
  return [
    Math.min(...corners.map(c => c.x)),
    Math.min(...corners.map(c => c.z)),
    Math.max(...corners.map(c => c.x)),
    Math.max(...corners.map(c => c.z)),
  ];
}

/** `cut` with `mounds` heaped on what it leaves, refining the grid cells they touch so their rounding shows. */
export function withMounds(cut: TerrainCut, mounds: readonly Mound[]): TerrainCut {
  const boxes = mounds.map(moundBox);
  return {
    detail(x0, z0, x1, z1) {
      return Math.max(cut.detail(x0, z0, x1, z1), touchesAny(boxes, x0, z0, x1, z1) ? MOUND_DETAIL : 0);
    },
    cutAt: (x, z, baseM, baseAt) => cut.cutAt(x, z, baseM, baseAt) + moundsAt(mounds, x, z),
  };
}

/**
 * A pad in its frame: ground levelled flat over `halfAcrossM` each side of the frame's origin across it and `halfDownM`
 * each side down it, at the height the ground has at the origin, and eased back into the slope over `blendM` round it (m).
 */
export interface Pad {
  frame: MoundFrame;
  halfAcrossM: number;
  halfDownM: number;
  blendM: number;
}

/** How much `pad` levels the ground at the world point (x, z): 1 on it, easing to 0 at `blendM` past its edge. */
function padWeight(pad: Pad, x: number, z: number) {
  const { acrossM, downM } = frameLocal(pad.frame, x, z),
    out = Math.hypot(Math.max(Math.abs(acrossM) - pad.halfAcrossM, 0), Math.max(Math.abs(downM) - pad.halfDownM, 0));
  if (out >= pad.blendM) return 0;
  const t = out / pad.blendM;
  return 1 - t * t * (3 - 2 * t);
}

/** A pad's foot, its easing included, as a box in the world (x0, z0, x1, z1), for finding the grid cells it touches. */
export function padBox(pad: Pad) {
  const a = pad.halfAcrossM + pad.blendM,
    d = pad.halfDownM + pad.blendM,
    corners = [
      frameAt(pad.frame, -a, -d),
      frameAt(pad.frame, a, -d),
      frameAt(pad.frame, a, d),
      frameAt(pad.frame, -a, d),
    ];
  return [
    Math.min(...corners.map(c => c.x)),
    Math.min(...corners.map(c => c.z)),
    Math.max(...corners.map(c => c.x)),
    Math.max(...corners.map(c => c.z)),
  ];
}

/**
 * `cut` with `pads` levelled into what it leaves, each at the height `cut` gives its middle, refining the grid cells
 * they touch so their edges show. Where two pads overlap, the later one wins.
 */
export function withPads(cut: TerrainCut, pads: readonly Pad[]): TerrainCut {
  const boxes = pads.map(padBox);
  return {
    detail(x0, z0, x1, z1) {
      return Math.max(cut.detail(x0, z0, x1, z1), touchesAny(boxes, x0, z0, x1, z1) ? MOUND_DETAIL : 0);
    },
    cutAt(x, z, baseM, baseAt) {
      let h = cut.cutAt(x, z, baseM, baseAt);
      for (const pad of pads) {
        const w = padWeight(pad, x, z);
        if (w <= 0) continue;
        const { x: mx, z: mz } = pad.frame,
          level = cut.cutAt(mx, mz, baseAt(mx, mz), baseAt);
        h += (level - h) * w;
      }
      return h;
    },
  };
}

/** whether the box from (x0, z0) to (x1, z1) overlaps any of `boxes` (each x0, z0, x1, z1) */
function touchesAny(boxes: readonly (readonly number[])[], x0: number, z0: number, x1: number, z1: number) {
  return boxes.some(([bx0, bz0, bx1, bz1]) => x0 < bx1! && x1 > bx0! && z0 < bz1! && z1 > bz0!);
}
