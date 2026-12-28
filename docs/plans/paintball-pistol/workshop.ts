// The workshop: a weapon built from parts, one per slot, in any combination (#511). Every body has the same mounting
// points and the same two fittings (a collar the barrel plugs into, a socket the glass stands in), so any part fits
// any body; the fittings, clamps, straps and scope rings take the body maker's trim colour, while a part's own
// signature keeps its colour, so a mix reads as "an EPA gun with a hunter's barrel".
//
// The numbers follow one rule, so any combination is one well-defined weapon: each characteristic belongs to one
// slot, which sets it; other slots only multiply it; the result is capped. A part changes how it shoots; the ammo
// changes what a hit does. The tiers and legendaries of pickadoll-model.ts are default builds: starting points.
// Not in the game: preview.html draws it. A gun points its muzzle towards -z and its top towards +y, in metres,
// with the hand's grip at the origin.
import * as THREE from 'three';
import { mergeGeo } from '../../../src/game/render/models';
import { AMMOS, AmmoId } from '../../../src/game/sim/ammo';
import {
  BALL_R_M,
  BARE_STEEL,
  BEECH,
  BORE,
  BRASS,
  balls,
  box,
  CHROME,
  clampedHose,
  DANS,
  DUCT_TAPE,
  EPA_BLACK,
  FIRE_RED,
  FLAME_ORANGE,
  FLAME_YELLOW,
  FUSE,
  GAS_GREEN,
  GASOL_BLUE,
  GOLD_LEAF,
  GOLD_PEA,
  grip,
  HEADLIGHT,
  HORN,
  HOSE_DARK,
  HOT_WATER_ORANGE,
  HOT_WATER_RIBS,
  HUNTER_GREEN,
  hose,
  KIOSK_RED,
  KIOSK_TRIM,
  KIOSK_YELLOW,
  LACQUER,
  LED_GREEN,
  LENS,
  LIME,
  modelOf,
  OFF_WHITE,
  type Part,
  PINE_GREEN,
  type Point,
  RUBBER,
  RUST,
  SCUFFED_TAPE,
  SHEET,
  SKROT_TRIM,
  STEEL,
  STEEL_LIGHT,
  sidePlate,
  slab,
  slowSign,
  speaker,
  TWINE,
  TYRE,
  trigger,
  tubeY,
  tubeZ,
  WALNUT,
  WELD,
  WHITEWALL,
  WOOD,
} from './pickadoll-model';

// ---------- the numbers: what each slot sets or multiplies ----------

/** A weapon's numbers, as the weapon lab and src/game/sim/shots.ts name them. */
interface Stats {
  auto: boolean; // fires for as long as the trigger is held (the body's)
  coolS: number; // between shots (the body's; power divides it)
  speedMs: number; // muzzle speed (the barrel's; power and sight multiply it)
  pellets: number; // shots per pull (the barrel's)
  spreadRad: number; // each shot leaves within this angle (the body's; barrel and under multiply it)
  massKg: number; // what all a pull's shots weigh together (the body's; the feed multiplies it); split between pellets
  bounces: number; // (the barrel's)
  scope: number; // magnification, 0 for none (the sight's)
  homing: boolean; // curves towards a target at a fixed turn rate (the sight's)
  recoilK: number; // the kick back, ×1 a plain gun's (power and under multiply it)
  capacity: number; // shots in the glass (the feed's)
  reloadS: number; // to fill the glass again (the feed's)
}
type Scaled = 'coolS' | 'speedMs' | 'spreadRad' | 'massKg' | 'recoilK' | 'reloadS';

/** What a part does: numbers it sets (its slot owns them), numbers it multiplies, and a twist in words. */
interface Effect {
  set?: Partial<Stats>;
  times?: Partial<Record<Scaled, number>>;
  twist?: { says: string; token: string };
}

const SPEED_MIN_MS = 8,
  SPEED_MAX_MS = 912, // the Älgstudsare's, the fastest the game has
  PUSH_MAX_NS = 200, // a hit's push (mass × speed): the Älgstudsare's, about
  SPREAD_MIN_RAD = 0.001,
  SLOW_SIGN_MS = 8.3, // 30 km/h: the slow-vehicle sign caps the shots, applied last
  HOMING_TURN_RAD_S = 3; // fast shots barely curve (turn radius v / ω), so homing balances itself

const BASE: Stats = {
  auto: false,
  coolS: 0.35,
  speedMs: 40,
  pellets: 1,
  spreadRad: 0.012,
  massKg: 0.2,
  bounces: 0,
  scope: 0,
  homing: false,
  recoilK: 1,
  capacity: 3,
  reloadS: 0.75,
};

function resolve(effects: Effect[], slowSign: boolean): Stats {
  const stats: Stats = { ...BASE };
  for (const e of effects) Object.assign(stats, e.set);
  for (const e of effects) for (const [field, k] of Object.entries(e.times ?? {})) stats[field as Scaled] *= k;
  stats.speedMs = Math.min(SPEED_MAX_MS, Math.max(SPEED_MIN_MS, stats.speedMs));
  if (slowSign) stats.speedMs = Math.min(stats.speedMs, SLOW_SIGN_MS);
  stats.massKg = Math.min(stats.massKg, PUSH_MAX_NS / stats.speedMs);
  stats.spreadRad = Math.max(SPREAD_MIN_RAD, stats.spreadRad);
  return stats;
}

// ---------- mounting points, shared by every body ----------

/**
 * Which way a body's glass stands out from it, as the game's guns have it (src/game/render/gun-models.ts). On top it sits
 * where a sight would be, which is all you see of it when you aim in first person; on the right it is on the far side
 * from your eye, as the gun is held right of it, on a stand; under the body it hangs like a magazine.
 */
const FeedOut = { TOP: 'top', RIGHT: 'right', UNDER: 'under' } as const;
type FeedOut = (typeof FeedOut)[keyof typeof FeedOut];

/** turns a glass drawn standing on the body's top so it stands out the other way: its up (+y) to +x, or to -y */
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
  trim: string; // the maker's trim: fittings, clamps, straps and scope rings
}

interface Piece {
  parts: Part[];
  ammo?: Part[]; // the balls in the glass, kept out of the dirt so gegga stays bright
  glass?: THREE.BufferGeometry;
  effect: Effect;
}

/** From a part drawn on a socket at the origin, standing up, to the body's feed mount, standing out its way. */
const toFeedMount = ({ at, out }: FeedMount) =>
  new THREE.Matrix4().makeTranslation(...at).multiply(new THREE.Matrix4().makeRotationZ(FEED_TURN_RAD[out]));

// the two fittings every body has, in its trim: a six-sided collar the barrel plugs into, a socket the glass stands in
const fittings = (m: Mounts): Part[] => [
  [tubeZ(m.muzzle[2] + 0.004, m.muzzle[2] - 0.008, 0.02, 0.02, m.muzzle[1], 6), m.trim],
  [tubeY(-0.005, 0.005, 0.032, 0.032, 0, 6).applyMatrix4(toFeedMount(m.feed)), m.trim],
];

// the trigger of a body whose glass hangs in front of it like a magazine, behind the glass's back at `backZ`: the
// blade just behind it, where there is room before the grip, and the guard's bar from the glass back to the grip,
// without the front post the glass stands in for
const TRIGGER_BLADE_LAST_Z = 0.01, // the blade's furthest back, clear of the grip
  GUARD_BACK_Z = 0.023; // where the guard's bar meets the grip
function triggerBehindMagazine(colour: string, backZ: number): Part[] {
  const bladeZ = backZ + 0.01,
    from = backZ - 0.003;
  return [
    ...(bladeZ <= TRIGGER_BLADE_LAST_Z
      ? ([[new THREE.BoxGeometry(0.012, 0.036, 0.01).rotateX(-0.3).translate(0, 0.008, bladeZ), colour]] as Part[])
      : []),
    ...(from < GUARD_BACK_Z
      ? ([[box(0.014, 0.006, GUARD_BACK_Z - from, 0, -0.03, (from + GUARD_BACK_Z) / 2), STEEL]] as Part[])
      : []),
  ];
}

// ---------- the ammo: what a hit does, and the colour of the balls in the glass ----------

