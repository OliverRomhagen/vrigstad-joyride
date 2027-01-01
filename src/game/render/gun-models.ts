// The guns in the hand (#1105): each weapon drawn as its drafted paintball model instead of the placeholder box. A
// build (sim/gun-builds.ts) names a part per slot, which is put together here as the workshop draft does it
// (docs/plans/paintball-pistol/workshop.ts), in realistic shapes, kin of the minigun: slim barrels with sight posts,
// receivers with a trigger and its guard, bolt heads, the smallest of them 4–8 mm (gun-parts.ts; whether any flicker at
// the chase camera's distance is #2400). The sight slot's iron sights stay out, as the bodies and barrels have posts of
// their own, and hoses, slings and strings are thickened (gun-parts.ts). The minigun is a build like the rest, its
// parts (Förrådet's receiver, the rotary barrel, the ammo can) drawn from the draft's six-barrel sketch. Every body has
// the same mounting points and the same two fittings, so any part fits any body; the fittings, clamps and brackets take
// the body maker's trim colour.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { AMMOS, type AmmoId } from '#game/sim/ammo';
import {
  buildKey,
  GUN_BUILDS,
  GunBarrel,
  GunBody,
  type GunBuild,
  GunCharm,
  GunFeed,
  GunMuzzle,
  GunPower,
  GunSight,
  GunSlot,
  GunUnder,
} from '#game/sim/gun-builds';
import { muzzleFits } from '#game/sim/gun-stats';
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
  bolts,
  bothSides,
  box,
  EPA_BLACK,
  EPA_GREEN,
  FIRE_RED,
  GAS_GREEN,
  GAS_STEEL,
  GASOL_BLUE,
  GOLD_LEAF,
  GUN_GLASS,
  GUNMETAL,
  type GunPart,
  grip,
  HOSE_DARK,
  HOSE_R_M,
  HUNTER_GREEN,
  hose,
  IRON,
  JAR_BOTTOM,
  KIOSK_RED,
  KIOSK_TRIM,
  KIOSK_YELLOW,
  LEATHER,
  LENS,
  LGF_ORANGE,
  LGF_RED,
  type Point,
  pistolGrip,
  RUST,
  rodX,
  SHEET,
  SKROT_TRIM,
  STEEL,
  STEEL_LIGHT,
  slab,
  TAPE,
  THIN_R_M,
  TWINE,
  triggerGuard,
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
  /**
   * where the power goes on: on the body's left side, the front of its valve, which the power lies back from, never past
   * the body's front, with x the side's outside where it lies, bevels included, and y its axis, where the biggest power
   * stays inside the body's outline; on the minigun, the nipple on its right at the back, which the power's hose ends in
   */
  port: Point;
  hosed?: boolean; // the power hangs under the barrel on a hose to the port (the minigun's), not clamped to the side
  bottomY: number; // the body's lowest edge, which the minigun's hose runs along
  side: number; // the body's half width (m)
  charm: Point; // where a charm hangs, on the left side
  scope: Point; // where a scope's back end stands: on the rail over the receiver, or on the barrel in front of it
  trim: string; // the maker's trim: fittings, clamps, straps and scope rings
  collarR: number; // the barrel's collar: a band round a slim barrel, hidden in the minigun's drum
  socketR: number; // the glass's socket
}

interface Piece {
  parts: GunPart[];
  ammo?: GunPart[]; // the balls in the glass, kept out of the dirt so they stay bright
  glass?: THREE.BufferGeometry;
}

/** From a part drawn on a socket at the origin, standing up, to the body's feed mount, standing out its way. */
const toFeedMount = ({ at, out }: FeedMount) =>
  new THREE.Matrix4().makeTranslation(...at).multiply(new THREE.Matrix4().makeRotationZ(FEED_TURN_RAD[out]));

// the three fittings every body has, in its trim: a collar the barrel plugs into, a socket the glass stands in, and a
// pad on the left side the power's valve screws into, which on the bench stays on the body when the power floats off;
// the minigun's port is a nipple on its right at the back, facing out, that the hose ends in
const fittings = (m: Mounts): GunPart[] => [
  [tubeZ(m.muzzle[2] + 0.004, m.muzzle[2] - 0.008, m.collarR, m.collarR, m.muzzle[1], 6), m.trim],
  [tubeY(-0.005, 0.005, m.socketR, m.socketR, 0, 6).applyMatrix4(toFeedMount(m.feed)), m.trim],
  m.hosed
    ? [rodX(m.side - 0.004, m.side + 0.006, 0.008, m.port[1], m.port[2]), m.trim]
    : // from the port's face in to the body's side, which the port can stand a little off, clear of bolts and vents
      [
        box(
          -m.side + 0.003 - m.port[0],
          0.014,
          0.014,
          (m.port[0] - 0.002 - m.side + 0.001) / 2,
          m.port[1],
          m.port[2] + POWER_VALVE_M / 2,
        ),
        m.trim,
      ],
];

// ---------- bodies: the maker's piece, its grip and its mounting points ----------

// The guns are the minigun's kin: a narrow receiver taller than it is wide, bolted, in gunmetal, a slim barrel, a grip at
// a real rake under a trigger guard, and the maker's colour as one accent (a frame, a stock, a fore-end), no longer the
// whole gun.

// Kiosken's pistol: a gunmetal slide over a red frame, the barrel in line with the slide's middle, compact and tall
const KIOSK_Y_M = 0.072; // the barrel's axis
const KIOSK_SLIDE: [number, number][] = [
  [0.088, 0.052],
  [0.09, 0.088],
  [0.082, 0.094],
  [-0.086, 0.094],
  [-0.095, 0.086],
  [-0.095, 0.052],
];
function kiosken(paint: (colour: string) => string): Piece & { mounts: Mounts } {
  const y = KIOSK_Y_M;
  return {
    parts: [
      [slab(KIOSK_SLIDE, 0.014, 0.003), paint(GUNMETAL)],
      [box(0.026, 0.024, 0.16, 0, 0.042, -0.01), paint(KIOSK_RED)], // the frame under it
      // the slide's grip grooves at the back, on both sides
      ...[0, 1, 2, 3].map((i): GunPart => [box(0.0295, 0.028, 0.004, 0, y + 0.002, 0.048 + i * 0.009), IRON]),
      [box(0.002, 0.016, 0.03, 0.014, y + 0.01, -0.02), BORE], // the ejection port, on the right
      [box(0.02, 0.008, 0.01, 0, 0.098, 0.074), IRON], // the rear sight
      ...[0, 1, 2].map((i): GunPart => [box(0.02, 0.004, 0.008, 0, 0.028, -0.052 - i * 0.014), IRON]), // a rail under
      ...bolts(
        bothSides([
          [0.013, 0.042, -0.005],
          [0.013, 0.042, 0.055],
        ]),
        STEEL_LIGHT,
      ),
      ...pistolGrip(IRON, paint(KIOSK_RED), KIOSK_YELLOW, 0.032),
      ...triggerGuard(-0.035, 0.032, IRON),
    ],
    mounts: {
      muzzle: [0, y, -0.095],
      // on the right of the slide, on a stand: under it the trigger guard leaves no room
      feed: { at: [0.014, 0.073, -0.012], out: FeedOut.RIGHT }, // the slide's middle, so the jar's lid stays inside it
      port: [-0.017, 0.053, -0.088], // the slide's and frame's left, its front just inside the frame's
      bottomY: 0.03,
      side: 0.014,
      charm: [-0.018, 0.07, 0.06],
      scope: [0, 0.094, 0.07],
      trim: KIOSK_TRIM,
      collarR: 0.012,
      socketR: SIDE_SOCKET_R_M,
    },
  };
}

