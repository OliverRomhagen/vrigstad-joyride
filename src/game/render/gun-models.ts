// The guns in the hand (#1105): each weapon drawn as its drafted paintball model instead of the placeholder box. A
// build (sim/gun-builds.ts) names a part per slot, which is put together here as the workshop draft does it
// (docs/plans/paintball-pistol/workshop.ts), less what flickers at the chase camera's distance (the trigger, iron
// sights, the clamp rings) and with its thin parts thickened (gun-parts.ts). The minigun is a build like the rest, its
// parts (Förrådet's receiver, the rotary barrel, the ammo can) drawn from the draft's six-barrel sketch. Every body has
// the same mounting points and the same two fittings, so any part fits any body; the fittings, clamps and brackets take
// the body maker's trim colour.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { AMMOS, type AmmoId } from '#game/sim/ammo';
import {
  GUN_BUILDS,
  GunBarrel,
  GunBody,
  type GunBuild,
  GunCharm,
  GunFeed,
  GunPower,
  GunSight,
  GunUnder,
} from '#game/sim/gun-builds';
import { WeaponId } from '#game/sim/shots';
import { col } from '#world/three-legacy';
import {
  ARMY,
  ASH,
  BALL_R_M,
  BARE_STEEL,
  BEECH,
  BORE,
  BRASS,
  balls,
  box,
  FIRE_RED,
  GAS_GREEN,
  GASOL_BLUE,
  GOLD_LEAF,
  GOLD_PEA,
  GUN_GLASS,
  type GunPart,
  grip,
  HOSE_DARK,
  HOSE_R_M,
  HUNTER_GREEN,
  hose,
  IRON,
  KIOSK_RED,
  KIOSK_TRIM,
  KIOSK_YELLOW,
  LEATHER,
  LENS,
  type Point,
  RUST,
  SHEET,
  SKROT_TRIM,
  STEEL,
  STEEL_LIGHT,
  slab,
  TAPE,
  THIN_R_M,
  TWINE,
  tubeY,
  tubeZ,
  WALNUT,
  WELD,
  WOOD,
} from './gun-parts';
import { bakeInkEdges } from './ink-edges';
import { mergeGeo, paintMat } from './models';
import { GUN_BEHIND_HAND_M, GUN_BOX_COLOUR, GunHold, type GunLook } from './shot-fx';
import { INK_CREASE_DEG } from './toon-style';

// ---------- mounting points, shared by every body ----------

/**
 * Which way a body's feed stands out from it. On top it sits where a sight would be, which is all you see of it when you
 * aim; on the right it is on the far side from your eye, as the gun is held right of it; under the body it hangs like a
 * magazine.
 */
const FeedOut = { TOP: 'top', RIGHT: 'right', UNDER: 'under' } as const;
type FeedOut = (typeof FeedOut)[keyof typeof FeedOut];

/** turns a feed drawn standing on the body's top so it stands out the other way: its up (+y) to +x, or to -y */
const FEED_TURN_RAD: Record<FeedOut, number> = {
  [FeedOut.TOP]: 0,
  [FeedOut.RIGHT]: -Math.PI / 2,
  [FeedOut.UNDER]: Math.PI,
};

interface FeedMount {
  at: Point;
  out: FeedOut;
}

/** Where a body takes its parts. Every body has all of them, which is what lets any part fit it. */
interface Mounts {
  muzzle: Point; // the barrel starts here and runs towards -z
  feed: FeedMount; // the socket the glass stands in, chosen by each body, and which way it stands
  longFeed?: FeedMount; // where the long glass (the tube) goes instead, on a body with no room for it at `feed`
  port: Point; // where the power's hose goes in: low on the right, at the back
  bottomY: number; // the body's lowest edge, which the hose runs along
  side: number; // the body's half width (m)
  charm: Point; // where a charm hangs, on the left side
  trim: string; // the maker's trim: fittings, clamps, straps and scope risers
}

interface Piece {
  parts: GunPart[];
  ammo?: GunPart[]; // the balls in the glass, kept out of the dirt so they stay bright
  glass?: THREE.BufferGeometry;
}

/** From a part drawn on a socket at the origin, standing up, to the body's feed mount, standing out its way. */
const toFeedMount = ({ at, out }: FeedMount) =>
  new THREE.Matrix4().makeTranslation(...at).multiply(new THREE.Matrix4().makeRotationZ(FEED_TURN_RAD[out]));

// the two fittings every body has, in its trim: a six-sided collar the barrel plugs into, a socket the glass stands in
const fittings = (m: Mounts): GunPart[] => [
  [tubeZ(m.muzzle[2] + 0.004, m.muzzle[2] - 0.008, 0.02, 0.02, m.muzzle[1], 6), m.trim],
  [tubeY(-0.005, 0.005, 0.032, 0.032, 0, 6).applyMatrix4(toFeedMount(m.feed)), m.trim],
];

// ---------- bodies: the maker's piece, its grip and its mounting points ----------

// Jaktlaget's outline, which Smedjan shares: a long stock reaching back over the shoulder
const RIFLE_OUTLINE: [number, number][] = [
  [0.36, 0.064],
  [0.13, 0.07],
  [0.05, 0.075],
  [-0.075, 0.075],
  [-0.082, 0.058],
  [-0.072, 0.042],
  [0.07, 0.03],
  [0.36, -0.08],
];
const rifleMounts = (trim: string): Mounts => ({
  muzzle: [0, 0.088, -0.07],
  // on the right of the action, beside the barrel's plug, so the top is left for a sight
  feed: { at: [0.016, 0.09, -0.01], out: FeedOut.RIGHT },
  port: [0.014, 0.075, 0.05],
  bottomY: 0.042,
  side: 0.02,
  charm: [-0.024, 0.0, 0.2],
  trim,
});
// the rifles' sling, of baler twine on Jaktlaget's
const rifleSling = (colour: string): GunPart => [
  hose(
    [
      [0, -0.055, 0.29],
      [0.004, -0.13, 0.13],
      [0.004, -0.12, -0.02],
      [0, 0.03, -0.065],
    ],
    THIN_R_M,
  ),
  colour,
];