const Ammo = { GEGGA: 'gegga', PANG: 'pang', DANS: 'dans', STINK: 'stink' } as const;
type Ammo = (typeof Ammo)[keyof typeof Ammo];
const gameAmmoColours = (id: AmmoId): readonly string[] => AMMOS.find(ammo => ammo.id === id)?.colours ?? [];
const AMMO_COLOURS: Record<Ammo, readonly string[]> = {
  // the game's own: gegga in all its colours, pang's dark grey, dans's pink
  [Ammo.GEGGA]: gameAmmoColours(AmmoId.GEGGA),
  [Ammo.PANG]: gameAmmoColours(AmmoId.PANG),
  [Ammo.DANS]: [DANS],
  // proposed, for the raggare's gas: an olive brown nobody wants on them
  [Ammo.STINK]: ['#7d8a2e', '#5f5a22'],
};

// ---------- bodies: the maker's piece, its grip, its trigger and its mounting points ----------

const Body = {
  KIOSKEN: 'kiosken',
  SKROTEN: 'skroten',
  JAKTLAGET: 'jaktlaget',
  EPA: 'epa',
  RAGGARNA: 'raggarna',
} as const;
type Body = (typeof Body)[keyof typeof Body];

function body(kind: Body, gold: boolean): Piece & { mounts: Mounts; trigger?: string } {
  const paint = (colour: string) => (gold ? GOLD_LEAF : colour);
  switch (kind) {
    case Body.KIOSKEN:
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
          ...trigger(STEEL_LIGHT),
        ],
        mounts: {
          muzzle: [0, 0.066, -0.11],
          // on the right, on a stand above the power's hose: under the body, the hose, its bottle's cap, the grip and
          // the trigger guard leave no room
          feed: { at: [0.03, 0.094, -0.01], out: FeedOut.RIGHT },
          port: [0.026, 0.04, 0.07],
          bottomY: 0.03,
          side: 0.03,
          charm: [-0.034, 0.04, 0.07],
          trim: KIOSK_TRIM,
        },
        effect: { set: { auto: false, coolS: 0.35, spreadRad: 0.012, massKg: 0.2 } },
      };
    case Body.SKROTEN:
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
        // chosen once the glass is known (buildWeapon): behind one hanging under the body, else the usual
        trigger: STEEL_LIGHT,
        mounts: {
          muzzle: [0, 0.068, -0.115],
          // under the body in front of the grip, like a submachine gun's magazine, the trigger behind it; the tube
          // would reach into the grip, and goes on the right
          feed: { at: [0, 0.036, -0.05], out: FeedOut.UNDER },
          longFeed: { at: [0.028, 0.08, -0.01], out: FeedOut.RIGHT },
          port: [0.024, 0.046, 0.08],
          bottomY: 0.036,
          side: 0.028,
          charm: [-0.032, 0.045, 0.075],
          trim: SKROT_TRIM,
        },
        // fires while held, and the spray widens
        effect: { set: { auto: true, coolS: 0.09, spreadRad: 0.018, massKg: 0.12 } },
      };
    case Body.JAKTLAGET:
      return {
        parts: [
          [
            slab(
              [
                [0.36, 0.064],
                [0.13, 0.07],
                [0.05, 0.075],
                [-0.075, 0.075],
                [-0.082, 0.058],
                [-0.072, 0.042],
                [0.07, 0.03],
                [0.36, -0.08],
              ],
              0.02,
              0.006,
            ),
            gold ? GOLD_LEAF : WALNUT,
          ],
          [box(0.038, 0.15, 0.012, 0, -0.008, 0.368), HUNTER_GREEN],
          [tubeZ(0.05, -0.07, 0.016, 0.016, 0.088), STEEL],
          // the sling of baler twine, Jaktlaget's thread
          [
            hose(
              [
                [0, -0.055, 0.29],
                [0.004, -0.13, 0.13],
                [0.004, -0.12, -0.02],
                [0, 0.03, -0.065],
              ],
              0.0045,
            ),
            TWINE,
          ],
          ...grip(gold ? WALNUT : BEECH),
          ...trigger(STEEL_LIGHT),
        ],
        mounts: {
          muzzle: [0, 0.088, -0.07],
          // on the right of the action, beside the barrel's plug, so the top is left for the sight
          feed: { at: [0.016, 0.09, -0.01], out: FeedOut.RIGHT },
          port: [0.014, 0.075, 0.05],
          bottomY: 0.042,
          side: 0.02,
          charm: [-0.024, 0.0, 0.2],
          trim: HUNTER_GREEN,
        },
        // held to the shoulder: slow to fire, steady
        effect: { set: { auto: false, coolS: 0.6, spreadRad: 0.006, massKg: 0.25 } },
      };
    case Body.EPA:
      return {
        parts: [
          [
            slab(
              [
                [0.09, 0.03],
                [0.09, 0.1],
                [0.075, 0.108],
                [-0.09, 0.108],
                [-0.1, 0.095],
                [-0.1, 0.03],
              ],
              0.032,
              0.008,
            ),
            paint(EPA_BLACK),
          ],
          [box(0.068, 0.005, 0.17, 0, 0.034, -0.005), LED_GREEN],
          [box(0.066, 0.014, 0.03, 0, 0.09, 0.05), SCUFFED_TAPE], // scuffed tape
          ...slowSign(0.05, 0.033, 0.05, -0.02),
          ...grip(EPA_BLACK),
          ...trigger(STEEL_LIGHT),
        ],
        mounts: {
          muzzle: [0, 0.07, -0.1],
          // on top: the slow-moving-vehicle sign has the right side
          feed: { at: [0, 0.116, -0.01], out: FeedOut.TOP },
          port: [0.028, 0.04, 0.08],
          bottomY: 0.03,
          side: 0.032,
          charm: [-0.036, 0.04, 0.07],
          trim: LIME,
        },
        effect: {
          set: { auto: true, coolS: 0.12, spreadRad: 0.025, massKg: 0.12 },
          twist: { says: 'loud: heard from far off', token: 'loud' },
        },
      };
    case Body.RAGGARNA: {
      const frontZ = -0.2,
        flame = (x: number): Part[] => {
          const tongues = (k: number, y0: number): [number, number][] => [
            [frontZ + 0.02, y0],
            [frontZ + 0.02, y0 + 0.04 * k],
            [-0.08, y0 + 0.042 * k],
            [-0.04, y0 + 0.028 * k],
            [-0.01, y0 + 0.036 * k],
            [0.02, y0 + 0.02 * k],
            [0.05, y0 + 0.022 * k],
            [0.02, y0 + 0.008 * k],
            [-0.03, y0 + 0.006 * k],
          ];
          return [
            [sidePlate(tongues(1, 0.05), x), FLAME_ORANGE],
            [sidePlate(tongues(0.55, 0.057), x + (x < 0 ? -0.001 : 0.001)), FLAME_YELLOW],
          ];
        };
      return {
        parts: [
          [
            slab(
              [
                [0.085, 0.03],
                [0.09, 0.1],
                [0.04, 0.11],
                [frontZ + 0.01, 0.1],
                [frontZ, 0.085],
                [frontZ, 0.035],
              ],
              0.034,
              0.006,
            ),
            paint(LACQUER),
          ],
          ...flame(0.034),
          ...flame(-0.034),
          // the headlights, and the bumper below the muzzle
          ...[-1, 1].flatMap((side): Part[] => [
            [tubeZ(frontZ + 0.002, frontZ - 0.008, 0.012, 0.012, 0.09).translate(side * 0.022, 0, 0), CHROME],
            [tubeZ(frontZ - 0.008, frontZ - 0.01, 0.008, 0.008, 0.09).translate(side * 0.022, 0, 0), HEADLIGHT],
          ]),
          [box(0.08, 0.012, 0.014, 0, 0.034, frontZ - 0.006), CHROME],
          ...grip(HORN),
          ...trigger(CHROME),
        ],
        mounts: {
          muzzle: [0, 0.062, frontZ],
          // on top, through the bonnet like a hot rod's blower
          feed: { at: [0, 0.11, -0.03], out: FeedOut.TOP },
          port: [0.03, 0.042, 0.075],
          bottomY: 0.03,
          side: 0.034,
          charm: [-0.038, 0.09, 0.06],
          trim: CHROME,
        },
        // heavy: slow, and every hit pushes hard
        effect: { set: { auto: false, coolS: 0.5, spreadRad: 0.02, massKg: 0.48 } },
      };
    }
  }
}