// Skroten's submachine gun: a grey-blue sheet receiver welded onto a steel lower, a rust-primed well that takes its feed
// where a magazine would go, a charging handle on the left and a collapsed rod stock, stubby
const SKROT_Y_M = 0.081;
function skroten(paint: (colour: string) => string): Piece & { mounts: Mounts } {
  const y = SKROT_Y_M;
  return {
    parts: [
      [box(0.034, 0.034, 0.2, 0, y, -0.005), paint(SHEET)],
      [box(0.03, 0.026, 0.15, 0, 0.052, 0), paint(STEEL)],
      [box(0.036, 0.004, 0.17, 0, 0.065, -0.005), WELD], // the weld between the two
      [box(0.026, 0.024, 0.044, 0, 0.03, -0.048), RUST], // the magazine's well
      [box(0.018, 0.01, 0.012, 0, y + 0.022, 0.085), IRON], // the rear sight
      [box(0.002, 0.005, 0.1, -0.0172, y + 0.006, -0.025), BORE], // the charging handle's slot
      [rodX(-0.017, -0.034, 0.005, y + 0.006, -0.072), STEEL_LIGHT],
      ...bolts(
        bothSides([
          [0.017, y - 0.008, 0.075],
          [0.017, y - 0.008, -0.085],
          [0.015, 0.048, 0.06],
        ]),
        STEEL_LIGHT,
      ),
      // the collapsed stock: two rods back to a butt plate
      // each from the back of its own receiver: the upper ends at 0.095, the lower at 0.075
      ...[
        [y + 0.01, 0.095],
        [0.05, 0.075],
      ].map(([rodY, fromZ]): GunPart => [tubeZ(fromZ, 0.2, 0.0055, 0.0055, rodY), STEEL]),
      [box(0.028, 0.074, 0.01, 0, 0.066, 0.204), IRON],
      ...pistolGrip(IRON, WOOD, RUST, 0.04),
      ...triggerGuard(-0.028, 0.04, IRON),
    ],
    mounts: {
      muzzle: [0, y, -0.105],
      // at the bottom of the rust well, where a magazine would go: on top it stood in the aimed view's middle
      feed: { at: [0, 0.019, -0.05], out: FeedOut.UNDER },
      port: [-0.018, 0.061, -0.075], // the receiver's and lower's left, from the lower's front, under the charging handle
      bottomY: 0.039,
      side: 0.017,
      charm: [-0.021, 0.075, 0.06],
      scope: [0, y + 0.017, -0.03],
      trim: SKROT_TRIM,
      collarR: 0.012,
      socketR: 0.018,
    },
  };
}

// The long guns' stock, Jaktlaget's and Smedjan's: from the receiver's back, a straight comb back to the butt, a slim
// wrist behind the pistol grip and a belly sloping down to the toe. The comb and the belly are drawn in steps, not one
// long edge each: first person measures the gun in boxes round its corners (gun-view.ts), and a long triangle reaching
// from the wrist to the butt crossed its near plane between them, unmeasured
// The comb drops a little towards the butt and the wrist is slim, so the stock reads lighter than the action it holds
const STOCK_COMB = [0.14, 0.21, 0.28, 0.35].map((z): [number, number] => [z, 0.092 - (z - 0.14) * 0.05]),
  STOCK_BELLY = [0.35, 0.28, 0.21, 0.15].map((z): [number, number] => [z, 0.056 - (z - 0.15) * 0.27]);
const STOCK_OUTLINE: [number, number][] = [[0.066, 0.1], ...STOCK_COMB, ...STOCK_BELLY, [0.1, 0.054], [0.066, 0.052]];
const STOCK_HALF_M = 0.011; // narrower than the receivers, as on a real stock
// a stock and what every long gun has on it: the butt plate, the cheek piece on the left, the grip and its guard
const stock = (wood: string, butt: string, gripCheeks: string): GunPart[] => [
  [slab(STOCK_OUTLINE, STOCK_HALF_M, 0.004), wood],
  [box(0.024, 0.082, 0.012, 0, 0.042, 0.356), butt],
  [box(0.004, 0.022, 0.12, -STOCK_HALF_M - 0.001, 0.08, 0.235), wood],
  ...pistolGrip(wood, gripCheeks, butt, 0.05),
  ...triggerGuard(-0.03, 0.05, IRON),
];

// Jaktlaget's hunting rifle: a slim gunmetal receiver with a rail and a bolt handle on the right, bedded in a walnut
// stock whose fore-end runs well out under the barrel
const RIFLE_Y_M = 0.088;
const RIFLE_FORE_END: [number, number][] = [
  [0.068, 0.073],
  [-0.215, 0.079],
  [-0.235, 0.072],
  [-0.228, 0.06],
  [-0.06, 0.052],
  [0.068, 0.05],
];
function jaktlaget(gold: boolean): Piece & { mounts: Mounts } {
  const y = RIFLE_Y_M,
    wood = gold ? GOLD_LEAF : WALNUT,
    muzzleZ = -0.235;
  return {
    parts: [
      ...stock(wood, HUNTER_GREEN, gold ? WALNUT : HUNTER_GREEN),
      [slab(RIFLE_FORE_END, 0.013, 0.004), wood],
      [box(0.024, 0.032, 0.13, 0, y, 0.005), STEEL], // the receiver
      [tubeZ(-0.06, muzzleZ, 0.0085, 0.0085, y), STEEL], // the barrel's start, on the fore-end
      // a short box magazine, clear in front of the guard and a shade lighter than it, so the two read apart
      [box(0.018, 0.05, 0.034, 0, 0.032, -0.078), GUNMETAL],
      // a plain scope base: the scope hides a rail's ridges, which only added clutter round its rings
      [box(0.014, 0.006, 0.112, 0, y + 0.019, 0.006), IRON],
      // baler twine lashing the barrel to the fore-end: Jaktlaget's orange as a repair, not a line under the gun
      [box(0.03, 0.04, 0.012, 0, 0.0765, -0.17), TWINE],
      // the bolt handle, out to the right and turned down, a knob on its end
      [rodX(0.012, 0.032, 0.0045, y + 0.004, 0.055), STEEL_LIGHT],
      [new THREE.IcosahedronGeometry(0.0075, 0).translate(0.034, y - 0.002, 0.055), STEEL_LIGHT],
      [box(0.002, 0.012, 0.045, 0.012, y + 0.004, 0.0), BORE], // the ejection port, on the right
      ...bolts(
        bothSides([
          [0.012, y - 0.008, -0.045],
          [0.012, y - 0.008, 0.045],
        ]),
        STEEL_LIGHT,
      ),
    ],
    mounts: rifleMounts(y, muzzleZ, 0.012, HUNTER_GREEN),
  };
}
// a side socket, hidden behind the side glass's lid in profile (its flats, at r·cos 30°, are inside the lid's rim), so
// no corner shows past the lid on the slimmest receiver
const SIDE_SOCKET_R_M = 0.016;
const rifleMounts = (y: number, muzzleZ: number, side: number, trim: string): Mounts => ({
  muzzle: [0, y, muzzleZ],
  // on the right of the action, so the top is left for a scope
  feed: { at: [side, y, -0.015], out: FeedOut.RIGHT }, // level with the receiver's middle, so the lid stays inside it
  // the left of the receiver and the fore-end under it, behind the magazine: the fore-end further out is too low for it
  port: [-0.017, 0.077, -0.058],
  bottomY: 0.05,
  side,
  charm: [-STOCK_HALF_M - 0.006, 0.055, 0.2],
  scope: [0, 0.108, 0.055],
  trim,
  collarR: 0.0115,
  socketR: SIDE_SOCKET_R_M,
});

// Smedjan's pump gun: a black iron receiver, the magazine's tube under the barrel and a ribbed pump of pale ash round
// it, the ash stock behind
const PUMP_Y_M = 0.092,
  PUMP_MAG_Y_M = 0.054; // just under the lower barrel, touching it, not through it
function smedjan(): Piece & { mounts: Mounts } {
  const y = PUMP_Y_M,
    muzzleZ = -0.21,
    magY = PUMP_MAG_Y_M;
  return {
    parts: [
      ...stock(ASH, IRON, LEATHER),
      [
        slab(
          [
            [0.075, 0.05],
            [0.075, 0.1],
            [0.062, 0.108],
            [-0.045, 0.108],
            [-0.045, 0.05],
          ],
          0.016,
          0.003,
        ),
        IRON,
      ],
      [tubeZ(-0.045, muzzleZ, 0.0095, 0.0095, y), IRON], // the barrel's start
      [tubeZ(-0.045, muzzleZ + 0.012, 0.0085, 0.0085, magY), IRON], // the magazine's tube
      [tubeZ(muzzleZ + 0.012, muzzleZ + 0.004, 0.0105, 0.0105, magY), STEEL_LIGHT], // its cap
      [box(0.012, 0.03, 0.008, 0, (y + magY) / 2, muzzleZ + 0.02), IRON], // the clamp that holds the two
      // the pump, ribbed
      [tubeZ(-0.065, -0.165, 0.0155, 0.0155, magY + 0.002), ASH],
      ...[0, 1, 2, 3, 4].map(
        (i): GunPart => [tubeZ(-0.075 - i * 0.02, -0.079 - i * 0.02, 0.0165, 0.0165, magY + 0.002), LEATHER],
      ),
      [box(0.002, 0.018, 0.04, 0.016, y - 0.002, 0.0), BORE], // the ejection port, on the right
      ...bolts(
        bothSides([
          [0.016, 0.064, 0.0],
          [0.016, 0.064, 0.05],
        ]),
        STEEL_LIGHT,
      ),
      [box(0.006, 0.006, 0.008, 0, 0.111, -0.04), STEEL_LIGHT], // a bead at the receiver's front
    ],
    mounts: { ...rifleMounts(y, muzzleZ, 0.016, IRON), port: [-0.019, 0.074, -0.04] }, // the receiver's left: the pump slides
  };
}