function body(kind: GunBody, gold: boolean): Piece & { mounts: Mounts } {
  const paint = (colour: string) => (gold ? GOLD_LEAF : colour);
  switch (kind) {
    case GunBody.KIOSKEN:
      return {
        parts: [
          [
            slab(
              [
                [0.08, 0.03],
                [0.086, 0.09],
                [0.07, 0.104],
                [-0.095, 0.104],
                [-0.11, 0.09],
                [-0.11, 0.042],
                [-0.08, 0.03],
              ],
              0.03,
              0.008,
            ),
            paint(KIOSK_RED),
          ],
          [box(0.064, 0.012, 0.15, 0, 0.06, -0.012), KIOSK_YELLOW],
          ...grip(KIOSK_YELLOW),
        ],
        mounts: {
          muzzle: [0, 0.066, -0.11],
          // on the right, on a stand above the power's hose: under the body, the hose, its bottle's cap and the grip
          // (and the workshop's trigger guard) leave no room
          feed: { at: [0.03, 0.094, -0.01], out: FeedOut.RIGHT },
          port: [0.026, 0.04, 0.07],
          bottomY: 0.03,
          side: 0.03,
          charm: [-0.034, 0.04, 0.07],
          trim: KIOSK_TRIM,
        },
      };
    case GunBody.FORRADET:
      return forradet(paint);
    case GunBody.SKROTEN:
      return {
        parts: [
          [
            slab(
              [
                [0.085, 0.036],
                [0.091, 0.09],
                [0.081, 0.1],
                [-0.02, 0.1],
                [-0.02, 0.036],
              ],
              0.028,
              0.006,
            ),
            paint(SHEET),
          ],
          [
            slab(
              [
                [-0.02, 0.036],
                [-0.02, 0.1],
                [-0.105, 0.1],
                [-0.115, 0.09],
                [-0.115, 0.036],
              ],
              0.028,
              0.006,
            ),
            paint(RUST),
          ],
          [box(0.06, 0.07, 0.007, 0, 0.068, -0.02), WELD],
          [box(0.044, 0.14, 0.052, 0, -0.035, 0.045), STEEL],
          [box(0.05, 0.07, 0.04, 0, -0.04, 0.045), WOOD],
        ],
        mounts: {
          muzzle: [0, 0.068, -0.115],
          // under the body, in front of the grip, like a submachine gun's magazine
          feed: { at: [0, 0.036, -0.05], out: FeedOut.UNDER },
          longFeed: { at: [0.028, 0.08, -0.01], out: FeedOut.RIGHT }, // the tube would reach into the grip
          port: [0.024, 0.046, 0.08],
          bottomY: 0.036,
          side: 0.028,
          charm: [-0.032, 0.045, 0.075],
          trim: SKROT_TRIM,
        },
      };
    case GunBody.JAKTLAGET:
      return {
        parts: [
          [slab(RIFLE_OUTLINE, 0.02, 0.006), gold ? GOLD_LEAF : WALNUT],
          [box(0.038, 0.15, 0.012, 0, -0.008, 0.368), HUNTER_GREEN],
          [tubeZ(0.05, -0.07, 0.016, 0.016, 0.088), STEEL],
          rifleSling(TWINE),
          ...grip(gold ? WALNUT : BEECH),
        ],
        mounts: rifleMounts(HUNTER_GREEN),
      };
    case GunBody.SMEDJAN:
      // Jaktlaget's outline from the smithy: a pale ash stock, black iron for the action, the butt plate and the trim,
      // and a leather sling, as baler twine is Jaktlaget's own thread
      return {
        parts: [
          [slab(RIFLE_OUTLINE, 0.02, 0.006), ASH],
          [box(0.038, 0.15, 0.012, 0, -0.008, 0.368), IRON],
          [tubeZ(0.05, -0.07, 0.016, 0.016, 0.088), IRON],
          rifleSling(LEATHER),
          ...grip(ASH),
        ],
        mounts: rifleMounts(IRON),
      };
  }
}

// Förrådet's receiver, from the minigun's sketch: worn gunmetal with a mismatched sheet bolted over the back and rust
// where the paint went, a carry handle in front of the feed's socket on top, so a glass there stands clear of it
const FORRADET_Y_M = 0.09; // the barrel's axis, above the grip
function forradet(paint: (colour: string) => string): Piece & { mounts: Mounts } {
  const y = FORRADET_Y_M;
  return {
    parts: [
      [box(0.13, 0.14, 0.3, 0, y, -0.05), paint(IRON)],
      [box(0.134, 0.06, 0.09, 0, y + 0.025, 0.03), SHEET],
      [box(0.136, 0.022, 0.05, 0, y - 0.045, -0.13), RUST],
      ...grip(HOSE_DARK),
      // the carry handle on two posts, its bar wrapped in tape
      ...[-0.03, -0.19].map((z): GunPart => [tubeY(y + 0.07, y + 0.16, 0.01, 0.01, z), STEEL]),
      [tubeZ(-0.01, -0.21, 0.012, 0.012, y + 0.16), STEEL],
      [tubeZ(-0.06, -0.16, 0.017, 0.017, y + 0.16), TAPE],
    ],
    mounts: {
      muzzle: [0, y, -0.2],
      // on top, behind the carry handle: the ammo can hangs on the left and its chute comes up into it
      feed: { at: [0, y + 0.07, 0.05], out: FeedOut.TOP },
      port: [0.062, 0.035, 0.08],
      bottomY: y - 0.07,
      side: 0.065,
      charm: [-0.068, 0.06, 0.075],
      trim: ARMY,
    },
  };
}

// ---------- barrels ----------

const DOUBLE_FLARE_M = 0.05, // the shotgun's two muzzles flare over their last 5 cm
  DOUBLE_FLARE_R_M = 0.03; // to this much wider, a short funnel each