// ---------- barrels: how fast shots leave, and how many ----------

const Barrel = {
  SHORT: 'short',
  LONG: 'long',
  DOUBLE: 'double',
  BUNDLE: 'bundle',
  BELL: 'bell',
  SPRING: 'spring',
  TAILPIPES: 'tailpipes',
  SPEAKER: 'speaker',
  MOPED_PIPE: 'moped-pipe',
  BURP_HORN: 'burp-horn',
  MUFFLER: 'muffler',
} as const;
type Barrel = (typeof Barrel)[keyof typeof Barrel];

function barrel(kind: Barrel, m: Mounts): Piece & { endZ: number; topY: number } {
  const [, y, z] = m.muzzle,
    bore = (x: number, r: number, end: number, dy = 0): Part => [
      tubeZ(end - 0.0005, end - 0.0015, r, r, y + dy).translate(x, 0, 0),
      BORE,
    ];
  switch (kind) {
    case Barrel.SHORT: {
      const end = z - 0.12;
      return {
        parts: [[tubeZ(z, end, 0.015, 0.015, y), STEEL], bore(0, 0.011, end)],
        endZ: end,
        topY: y + 0.015,
        effect: { set: { speedMs: 40 } },
      };
    }
    case Barrel.LONG: {
      const end = z - 0.36;
      return {
        parts: [
          [tubeZ(z, end, 0.011, 0.011, y), STEEL],
          [tubeZ(end + 0.02, end - 0.004, 0.015, 0.015, y), STEEL_LIGHT],
          bore(0, 0.007, end - 0.004),
        ],
        endZ: end,
        topY: y + 0.011,
        effect: { set: { speedMs: 255 }, times: { spreadRad: 0.6 } },
      };
    }
    case Barrel.DOUBLE: {
      const end = z - 0.14;
      return {
        parts: [
          ...[-0.013, 0.013].flatMap((x): Part[] => [
            [tubeZ(z, end, 0.012, 0.012, y).translate(x, 0, 0), STEEL],
            bore(x, 0.008, end),
          ]),
          [box(0.058, 0.03, 0.01, 0, y, end + 0.016), m.trim],
        ],
        endZ: end,
        topY: y + 0.012,
        effect: { set: { speedMs: 60, pellets: 2 } },
      };
    }
    case Barrel.BUNDLE: {
      const end = z - 0.11,
        spots = [
          [0, 0.013],
          [-0.012, -0.008],
          [0.012, -0.008],
        ] as const;
      return {
        parts: [
          ...spots.flatMap(([x, dy]): Part[] => [
            [tubeZ(z, end, 0.011, 0.011, y + dy).translate(x, 0, 0), STEEL],
            bore(x, 0.007, end, dy),
          ]),
          [tubeZ(end + 0.022, end + 0.01, 0.03, 0.03, y + 0.001), BRASS],
          [tubeZ(z - 0.012, z - 0.024, 0.03, 0.03, y + 0.001), BRASS],
        ],
        endZ: end,
        topY: y + 0.03,
        effect: {
          set: { speedMs: 120 },
          times: { coolS: 0.5 },
          twist: { says: 'slow to start, then relentless', token: 'spin-up' },
        },
      };
    }
    case Barrel.BELL: {
      const end = z - 0.13;
      return {
        parts: [
          [tubeZ(z, end + 0.05, 0.016, 0.016, y), STEEL],
          [tubeZ(end + 0.05, end, 0.016, 0.042, y, 16), BRASS],
          [tubeZ(end - 0.0005, end - 0.0015, 0.036, 0.036, y, 16), BORE],
        ],
        endZ: end,
        topY: y + 0.016,
        effect: { set: { speedMs: 50, pellets: 8, spreadRad: 0.09 } },
      };
    }
    case Barrel.SPRING: {
      const end = z - 0.15;
      return {
        parts: [
          // the rod runs on through the coils, a guide the spring sits on
          [tubeZ(z, end + 0.001, 0.015, 0.015, y), STEEL],
          ...[0, 1, 2, 3].map(
            (i): Part => [
              new THREE.TorusGeometry(0.019, 0.0035, 6, 14).translate(0, y, end + 0.046 - i * 0.014),
              BRASS,
            ],
          ),
          bore(0, 0.011, end + 0.001),
        ],
        endZ: end,
        topY: y + 0.022,
        effect: { set: { speedMs: 45, bounces: 12 } },
      };
    }
    case Barrel.TAILPIPES: {
      const end = z - 0.08;
      return {
        parts: [-1, 1].flatMap((side): Part[] => [
          [tubeZ(z, end, 0.011, 0.014, y).translate(side * 0.016, 0, 0), CHROME],
          [tubeZ(end - 0.0005, end - 0.0015, 0.01, 0.01, y).translate(side * 0.016, 0, 0), BORE],
        ]),
        endZ: end,
        topY: y + 0.014,
        effect: {
          set: { speedMs: 70, pellets: 2 },
          twist: { says: 'a burnout of smoke where you stand', token: 'muzzle:smoke' },
        },
      };
    }
    case Barrel.SPEAKER: {
      const end = z - 0.1;
      return {
        parts: [
          [tubeZ(z, end + 0.03, 0.02, 0.02, y), EPA_BLACK],
          [box(0.07, 0.07, 0.03, 0, y, end + 0.015), EPA_BLACK],
          ...speaker(0.028, 0, y, end),
        ],
        endZ: end,
        topY: y + 0.035,
        effect: {
          set: { speedMs: 18 },
          twist: { says: 'a slow wave that grows and goes through', token: 'pierce grow' },
        },
      };
    }
    case Barrel.MOPED_PIPE: {
      // a two-stroke's expansion chamber, swelling and narrowing, with a chrome stinger
      const end = z - 0.2;
      return {
        parts: [
          [tubeZ(z, z - 0.05, 0.012, 0.028, y, 10), EPA_BLACK],
          [tubeZ(z - 0.05, z - 0.13, 0.028, 0.028, y, 10), EPA_BLACK],
          [tubeZ(z - 0.13, z - 0.18, 0.028, 0.012, y, 10), EPA_BLACK],
          [tubeZ(z - 0.18, end, 0.008, 0.008, y), CHROME],
          bore(0, 0.005, end),
        ],
        endZ: end,
        topY: y + 0.028,
        effect: {
          set: { speedMs: 150 },
          times: { coolS: 0.8 },
          twist: { says: 'a two-stroke scream with every shot', token: 'loud' },
        },
      };
    }
    case Barrel.BURP_HORN: {
      // two chrome trumpets: the shots come out as a burp
      const end = z - 0.12;
      return {
        parts: [-1, 1].flatMap((side): Part[] => [
          [tubeZ(z, end + 0.04, 0.008, 0.008, y).translate(side * 0.014, 0, 0), CHROME],
          [tubeZ(end + 0.04, end, 0.008, 0.026, y, 12).translate(side * 0.014, 0, 0), CHROME],
          [tubeZ(end - 0.0005, end - 0.0015, 0.022, 0.022, y, 12).translate(side * 0.014, 0, 0), BORE],
        ]),
        endZ: end,
        topY: y + 0.026,
        effect: {
          set: { speedMs: 25, pellets: 2, spreadRad: 0.05 },
          twist: { says: 'every shot is a burp people flinch from', token: 'flinch' },
        },
      };
    }
    case Barrel.MUFFLER: {
      // a rusty muffler off a wreck: quiet
      const end = z - 0.15;
      return {
        parts: [
          [tubeZ(z, z - 0.02, 0.012, 0.012, y), STEEL],
          [box(0.05, 0.05, 0.12, 0, y, z - 0.08), RUST],
          [tubeZ(z - 0.14, end, 0.01, 0.01, y), STEEL],
          bore(0, 0.007, end),
        ],
        endZ: end,
        topY: y + 0.025,
        effect: {
          set: { speedMs: 90 },
          twist: { says: 'quiet: heard only up close', token: 'quiet' },
        },
      };
    }
  }
}

// ---------- the ammo glass: what it holds, on the body's feed mount ----------

const Feed = {
  TUBE: 'tube',
  JAR: 'jar',
  GUMBALL: 'gumball',
  BOTTLE: 'bottle',
  CASSETTE: 'cassette',
  JAM_JAR: 'jam-jar',
  WHITEWALL: 'whitewall',
} as const;
type Feed = (typeof Feed)[keyof typeof Feed];