function body(kind: GunBody, gold: boolean): Piece & { mounts: Mounts } {
  const paint = (colour: string) => (gold ? GOLD_LEAF : colour);
  switch (kind) {
    case GunBody.KIOSKEN:
      return kiosken(paint);
    case GunBody.FORRADET:
      return forradet(paint);
    case GunBody.SKROTEN:
      return skroten(paint);
    case GunBody.JAKTLAGET:
      return jaktlaget(gold);
    case GunBody.SMEDJAN:
      return smedjan();
    case GunBody.EPA:
      return epaGanget(paint);
    case GunBody.KARBIN:
      return karbin(paint);
  }
}

// EPA-gänget's semi-auto shotgun: a square black plastic receiver over Smedjan's magazine tube, a long fixed fore-end
// with the gang's green in its vents, the slow-vehicle triangle on the grip, and an open stock of three bars
const EPA_MUZZLE_Z_M = -0.175,
  EPA_FORE_END_Z_M = -0.158, // the fore-end stops short of the muzzle, so the magazine's cap shows in front of it
  // the fore-end: half a millimetre inside the receiver's top, bottom and sides, from its front face, with the same
  // bevel (a slab's bevel grows its outline by its size), so the two read as one block in profile, never overhanging
  EPA_FORE_END_TOP_M = 0.1095,
  EPA_FORE_END_BOTTOM_M = 0.0505,
  EPA_FORE_END_HALF_M = 0.0165,
  EPA_MAG_Y_M = 0.06, // the magazine's tube, higher than Smedjan's, so it stays inside the fore-end and only its cap shows
  EPA_TOE_LIFT_M = 0.02, // the stock's toe, up from where the long guns' would be: the butt ends short of the grip's bottom
  EPA_BOLT_Z_M = 0.05; // the bolt handle's knob
const combY = (z: number) => 0.092 - (z - 0.14) * 0.05; // STOCK_COMB's line
const EPA_COMB_M = 0.016, // the comb bar's height
  EPA_BELLY_M = 0.014; // the belly bar's, from the wrist down to the toe
function epaGanget(paint: (colour: string) => string): Piece & { mounts: Mounts } {
  const y = PUMP_Y_M,
    muzzleZ = EPA_MUZZLE_Z_M,
    magY = EPA_MAG_Y_M,
    toe = EPA_TOE_LIFT_M,
    black = paint(EPA_BLACK),
    // the bars in steps, as the long guns' stock: first person measures the gun round its corners (gun-view.ts)
    comb = [0.075, 0.21, 0.28, 0.35],
    // the belly bar leaves the wrist where it did, and rises towards the toe
    bellyTop = (z: number) => 0.064 - (z - 0.1) * 0.184 + (toe * (z - 0.1)) / 0.25;
  return {
    parts: [
      [
        slab(
          [
            [0.08, 0.05],
            [0.08, 0.11],
            [-0.06, 0.11],
            [-0.06, 0.05],
          ],
          0.017,
          0.002,
        ),
        black,
      ],
      // the ejection port, on the right, the bolt handle in it: behind the feed's socket, as a tube there reaches back to
      // z 0.031 at the knob's height and swallowed it further forward
      [box(0.002, 0.022, 0.05, 0.017, 0.08, EPA_BOLT_Z_M - 0.005), BORE],
      [rodX(0.016, 0.034, 0.0045, 0.08, EPA_BOLT_Z_M), STEEL_LIGHT],
      [new THREE.IcosahedronGeometry(0.009, 0).translate(0.038, 0.08, EPA_BOLT_Z_M), BARE_STEEL],
      [tubeZ(-0.06, muzzleZ, 0.0095, 0.0095, y), IRON], // the barrel's start, through the fore-end, as Smedjan's
      [tubeZ(-0.06, muzzleZ + 0.012, 0.0085, 0.0085, magY), IRON], // the magazine's tube, as Smedjan's
      [tubeZ(muzzleZ + 0.012, muzzleZ + 0.004, 0.0105, 0.0105, magY), STEEL_LIGHT], // its cap
      [
        slab(
          [
            [-0.06, EPA_FORE_END_BOTTOM_M],
            [-0.06, EPA_FORE_END_TOP_M],
            [EPA_FORE_END_Z_M + 0.006, EPA_FORE_END_TOP_M],
            [EPA_FORE_END_Z_M, EPA_FORE_END_TOP_M - 0.006],
            [EPA_FORE_END_Z_M, EPA_FORE_END_BOTTOM_M + 0.006],
            [EPA_FORE_END_Z_M + 0.006, EPA_FORE_END_BOTTOM_M],
          ],
          EPA_FORE_END_HALF_M,
          0.002,
        ),
        black,
      ],
      // four vents each side, slanted, in the gang's green
      ...[-1, 1].flatMap(side =>
        [0, 1, 2, 3].map(
          (i): GunPart => [
            new THREE.BoxGeometry(0.002, 0.01, 0.028)
              .rotateX(0.61)
              .translate(
                side * (EPA_FORE_END_HALF_M + 0.0012),
                (EPA_FORE_END_BOTTOM_M + EPA_FORE_END_TOP_M) / 2,
                -0.08 - i * 0.022,
              ),
            EPA_GREEN,
          ],
        ),
      ),
      // the open stock: a comb bar, a belly bar and the butt's upright, a cheek riser on the comb, a thick recoil pad
      [
        slab(
          [
            ...comb.map((z): [number, number] => [z, combY(z)]),
            ...[...comb].reverse().map((z): [number, number] => [z, combY(z) - EPA_COMB_M]),
          ],
          STOCK_HALF_M,
          0.003,
        ),
        black,
      ],
      [
        slab(
          [
            [0.07, 0.064],
            ...[0.1, 0.21, 0.28, 0.35].map((z): [number, number] => [z, bellyTop(z)]),
            ...[0.35, 0.28, 0.21, 0.1].map((z): [number, number] => [z, bellyTop(z) - EPA_BELLY_M]),
            [0.07, 0.05],
          ],
          STOCK_HALF_M,
          0.003,
        ),
        black,
      ],
      // the upright and the pad, from the comb down to the raised toe
      [box(STOCK_HALF_M * 2, combY(0.34) - 0.004 - toe, 0.02, 0, (combY(0.34) + 0.004 + toe) / 2, 0.34), black],
      [new THREE.BoxGeometry(0.022, 0.012, 0.1).rotateX(0.05).translate(0, combY(0.25) + 0.005, 0.25), black],
      [box(0.026, 0.09 - toe, 0.024, 0, 0.042 + toe / 2, 0.362), HOSE_DARK],
      // its back corner, to the upright: on the belly bar's sides
      ...bolts(bothSides([[STOCK_HALF_M + 0.001, bellyTop(0.324) - EPA_BELLY_M / 2, 0.324]]), STEEL_LIGHT),
      ...pistolGrip(black, HOSE_DARK, EPA_BLACK, 0.05),
      // the slow-vehicle triangle on the grip's cheeks, both sides
      ...slowSign(0.024, 0.061, -0.021, 0.0175),
      ...triggerGuard(-0.03, 0.05, IRON),
    ],
    mounts: {
      // steel fittings: the gang's green on the glass's lid and stand would pass for a green ball's colour
      ...rifleMounts(y, muzzleZ, 0.017, STEEL_LIGHT),
      port: [-0.019, 0.08, -0.15], // the fore-end's left: the receiver's has the charm
      bottomY: 0.04,
      charm: [-0.023, 0.08, 0.05], // on the receiver: the stock is open where the long guns hang theirs
    },
  };
}

/**
 * The slow-vehicle triangle, point up, its base's middle at (z, y): a red border round an orange middle, standing across
 * the gun's middle, thin, and seen from both sides.
 */
function slowSign(sizeM: number, z: number, y: number, throughM = 0): GunPart[] {
  const triangle = (s: number, lift: number): [number, number][] => [
    [z + s / 2, y + lift],
    [z, y + lift + s * 0.866],
    [z - s / 2, y + lift],
  ];
  return [
    [slab(triangle(sizeM, 0), throughM + 0.001, 0.001), LGF_RED],
    [slab(triangle(sizeM * 0.55, sizeM * 0.13), throughM + 0.0018, 0.001), LGF_ORANGE],
  ];
}