/** A barrel, where it ends, its top for a sight's risers, and its underside by the body, which the power hangs under. */
function barrel(kind: GunBarrel, m: Mounts): Piece & { endZ: number; topY: number; underY: number } {
  const [, y, z] = m.muzzle,
    bore = (x: number, r: number, end: number, dy = 0): GunPart => [
      tubeZ(end - 0.0005, end - 0.0015, r, r, y + dy).translate(x, 0, 0),
      BORE,
    ];
  switch (kind) {
    case GunBarrel.ROTARY:
      return rotary(y, z);
    case GunBarrel.PEA: {
      // a watering can's rose on a thin tube: its peas leave in a shower, through seven holes
      const end = z - 0.12,
        r = 0.013,
        roseR = 0.026,
        roseFrom = end + 0.03;
      return {
        parts: [
          [tubeZ(z, roseFrom, r, r, y), STEEL],
          [tubeZ(roseFrom, end + 0.005, r, roseR, y), BRASS],
          [tubeZ(end + 0.005, end, roseR, roseR, y), BRASS],
          ...Array.from({ length: 7 }, (_, i): GunPart => {
            const a = (i / 6) * Math.PI * 2,
              out = i === 6 ? 0 : PEA_HOLES_OUT_M;
            return [
              tubeZ(end - 0.0005, end - 0.0015, PEA_HOLE_R_M, PEA_HOLE_R_M, y + Math.sin(a) * out, 8).translate(
                Math.cos(a) * out,
                0,
                0,
              ),
              BORE,
            ];
          }),
        ],
        endZ: end,
        topY: y + r,
        underY: y - r,
      };
    }
    case GunBarrel.SHORT: {
      const end = z - 0.12;
      return {
        parts: [[tubeZ(z, end, 0.015, 0.015, y), STEEL], bore(0, 0.011, end)],
        endZ: end,
        topY: y + 0.015,
        underY: y - 0.015,
      };
    }
    case GunBarrel.LONG: {
      const end = z - 0.36;
      return {
        parts: [
          [tubeZ(z, end, 0.011, 0.011, y), STEEL],
          [tubeZ(end + 0.02, end - 0.004, 0.015, 0.015, y), STEEL_LIGHT],
          bore(0, 0.007, end - 0.004),
        ],
        endZ: end,
        topY: y + 0.011,
        underY: y - 0.011,
      };
    }
    case GunBarrel.DOUBLE: {
      const end = z - 0.14,
        r = 0.012,
        flareFrom = end + DOUBLE_FLARE_M;
      return {
        parts: [
          ...[-0.013, 0.013].flatMap((x): GunPart[] => [
            [tubeZ(z, flareFrom, r, r, y).translate(x, 0, 0), STEEL],
            [tubeZ(flareFrom, end, r, r + DOUBLE_FLARE_R_M, y).translate(x, 0, 0), STEEL],
            bore(x, r + DOUBLE_FLARE_R_M - 0.004, end),
          ]),
          // the band that holds the two together, behind the flares
          [box(0.058, 0.03, 0.01, 0, y, flareFrom + 0.016), m.trim],
        ],
        endZ: end,
        topY: y + r,
        underY: y - r,
      };
    }
    case GunBarrel.SPRING: {
      const end = z - 0.15;
      return {
        parts: [
          // the rod runs on through the coils, a guide the spring sits on
          [tubeZ(z, end + 0.001, 0.015, 0.015, y), STEEL],
          ...[0, 1, 2, 3].map(
            (i): GunPart => [
              // coils thicker than the draft's, which flickered at the chase camera's distance
              new THREE.TorusGeometry(0.02, 0.005, 6, 14).translate(0, y, end + 0.046 - i * 0.014),
              BRASS,
            ],
          ),
          bore(0, 0.011, end + 0.001),
        ],
        endZ: end,
        topY: y + 0.022,
        underY: y - 0.015,
      };
    }
  }
}

const PEA_HOLES_OUT_M = 0.016, // the rose's six outer holes, round the one in the middle
  PEA_HOLE_R_M = 0.005; // big enough not to flicker at the chase camera's distance

// The rotary barrel, from the minigun's sketch: the motor's drum, six barrels on a spindle with bands round them and
// gaffer tape where a band went missing, and a front grip under the drum for the other hand
const ROTARY = {
  DRUM_M: 0.18, // the drum's length, from the body
  DRUM_R_M: 0.08,
  LENGTH_M: 0.82, // from the body to the muzzles
  BARREL_R_M: 0.02, // each barrel's radius: fat, so the bundle reads from the chase camera
  BUNDLE_R_M: 0.06, // the barrels' circle, nearly the drum's width
};

// six barrels round the z axis at y, from z0 forward to z1, on a spindle, each with its bore at the front
function barrelBundle(z0: number, z1: number, y: number): GunPart[] {
  const r = ROTARY.BARREL_R_M;
  return [
    ...Array.from({ length: 6 }, (_, i): GunPart[] => {
      const a = (i / 6) * Math.PI * 2,
        x = Math.cos(a) * ROTARY.BUNDLE_R_M,
        dy = Math.sin(a) * ROTARY.BUNDLE_R_M;
      return [
        [tubeZ(z0, z1, r, r, y).translate(x, dy, 0), STEEL],
        [tubeZ(z1, z1 - 0.004, r * 0.6, r * 0.6, y).translate(x, dy, 0), BORE],
      ];
    }).flat(),
    [tubeZ(z0, z1 + 0.02, 0.012, 0.012, y), IRON], // the spindle they turn on
  ];
}

function rotary(y: number, z: number): Piece & { endZ: number; topY: number; underY: number } {
  const drumEnd = z - ROTARY.DRUM_M,
    end = z - ROTARY.LENGTH_M,
    gripZ = z - 0.14, // forward of the power under the drum, so the two stand apart
    band = (from: number, r: number, colour: string): GunPart => [tubeZ(from, from - 0.03, r, r, y), colour];
  return {
    parts: [
      [tubeZ(z, drumEnd, ROTARY.DRUM_R_M, ROTARY.DRUM_R_M, y), IRON],
      band(z - 0.05, 0.083, SHEET),
      [box(0.06, 0.012, 0.08, 0, y + 0.08, z - 0.1), RUST],
      ...barrelBundle(drumEnd, end, y),
      band(z - 0.46, 0.085, IRON),
      [tubeZ(z - 0.6, z - 0.65, 0.083, 0.083, y), TAPE],
      band(end + 0.04, 0.086, IRON),
      [box(0.04, 0.03, 0.05, 0, y - 0.085, gripZ), IRON],
      [tubeY(y - 0.21, y - 0.09, 0.017, 0.017, gripZ), HOSE_DARK],
    ],
    endZ: end,
    topY: y + 0.086,
    underY: y - ROTARY.DRUM_R_M,
  };
}