/** A glass on the body's feed mount: drawn standing on a socket at the origin, then turned to the mount. */
function feed(kind: Feed, m: Mounts, colours: readonly string[]): Piece {
  const glass = standingGlass(kind, m, colours),
    turn = toFeedMount(m.feed),
    moved = (parts: Part[]) => parts.map(([geometry, colour]): Part => [geometry.applyMatrix4(turn), colour]),
    parts = moved(glass.parts),
    placed = glass.glass?.applyMatrix4(turn);
  return {
    ...glass,
    parts: m.feed.out === FeedOut.RIGHT ? [...parts, ...stand(parts, placed, m)] : parts,
    ammo: glass.ammo && moved(glass.ammo),
    glass: placed,
  };
}

const _whole = new THREE.Box3(),
  _one = new THREE.Box3();

// a glass out on the side rests on a stand, so it doesn't hang off the body by its socket: a shelf in the maker's trim
// from inside the body's side out under the glass's far end, as deep as the glass but no deeper than STAND_DEEP_M
function stand(parts: Part[], glass: THREE.BufferGeometry | undefined, m: Mounts): Part[] {
  boxOf(parts, glass);
  if (_whole.isEmpty()) return [];
  const x0 = m.feed.at[0] - STAND_INTO_M,
    x1 = _whole.max.x,
    y = _whole.min.y - STAND_THICK_M / 2,
    depth = Math.min(_whole.max.z - _whole.min.z, STAND_DEEP_M);
  return [[box(x1 - x0, STAND_THICK_M, depth, (x0 + x1) / 2, y, (_whole.min.z + _whole.max.z) / 2), m.trim]];
}

// the box round a glass's parts and its glass, into _whole
function boxOf(parts: Part[], glass?: THREE.BufferGeometry): THREE.Box3 {
  _whole.makeEmpty();
  for (const geometry of [...parts.map(([g]) => g), ...(glass ? [glass] : [])]) {
    geometry.computeBoundingBox();
    _whole.union(_one.copy(geometry.boundingBox as THREE.Box3));
  }
  return _whole;
}

const STAND_THICK_M = 0.006,
  STAND_DEEP_M = 0.05,
  STAND_INTO_M = 0.006; // into the body's side, so it reads as bolted on

/** A glass standing on a socket at the origin, its top up (+y), before it is turned to the body's feed mount. */
function standingGlass(kind: Feed, m: Mounts, colours: readonly string[]): Piece {
  const deckY = 0,
    deckZ = 0,
    filled = (spots: readonly Point[], radiusM = BALL_R_M) =>
      spots.flatMap((spot, i) => balls([spot], colours[i % colours.length], radiusM)),
    holds = (capacity: number, reloadK = 1): Effect => ({ set: { capacity, reloadS: 0.25 * capacity * reloadK } });
  switch (kind) {
    case Feed.TUBE: {
      const r = 0.02,
        y = deckY + r + 0.009;
      return {
        glass: tubeZ(deckZ + 0.06, deckZ - 0.06, r, r, y),
        parts: [
          [tubeZ(deckZ + 0.072, deckZ + 0.058, r + 0.003, r + 0.003, y), m.trim],
          [tubeZ(deckZ - 0.058, deckZ - 0.072, r + 0.003, r + 0.003, y), m.trim],
          ...[0.035, -0.035].map((dz): Part => [box(0.03, 0.016, 0.012, 0, deckY + 0.005, deckZ + dz), STEEL_LIGHT]),
        ],
        ammo: filled([0.034, 0, -0.034].map((dz): Point => [0, y - r + BALL_R_M + 0.002, deckZ + dz])),
        effect: holds(3),
      };
    }
    case Feed.JAR: {
      const r = 0.036,
        y0 = deckY + 0.008,
        y1 = y0 + 0.07,
        ring = (y: number, turn: number): Point[] =>
          [0, 1, 2].map((i): Point => {
            const a = turn + (i * Math.PI * 2) / 3;
            return [Math.sin(a) * 0.018, y, deckZ + Math.cos(a) * 0.018];
          });
      return {
        glass: tubeY(y0, y1, r, r, deckZ),
        parts: [
          [tubeY(deckY - 0.002, y0 + 0.006, r + 0.004, r + 0.004, deckZ), STEEL_LIGHT],
          [tubeY(y1 - 0.004, y1 + 0.012, 0.04, 0.04, deckZ), m.trim],
        ],
        ammo: filled([...ring(y0 + 0.022, 0), ...ring(y0 + 0.046, Math.PI / 3)]),
        effect: holds(6),
      };
    }
    case Feed.GUMBALL: {
      const r = 0.052,
        y = deckY + 0.062;
      return {
        glass: new THREE.SphereGeometry(r, 14, 10).translate(0, y, deckZ),
        parts: [
          [tubeY(deckY - 0.002, y - r + 0.012, 0.026, 0.03, deckZ), STEEL_LIGHT],
          [tubeY(y - r + 0.008, y - r + 0.02, 0.036, 0.036, deckZ), BRASS],
          [tubeY(y + r - 0.012, y + r + 0.004, 0.03, 0.026, deckZ), BRASS],
          [
            new THREE.CylinderGeometry(0.012, 0.012, 0.006, 10)
              .rotateZ(Math.PI / 2)
              .translate(0.04, y - r + 0.014, deckZ),
            BRASS,
          ],
          [box(0.004, 0.004, 0.025, 0.045, y - r + 0.014, deckZ + 0.012), BRASS],
        ],
        ammo: filled(
          (
            [
              [-0.02, -0.024, -0.012],
              [0.014, -0.027, -0.018],
              [0.0, -0.028, 0.018],
              [-0.026, -0.012, 0.014],
              [0.028, -0.014, 0.008],
              [0.004, -0.004, -0.004],
              [-0.012, 0.004, -0.028],
              [0.018, 0.008, 0.024],
              [-0.016, 0.014, 0.012],
            ] as Point[]
          ).map(([x, dy, dz]): Point => [x, y + dy, deckZ + dz]),
        ),
        effect: holds(9),
      };
    }
    case Feed.BOTTLE: {
      // a PET bottle upside down in a red cap: cheap to fill
      const y0 = deckY + 0.02,
        y1 = y0 + 0.08;
      return {
        glass: new THREE.LatheGeometry(
          [
            [0.009, y0 - 0.014],
            [0.022, y0],
            [0.022, y1],
            [0, y1],
          ].map(([r, y]) => new THREE.Vector2(r, y)),
          12,
        ).translate(0, 0, deckZ),
        parts: [[tubeY(deckY - 0.004, y0 - 0.012, 0.012, 0.012, deckZ), FIRE_RED]],
        ammo: filled([y0 + 0.016, y0 + 0.04, y0 + 0.062].map((y, i): Point => [i === 1 ? 0.004 : -0.003, y, deckZ])),
        effect: holds(3, 0.5),
      };
    }
    case Feed.CASSETTE: {
      const y = deckY + 0.034;
      return {
        glass: box(0.012, 0.064, 0.1, 0, y, deckZ),
        parts: [
          [box(0.02, 0.012, 0.11, 0, deckY + 0.002, deckZ), CHROME],
          [box(0.013, 0.018, 0.1, 0, y + 0.024, deckZ), HORN],
          ...[-0.025, 0.025].map(
            (dz): Part => [
              new THREE.CylinderGeometry(0.011, 0.011, 0.014, 10)
                .rotateZ(Math.PI / 2)
                .translate(0, y + 0.004, deckZ + dz),
              OFF_WHITE,
            ],
          ),
        ],
        ammo: filled(
          [-0.04, -0.012, 0.012, 0.04].map((dz): Point => [0, y - 0.02, deckZ + dz]),
          0.005,
        ),
        effect: { ...holds(4), twist: { says: 'plays a tune as it fires', token: 'sound:tape' } },
      };
    }
    case Feed.JAM_JAR: {
      // screwed in by its lid, the jar standing on it: two big shots
      const r = 0.03,
        y0 = deckY + 0.012,
        y1 = y0 + 0.07;
      return {
        glass: tubeY(y0, y1, r, r, deckZ),
        parts: [[tubeY(deckY - 0.002, y0, r + 0.003, r + 0.003, deckZ), FIRE_RED]],
        ammo: filled(
          [y0 + 0.02, y0 + 0.05].map((y, i): Point => [i ? 0.006 : -0.005, y, deckZ + (i ? -0.004 : 0.004)]),
          0.018,
        ),
        effect: { ...holds(2), times: { massKg: 2 } },
      };
    }
    case Feed.WHITEWALL: {
      // a whitewall tyre on its side, resting on the socket's rim (0.032 m out, 0.005 m up), the ammo in a glass hub
      // that stands in the socket: big, and slow to fill
      const y = deckY + 0.005 + Math.sqrt(0.018 ** 2 - (0.045 - 0.032) ** 2);
      return {
        glass: tubeY(deckY + 0.004, y + 0.012, 0.024, 0.024, deckZ, 14),
        parts: [
          [new THREE.TorusGeometry(0.045, 0.018, 8, 18).rotateX(Math.PI / 2).translate(0, y, deckZ), TYRE],
          [new THREE.TorusGeometry(0.042, 0.005, 6, 18).rotateX(Math.PI / 2).translate(0, y + 0.016, deckZ), WHITEWALL],
        ],
        ammo: filled(
          [0, 1, 2, 3, 4].map((i): Point => {
            const a = (i * Math.PI * 2) / 5;
            return [Math.cos(a) * 0.012, y, deckZ + Math.sin(a) * 0.012];
          }),
          0.009,
        ),
        effect: holds(12, 1.5),
      };
    }
  }
}