// Förrådet's carbine, the storeroom's: a gunmetal upper on an iron lower, a buffer tube and an olive stock behind, the
// magazine under it in front of the guard, and a brass inventory plate on the left that was never signed back
const KARBIN_Y_M = 0.085;
function karbin(paint: (colour: string) => string): Piece & { mounts: Mounts } {
  const y = KARBIN_Y_M;
  return {
    parts: [
      [
        slab(
          [
            [0.075, 0.068],
            [0.075, 0.102],
            [-0.055, 0.102],
            [-0.055, 0.068],
          ],
          0.014,
          0.002,
        ),
        paint(GUNMETAL),
      ],
      [box(0.026, 0.03, 0.12, 0, 0.052, 0.01), IRON], // the lower
      [box(0.024, 0.02, 0.035, 0, 0.032, -0.04), IRON], // the magazine's well
      [box(0.016, 0.006, 0.13, 0, 0.105, 0.01), IRON], // the rail on top
      [box(0.002, 0.014, 0.035, 0.014, y + 0.003, 0.0), BORE], // the ejection port, on the right
      [box(0.002, 0.016, 0.04, -0.0145, 0.09, 0.02), BRASS], // the inventory plate, on the upper's left, over the power
      ...bolts(
        bothSides([
          [0.013, 0.045, -0.03],
          [0.013, 0.045, 0.05],
        ]),
        STEEL_LIGHT,
      ),
      [tubeZ(0.075, 0.24, 0.011, 0.011, 0.082), STEEL], // the buffer tube
      [
        slab(
          [
            [0.17, 0.097],
            [0.255, 0.097],
            [0.265, 0.02],
            [0.235, 0.02],
            [0.17, 0.068],
          ],
          0.013,
          0.003,
        ),
        ARMY,
      ],
      [new THREE.BoxGeometry(0.028, 0.078, 0.01).rotateX(-0.13).translate(0, 0.0585, 0.265), HOSE_DARK], // the butt pad
      ...pistolGrip(IRON, ARMY, IRON, 0.037),
      // shorter than the drafted guard, so its front clears the magazine (or a jar) hanging in front of it
      ...triggerGuard(-0.01, 0.037, IRON),
    ],
    mounts: {
      muzzle: [0, y, -0.055],
      feed: { at: [0, 0.022, -0.04], out: FeedOut.UNDER }, // under the well, as a magazine
      port: [-0.016, 0.058, -0.05], // the lower's left, under the inventory plate, now on the upper
      bottomY: 0.037,
      side: 0.014,
      charm: [-0.019, 0.07, 0.21], // on the stock
      scope: [0, 0.108, 0.06],
      trim: ARMY,
      collarR: 0.012,
      socketR: 0.018,
    },
  };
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
      hosed: true,
      bottomY: y - 0.07,
      side: 0.065,
      charm: [-0.068, 0.06, 0.075],
      // in front of the receiver, at the barrel's axis: under every barrel's top, so a sight stands on the barrel, the
      // drum or a slim one, not at the drum's height over a slim barrel on long struts
      scope: [0, y, -0.246],
      trim: ARMY,
      collarR: 0.02,
      socketR: 0.032,
    },
  };
}

// ---------- barrels ----------

/**
 * A barrel, where it ends, its top for a sight's risers, its underside by the body, which the minigun's power hangs under, and for
 * one with a grip of its own (the rotary's) how far back an under part may go, so it doesn't hang beside that grip.
 */
interface BarrelPiece extends Piece {
  endZ: number;
  topY: number;
  underY: number;
  underMaxZ?: number;
}
function barrel(kind: GunBarrel, m: Mounts): BarrelPiece {
  const [, y, z] = m.muzzle,
    bore = (x: number, r: number, end: number, dy = 0): GunPart => [
      tubeZ(end - 0.0005, end - 0.0015, r, r, y + dy).translate(x, 0, 0),
      BORE,
    ],
    // a slim steel barrel's tip: a muzzle piece a little wider than it, and a front sight post on top
    tip = (r: number, end: number, dy = 0): GunPart[] => [
      [tubeZ(end + MUZZLE_PIECE_M, end, r + 0.003, r + 0.003, y + dy), IRON],
      [box(0.005, 0.01, 0.008, 0, y + dy + r + 0.008, end + 0.012), IRON],
      bore(0, r - 0.002, end, dy),
    ];
  switch (kind) {
    case GunBarrel.ROTARY:
      return rotary(y, z);
    case GunBarrel.PEA: {
      // a slim tube, its peas leaving in a shower
      const end = z - 0.13,
        r = 0.008;
      return {
        parts: [[tubeZ(z, end + MUZZLE_PIECE_M, r, r, y), STEEL], ...tip(r, end)],
        endZ: end,
        topY: y + r,
        underY: y - r,
      };
    }
    case GunBarrel.SHORT: {
      const end = z - 0.12,
        r = 0.0085;
      return {
        parts: [[tubeZ(z, end + MUZZLE_PIECE_M, r, r, y), STEEL], ...tip(r, end)],
        endZ: end,
        topY: y + r,
        underY: y - r,
      };
    }
    case GunBarrel.LONG: {
      const end = z - 0.25,
        r = 0.0075;
      return {
        parts: [[tubeZ(z, end + MUZZLE_PIECE_M, r, r, y), STEEL], ...tip(r, end)],
        endZ: end,
        topY: y + r,
        underY: y - r,
      };
    }
    case GunBarrel.DOUBLE: {
      // two barrels over and under, joined by a rib, each with its choke at the muzzle; the bead on the top one
      const end = z - 0.16,
        r = 0.0095,
        below = -(2 * r + 0.001);
      return {
        parts: [
          ...[0, below].flatMap((dy): GunPart[] => [
            [tubeZ(z, end + MUZZLE_PIECE_M, r, r, y + dy), STEEL],
            [tubeZ(end + MUZZLE_PIECE_M, end, r + 0.0025, r + 0.0025, y + dy), IRON],
            bore(0, r - 0.002, end, dy),
          ]),
          // the block both barrels start from, so the lower one doesn't start out of nothing in front of the body
          [box(0.024, 4 * r + 0.004, 0.014, 0, y + below / 2, z - 0.007), IRON],
          [box(0.006, 0.003, z - end, 0, y + r + 0.0015, (z + end) / 2), IRON], // the rib along the top
          [box(0.005, 0.006, 0.006, 0, y + r + 0.005, end + 0.008), STEEL_LIGHT],
          // the band that holds the two together, halfway
          [box(0.024, 0.044, 0.01, 0, y + below / 2, (z + end) / 2), m.trim],
        ],
        endZ: end,
        topY: y + r,
        underY: y + below - r,
      };
    }
    case GunBarrel.SPRING: {
      const end = z - 0.15,
        r = 0.008;
      return {
        parts: [
          // the rod runs on through the coils, a guide the spring sits on
          [tubeZ(z, end + MUZZLE_PIECE_M, r, r, y), STEEL],
          ...[0, 1, 2, 3].map(
            (i): GunPart => [
              // coils thicker than the draft's, which flickered at the chase camera's distance
              new THREE.TorusGeometry(0.0135, 0.0045, 6, 14).translate(0, y, end + 0.062 - i * 0.014),
              BRASS,
            ],
          ),
          ...tip(r, end),
        ],
        endZ: end,
        topY: y + 0.018,
        underY: y - r,
      };
    }
    case GunBarrel.VENT_RIB:
      return ventRib(y, z);
    case GunBarrel.CARBINE:
      return carbine(y, z);
  }
}

// one long shotgun barrel with a raised rib held over it on posts, a bead on the rib's tip and ports cut behind the
// muzzle; the ports sit on the barrel's upper flanks, either side of the rib, where they show under it
function ventRib(y: number, z: number): BarrelPiece {
  const end = z - VENT_RIB.LENGTH_M,
    r = VENT_RIB.R_M,
    ribY = y + r + VENT_RIB.RIB_RISE_M + 0.002,
    portTurn = 0.6;
  return {
    parts: [
      [tubeZ(z, end + MUZZLE_PIECE_M, r, r, y), STEEL],
      [tubeZ(end + MUZZLE_PIECE_M, end, r + 0.003, r + 0.003, y), IRON],
      [tubeZ(end - 0.0005, end - 0.0015, r - 0.002, r - 0.002, y), BORE],
      [box(0.007, 0.004, z - end, 0, ribY, (z + end) / 2), IRON], // the rib
      ...[0.02, 0.087, 0.153, 0.22].map(
        (along): GunPart => [box(0.005, 0.005, 0.005, 0, y + r + 0.002, z - along), IRON],
      ),
      [box(0.005, 0.005, 0.005, 0, ribY + 0.0045, end + 0.006), STEEL_LIGHT], // the bead
      ...[-1, 1].flatMap(side =>
        [0, 1, 2].map(
          (i): GunPart => [
            new THREE.BoxGeometry(0.006, 0.0015, 0.012)
              .rotateZ(-side * portTurn)
              .translate(
                side * Math.sin(portTurn) * r,
                y + Math.cos(portTurn) * r,
                end + MUZZLE_PIECE_M + 0.01 + i * 0.016,
              ),
            BORE,
          ],
        ),
      ),
    ],
    endZ: end,
    topY: ribY + 0.002,
    underY: y - r,
  };
}

const VENT_RIB = {
  LENGTH_M: 0.24, // from the body, longer than the double's 0.16
  R_M: 0.0095,
  RIB_RISE_M: 0.004, // the gap between the barrel and the rib
};