// ---------- the ammo glass, on the body's feed mount ----------

const ballsIn =
  (colours: readonly string[]) =>
  (spots: readonly Point[], radiusM = BALL_R_M) =>
    spots.flatMap((spot, i) => balls([spot], colours[i % colours.length], radiusM));

/** A feed, and for one that hangs beside the body (the ammo can) where its bracket to the body starts. */
function feed(kind: GunFeed, m: Mounts, colours: readonly string[]): Piece & { hang?: Point } {
  if (kind === GunFeed.AMMO_CAN) return ammoCan(m, colours);
  const glass = standingGlass(kind, m.trim, colours),
    turn = toFeedMount(m.feed),
    moved = (parts: GunPart[]) => parts.map(([geometry, colour]): GunPart => [geometry.applyMatrix4(turn), colour]),
    parts = moved(glass.parts),
    placed = glass.glass?.applyMatrix4(turn);
  return {
    parts: m.feed.out === FeedOut.RIGHT ? [...parts, ...stand(parts, placed, m)] : parts,
    ammo: glass.ammo && moved(glass.ammo),
    glass: placed,
  };
}

const _whole = new THREE.Box3(),
  _one = new THREE.Box3();

// a glass out on the side rests on a stand, so it doesn't hang off the body by its socket: a shelf in the maker's trim
// from inside the body's side out under the glass's far end, as deep as the glass but no deeper than STAND_DEEP_M
function stand(parts: GunPart[], glass: THREE.BufferGeometry | undefined, m: Mounts): GunPart[] {
  _whole.makeEmpty();
  for (const geometry of [...parts.map(([g]) => g), ...(glass ? [glass] : [])]) {
    geometry.computeBoundingBox();
    _whole.union(_one.copy(geometry.boundingBox as THREE.Box3));
  }
  if (_whole.isEmpty()) return [];
  const x0 = m.feed.at[0] - STAND_INTO_M,
    x1 = _whole.max.x,
    y = _whole.min.y - STAND_THICK_M / 2,
    depth = Math.min(_whole.max.z - _whole.min.z, STAND_DEEP_M);
  return [[box(x1 - x0, STAND_THICK_M, depth, (x0 + x1) / 2, y, (_whole.min.z + _whole.max.z) / 2), m.trim]];
}

const STAND_THICK_M = 0.006,
  STAND_DEEP_M = 0.05,
  STAND_INTO_M = 0.006; // into the body's side, so it reads as bolted on

/** A glass standing on a socket at the origin, its top up (+y), before it is turned to the body's feed mount. */
function standingGlass(
  kind: Exclude<GunFeed, typeof GunFeed.AMMO_CAN>,
  trim: string,
  colours: readonly string[],
): Piece {
  const filled = ballsIn(colours);
  switch (kind) {
    case GunFeed.TUBE: {
      const r = 0.02,
        y = r + 0.009;
      return {
        glass: tubeZ(0.06, -0.06, r, r, y),
        parts: [
          [tubeZ(0.072, 0.058, r + 0.003, r + 0.003, y), trim],
          [tubeZ(-0.058, -0.072, r + 0.003, r + 0.003, y), trim],
          ...[0.035, -0.035].map((dz): GunPart => [box(0.03, 0.016, 0.012, 0, 0.005, dz), STEEL_LIGHT]),
        ],
        ammo: filled([0.034, 0, -0.034].map((dz): Point => [0, y - r + BALL_R_M + 0.002, dz])),
      };
    }
    case GunFeed.JAR: {
      const r = 0.036,
        y0 = 0.008,
        y1 = y0 + 0.07,
        ring = (y: number, turn: number): Point[] =>
          [0, 1, 2].map((i): Point => {
            const a = turn + (i * Math.PI * 2) / 3;
            return [Math.sin(a) * 0.018, y, Math.cos(a) * 0.018];
          });
      return {
        glass: tubeY(y0, y1, r, r, 0),
        parts: [
          [tubeY(-0.002, y0 + 0.006, r + 0.004, r + 0.004, 0), STEEL_LIGHT],
          [tubeY(y1 - 0.004, y1 + 0.012, 0.04, 0.04, 0), trim],
        ],
        ammo: filled([...ring(y0 + 0.022, 0), ...ring(y0 + 0.046, Math.PI / 3)]),
      };
    }
    case GunFeed.JAM_JAR: {
      // screwed in by its lid, the jar standing on it: two big shots
      const r = 0.03,
        y0 = 0.012,
        y1 = y0 + 0.07;
      return {
        glass: tubeY(y0, y1, r, r, 0),
        parts: [[tubeY(-0.002, y0, r + 0.003, r + 0.003, 0), FIRE_RED]],
        ammo: filled(
          [y0 + 0.02, y0 + 0.05].map((y, i): Point => [i ? 0.006 : -0.005, y, i ? -0.004 : 0.004]),
          0.018,
        ),
      };
    }
  }
}

const _out = new THREE.Vector3(),
  Z_AXIS = new THREE.Vector3(0, 0, 1);