// ---------- power: what drives the shots, under the barrel ----------

const Power = {
  CARTRIDGE: 'cartridge',
  BOTTLE: 'bottle',
  EXTINGUISHER: 'extinguisher',
  GASOL: 'gasol',
  ENERGY: 'energy',
  HOT_WATER: 'hot-water',
} as const;
type Power = (typeof Power)[keyof typeof Power];

const HOSE_CLEAR_M = 0.018; // the hose's half-thickness, and a little air

function power(kind: Power, m: Mounts, glassHalfWidthM = 0): Piece & { frontZ: number; bottomY: number } {
  const [, my, mz] = m.muzzle,
    r = { cartridge: 0.014, bottle: 0.02, extinguisher: 0.02, gasol: 0.024, energy: 0.017, 'hot-water': 0.024 }[kind],
    len = { cartridge: 0.08, bottle: 0.1, extinguisher: 0.11, gasol: 0.07, energy: 0.08, 'hot-water': 0.1 }[kind],
    y = my - 0.034 - r,
    z0 = mz + 0.005,
    z1 = z0 - len,
    // outside a glass hanging under the body (glassHalfWidthM), clear of it by the hose's thickness
    alongX = Math.max(m.side + 0.006, m.feed.out === FeedOut.UNDER ? glassHalfWidthM + HOSE_CLEAR_M : 0),
    // the hose: from the valve, low along the body's right edge, under the flanks' paint, into the port at the back
    route = (from: Point): Point[] => [
      from,
      [0.016, y + 0.006, z0 + 0.024],
      [alongX, m.bottomY + 0.004, m.muzzle[2] + 0.04],
      [alongX, m.bottomY + 0.004, m.port[2] - 0.03],
      m.port,
    ],
    // a figure-8 strap in the trim: a ring round the power, and a link up to the barrel
    strap: Part[] = [
      [new THREE.TorusGeometry(r + 0.003, 0.003, 6, 14).translate(0, y, z0 - len / 2), m.trim],
      [box(0.008, my - y - r, 0.008, 0, (my + y + r) / 2 - 0.006, z0 - len / 2), m.trim],
    ],
    valve: Point = [0.012, y, z0 + 0.014],
    bottle = (colour: string, cap: string): Part[] => [
      [tubeZ(z0, z1, r, r, y), colour],
      [new THREE.SphereGeometry(r, 12, 6).translate(0, y, z1), colour],
      [tubeZ(z0, z0 + 0.018, r * 0.6, r * 0.6, y, 8), cap],
    ],
    piece = (parts: Part[], effect: Effect, frontZ = z1 - r): ReturnType<typeof power> => ({
      parts: [...parts, ...strap],
      effect,
      frontZ,
      bottomY: y - r,
    });
  switch (kind) {
    case Power.CARTRIDGE:
      return piece([...bottle(BARE_STEEL, STEEL), ...clampedHose(route(valve), HOSE_DARK, m.trim)], {
        times: { speedMs: 0.8 },
      });
    case Power.BOTTLE:
      return piece([...bottle(GAS_GREEN, BRASS), ...clampedHose(route(valve), HOSE_DARK, m.trim)], {});
    case Power.EXTINGUISHER:
      return piece(
        [
          ...bottle(FIRE_RED, STEEL),
          [box(0.012, 0.012, 0.03, 0, y + r + 0.004, z0 - 0.02), RUBBER],
          ...clampedHose(route(valve), HOSE_DARK, m.trim),
        ],
        { times: { coolS: 1 / 1.5, speedMs: 0.9 } },
      );
    case Power.GASOL:
      return piece([...bottle(GASOL_BLUE, BRASS), ...clampedHose(route(valve), HOSE_DARK, m.trim)], {
        twist: { says: 'the first shot after a rest hits twice as hard', token: 'charge' },
      });
    case Power.ENERGY:
      // two energy-drink cans taped side by side, drunk through a bendy straw: very fast, and it kicks
      return piece(
        [
          ...[-1, 1].flatMap((side): Part[] => [
            [tubeZ(z0, z1, r, r, y).translate(side * (r + 0.001), 0, 0), side < 0 ? LIME : EPA_BLACK],
            [tubeZ(z1, z1 - 0.004, r * 0.85, r * 0.85, y).translate(side * (r + 0.001), 0, 0), BARE_STEEL],
          ]),
          [tubeZ(z0 - len * 0.35, z0 - len * 0.55, r + 0.003, r + 0.003, y).scale(2.1, 1, 1), DUCT_TAPE],
          ...clampedHose(route([0.012, y, z0 + 0.006]), OFF_WHITE, DUCT_TAPE, 0.003),
        ],
        { times: { coolS: 1 / 3, speedMs: 0.7, recoilK: 2 } },
        z1,
      );
    case Power.HOT_WATER:
      // a rubber hot-water bottle, bulging with gas: the shots float
      return piece(
        [
          [
            new THREE.SphereGeometry(1, 12, 8).scale(0.034, r, len / 2).translate(0, y, (z0 + z1) / 2),
            HOT_WATER_ORANGE,
          ],
          ...[-0.02, 0, 0.02].map(
            (dz): Part => [box(0.07, 0.003, 0.004, 0, y + r * 0.7, (z0 + z1) / 2 + dz), HOT_WATER_RIBS],
          ),
          // the valve reaches into the bottle's neck
          [tubeZ(z0 - 0.004, z0 + 0.018, 0.008, 0.008, y, 8), RUBBER],
          ...clampedHose(route(valve), RUBBER, m.trim),
        ],
        { times: { speedMs: 0.8 }, twist: { says: 'the shots float on the gas', token: 'gravity:low' } },
        z1,
      );
  }
}

// ---------- sights: on the barrel, just in front of the body ----------

export const Sight = { NONE: 'none', IRON: 'iron', TOY: 'toy', SCOPE: 'scope', SUPER: 'super' } as const;
type Sight = (typeof Sight)[keyof typeof Sight];