// the carbine's: a slotted olive handguard with a rail on top, the slim barrel out of it and a flared muzzle brake
function carbine(y: number, z: number): BarrelPiece {
  const [w, h, len] = CARBINE.GUARD_M,
    guardEnd = z - len,
    brakeFrom = guardEnd - CARBINE.BARE_M,
    end = brakeFrom - CARBINE.BRAKE_M;
  return {
    parts: [
      [box(w, h, len, 0, y, z - len / 2), ARMY],
      [box(0.016, 0.005, len, 0, y + h / 2 + 0.0025, z - len / 2), IRON], // the rail strip
      ...[-1, 1].flatMap(side =>
        [0.05, 0.1, 0.15].map((along): GunPart => [box(0.002, 0.008, 0.025, (side * w) / 2, y, z - along), BORE]),
      ),
      [tubeZ(guardEnd, brakeFrom, 0.0075, 0.0075, y), STEEL],
      [tubeZ(brakeFrom, end, 0.0095, 0.012, y), IRON], // the brake
      [tubeZ(end - 0.0005, end - 0.0015, 0.008, 0.008, y), BORE],
    ],
    endZ: end,
    topY: y + h / 2 + 0.005,
    underY: y - h / 2,
  };
}

const CARBINE = {
  GUARD_M: [0.028, 0.03, 0.2] as const, // the handguard's width, height and length, from the body
  BARE_M: 0.03, // the barrel bare between the handguard and the brake
  BRAKE_M: 0.03,
};

const MUZZLE_PIECE_M = 0.018; // a slim barrel's muzzle piece, a little wider than the barrel

// The rotary barrel, from the minigun's sketch: the motor's drum, six barrels on a spindle with bands round them and
// gaffer tape where a band went missing, and a front grip under the drum for the other hand
const ROTARY = {
  DRUM_M: 0.18, // the drum's length, from the body
  DRUM_R_M: 0.08,
  LENGTH_M: 0.82, // from the body to the muzzles
  BARREL_R_M: 0.02, // each barrel's radius: fat, so the bundle reads from the chase camera
  BUNDLE_R_M: 0.06, // the barrels' circle, nearly the drum's width
  GRIP_BLOCK_M: 0.05, // the front grip's block under the drum, along the barrels
  UNDER_GAP_M: 0.02, // between that block and a grip or legs put in front of it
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

function rotary(y: number, z: number): BarrelPiece {
  const drumEnd = z - ROTARY.DRUM_M,
    end = z - ROTARY.LENGTH_M,
    gripZ = z - 0.14, // forward of the minigun's power under the drum, so the two stand apart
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
      [box(0.04, 0.03, ROTARY.GRIP_BLOCK_M, 0, y - 0.085, gripZ), IRON],
      [tubeY(y - 0.21, y - 0.09, 0.017, 0.017, gripZ), HOSE_DARK],
    ],
    endZ: end,
    topY: y + 0.086,
    underY: y - ROTARY.DRUM_R_M,
    underMaxZ: gripZ - ROTARY.GRIP_BLOCK_M / 2 - ROTARY.UNDER_GAP_M,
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
  const glass = standingGlass(kind, m.trim, colours, m.feed.out),
    turn = toFeedMount(m.feed);
  if (m.feed.out === FeedOut.UNDER) turn.premultiply(forwardOfGuard(glass, turn, m));
  const moved = (parts: GunPart[]) => parts.map(([geometry, colour]): GunPart => [geometry.applyMatrix4(turn), colour]),
    parts = moved(glass.parts),
    placed = glass.glass?.applyMatrix4(turn);
  return {
    parts: m.feed.out === FeedOut.RIGHT ? [...parts, ...stand(parts, placed, m)] : parts,
    ammo: glass.ammo && moved(glass.ammo),
    glass: placed,
  };
}

/**
 * A glass hanging under the body reaches back no further than its socket, or a long one (the tube lies along the gun)
 * runs into the trigger guard just behind the well: the move that slides it forward along its socket, so it still
 * stands on it.
 */
function forwardOfGuard(glass: Piece, turn: THREE.Matrix4, m: Mounts) {
  _whole.makeEmpty();
  for (const geometry of [...glass.parts.map(([g]) => g), ...(glass.glass ? [glass.glass] : [])]) {
    geometry.computeBoundingBox();
    _whole.union(_one.copy(geometry.boundingBox as THREE.Box3).applyMatrix4(turn));
  }
  const back = m.feed.at[2] + m.socketR - UNDER_GLASS_BACK_M;
  return new THREE.Matrix4().makeTranslation(0, 0, Math.min(0, back - _whole.max.z));
}

const UNDER_GLASS_BACK_M = 0.002; // how far inside the socket's back edge a glass under it ends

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
  out: FeedOut,
): Piece {
  const filled = ballsIn(colours);
  // sized to sit on the slim receivers: a glass as wide as the body, its balls smaller than the minigun's can's
  switch (kind) {
    case GunFeed.TUBE: {
      const r = 0.013,
        y = r + 0.007,
        half = 0.036;
      return {
        glass: tubeZ(half, -half, r, r, y),
        // no clamps: the stand under it carries the glass, and the patch under a scope was crowded enough
        parts: [
          [tubeZ(half + 0.01, half - 0.002, r + 0.003, r + 0.003, y), trim],
          [tubeZ(-half + 0.002, -half - 0.01, r + 0.003, r + 0.003, y), trim],
        ],
        ammo: filled(
          [0.024, 0, -0.024].map((dz): Point => [0, y - r + SMALL_BALL_R_M + 0.002, dz]),
          SMALL_BALL_R_M,
        ),
      };
    }
    case GunFeed.JAR: {
      // on a side socket the lid is what the profile shows: slimmer and shorter there, so it stays inside a slide's or a
      // receiver's height; on top or underneath the jar keeps its width
      const side = out === FeedOut.RIGHT,
        j = side ? SIDE_JAR : JAR,
        y0 = 0.006,
        y1 = y0 + j.h,
        ring = (y: number, turn: number): Point[] =>
          [0, 1, 2].map((i): Point => {
            const a = turn + (i * Math.PI * 2) / 3;
            return [Math.sin(a) * j.ringR, y, Math.cos(a) * j.ringR];
          });
      return {
        glass: tubeY(y0, y1, j.r, j.r, 0),
        parts: [
          [tubeY(-0.002, y0 + 0.004, j.r + 0.003, j.r + 0.003, 0), STEEL_LIGHT],
          [tubeY(y1 - 0.003, y1 + 0.009, j.r + 0.003, j.r + 0.003, 0), trim],
        ],
        ammo: filled([...ring(y0 + j.layers[0], 0), ...ring(y0 + j.layers[1], Math.PI / 3)], j.ballR),
      };
    }
    case GunFeed.JAM_JAR: {
      if (out === FeedOut.UNDER) return hangingJamJar(colours);
      // screwed in by its lid, the jar standing on it: two big shots
      // its thick bottom, on top, is opaque, so it gets ink and the jar an outline the see-through glass can't give it
      // on a side socket its lid is what the profile shows, so it shrinks to the side jar's width, as the plain jar does
      const j = out === FeedOut.RIGHT ? SIDE_JAM_JAR : JAM_JAR,
        y0 = 0.009,
        y1 = y0 + j.h;
      return {
        glass: tubeY(y0, y1, j.r, j.r, 0),
        parts: [
          [tubeY(-0.002, y0, j.r + 0.003, j.r + 0.003, 0), FIRE_RED],
          [tubeY(y1, y1 + 0.004, j.r, j.r, 0), JAR_BOTTOM],
        ],
        ammo: filled(
          j.layers.map((y, i): Point => [i ? j.lean[0] : -j.lean[0], y0 + y, i ? -j.lean[1] : j.lean[1]]),
          j.ballR,
        ),
      };
    }
    case GunFeed.CURVED_MAG:
      return curvedMag(colours);
  }
}

/**
 * The jam jar for a socket under the body, drawn standing and raked so that, once turned under, it leans towards the
 * muzzle as a magazine does: slimmer and longer than the jar on top, so it reads as the gun's magazine, strapped on
 * front and back, three shots stacked in it and its thick bottom at the far end.
 */
function hangingJamJar(colours: readonly string[]): Piece {
  const { R_M: r, Y0_M: y0, Y1_M: y1, RAKE_RAD } = HANGING_JAR,
    raked = (parts: GunPart[]) => parts.map(([g, colour]): GunPart => [g.rotateX(-RAKE_RAD), colour]),
    strapH = 0.078,
    strapZ = r + 0.002; // on the glass, not in it
  return {
    glass: tubeY(y0, y1, r, r, 0).rotateX(-RAKE_RAD),
    parts: raked([
      [tubeY(-0.002, y0, r + 0.003, r + 0.003, 0), FIRE_RED], // the lid, in the socket
      ...[-strapZ, strapZ].map((z): GunPart => [box(0.005, strapH, 0.004, 0, (y0 + y1) / 2, z), SHEET]),
      [tubeY(y1, y1 + 0.006, r + 0.002, r + 0.002, 0), JAR_BOTTOM],
    ]),
    ammo: raked(
      ballsIn(colours)(
        HANGING_JAR.BALL_YS_M.map((y): Point => [0, y, 0]),
        HANGING_JAR.BALL_R_M,
      ),
    ),
  };
}