// an army ammo can on the left, its lid open, a chute feeding the paintballs into the feed mount's socket, over the
// body to one on top or on the right and under it to one below; the can hangs at the barrel's height, a little clear of the body, and a bracket
// bridges the gap on any body
function ammoCan(m: Mounts, colours: readonly string[]): Piece & { hang: Point } {
  const [w, h, len] = AMMO_CAN_M,
    [sx, sy, sz] = m.feed.at,
    out = _out.set(0, 1, 0).applyAxisAngle(Z_AXIS, FEED_TURN_RAD[m.feed.out]),
    x = -(m.side + AMMO_CAN_GAP_M + w / 2),
    y = m.muzzle[1] - 0.03,
    z = sz - 0.09,
    top = y + h / 2,
    overY = Math.max(top, sy) + 0.05,
    leadX = sx + out.x * 0.03,
    leadY = sy + out.y * 0.03;
  return {
    parts: [
      [box(w, h, len, x, y, z), ARMY],
      [new THREE.BoxGeometry(0.006, 0.08, len).rotateZ(0.6).translate(x - w / 2 - 0.02, top + 0.03, z), ARMY],
      [
        hose(
          [
            ...(m.feed.out === FeedOut.UNDER
              ? // out of the can's front, low, and across under the body
                ([
                  [x, y - h / 2 + 0.012, z - len / 2 - 0.006],
                  [x + w / 2 + 0.01, leadY, (z + sz) / 2],
                ] as Point[])
              : // out of the open top, at its front corner clear of the balls, and up over the body
                ([
                  [x, top - 0.004, z - len / 2 + 0.02],
                  [x + 0.01, overY, (z + sz) / 2],
                  ...(m.feed.out === FeedOut.RIGHT ? ([[leadX, overY, sz]] as Point[]) : []),
                ] as Point[])),
            // the last stretch straight in, its open end inside the socket
            [leadX, leadY, sz],
            [sx, sy, sz],
          ],
          0.016,
        ),
        HOSE_DARK,
      ],
    ],
    // in the open can, not behind glass
    ammo: ballsIn(colours)(
      (
        [
          [-0.01, 0.008, 0],
          [0.02, 0.012, 0.03],
          [0.01, 0.01, -0.03],
          [-0.02, 0.014, 0.05],
        ] as Point[]
      ).map(([dx, dy, dz]): Point => [x + dx, top + dy, z + dz]),
    ),
    // from the can's back end, where every body is beside it: a rifle's ends in front of the can's middle
    hang: [x + w / 2, m.muzzle[1], Math.min(z + len / 2 - 0.01, sz)],
  };
}

const AMMO_CAN_M = [0.09, 0.1, 0.14] as const, // width, height, length
  AMMO_CAN_GAP_M = 0.012; // from the body's side, for the bracket

// ---------- power, under the barrel ----------

const POWER_R_M: Record<GunPower, number> = {
    [GunPower.CARTRIDGE]: 0.014,
    [GunPower.BOTTLE]: 0.02,
    [GunPower.GASOL]: 0.024,
  },
  POWER_LENGTH_M: Record<GunPower, number> = {
    [GunPower.CARTRIDGE]: 0.08,
    [GunPower.BOTTLE]: 0.1,
    [GunPower.GASOL]: 0.07,
  },
  // each power's body and cap
  POWER_PAINT: Record<GunPower, [body: string, cap: string]> = {
    [GunPower.CARTRIDGE]: [BARE_STEEL, STEEL],
    [GunPower.BOTTLE]: [GAS_GREEN, BRASS],
    [GunPower.GASOL]: [GASOL_BLUE, BRASS],
  };

const POWER_DROP_M = 0.034, // the power's top, below the barrel's axis
  UNDER_GLASS_HOSE_X_M = 0.05, // the hose's line beside a glass hanging under the body, outside its socket and lid
  POWER_CLEAR_M = 0.019; // and at least this far below a fat barrel's underside, such as the rotary's drum

function power(kind: GunPower, m: Mounts, barrelUnderY: number): Piece & { frontZ: number; bottomY: number } {
  const [, my, mz] = m.muzzle,
    r = POWER_R_M[kind],
    len = POWER_LENGTH_M[kind],
    y = Math.min(my - POWER_DROP_M, barrelUnderY - POWER_CLEAR_M) - r,
    z0 = mz + 0.005,
    z1 = z0 - len,
    alongX = Math.max(m.side + 0.006, m.feed.out === FeedOut.UNDER ? UNDER_GLASS_HOSE_X_M : 0),
    // the hose: from the valve, low along the body's right edge, into the port at the back
    route: Point[] = [
      [0.012, y, z0 + 0.014],
      [0.016, y + 0.006, z0 + 0.024],
      [alongX, m.bottomY + 0.004, m.muzzle[2] + 0.04],
      [alongX, m.bottomY + 0.004, m.port[2] - 0.03],
      m.port,
    ],
    // a link up to the barrel in the trim; the draft's thin ring round the power is left out, as it flickers
    strap: GunPart = [box(0.008, my - y - r, 0.008, 0, (my + y + r) / 2 - 0.006, z0 - len / 2), m.trim],
    bottle = (colour: string, cap: string): GunPart[] => [
      [tubeZ(z0, z1, r, r, y), colour],
      [new THREE.SphereGeometry(r, 12, 6).translate(0, y, z1), colour],
      [tubeZ(z0, z0 + 0.018, r * 0.6, r * 0.6, y, 8), cap],
    ];
  return {
    parts: [...bottle(...POWER_PAINT[kind]), [hose(route, HOSE_R_M), HOSE_DARK], strap],
    frontZ: z1 - r,
    bottomY: y - r,
  };
}

// ---------- sights, on the barrel just in front of the body ----------

const SIGHT_FROM_BODY_M = 0.046;

/** A sight, and its feet: where it stands on the barrel, for the risers that reach down to it. */
function sight(kind: GunSight, m: Mounts, barrelTopY: number, barrelEndZ: number): Piece & { feet: Point[] } {
  // iron sights are a few pixels in play, where they flicker: the game's model leaves them out
  if (kind === GunSight.NONE || kind === GunSight.IRON) return { parts: [], feet: [] };
  // it starts this far in front of the body, so its eyepiece stands clear of a tube glass on top, which it went
  // into at 0.016
  const z0 = m.muzzle[2] - SIGHT_FROM_BODY_M,
    big = kind === GunSight.SUPER,
    short = kind === GunSight.SHORT_SCOPE, // the air rifle's 3×: shorter than the moose rifle's 8×
    r = big ? 0.016 : 0.009,
    rise = 0.026, // tall risers, so a scope never reads as a second barrel
    y = barrelTopY + rise + r,
    z1 = z0 - (big ? 0.2 : short ? 0.08 : 0.12),
    // the front riser stays over the barrel, even where the scope reaches past a short one
    feet: Point[] = [z0 - 0.025, Math.max(z1 + 0.025, barrelEndZ + 0.015)].map((z): Point => [0, barrelTopY, z]);
  return {
    parts: [
      [tubeZ(z0, z1, r, r, y), STEEL],
      [tubeZ(z1, z1 - 0.03, r, r + 0.008, y), BRASS],
      [tubeZ(z0 + 0.02, z0, r + 0.005, r, y), BRASS],
      [tubeZ(z0 + 0.0205, z0 + 0.0215, r + 0.002, r + 0.002, y), LENS], // the lens, at the back
      ...feet.map(([, , z]): GunPart => [box(0.008, y - barrelTopY, 0.012, 0, (y + barrelTopY) / 2, z), m.trim]),
      // the super scope's aerial, a pea on its tip, thicker than the draft's so it reads in play: its shots will home
      ...(big
        ? ([
            [tubeY(y + r - 0.002, y + r + 0.09, 0.005, 0.004, z1 + 0.04, 6), BRASS],
            [new THREE.IcosahedronGeometry(0.012, 1).translate(0, y + r + 0.098, z1 + 0.04), GOLD_PEA],
          ] as GunPart[])
        : []),
    ],
    feet,
  };
}