/** A sight, and its feet: where it stands on the barrel, for the risers that reach down to it. */
function sight(kind: Sight, m: Mounts, barrelTopY: number, barrelEndZ: number): Piece & { feet: Point[] } {
  const z0 = m.muzzle[2] - 0.016;
  if (kind === Sight.NONE) return { parts: [], effect: {}, feet: [] };
  if (kind === Sight.IRON)
    return {
      parts: [
        [box(0.018, 0.012, 0.008, 0, barrelTopY + 0.006, z0), STEEL],
        [box(0.004, 0.014, 0.01, 0, barrelTopY + 0.007, barrelEndZ + 0.02), STEEL],
      ],
      effect: {},
      feet: [
        [0, barrelTopY, z0],
        [0, barrelTopY, barrelEndZ + 0.02],
      ],
    };
  const big = kind === Sight.SUPER,
    toy = kind === Sight.TOY,
    r = big ? 0.016 : toy ? 0.011 : 0.009,
    rise = 0.026, // tall rings, so a scope never reads as a second barrel
    y = barrelTopY + rise + r,
    z1 = z0 - (big ? 0.2 : toy ? 0.09 : 0.12),
    tube = toy ? KIOSK_RED : STEEL,
    ends = toy ? KIOSK_YELLOW : BRASS,
    // the front ring stays over the barrel, even where the scope reaches past a short one
    feet: Point[] = [z0 - 0.025, Math.max(z1 + 0.025, barrelEndZ + 0.015)].map((z): Point => [0, barrelTopY, z]);
  return {
    parts: [
      [tubeZ(z0, z1, r, r, y), tube],
      [tubeZ(z1, z1 - 0.03, r, r + 0.008, y), ends],
      [tubeZ(z0 + 0.02, z0, r + 0.005, r, y), ends],
      [tubeZ(z0 + 0.0205, z0 + 0.0215, r + 0.002, r + 0.002, y), LENS], // the lens, at the back
      ...feet.flatMap(([, , z]): Part[] => [
        [box(0.008, y - barrelTopY, 0.012, 0, (y + barrelTopY) / 2, z), m.trim],
        [new THREE.TorusGeometry(r + 0.002, 0.003, 6, 14).translate(0, y, z), m.trim],
      ]),
      // the super scope's aerial, a pea on its tip: its shots find their way
      ...(big
        ? ([
            [tubeY(y + r - 0.002, y + r + 0.09, 0.0025, 0.0015, z1 + 0.04, 6), BRASS],
            [new THREE.IcosahedronGeometry(0.008, 1).translate(0, y + r + 0.096, z1 + 0.04), GOLD_PEA],
          ] as Part[])
        : []),
    ],
    effect: big
      ? { set: { scope: 6, homing: true }, times: { speedMs: 0.8 } }
      : toy
        ? { set: { scope: 1.5 }, twist: { says: 'a plastic toy scope: it fogs up', token: 'scope-fog' } }
        : { set: { scope: 2 } },
    feet,
  };
}

// ---------- under the barrel: legs or a front grip, at the front of the power ----------

export const Under = { NONE: 'none', LEGS: 'legs', FRONT_GRIP: 'front-grip' } as const;
type Under = (typeof Under)[keyof typeof Under];

function under(kind: Under, z: number, y: number, trim: string): Piece {
  switch (kind) {
    case Under.NONE:
      return { parts: [], effect: {} };
    case Under.LEGS:
      return {
        parts: [
          ...[-1, 1].map(
            (side): Part => [
              hose(
                [
                  [side * 0.008, y, z],
                  [side * 0.06, y - 0.12, z - 0.03],
                ],
                0.005,
              ),
              STEEL,
            ],
          ),
          [box(0.03, 0.012, 0.014, 0, y - 0.002, z), trim],
        ],
        effect: {
          times: { recoilK: 0.3 },
          twist: { says: 'rest it on something; you walk slower aiming', token: 'aim-slow' },
        },
      };
    case Under.FRONT_GRIP:
      return {
        parts: [
          [tubeY(y - 0.085, y, 0.015, 0.013, z), WOOD],
          [tubeY(y - 0.093, y - 0.085, 0.017, 0.017, z), trim],
        ],
        effect: { times: { spreadRad: 0.8 } },
      };
  }
}

// ---------- charms: what hangs off it, and its twist ----------

export const Charm = {
  NONE: 'none',
  DICE: 'dice',
  PINE: 'pine',
  COIN: 'coin',
  SLOW_SIGN: 'slow-sign',
  SMALLARE: 'smallare',
  DUCK_CALL: 'duck-call',
} as const;
type Charm = (typeof Charm)[keyof typeof Charm];

function charm(kind: Charm, m: Mounts): Piece {
  const [x, y, z] = m.charm,
    string = (to: Point, colour = OFF_WHITE, radiusM = 0.0012): Part => [
      hose([[x, y, z], [(x + to[0]) / 2 - 0.004, (y + to[1]) / 2, (z + to[2]) / 2 + 0.006], to], radiusM),
      colour,
    ];
  switch (kind) {
    case Charm.NONE:
      return { parts: [], effect: {} };
    case Charm.DICE:
      return {
        parts: [
          string([x - 0.012, y - 0.07, z + 0.004]),
          [
            new THREE.BoxGeometry(0.022, 0.022, 0.022)
              .rotateY(0.5)
              .rotateX(0.3)
              .translate(x - 0.014, y - 0.086, z + 0.012),
            OFF_WHITE,
          ],
          [
            new THREE.BoxGeometry(0.022, 0.022, 0.022)
              .rotateY(-0.3)
              .rotateZ(0.4)
              .translate(x - 0.008, y - 0.11, z - 0.006),
            EPA_BLACK,
          ],
        ],
        effect: { twist: { says: 'every shot rolls a random ammo: no choosing', token: 'ammo:random' } },
      };
    case Charm.PINE:
      return {
        parts: [
          string([x - 0.006, y - 0.03, z], OFF_WHITE, 0.001),
          [
            sidePlate(
              [
                [z, y - 0.03],
                [z + 0.015, y - 0.05],
                [z + 0.01, y - 0.05],
                [z + 0.02, y - 0.07],
                [z + 0.014, y - 0.07],
                [z + 0.02, y - 0.085],
                [z - 0.02, y - 0.085],
                [z - 0.014, y - 0.07],
                [z - 0.02, y - 0.07],
                [z - 0.01, y - 0.05],
                [z - 0.015, y - 0.05],
              ],
              x - 0.006,
              0.003,
            ),
            PINE_GREEN,
          ],
        ],
        effect: { twist: { says: 'your own shots never get you', token: 'immune:own' } },
      };
    case Charm.COIN:
      return {
        parts: [
          string([x - 0.006, y - 0.07, z], BARE_STEEL, 0.0015),
          [
            new THREE.CylinderGeometry(0.013, 0.013, 0.003, 12).rotateZ(Math.PI / 2).translate(x - 0.006, y - 0.084, z),
            BRASS,
          ],
        ],
        effect: { twist: { says: 'one shot in 20 comes out three times the size', token: 'jackpot:1/20' } },
      };
    case Charm.SLOW_SIGN:
      return {
        // flat on the body's side, a plate rather than a charm on a string
        parts: slowSign(0.05, -m.side - 0.001, y - 0.02, z - 0.04),
        effect: { twist: { says: 'its shots crawl at 30 km/h', token: `speed-cap:${SLOW_SIGN_MS}` } },
      };
    case Charm.SMALLARE:
      // four firecrackers on a fuse, hung like a bunch of keys
      return {
        parts: [
          string([x - 0.008, y - 0.055, z], FUSE),
          ...[0, 1, 2, 3].map(
            (i): Part => [
              tubeY(y - 0.085, y - 0.055, 0.006, 0.006, z + (i - 1.5) * 0.013, 8).translate(x - 0.008, 0, 0),
              KIOSK_RED,
            ],
          ),
        ],
        effect: { twist: { says: 'every hit pops like a firecracker', token: 'pop' } },
      };
    case Charm.DUCK_CALL:
      // a wooden duck call on baler twine
      return {
        parts: [
          string([x - 0.006, y - 0.052, z], TWINE, 0.0015),
          [tubeZ(z + 0.03, z - 0.02, 0.009, 0.006, y - 0.06, 10).translate(x - 0.006, 0, 0), BEECH],
          [tubeZ(z + 0.034, z + 0.03, 0.011, 0.011, y - 0.06, 10).translate(x - 0.006, 0, 0), HUNTER_GREEN],
        ],
        effect: { twist: { says: 'blow it and people turn to look', token: 'lure' } },
      };
  }
}

// ---------- the grit: dirt painted into the vertex colours once, when it's built ----------