const HANGING_JAR = {
  R_M: 0.015,
  Y0_M: 0.009, // the glass starts at the lid's top
  Y1_M: 0.089,
  RAKE_RAD: 0.15, // as the curved magazine's first section
  BALL_R_M: 0.0115,
  BALL_YS_M: [0.022, 0.047, 0.072] as const,
};

/**
 * A curved magazine standing on the socket: three steel sections, each turned a little more towards the muzzle (-z), a
 * base plate on the last, and a window in each section on both sides showing a ball's colour. No glass.
 */
function curvedMag(colours: readonly string[]): Piece {
  const [w, h, d] = CURVED_MAG.SECTION_M,
    parts: GunPart[] = [],
    ammo: GunPart[] = [];
  // each section from where the last one's middle ends, turned about x so its far end leans forward
  const at = new THREE.Vector3(0, CURVED_MAG.INTO_SOCKET_M, 0),
    place = (g: THREE.BufferGeometry, turn: number, up: number) =>
      g.translate(0, up, 0).rotateX(-turn).translate(at.x, at.y, at.z);
  CURVED_MAG.TURNS_RAD.forEach((turn, i) => {
    parts.push([place(new THREE.BoxGeometry(w, h, d), turn, h / 2), IRON]);
    for (const side of [-1, 1])
      ammo.push([
        place(new THREE.BoxGeometry(0.002, 0.02, 0.012).translate((side * (w + 0.001)) / 2, 0, 0), turn, h / 2),
        colours[i % colours.length] ?? IRON,
      ]);
    at.add(new THREE.Vector3(0, CURVED_MAG.STEP_M, 0).applyAxisAngle(X_AXIS, -turn));
  });
  const last = CURVED_MAG.TURNS_RAD[CURVED_MAG.TURNS_RAD.length - 1];
  parts.push([
    place(new THREE.BoxGeometry(w + 0.004, 0.007, d + 0.006), last, h - CURVED_MAG.STEP_M + 0.0025),
    GUNMETAL,
  ]);
  return { parts, ammo };
}

const CURVED_MAG = {
  SECTION_M: [0.02, 0.043, 0.032] as const, // width, height, depth: a touch taller than the step, so the bend has no gaps
  STEP_M: 0.04,
  TURNS_RAD: [0.1, 0.25, 0.4] as const,
  INTO_SOCKET_M: -0.004, // its top sits in the socket
};
const X_AXIS = new THREE.Vector3(1, 0, 0);

const SMALL_BALL_R_M = 0.0095; // a paintball in a slim gun's glass
// the jar's radius, height, its balls' radius and the ring they lie on, and the heights of its two layers of three (m)
const JAR = { r: 0.024, h: 0.05, ballR: SMALL_BALL_R_M, ringR: 0.012, layers: [0.014, 0.032] } as const,
  // on a side socket a glass's lid (its radius and 3 mm of rim) fits inside the slimmest receiver, Jaktlaget's 32 mm
  SIDE_JAR = { r: 0.0125, h: 0.036, ballR: 0.0055, ringR: 0.0065, layers: [0.009, 0.023] } as const,
  // the jam jar's two shots sit a little off its axis (lean: across, along), so they read as loose balls, not a stack
  JAM_JAR = { r: 0.025, h: 0.058, ballR: 0.0125, layers: [0.014, 0.036], lean: [0.004, 0.003] } as const,
  SIDE_JAM_JAR = { r: 0.0125, h: 0.04, ballR: 0.0075, layers: [0.01, 0.027], lean: [0.0025, 0.002] } as const;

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

// ---------- power, clamped to the body's left side ----------

// each power's radius and length (m), without its valve: three shapes, so each reads from across the range. The
// cartridge a slim bullet, the bottle a paintball bottle, the gasol a squat camping-gas can, the biggest by far
const POWER_SHAPE: Record<GunPower, { r: number; len: number }> = {
    [GunPower.CARTRIDGE]: { r: 0.009, len: 0.07 },
    [GunPower.BOTTLE]: { r: 0.014, len: 0.085 },
    [GunPower.GASOL]: { r: 0.021, len: 0.06 },
  },
  // each power's body and valve
  POWER_PAINT: Record<GunPower, [body: string, cap: string]> = {
    [GunPower.CARTRIDGE]: [GAS_STEEL, STEEL],
    [GunPower.BOTTLE]: [GAS_GREEN, BRASS],
    [GunPower.GASOL]: [GASOL_BLUE, BRASS],
  };

const POWER_VALVE_M = 0.012, // the valve block at the power's front: its length
  POWER_VALVE_H_M = 0.014, // and its width and height
  POWER_WHEEL_R_M = 0.005, // the valve's handwheel, on its front face
  POWER_BAND_M = 0.005, // a clamp band's width
  GASOL_SHOULDER_M = 0.01, // the gasol can's shoulder, up from its valve's neck
  // where the minigun's power hangs on a hose, its top: below the barrel's axis, and below a fat barrel's underside
  POWER_DROP_M = 0.022,
  POWER_CLEAR_M = 0.019,
  UNDER_GLASS_HOSE_X_M = 0.05; // the hose's line beside a glass hanging under the body, outside its socket and lid

/**
 * A power. On every body but the minigun it lies along the body's left side, its valve at the front on the body's port
 * and its back end never past the body's front, held by two bands in the maker's trim: the space under the barrel is
 * the under-barrel part's. The minigun's hangs under its drum, on a hose to the nipple at its back.
 */
function power(kind: GunPower, m: Mounts, barrelUnderY: number): Piece {
  const { r, len } = POWER_SHAPE[kind],
    [colour, cap] = POWER_PAINT[kind],
    gasol = kind === GunPower.GASOL;
  if (m.hosed) return hungPower(kind, m, barrelUnderY);
  const [side, y, zFront] = m.port,
    x = side - r - 0.001, // the axis, just clear of the body's side
    zValve = zFront + POWER_VALVE_M,
    z0 = zValve + (gasol ? GASOL_SHOULDER_M : 0), // where the body starts
    z1 = z0 + len,
    along = (a: number, b: number, ra: number, rb: number, segs?: number) =>
      tubeZ(a, b, ra, rb, y, segs).translate(x, 0, 0),
    band = (z: number): GunPart => [
      along(z - POWER_BAND_M / 2, z + POWER_BAND_M / 2, r + 0.0015, r + 0.0015, 8),
      m.trim,
    ],
    parts: GunPart[] = [
      [along(z0, z1, r, r), colour],
      // the valve, a bridge from it into the body's side, where it's screwed in, and a handwheel on its front
      [box(POWER_VALVE_H_M, POWER_VALVE_H_M, POWER_VALVE_M, x, y, (zFront + zValve) / 2), cap],
      // the port stands a little off the body where bolts or vents are in the way: the bridge reaches the body's side
      [box(-m.side + 0.001 - x, 0.008, POWER_VALVE_M, (x - m.side + 0.001) / 2, y, (zFront + zValve) / 2), cap],
      [along(zFront - 0.003, zFront, POWER_WHEEL_R_M, POWER_WHEEL_R_M, 8), IRON],
    ];
  if (gasol)
    parts.push(
      [along(zValve, z0, 0.008, r), colour], // the shoulder, from the valve's neck
      // the rolled rims at both ends, flat: its signature
      // (the back one ends just past the can, so its end and the can's don't share a face and flicker)
      [along(z0, z0 + 0.004, r + 0.0015, r + 0.0015), IRON],
      [along(z1 - 0.004, z1 + 0.0005, r + 0.0015, r + 0.0015), IRON],
      band((z0 + z1) / 2),
    );
  else
    parts.push(
      [along(z1, z1 + r * 0.4, r, r * 0.4), colour], // its back end, rounded off
      band(z0 + len * 0.25),
      band(z0 + len * 0.75),
    );
  return { parts };
}