// ---------- under the barrel, at the front of the power ----------

function under(kind: GunUnder, z: number, y: number, trim: string): Piece {
  if (kind === GunUnder.NONE) return { parts: [] };
  return {
    parts: [
      ...[-1, 1].map(
        (side): GunPart => [
          hose(
            [
              [side * 0.008, y, z],
              [side * 0.06, y - 0.12, z - 0.03],
            ],
            THIN_R_M,
          ),
          STEEL,
        ],
      ),
      [box(0.03, 0.012, 0.014, 0, y - 0.002, z), trim],
    ],
  };
}

// ---------- charms ----------

function charm(kind: GunCharm, m: Mounts): Piece {
  if (kind === GunCharm.NONE) return { parts: [] };
  const [x, y, z] = m.charm,
    to: Point = [x - 0.006, y - 0.052, z];
  // a wooden duck call on baler twine
  return {
    parts: [
      [hose([[x, y, z], [(x + to[0]) / 2 - 0.004, (y + to[1]) / 2, (z + to[2]) / 2 + 0.006], to], THIN_R_M), TWINE],
      [tubeZ(z + 0.03, z - 0.02, 0.009, 0.006, y - 0.06, 10).translate(x - 0.006, 0, 0), BEECH],
      [tubeZ(z + 0.034, z + 0.03, 0.011, 0.011, y - 0.06, 10).translate(x - 0.006, 0, 0), HUNTER_GREEN],
    ],
  };
}

// ---------- the grit: dirt painted into the vertex colours once, when it's built ----------

// a repeatable 0..1 from a position, for blotches: the same place always gets the same dirt
const hash = (x: number, y: number, z: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Darkens a merged geometry's colours: grime low down, wear where the hand goes, blotches here and there. */
function dirty(geometry: THREE.BufferGeometry, bounds: THREE.Box3) {
  const pos = geometry.attributes.position,
    colour = geometry.attributes.color,
    height = Math.max(0.001, bounds.max.y - bounds.min.y);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i),
      low = 0.78 + 0.22 * Math.min(1, (y - bounds.min.y) / height),
      handled = Math.hypot(y + 0.03, z - 0.06) < 0.06 ? 0.85 : 1,
      k = low * handled * (0.94 + 0.12 * hash(x, y, z));
    colour.setXYZ(i, colour.getX(i) * k, colour.getY(i) * k, colour.getZ(i) * k);
  }
  colour.needsUpdate = true;
}

// ---------- brackets: what holds a hanging part to the gun ----------

const BRACKET_MIN_M = 0.002, // a smaller gap is a touch, and needs no bracket
  BRACKET_MAX_M = 0.12, // a longer one finds nothing worth hanging from
  UNDER_REACH_M = 0.013, // about a pair of legs' block's half width
  FOOT_REACH_M = 0.004; // the half width of a sight's riser
/** The axis a bracket runs along, as an index into a point. */
const Axis = { X: 0, Y: 1 } as const;
type Axis = (typeof Axis)[keyof typeof Axis];
// where else to look, beside a bracket's end (m, along the two other axes): either side of the gap between two turns
// of a spring, and either side of the gap between two barrels side by side
const RAY_OFFSETS_M: readonly (readonly [number, number])[] = [
  [0, 0],
  [0, 0.006],
  [0, -0.006],
  [-0.012, 0],
  [0.012, 0],
  [-0.024, 0],
  [0.024, 0],
];
const _solid = new THREE.Mesh(undefined, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })),
  _raycaster = new THREE.Raycaster(),
  _from = new THREE.Vector3(),
  _way = new THREE.Vector3();

const boxAt = (sizes: number[], at: number[]) => box(sizes[0], sizes[1], sizes[2], at[0], at[1], at[2]);

/**
 * A strut and a saddle in the maker's trim, from a part's end at `from` along `axis`, `way` (1 or -1), to the first
 * surface of `hosts`, where the part would otherwise float; nothing where it already touches. Any part fits any body,
 * so a part placed for one barrel can end up over or under nothing on another: the workshop bridges it, as a village
 * gunsmith would (the draft's bracket, workshop.ts, says how the rays decide).
 */
function bracket(from: Point, axis: Axis, way: 1 | -1, reachM: number, hosts: GunPart[], trim: string): GunPart[] {
  const across = axis === Axis.X ? [1, 2] : [0, 2];
  _solid.geometry = mergeGeo(hosts);
  _way.set(0, 0, 0).setComponent(axis, way);
  let gap = Number.POSITIVE_INFINITY,
    foot = [...from],
    touching = false;
  for (const [a, b] of RAY_OFFSETS_M) {
    const start = [...from];
    start[across[0]] += a;
    start[across[1]] += b;
    _from.fromArray(start).setComponent(axis, start[axis] - 0.001 * way);
    _raycaster.set(_from, _way);
    const hit = _raycaster.intersectObject(_solid, false)[0];
    if (!hit) continue;
    const found = hit.distance - 0.001,
      within = Math.hypot(a, b) <= reachM;
    // a surface met from behind: the ray began inside a host, so the end is held there
    if (hit.face && hit.face.normal.dot(_way) > 0) touching ||= within;
    else if (found < BRACKET_MIN_M && within) touching = true;
    // a surface just beside the end: the strut is as short as a bracket gets
    else if (found < gap) [gap, foot] = [Math.max(found, BRACKET_MIN_M), start];
  }
  _solid.geometry.dispose();
  if (touching || gap > BRACKET_MAX_M) return [];
  const along = (size: number, others: number[]) => {
      const sizes = [0, 0, 0];
      sizes[axis] = size;
      [sizes[across[0]], sizes[across[1]]] = others;
      return sizes;
    },
    at = (distance: number) => foot.map((v, i) => (i === axis ? v + way * distance : v)),
    parts: GunPart[] = [
      [boxAt(along(gap, [0.008, 0.008]), at(gap / 2)), trim],
      [boxAt(along(0.004, [0.022, 0.016]), at(gap - 0.002)), trim],
    ],
    aside = foot.map((v, i) => v - from[i]);
  // the crossbar, from the end out to the strut's foot
  if (aside.some(v => v !== 0))
    parts.push([
      boxAt(
        aside.map(v => Math.abs(v) + 0.008),
        foot.map((v, i) => v - aside[i] / 2),
      ),
      trim,
    ]);
  return parts;
}