// a repeatable 0..1 from a position, for blotches: the same place always gets the same dirt
const hash = (x: number, y: number, z: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Darkens a merged geometry's colours: grime low down, wear where the hand goes, blotches here and there. `bounds` is
 * the whole gun's, so a piece built on its own gets the dirt it would have as part of the gun.
 */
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

// ---------- a build, its model and its card ----------

/** One part per slot, and the ammo loaded. */
interface Build {
  body: Body;
  gold: boolean;
  barrel: Barrel;
  feed: Feed;
  power: Power;
  sight: Sight;
  under: Under;
  charm: Charm;
  ammo: Ammo;
}

/** The card's lines: the resolved weapon in a player's words. */
function describe(stats: Stats, twists: { says: string }[]): string[] {
  const perSecond = 1 / stats.coolS,
    push = stats.massKg * stats.speedMs;
  return [
    stats.auto ? 'Fires while you hold the trigger' : 'One shot a pull',
    `${stats.pellets === 1 ? 'One shot' : `${stats.pellets} shots`} at ${Math.round(stats.speedMs * 3.6)} km/h`,
    `${perSecond >= 10 ? Math.round(perSecond) : perSecond.toFixed(1)} pulls a second`,
    `Spread ${((stats.spreadRad * 180) / Math.PI).toFixed(1)}°`,
    `A push of ${Math.round(push)} N·s a pull`,
    ...(stats.bounces ? [`Bounces ${stats.bounces} times`] : []),
    `Holds ${stats.capacity}, ${stats.reloadS.toFixed(1)} s to fill`,
    ...(stats.scope ? [`Looks ${stats.scope}× closer`] : []),
    ...(stats.homing ? ['Shots curve towards a target'] : []),
    ...(stats.recoilK !== 1 ? [stats.recoilK > 1 ? 'Kicks hard' : 'Hardly kicks'] : []),
    ...twists.map(t => t.says.charAt(0).toUpperCase() + t.says.slice(1)),
  ];
}

// ---------- brackets: what holds a hanging part to the gun ----------

const BRACKET_MIN_M = 0.002, // a smaller gap is a touch, and needs no bracket
  BRACKET_MAX_M = 0.12, // a longer one finds nothing worth hanging from
  UNDER_REACH_M = 0.013, // the half width of a front grip's top, and about a pair of legs' block
  FOOT_REACH_M = 0.004; // the half width of a sight's foot
/** The axis a bracket runs along, as an index into a point. */
const Axis = { X: 0, Y: 1 } as const;
type Axis = (typeof Axis)[keyof typeof Axis];
// where else to look, beside a bracket's end (m, along the two other axes, the first of x, y and z, then the second):
// either side of the gap between two turns of a spring, and either side of the gap between two barrels side by side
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

/** A box `sizes` big, its middle at `at`. */
const boxAt = (sizes: number[], at: number[]) => box(sizes[0], sizes[1], sizes[2], at[0], at[1], at[2]);

/**
 * A strut and a saddle in the maker's trim, from a part's end at `from` along `axis`, `way` (1 or -1), to the first
 * surface of `hosts`, where the part would otherwise float; nothing where it already touches. Any part fits any body,
 * so a part placed for one barrel can end up over or under nothing on another: as a village gunsmith would, the
 * workshop bridges it. It touches already when a ray within `reachM` of the end's middle, inside the end itself, finds a
 * surface closer than BRACKET_MIN_M, or starts inside a host; a ray further out only says where a strut could reach.
 * When the nearest surface is found beside the end rather than in line with it, a crossbar turns the strut into an L.
 * Each ray starts a millimetre back, so an end that lies on a surface finds that surface.
 */
function bracket(from: Point, axis: Axis, way: 1 | -1, reachM: number, hosts: Part[], trim: string): Part[] {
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
    // a surface met from behind: the ray began inside a host, such as a sight's foot standing in a bell's flare, so the
    // end is held there, and a ray beside it says nothing of where a strut could reach
    if (hit.face && hit.face.normal.dot(_way) > 0) touching ||= within;
    else if (found < BRACKET_MIN_M && within) touching = true;
    // a surface just beside the end, such as the top of one of two barrels with the end over the gap between them: the
    // strut is as short as a bracket gets, rather than reaching on to a surface further out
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
    parts: Part[] = [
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

/** A slot whose part is built as a piece of its own; the ammo isn't one, its balls are in the glass. */
type PieceSlot = Exclude<keyof typeof SLOTS, 'ammo'>;

/**
 * Where each slot's piece goes when a build is pulled apart (m, at full spread), away from the body and clear of the
 * others: the barrel forwards, the glass and the sight up, the power out to the right where its hose goes in, and the
 * charm up and back over the hand, since on its own side, the left, the arm would hide it. The body stays put.
 */
export const APART_M: Record<PieceSlot, Point> = {
  body: [0, 0, 0],
  barrel: [0, 0, -0.15],
  feed: [0, 0.12, 0.02],
  power: [0.14, 0, 0.06],
  sight: [0, 0.22, -0.08],
  under: [0, -0.13, -0.06],
  charm: [-0.05, 0.07, 0.13],
};

/** Moves each piece of a built weapon out along its slot's direction: 0 is the gun together, 1 fully apart. */
export function pullApart(model: THREE.Group, amount: number) {
  for (const piece of model.children) {
    const [x, y, z] = APART_M[piece.name as PieceSlot];
    piece.position.set(x * amount, y * amount, z * amount);
  }
}

/**
 * The model of a build, the card's lines, and the weapon lab's console line that would build it. The model holds a
 * group for each slot's part, named for its slot (`pullApart` moves them), with the body's fittings in the body's;
 * an empty slot has none. In the game a weapon would be merged into one mesh again: the pieces are for looking.
 */
export function buildWeapon(build: Build): {
  model: THREE.Group;
  partsBySlot: Partial<Record<PieceSlot, Part[]>>;
  lines: string[];
  recipe: string;
} {
  const b = body(build.body, build.gold),
    // the mounts with the feed's socket where this glass goes
    m: Mounts = { ...b.mounts, feed: (build.feed === Feed.TUBE && b.mounts.longFeed) || b.mounts.feed },
    br = barrel(build.barrel, m),
    fd = feed(build.feed, m, AMMO_COLOURS[build.ammo]),
    glassBox = boxOf(fd.parts, fd.glass).clone(),
    bodyParts = [
      ...b.parts,
      ...(b.trigger
        ? m.feed.out === FeedOut.UNDER
          ? triggerBehindMagazine(b.trigger, glassBox.max.z)
          : trigger(b.trigger)
        : []),
    ],
    pw = power(build.power, m, Math.max(glassBox.max.x, -glassBox.min.x)),
    st = sight(build.sight, m, br.topY, br.endZ),
    // under the power's nose or just behind the barrel's end, whichever is further forward, level with the power's
    // underside, where the hand clears it; a bracket holds it up to whatever is above
    underAt: Point = [0, pw.bottomY, Math.max(pw.frontZ, br.endZ + 0.03) - 0.01],
    un = under(build.under, underAt[2], underAt[1], m.trim),
    ch = charm(build.charm, m),
    pieces = [b, br, fd, pw, st, un, ch],
    stats = resolve(
      pieces.map(p => p.effect),
      build.charm === Charm.SLOW_SIGN,
    ),
    twists = pieces.flatMap(p => (p.effect.twist ? [p.effect.twist] : [])),
    model = new THREE.Group(),
    bounds = new THREE.Box3(),
    bySlot: [PieceSlot, Piece][] = [
      ['body', { ...b, parts: [...fittings(m), ...bodyParts] }],
      ['barrel', br],
      ['feed', fd],
      ['power', pw],
      [
        'sight',
        {
          ...st,
          parts: [
            ...st.parts,
            ...st.feet.flatMap(foot =>
              bracket(foot, Axis.Y, -1, FOOT_REACH_M, [...fittings(m), ...bodyParts, ...br.parts], m.trim),
            ),
          ],
        },
      ],
      [
        'under',
        {
          ...un,
          parts: un.parts.length
            ? [
                ...un.parts,
                ...bracket(
                  underAt,
                  Axis.Y,
                  1,
                  UNDER_REACH_M,
                  [...fittings(m), ...bodyParts, ...br.parts, ...pw.parts],
                  m.trim,
                ),
              ]
            : [],
        },
      ],
      // an eyelet from the body's side out to where the charm's string starts; the slow-vehicle sign has no string
      [
        'charm',
        {
          ...ch,
          parts:
            ch.parts.length && build.charm !== Charm.SLOW_SIGN
              ? [...ch.parts, ...bracket(m.charm, Axis.X, 1, 0, bodyParts, m.trim)]
              : ch.parts,
        },
      ],
    ];
  // each slot's parts and glass, apart, for the floater check (floaters.ts); the ammo lies loose in the glass
  const partsBySlot: Partial<Record<PieceSlot, Part[]>> = {};
  for (const [slot, piece] of bySlot) {
    if (!piece.parts.length) continue;
    partsBySlot[slot] = [...piece.parts, ...(piece.glass ? [[piece.glass, ''] as Part] : [])];
    const built = modelOf({ name: slot, parts: piece.parts, glass: piece.glass ?? new THREE.BufferGeometry() }).model,
      gun = built.children[0] as THREE.Mesh;
    built.name = slot;
    gun.geometry.computeBoundingBox();
    bounds.union(gun.geometry.boundingBox as THREE.Box3);
    // the ammo, bright and clean, in a mesh of its own beside the piece's
    if (piece.ammo?.length) built.add(new THREE.Mesh(mergeGeo(piece.ammo), gun.material));
    model.add(built);
  }
  for (const piece of model.children) dirty((piece.children[0] as THREE.Mesh).geometry, bounds);
  // before the tokens, so the console line says legendary as the card does
  if (build.gold) twists.push({ says: 'gold leaf: a legendary', token: 'legendary' });
  const tokens = [
    stats.auto ? 'spray' : 'single',
    `speed:${Math.round(stats.speedMs)}`,
    `cool:${stats.coolS.toFixed(2)}`,
    `pellets:${stats.pellets}`,
    `spread:${stats.spreadRad.toFixed(3)}`,
    `mass:${(stats.massKg / stats.pellets).toFixed(3)}`,
    ...(stats.bounces ? [`bounce:${stats.bounces}`] : []),
    ...(stats.scope ? [`scope:${stats.scope}`] : []),
    ...(stats.homing ? [`homing:${HOMING_TURN_RAD_S}`] : []),
    ...(stats.recoilK !== 1 ? [`recoil:${stats.recoilK}`] : []),
    `capacity:${stats.capacity}`,
    ...twists.map(t => t.token),
  ];
  return {
    model,
    partsBySlot,
    lines: describe(stats, twists),
    recipe: `weapon new min-puffra ${build.ammo} ${tokens.join(' ')}`,
  };
}

/** Each slot, its parts in the order the workshop lists them, and what each is called there. */
export const SLOTS = {
  body: {
    name: 'Body',
    parts: { kiosken: 'Kiosken', skroten: 'Skroten', jaktlaget: 'Jaktlaget', epa: 'EPA-gänget', raggarna: 'Raggarna' },
  },
  barrel: {
    name: 'Barrel',
    parts: {
      short: 'Short',
      long: 'Long',
      double: 'Double',
      bundle: 'Bundle of three',
      bell: 'Brass bell',
      spring: 'Spring',
      tailpipes: 'Tailpipes (Raggarna)',
      'burp-horn': 'Burp horn (Raggarna)',
      speaker: 'Speaker (EPA)',
      'moped-pipe': 'Moped pipe (EPA)',
      muffler: 'Muffler (Skroten)',
    },
  },
  feed: {
    name: 'Ammo glass',
    parts: {
      tube: 'Tube',
      jar: 'Jar',
      gumball: 'Gumball glass',
      bottle: 'PET bottle',
      cassette: 'Cassette',
      'jam-jar': 'Jam jar',
      whitewall: 'Whitewall drum',
    },
  },
  power: {
    name: 'Power',
    parts: {
      cartridge: 'Gas cartridge',
      bottle: 'Gas bottle',
      extinguisher: 'Fire extinguisher',
      gasol: 'Gasol bottle',
      energy: 'Energy drinks',
      'hot-water': 'Hot-water bottle',
    },
  },
  sight: {
    name: 'Sight',
    parts: { none: 'None', iron: 'Iron sights', toy: 'Toy scope (Kiosken)', scope: 'Scope', super: 'Super scope' },
  },
  under: { name: 'Under the barrel', parts: { none: 'None', legs: 'Legs', 'front-grip': 'Front grip' } },
  charm: {
    name: 'Charm',
    parts: {
      none: 'None',
      dice: 'Fuzzy dice',
      pine: 'Pine tree',
      coin: 'Scratch coin',
      'slow-sign': 'Slow-vehicle sign',
      smallare: 'Smällare',
      'duck-call': 'Duck call',
    },
  },
  ammo: { name: 'Ammo', parts: { gegga: 'Gegga', pang: 'Pang', dans: 'Dans', stink: 'Stink (proposed)' } },
} as const;

const preset = (parts: Omit<Build, 'gold' | 'under' | 'charm' | 'sight'> & Partial<Build>): Build => ({
  gold: false,
  sight: Sight.NONE,
  under: Under.NONE,
  charm: Charm.NONE,
  ...parts,
});

/**
 * The default builds: the drafts' tiers and legendaries, rebuilt from parts. A starting point to change, not a level.
 */
export const DEFAULT_BUILDS: Record<string, Build> = {
  Ärtpuffra: preset({ body: 'kiosken', barrel: 'short', feed: 'tube', power: 'cartridge', ammo: 'gegga' }),
  Pickadoll: preset({ body: 'kiosken', barrel: 'short', feed: 'jar', power: 'bottle', sight: 'iron', ammo: 'gegga' }),
  Trisspuffran: preset({
    body: 'kiosken',
    gold: true,
    barrel: 'bell',
    feed: 'gumball',
    power: 'bottle',
    sight: 'iron',
    charm: 'coin',
    ammo: 'gegga',
  }),
  Luftgevär: preset({
    body: 'jaktlaget',
    barrel: 'long',
    feed: 'tube',
    power: 'cartridge',
    sight: 'iron',
    ammo: 'gegga',
  }),
  Älgstudsare: preset({
    body: 'jaktlaget',
    barrel: 'long',
    feed: 'tube',
    power: 'gasol',
    sight: 'scope',
    under: 'legs',
    charm: 'duck-call',
    ammo: 'pang',
  }),
  Guldärtpuffran: preset({
    body: 'jaktlaget',
    gold: true,
    barrel: 'spring',
    feed: 'tube',
    power: 'bottle',
    sight: 'super',
    under: 'legs',
    ammo: 'gegga',
  }),
  Kpisten: preset({ body: 'skroten', barrel: 'short', feed: 'jam-jar', power: 'cartridge', ammo: 'gegga' }),
  Minigun: preset({
    body: 'skroten',
    barrel: 'bundle',
    feed: 'jar',
    power: 'extinguisher',
    under: 'front-grip',
    ammo: 'pang',
  }),
  Dunken: preset({ body: 'epa', barrel: 'speaker', feed: 'bottle', power: 'energy', charm: 'slow-sign', ammo: 'dans' }),
  Tvåtaktaren: preset({
    body: 'epa',
    barrel: 'moped-pipe',
    feed: 'bottle',
    power: 'energy',
    charm: 'smallare',
    ammo: 'gegga',
  }),
  Kassettbandaren: preset({
    body: 'raggarna',
    barrel: 'tailpipes',
    feed: 'cassette',
    power: 'hot-water',
    charm: 'dice',
    ammo: 'stink',
  }),
  Rapkanonen: preset({
    body: 'raggarna',
    barrel: 'burp-horn',
    feed: 'whitewall',
    power: 'hot-water',
    charm: 'pine',
    ammo: 'stink',
  }),
  'Ljuva åren': preset({
    body: 'raggarna',
    gold: true,
    barrel: 'bell',
    feed: 'cassette',
    power: 'bottle',
    charm: 'pine',
    ammo: 'dans',
  }),
};

/** A build from the address's `build=` (slot:part pairs by commas); a part it doesn't know stays the first build's. */
export function buildFrom(text: string | null): Build {
  const build: Build = { ...DEFAULT_BUILDS.Ärtpuffra };
  for (const pair of (text ?? '').split(',')) {
    const [slot, part] = pair.split(':');
    if (slot === 'gold') build.gold = part === '1';
    else if (Object.hasOwn(SLOTS, slot) && Object.hasOwn(SLOTS[slot as keyof typeof SLOTS].parts, part))
      Object.assign(build, { [slot]: part });
  }
  return build;
}

/** The build as the address writes it. */
export const buildText = (build: Build) =>
  [
    ...Object.keys(SLOTS).map(slot => `${slot}:${build[slot as keyof typeof SLOTS]}`),
    `gold:${build.gold ? 1 : 0}`,
  ].join(',');