// the minigun's power, under its drum, on a hose along the body's right to the nipple at its back
function hungPower(kind: GunPower, m: Mounts, barrelUnderY: number): Piece {
  const { r, len } = POWER_SHAPE[kind],
    [colour, cap] = POWER_PAINT[kind],
    [, my, mz] = m.muzzle,
    y = Math.min(my - POWER_DROP_M, barrelUnderY - POWER_CLEAR_M) - r,
    z0 = mz + 0.005,
    z1 = z0 - len,
    zFront = z0 + 0.005,
    zBack = zFront + 0.016,
    yBot = y - Math.max(r * 0.7, POWER_VALVE_H_M / 2),
    yTop = y + Math.max(r * 0.7, POWER_VALVE_H_M / 2),
    alongX = Math.max(m.side + 0.006, m.feed.out === FeedOut.UNDER ? UNDER_GLASS_HOSE_X_M : 0),
    // from the valve's back, low along the body's right edge, onto the nipple at the back, coming in from outside it
    // so the nipple's end shows
    nippleX = m.side + 0.006,
    route: Point[] = [
      [0, y, zBack],
      [0.016, y + 0.006, zBack + 0.014],
      [alongX, m.bottomY + 0.004, m.muzzle[2] + 0.04],
      [Math.max(alongX, nippleX + 0.015), m.bottomY + 0.004, m.port[2] - 0.03],
      [nippleX + 0.015, m.port[1], m.port[2]],
      [nippleX, m.port[1], m.port[2]],
    ];
  return {
    parts: [
      [tubeZ(z0, z1, r, r, y), colour],
      [tubeZ(z1, z1 - r * 0.4, r, r * 0.4, y), colour],
      [tubeZ(z0, zFront, r * 0.6, r * 0.6, y, 8), cap], // the neck, into the valve
      [box(POWER_VALVE_H_M, yTop - yBot, zBack - zFront, 0, y, (zFront + zBack) / 2), cap],
      [hose(route, HOSE_R_M), HOSE_DARK],
      // under the drum the valve holds nothing up: a link up to the barrel, in the trim
      [box(0.008, my - y - r, 0.008, 0, (my + y + r) / 2 - 0.006, z0 - len / 2), m.trim],
    ],
  };
}

// ---------- sights, on the body's scope mount ----------

/** A sight, and its feet: where it stands, for the brackets that reach down from there to the gun. */
function sight(kind: GunSight, m: Mounts, barrelTopY: number, barrelEndZ: number): Piece & { feet: Point[] } {
  // iron sights are a few pixels in play, where they flicker: the game's model leaves them out (the bodies and barrels
  // have their own posts, thick enough to stay)
  if (kind === GunSight.NONE || kind === GunSight.IRON) return { parts: [], feet: [] };
  if (kind === GunSight.HOLO) return holo(m, barrelTopY);
  const [, railY, z0] = m.scope,
    base = Math.max(railY, barrelTopY),
    big = kind === GunSight.SUPER,
    short = kind === GunSight.SHORT_SCOPE, // the air rifle's 3×: shorter than the moose rifle's 8×
    r = big ? 0.014 : 0.0095,
    bell = big ? BRASS : STEEL, // the super scope keeps its brass
    y = base + SCOPE_RISE_M + r,
    z1 = z0 - (big ? 0.2 : short ? 0.09 : 0.13),
    // the front ring stays over the barrel, even where the scope reaches past a short one
    feet: Point[] = [z0 - 0.022, Math.max(z1 + 0.022, barrelEndZ + 0.015)].map((z): Point => [0, base, z]),
    mid = (z0 + z1) / 2;
  return {
    parts: [
      [tubeZ(z0, z1, r, r, y), IRON],
      [tubeZ(z1, z1 - 0.032, r, r + 0.007, y), bell], // the objective's bell
      [tubeZ(z0 + 0.026, z0, r + 0.004, r, y), bell], // the eyepiece
      [tubeZ(z0 + 0.0265, z0 + 0.0275, r + 0.002, r + 0.002, y), LENS], // the lens, at the back
      [tubeY(y + r - 0.002, y + r + 0.007, 0.006, 0.006, mid - 0.006, 8), STEEL], // the turrets
      [rodX(r - 0.002, r + 0.008, 0.006, y, mid - 0.006), STEEL],
      // the rings: a post down to the rail and a band round the tube, in the maker's trim
      ...feet.flatMap(([, , z]): GunPart[] => [
        [box(0.01, y - base, 0.01, 0, (y + base) / 2, z), m.trim],
        [tubeZ(z + 0.006, z - 0.006, r + 0.002, r + 0.002, y, 8), m.trim],
      ]),
      // the super scope shows its lens at the front too, as at the back
      ...(big ? ([[tubeZ(z1 - 0.0325, z1 - 0.0335, r + 0.005, r + 0.005, y), LENS]] as GunPart[]) : []),
    ],
    feet,
  };
}

const SCOPE_RISE_M = 0.013; // low rings: the scope sits on the rail, where it can't read as a second barrel

// a holographic sight: a base on the rail, a housing, an open hood over it and the lens window at its back; one foot,
// under its middle
function holo(m: Mounts, barrelTopY: number): Piece & { feet: Point[] } {
  const [, railY, z0] = m.scope,
    base = Math.max(railY, barrelTopY),
    mid = z0 - 0.02,
    hoodY = base + 0.02, // the housing's top, where the hood stands
    hoodH = 0.022; // a shade under the drafted 26 mm, which stood up like a chimney from the side
  return {
    parts: [
      [box(0.018, 0.008, 0.04, 0, base + 0.004, mid), IRON],
      [box(0.03, 0.012, 0.04, 0, base + 0.014, mid), IRON],
      ...[-1, 1].map((side): GunPart => [box(0.004, hoodH, 0.034, side * 0.013, hoodY + hoodH / 2, mid), IRON]),
      [box(0.03, 0.004, 0.034, 0, hoodY + hoodH - 0.002, mid), IRON],
      [box(0.022, 0.02, 0.002, 0, hoodY + 0.011, mid + 0.016), LENS],
    ],
    feet: [[0, base, mid]],
  };
}

// ---------- under the barrel ----------