// ---------- a build, put together ----------

/** A gun's paint, the balls in its glass, the glass, and its muzzle, in the workshop's frame (muzzle -z, top +y). */
interface Assembled {
  paint: GunPart[];
  ammo: GunPart[];
  glass: THREE.BufferGeometry[];
  muzzle: Point;
}

const ammoColours = (id: AmmoId): readonly string[] => AMMOS.find(ammo => ammo.id === id)?.colours ?? [];

function assemble(build: GunBuild): Assembled {
  const b = body(build.body, build.gold),
    // the mounts with the feed's socket where this glass goes
    m: Mounts = { ...b.mounts, feed: (build.feed === GunFeed.TUBE && b.mounts.longFeed) || b.mounts.feed },
    br = barrel(build.barrel, m),
    fd = feed(build.feed, m, ammoColours(build.ammo)),
    pw = power(build.power, m, br.underY),
    st = sight(build.sight, m, br.topY, br.endZ),
    // under the power's nose or just behind the barrel's end, whichever is further forward, level with the power's
    // underside, where the hand clears it; a bracket holds it up to whatever is above
    underAt: Point = [0, pw.bottomY, Math.max(pw.frontZ, br.endZ + 0.03) - 0.01],
    un = under(build.under, underAt[2], underAt[1], m.trim),
    ch = charm(build.charm, m),
    held = [...fittings(m), ...b.parts];
  return {
    paint: [
      ...held,
      ...br.parts,
      ...fd.parts,
      ...pw.parts,
      ...st.parts,
      ...st.feet.flatMap(foot => bracket(foot, Axis.Y, -1, FOOT_REACH_M, [...held, ...br.parts], m.trim)),
      ...(un.parts.length
        ? [...un.parts, ...bracket(underAt, Axis.Y, 1, UNDER_REACH_M, [...held, ...br.parts, ...pw.parts], m.trim)]
        : []),
      ...(fd.hang ? bracket(fd.hang, Axis.X, 1, 0, held, m.trim) : []),
      // an eyelet from the body's side out to where the charm's string starts
      ...(ch.parts.length ? [...ch.parts, ...bracket(m.charm, Axis.X, 1, 0, b.parts, m.trim)] : []),
    ],
    ammo: fd.ammo ?? [],
    glass: fd.glass ? [fd.glass] : [],
    muzzle: [0, m.muzzle[1], br.endZ],
  };
}

// ---------- into the hand ----------

// Where the game's arm meets the gun, in the workshop's frame: preview.html holds the arm (0.14 × 0.16 m, as
// person-body.ts builds it) straight out along +z with its axis at y = -0.045 and the hand from z = 0.01 to 0.11, round
// the grip. The arm's end, ARM_M from the shoulder, is the hand's front: the gun is placed so this point lies there.
const HAND_FRONT_M: Point = [0, -0.045, 0.01];
// one-handed guns are drawn bigger than drafted, so they read at the chase camera's distance, and the long guns too
// (below); the minigun as drafted: its size is its joke
const ONE_HANDED_K = 1.4;
/**
 * the long guns, drafted at 0.6–0.8 m, as long as the box they replace: a rifle about 1 m, which reads as one beside a 2 m
 * body at the hip, where at 0.8 m it was lost against the legs
 */
const LONG_GUN_K = 1.3;
/** the shotgun's short double barrel, drafted at 0.58 m, to about 0.87 m */
const SHOTGUN_K = 1.5;
const HAND_SCALE: Partial<Record<WeaponId, number>> = {
  [WeaponId.ARTPUFFRA]: ONE_HANDED_K,
  [WeaponId.PICKADOLL]: ONE_HANDED_K,
  [WeaponId.KPISTEN]: ONE_HANDED_K,
  [WeaponId.LUFTGEVAR]: LONG_GUN_K,
  [WeaponId.ALGSTUDSARE]: LONG_GUN_K,
  [WeaponId.GULDARTPUFFRA]: LONG_GUN_K,
  [WeaponId.HAGELBOSSA]: SHOTGUN_K,
};

/** A weapon's model, built once: its opaque geometry, its glass (null with none), and its muzzle, in the hand's frame. */
interface GunModel {
  readonly paint: THREE.BufferGeometry;
  readonly glass: THREE.BufferGeometry | null;
  readonly muzzleM: Point;
}
const madeModels = new Map<WeaponId, GunModel>();

const assembled = (weapon: WeaponId): Assembled | null => {
  const build = GUN_BUILDS[weapon];
  return build ? assemble(build) : null;
};

/**
 * A weapon's model in the hand's frame, built once for the page's life, or null for a weapon with no model. The
 * paint is dirtied, merged with the clean balls and its ink baked, all before it is turned into the hand: the hand's
 * front at the origin, the barrel down -y and the gun's top towards -z, which is up while the arm aims.
 */
export function gunModel(weapon: WeaponId): GunModel | null {
  const made = madeModels.get(weapon);
  if (made) return made;
  const gun = assembled(weapon);
  if (!gun) return null;
  const painted = mergeGeo(gun.paint);
  painted.computeBoundingBox();
  dirty(painted, painted.boundingBox as THREE.Box3);
  const paint = gun.ammo.length ? mergeGeometries([painted, mergeGeo(gun.ammo)]) : painted;
  bakeInkEdges(paint, INK_CREASE_DEG);
  const glass = gun.glass.length ? mergeGeometries(gun.glass.map(g => (g.index ? g.toNonIndexed() : g))) : null,
    k = HAND_SCALE[weapon] ?? 1,
    // a turn about x, not a mirror: the workshop's -z (the muzzle) to -y, its +y (the top) to -z
    toHand = new THREE.Matrix4()
      .makeRotationX(-Math.PI / 2)
      .multiply(new THREE.Matrix4().makeScale(k, k, k))
      .multiply(new THREE.Matrix4().makeTranslation(-HAND_FRONT_M[0], -HAND_FRONT_M[1], -HAND_FRONT_M[2]));
  paint.applyMatrix4(toHand);
  glass?.applyMatrix4(toHand);
  paint.computeBoundingSphere();
  const muzzle = new THREE.Vector3(...gun.muzzle).applyMatrix4(toHand),
    model = { paint, glass, muzzleM: [muzzle.x, muzzle.y, muzzle.z] as const };
  madeModels.set(weapon, model);
  return model;
}

/** The weapons with a model here, in the order they are built ahead (buildGunsAhead). */
export const MODELLED_WEAPONS: readonly WeaponId[] = Object.keys(GUN_BUILDS) as WeaponId[];

/**
 * Builds every gun's model ahead of its first look, one each time `later` calls back (an idle moment), so switching
 * weapons doesn't stop a frame: the eight take about 90 ms together on a laptop, up to 20 ms each, and a phone several
 * times that. A look asked for before its turn builds it there and then.
 */
export function buildGunsAhead(later: (next: () => void) => void) {
  const queue = [...MODELLED_WEAPONS],
    step = () => {
      const weapon = queue.shift();
      if (weapon) gunModel(weapon);
      if (queue.length) later(step);
    };
  later(step);
}

// the glass the paintballs wait in, shared by every gun: named so the toon style gives it glass's bands (finishOf)
const glassMat = new THREE.MeshLambertMaterial({
  name: 'gun-glass',
  color: col(GUN_GLASS),
  transparent: true,
  opacity: 0.28,
  depthWrite: false,
});

/**
 * One holder's guns: a model of their own for each weapon, made on its first ask, as lookGun moves a model onto the
 * holder's arm and two holders can't share one. The geometry is shared by everyone (gunModel).
 */
export class GunsInHand {
  private readonly looks = new Map<WeaponId, GunLook | null>();

  constructor(private readonly castsShadow: boolean) {}

  /** The look of `weapon` in this holder's hand, the same object every time, or null for one with no model. */
  look(weapon: WeaponId): GunLook | null {
    const seen = this.looks.get(weapon);
    if (seen !== undefined) return seen;
    const made = gunModel(weapon);
    let look: GunLook | null = null;
    if (made) {
      const model = new THREE.Group(),
        paint = new THREE.Mesh(made.paint, paintMat);
      paint.castShadow = this.castsShadow;
      model.add(paint);
      if (made.glass) model.add(new THREE.Mesh(made.glass, glassMat)); // casts no shadow, as a mesh starts
      look = { model, hold: GunHold.GRIP, muzzleM: made.muzzleM };
    }
    this.looks.set(weapon, look);
    return look;
  }
}

/**
 * The placeholder box in the hand, by weapon: its length and thickness (m), for the weapons with no model (ShotFx.sizeGun,
 * GunBoxes), and the length of the ones that have one
 */
export const GUN_BOX_M: Record<WeaponId, readonly [number, number]> = {
  [WeaponId.ARTPUFFRA]: [0.5, 0.04],
  [WeaponId.PICKADOLL]: [0.3, 0.08],
  [WeaponId.KPISTEN]: [0.55, 0.08],
  [WeaponId.HAGELBOSSA]: [0.65, 0.09],
  [WeaponId.MINIGUN]: [0.75, 0.17],
  [WeaponId.GULDARTPUFFRA]: [0.5, 0.05],
  [WeaponId.LUFTGEVAR]: [0.95, 0.05],
  [WeaponId.ALGSTUDSARE]: [1.1, 0.07],
  [WeaponId.TYSTA_TORA]: [1.42, 0.07], // the Älgstudsare with a suppressor (its look: gunLook, in PickadollDeps)
  [WeaponId.ENTRAHAKEN]: [0.7, 0.09], // a speargun with a winch
  [WeaponId.GRANAT]: [0.14, 0.14],
  [WeaponId.FOTANGLAR]: [0.12, 0.16],
};

/**
 * One holder's placeholder boxes, for the weapons with no model (Entrahaken, the granat, the fotanglar): a box each,
 * sized as the body's (GUN_BOX_M) and held as it is, reaching back past the hand's front, its muzzle at its far end.
 * First person's (GunView), where the body and its box are hidden: no shadow, as your body's box casts one.
 */
export class GunBoxes {
  private readonly looks = new Map<WeaponId, GunLook>();
  private readonly geometry = new THREE.BoxGeometry(1, 1, 1);
  private readonly material = new THREE.MeshLambertMaterial({ color: col(GUN_BOX_COLOUR) });

  constructor() {
    // its ink baked before it is first drawn, or the toon style bakes it then and builds the material's shader again
    bakeInkEdges(this.geometry, INK_CREASE_DEG);
  }

  /** The box for `weapon` in this holder's hand, the same object every time. */
  look(weapon: WeaponId): GunLook {
    const seen = this.looks.get(weapon);
    if (seen) return seen;
    const [lengthM, thickM] = GUN_BOX_M[weapon],
      // the barrel down -y from the hand's front; a thing too short to reach back that far, a granat or the fotanglar,
      // sits in the fist, not behind it
      centreY = Math.min(0, GUN_BEHIND_HAND_M - lengthM / 2),
      model = new THREE.Group(),
      box = new THREE.Mesh(this.geometry, this.material);
    box.scale.set(thickM, lengthM, thickM);
    box.position.set(0, centreY, 0);
    model.add(box);
    const look = { model, hold: GunHold.GRIP, muzzleM: [0, centreY - lengthM / 2, 0] as const };
    this.looks.set(weapon, look);
    return look;
  }
}