function under(kind: GunUnder, z: number, y: number, trim: string): Piece {
  if (kind === GunUnder.NONE) return { parts: [] };
  if (kind === GunUnder.GRIP)
    // a grip for the other hand: a clamp, an olive post hanging from it and a rubber cap on its end
    return {
      parts: [
        [box(0.02, 0.01, 0.02, 0, y, z), trim],
        [tubeY(y - FORE_GRIP_M, y - 0.005, 0.0105, 0.0105, z), ARMY],
        [tubeY(y - FORE_GRIP_M - 0.008, y - FORE_GRIP_M, 0.0125, 0.0125, z), HOSE_DARK],
      ],
    };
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

const FORE_GRIP_M = 0.075; // the fore grip's post, under its clamp

// ---------- charms ----------

/**
 * The suppressor, Tysta Tora's kin (render/kaparen-body.ts): a black iron tube about twice the barrel's width, screwed
 * onto its end with a band in the body maker's trim, gunmetal caps at both ends and the bore in front. As long as a
 * fifth of the long rifle, as his is (m, in the workshop's frame).
 */
const SUPPRESSOR = { LENGTH_M: 0.16, R_M: 0.016, CAP_M: 0.008, BAND_M: 0.01 };

/**
 * A muzzle part on the barrel's end, at `endZ`, and the end of the gun it makes, where the shot now leaves. None on a
 * barrel it doesn't screw onto, which the gun bench can still show while it says the parts won't go together: a
 * suppressor on the double barrel's top bore would cut through the lower one.
 */
function muzzlePart(
  kind: GunMuzzle,
  barrel: GunBarrel,
  y: number,
  endZ: number,
  trim: string,
): Piece & { endZ: number } {
  if (kind === GunMuzzle.NONE || !muzzleFits(kind, barrel)) return { parts: [], endZ };
  const { LENGTH_M: len, R_M: r, CAP_M: cap, BAND_M: band } = SUPPRESSOR,
    end = endZ - len;
  return {
    parts: [
      // the thread's band, where it screws on: wider than every barrel's tip (the vent-rib's 12.5 mm the widest), so it
      // shows as a collar on each
      [tubeZ(endZ + band, endZ, r * 0.85, r * 0.85, y), trim],
      [tubeZ(endZ, endZ - cap, r, r, y), GUNMETAL],
      [tubeZ(endZ - cap, end + cap, r, r, y), IRON],
      [tubeZ(end + cap, end, r, r * 0.9, y), GUNMETAL],
      [tubeZ(end - 0.0005, end - 0.0015, r * 0.4, r * 0.4, y), BORE],
    ],
    endZ: end,
  };
}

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

/** One slot's part of an assembled gun, with the brackets that hold it, in the workshop's frame. */
interface SlotPiece {
  paint: GunPart[];
  ammo: GunPart[];
  glass: THREE.BufferGeometry[];
}

const UNDER_AHEAD_M = 0.09, // the under-barrel part, at most this far in front of the body's muzzle (m)
  // and its top this far below the minigun power's top (POWER_DROP_M, POWER_CLEAR_M), where the hand clears it (m)
  UNDER_DROP_M = 0.028;

/** A gun put together, slot by slot: each part with its brackets, so the gun bench can move one off and back. */
function assembleSlots(build: GunBuild): { slots: Record<GunSlot, SlotPiece>; muzzle: Point } {
  const b = body(build.body, build.gold),
    m = b.mounts,
    br = barrel(build.barrel, m),
    fd = feed(build.feed, m, ammoColours(build.ammo)),
    pw = power(build.power, m, br.underY),
    st = sight(build.sight, m, br.topY, br.endZ),
    // UNDER_AHEAD_M in front of the body, or just behind the barrel's end, whichever is nearer the body, and low enough
    // that the hand clears it; a bracket holds it up to whatever is above. The power is on the side: the space under the
    // barrel is the under-barrel part's alone
    underAt: Point = [
      0,
      Math.min(m.muzzle[1] - POWER_DROP_M, br.underY - POWER_CLEAR_M) - UNDER_DROP_M,
      Math.min(Math.max(m.muzzle[2] - UNDER_AHEAD_M, br.endZ + 0.03) - 0.01, br.underMaxZ ?? Number.POSITIVE_INFINITY),
    ],
    un = under(build.under, underAt[2], underAt[1], m.trim),
    ch = charm(build.charm, m),
    mz = muzzlePart(build.muzzle, build.barrel, m.muzzle[1], br.endZ, m.trim),
    held = [...fittings(m), ...b.parts],
    only = (paint: GunPart[]): SlotPiece => ({ paint, ammo: [], glass: [] });
  return {
    slots: {
      [GunSlot.BODY]: only(held),
      [GunSlot.BARREL]: only(br.parts),
      // a glass that hangs off the body's side is held by a bracket from it
      [GunSlot.FEED]: {
        paint: [...fd.parts, ...(fd.hang ? bracket(fd.hang, Axis.X, 1, 0, held, m.trim) : [])],
        ammo: fd.ammo ?? [],
        glass: fd.glass ? [fd.glass] : [],
      },
      [GunSlot.POWER]: only(pw.parts),
      [GunSlot.SIGHT]: only([
        ...st.parts,
        ...st.feet.flatMap(foot => bracket(foot, Axis.Y, -1, FOOT_REACH_M, [...held, ...br.parts], m.trim)),
      ]),
      [GunSlot.UNDER]: only(
        un.parts.length
          ? [...un.parts, ...bracket(underAt, Axis.Y, 1, UNDER_REACH_M, [...held, ...br.parts], m.trim)]
          : [],
      ),
      // an eyelet from the body's side out to where the charm's string starts
      [GunSlot.CHARM]: only(ch.parts.length ? [...ch.parts, ...bracket(m.charm, Axis.X, 1, 0, b.parts, m.trim)] : []),
      [GunSlot.MUZZLE]: only(mz.parts),
    },
    // the shot leaves from the suppressor's end when one is on, else the barrel's
    muzzle: [0, m.muzzle[1], mz.endZ],
  };
}

function assemble(build: GunBuild): Assembled {
  const { slots, muzzle } = assembleSlots(build),
    pieces = Object.values(slots);
  return {
    paint: pieces.flatMap(p => p.paint),
    ammo: pieces.flatMap(p => p.ammo),
    glass: pieces.flatMap(p => p.glass),
    muzzle,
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
  [WeaponId.REPAN]: LONG_GUN_K,
  [WeaponId.GULDARTPUFFRA]: LONG_GUN_K,
  [WeaponId.HAGELBOSSA]: SHOTGUN_K,
};

/** A weapon's model, built once: its opaque geometry, its glass (null with none), and its muzzle, in the hand's frame. */
interface GunModel {
  readonly paint: THREE.BufferGeometry;
  readonly glass: THREE.BufferGeometry | null;
  readonly muzzleM: Point;
}
// by weapon and build (modelKey): a player's own build of a gun (the gun bench) is a model of its own
const madeModels = new Map<string, GunModel>();
/** A model's key, by weapon and build: the HUD's pictures of it are keyed the same (weapon-icons.ts). */
export const modelKey = (weapon: WeaponId, build: GunBuild) => `${weapon}:${buildKey(build)}`;
// a gun's default build is kept for good; of a player's own builds only the last of each gun, since a refit replaces
// the one before and nothing draws it again: the key of each gun's last own build, by weapon
const fittedKeyByWeapon = new Map<WeaponId, string>();
/** Whether `build` is `weapon`'s default, kept for good, rather than a player's own (the gun bench). */
export const isDefault = (weapon: WeaponId, build: GunBuild) => {
  const standard = GUN_BUILDS[weapon];
  return !!standard && buildKey(standard) === buildKey(build);
};

/**
 * A weapon's model in the hand's frame, as `build` (its default build when left out), built once for the page's life,
 * or null for a weapon with no model. The paint is dirtied, merged with the clean balls and its ink baked, all before it
 * is turned into the hand: the hand's front at the origin, the barrel down -y and the gun's top towards -z, which is up
 * while the arm aims. The weapon sets only its scale in the hand.
 */
export function gunModel(weapon: WeaponId, build: GunBuild | undefined = GUN_BUILDS[weapon]): GunModel | null {
  if (!build) return null;
  const key = modelKey(weapon, build),
    made = madeModels.get(key);
  if (made) return made;
  const gun = assemble(build);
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
  if (!isDefault(weapon, build)) {
    const before = fittedKeyByWeapon.get(weapon),
      old = before === undefined ? undefined : madeModels.get(before);
    if (before !== undefined && old) {
      madeModels.delete(before);
      old.paint.dispose();
      old.glass?.dispose();
    }
    fittedKeyByWeapon.set(weapon, key);
  }
  madeModels.set(key, model);
  return model;
}

/** One slot's part on the gun bench: its paint and its glass (null with none). */
export interface SlotModel {
  readonly paint: THREE.BufferGeometry;
  readonly glass: THREE.BufferGeometry | null;
}

/**
 * A build's parts one slot at a time, for the gun bench: each slot's paint, dirtied as the whole gun would be and its
 * ink baked, and its glass, in the workshop's frame (muzzle -z, top +y) at `weapon`'s size in the hand. A slot with
 * nothing in it is left out. Made anew on every call, so the caller disposes them.
 */
export function gunSlotModels(weapon: WeaponId, build: GunBuild): Partial<Record<GunSlot, SlotModel>> {
  const { slots } = assembleSlots(build),
    k = HAND_SCALE[weapon] ?? 1,
    scale = new THREE.Matrix4().makeScale(k, k, k),
    painted = (Object.entries(slots) as [GunSlot, SlotPiece][]).flatMap(([slot, piece]) =>
      piece.paint.length ? [{ slot, piece, paint: mergeGeo(piece.paint) }] : [],
    ),
    whole = new THREE.Box3();
  for (const p of painted) {
    p.paint.computeBoundingBox();
    whole.union(p.paint.boundingBox as THREE.Box3);
  }
  const out: Partial<Record<GunSlot, SlotModel>> = {};
  for (const { slot, piece, paint: plain } of painted) {
    dirty(plain, whole);
    const paint = piece.ammo.length ? mergeGeometries([plain, mergeGeo(piece.ammo)]) : plain;
    bakeInkEdges(paint, INK_CREASE_DEG);
    const glass = piece.glass.length ? mergeGeometries(piece.glass.map(g => (g.index ? g.toNonIndexed() : g))) : null;
    paint.applyMatrix4(scale);
    glass?.applyMatrix4(scale);
    paint.computeBoundingSphere();
    out[slot] = { paint, glass };
  }
  return out;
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
export const glassMat = new THREE.MeshLambertMaterial({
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
  private readonly looks = new Map<string, GunLook | null>(); // by weapon and build (modelKey), or weapon alone with none
  private readonly fittedKeyByWeapon = new Map<WeaponId, string>(); // each gun's last own build here, as gunModel keeps

  constructor(private readonly castsShadow: boolean) {}

  /**
   * The look of `weapon` as `build` (its default when left out) in this holder's hand, the same object every time for
   * the two, or null for one with no model.
   */
  look(weapon: WeaponId, build: GunBuild | undefined = GUN_BUILDS[weapon]): GunLook | null {
    const key = build ? modelKey(weapon, build) : weapon,
      seen = this.looks.get(key);
    if (seen !== undefined) return seen;
    const made = gunModel(weapon, build);
    let look: GunLook | null = null;
    if (made) {
      const model = new THREE.Group(),
        paint = new THREE.Mesh(made.paint, paintMat);
      paint.castShadow = this.castsShadow;
      model.add(paint);
      if (made.glass) model.add(new THREE.Mesh(made.glass, glassMat)); // casts no shadow, as a mesh starts
      look = { model, hold: GunHold.GRIP, muzzleM: made.muzzleM };
    }
    // a player's own build replaces their last of the same gun, which gunModel has let go of
    if (build && !isDefault(weapon, build)) {
      const before = this.fittedKeyByWeapon.get(weapon);
      if (before !== undefined) this.looks.delete(before);
      this.fittedKeyByWeapon.set(weapon, key);
    }
    this.looks.set(key, look);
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
  [WeaponId.REPAN]: [0.8, 0.08],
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
