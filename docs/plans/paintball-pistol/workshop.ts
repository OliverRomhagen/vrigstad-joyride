// The workshop: a weapon built from parts, one per slot, in any combination (#511). Every body has the same mounting
// points, so any barrel, feed, power, sight, under part and charm fits any body, and each part carries a few of the
// weapon lab's characteristics, in its words. The tiers and the legendaries of pickadoll-model.ts are default builds:
// starting points, not a ceiling. Not in the game: preview.html draws it.
// Like the drafts, a gun points its muzzle towards -z, its top towards +y, in metres, with the hand's grip at the origin.
import * as THREE from 'three';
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
  type Draft,
  DUCT_TAPE,
  EPA_BLACK,
  FLAME_ORANGE,
  FLAME_YELLOW,
  GOLD_LEAF,
  grip,
  HORN,
  HOSE_DARK,
  HUNTER_GREEN,
  hose,
  KIOSK_RED,
  KIOSK_YELLOW,
  LACQUER,
  LED_BLUE,
  modelOf,
  type Part,
  type Point,
  RUST,
  SHEET,
  STEEL,
  STEEL_LIGHT,
  sidePlate,
  slab,
  slowSign,
  speaker,
  TWINE,
  trigger,
  tubeY,
  tubeZ,
  WALNUT,
  WELD,
  WOOD,
} from './pickadoll-model';

/** A characteristic a part gives the weapon: what a player reads, and its token in the weapon lab's console line. */
interface Trait {
  says: string;
  token: string;
}

/** Where a body takes its parts. Every body has all of them, which is what lets any part fit it. */
interface Mounts {
  muzzle: Point; // the barrel starts here and runs towards -z
  deck: Point; // the middle of the body's top, where the feed stands
  back: Point; // where the power's hose goes in
  side: number; // the body's half width (m)
  charm: Point; // where a charm hangs, on the left side
}

interface Piece {
  parts: Part[];
  glass?: THREE.BufferGeometry;
  traits: Trait[];
}

// ---------- the ammo: what a hit does, and the colour of the balls in the glass ----------

const Ammo = { GEGGA: 'gegga', PANG: 'pang', DANS: 'dans', STINK: 'stink' } as const;
type Ammo = (typeof Ammo)[keyof typeof Ammo];
const AMMO_LOOK: Record<Ammo, { name: string; colours: readonly string[] }> = {
  // the game's own (src/game/sim/ammo.ts): gegga in all its colours, pang's dark grey, dans's pink
  [Ammo.GEGGA]: { name: 'Gegga', colours: ['#ff3b6b', '#ffd400', '#22d3a0', '#2e9bff', '#b45cff', '#ff7a1a'] },
  [Ammo.PANG]: { name: 'Pang', colours: ['#2b2b2b'] },
  [Ammo.DANS]: { name: 'Dans', colours: [DANS] },
  // proposed, for the raggare's gas: an olive brown nobody wants on them
  [Ammo.STINK]: { name: 'Stink (proposed)', colours: ['#7d8a2e', '#5f5a22'] },
};

// ---------- bodies: the maker's piece, with its grip and its mounting points ----------

const Body = {
  KIOSKEN: 'kiosken',
  SKROTEN: 'skroten',
  JAKTLAGET: 'jaktlaget',
  EPA: 'epa',
  RAGGARNA: 'raggarna',
} as const;
type Body = (typeof Body)[keyof typeof Body];

function body(kind: Body, gold: boolean): { parts: Part[]; mounts: Mounts; traits: Trait[] } {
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
          deck: [0, 0.112, -0.01],
          back: [0, 0.076, 0.094],
          side: 0.03,
          charm: [-0.034, 0.04, 0.07],
        },
        traits: [{ says: 'one shot a pull', token: 'single' }],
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
          ...trigger(STEEL_LIGHT),
        ],
        mounts: {
          muzzle: [0, 0.068, -0.115],
          deck: [0, 0.106, -0.01],
          back: [0, 0.07, 0.093],
          side: 0.028,
          charm: [-0.032, 0.045, 0.07],
        },
        traits: [{ says: 'fires while held', token: 'spray' }],
      };
    case Body.JAKTLAGET: {
      const wood = gold ? GOLD_LEAF : WALNUT;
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
            wood,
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
          deck: [0, 0.104, -0.01],
          back: [0, 0.088, 0.05],
          side: 0.02,
          charm: [-0.024, 0.0, 0.2],
        },
        traits: [{ says: 'held to the shoulder: steadier', token: 'bloom:low' }],
      };
    }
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
          [box(0.068, 0.005, 0.17, 0, 0.034, -0.005), LED_BLUE],
          ...slowSign(0.05, 0.033, 0.045, -0.02),
          ...grip(EPA_BLACK),
          ...trigger(STEEL_LIGHT),
        ],
        mounts: {
          muzzle: [0, 0.07, -0.1],
          deck: [0, 0.116, -0.01],
          back: [0, 0.072, 0.09],
          side: 0.032,
          charm: [-0.036, 0.04, 0.07],
        },
        traits: [{ says: 'loud: heard from far off', token: 'loud' }],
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
            [sidePlate(tongues(1, 0.045), x), FLAME_ORANGE],
            [sidePlate(tongues(0.55, 0.052), x + (x < 0 ? -0.001 : 0.001)), FLAME_YELLOW],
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
          // a chrome ring round the muzzle for a grille, the headlights above it, the bumper below
          [new THREE.TorusGeometry(0.022, 0.005, 6, 16).translate(0, 0.06, frontZ - 0.002), CHROME],
          ...[-1, 1].flatMap((side): Part[] => [
            [tubeZ(frontZ + 0.002, frontZ - 0.008, 0.012, 0.012, 0.09).translate(side * 0.022, 0, 0), CHROME],
            [tubeZ(frontZ - 0.008, frontZ - 0.01, 0.008, 0.008, 0.09).translate(side * 0.022, 0, 0), '#fff3c4'],
          ]),
          [box(0.08, 0.012, 0.014, 0, 0.034, frontZ - 0.006), CHROME],
          [box(0.03, 0.018, 0.06, 0, 0.115, -0.12), CHROME],
          ...grip(HORN),
          ...trigger(CHROME),
        ],
        mounts: {
          muzzle: [0, 0.06, frontZ],
          deck: [0, 0.11, -0.03],
          back: [0, 0.07, 0.09],
          side: 0.034,
          charm: [-0.038, 0.09, 0.06],
        },
        traits: [{ says: 'heavy: a harder push', token: 'push:high' }],
      };
    }
  }
}

// ---------- barrels: how shots leave and fly ----------

const Barrel = {
  SHORT: 'short',
  LONG: 'long',
  DOUBLE: 'double',
  BUNDLE: 'bundle',
  BELL: 'bell',
  SPRING: 'spring',
  TAILPIPES: 'tailpipes',
  SPEAKER: 'speaker',
} as const;
type Barrel = (typeof Barrel)[keyof typeof Barrel];

// what a barrel adds, and where it ends (its muzzle's z)
function barrel(kind: Barrel, m: Mounts): Piece & { endZ: number; topY: number } {
  const [, y, z] = m.muzzle,
    bore = (x: number, r: number, end: number): Part => [
      tubeZ(end - 0.0005, end - 0.0015, r, r, y).translate(x, 0, 0),
      BORE,
    ];
  switch (kind) {
    case Barrel.SHORT: {
      const end = z - 0.12;
      return {
        parts: [[tubeZ(z, end, 0.015, 0.015, y), STEEL], bore(0, 0.011, end)],
        endZ: end,
        topY: y + 0.015,
        traits: [{ says: 'slow shots', token: 'speed:30' }],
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
        traits: [
          { says: 'fast shots', token: 'speed:200' },
          { says: 'tight spread', token: 'spread:low' },
        ],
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
          [box(0.058, 0.03, 0.01, 0, y, end + 0.016), STEEL_LIGHT],
        ],
        endZ: end,
        topY: y + 0.012,
        traits: [{ says: 'two shots at once', token: 'pellets:2' }],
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
            [tubeZ(end - 0.0005, end - 0.0015, 0.007, 0.007, y + dy).translate(x, 0, 0), BORE],
          ]),
          [tubeZ(end + 0.022, end + 0.01, 0.03, 0.03, y + 0.001), BRASS],
          [tubeZ(z - 0.012, z - 0.024, 0.03, 0.03, y + 0.001), BRASS],
        ],
        endZ: end,
        topY: y + 0.03,
        traits: [
          { says: 'slow to start, then relentless', token: 'spin-up' },
          { says: 'fires while held', token: 'spray' },
        ],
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
        traits: [{ says: 'a spray of small shots', token: 'scatter' }],
      };
    }
    case Barrel.SPRING: {
      const end = z - 0.15;
      return {
        parts: [
          [tubeZ(z, end + 0.05, 0.015, 0.015, y), STEEL],
          ...[0, 1, 2, 3].map(
            (i): Part => [
              new THREE.TorusGeometry(0.019, 0.0035, 6, 14).translate(0, y, end + 0.046 - i * 0.014),
              BRASS,
            ],
          ),
          bore(0, 0.011, end + 0.05),
        ],
        endZ: end,
        topY: y + 0.022,
        traits: [{ says: 'shots bounce, again and again', token: 'bounce:12' }],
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
        traits: [
          { says: 'two shots at once', token: 'pellets:2' },
          { says: 'a burnout of smoke behind you', token: 'zone:smoke' },
        ],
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
        traits: [{ says: 'no shots: a wave of bass', token: 'beam:wave' }],
      };
    }
  }
}

// ---------- feeds: the glass the ammo sits in, on the deck ----------

const Feed = {
  TUBE: 'tube',
  JAR: 'jar',
  GUMBALL: 'gumball',
  BOTTLE: 'bottle',
  CASSETTE: 'cassette',
  JAM_JAR: 'jam-jar',
} as const;
type Feed = (typeof Feed)[keyof typeof Feed];

function feed(kind: Feed, m: Mounts, colours: readonly string[]): Piece {
  const [, deckY, deckZ] = m.deck,
    filled = (spots: readonly Point[], radiusM = BALL_R_M) =>
      spots.flatMap((spot, i) => balls([spot], colours[i % colours.length], radiusM)),
    capacity = (n: number): Trait => ({ says: `holds ${n}`, token: `capacity:${n}` });
  switch (kind) {
    case Feed.TUBE: {
      const r = 0.02,
        y = deckY + r + 0.009;
      return {
        glass: tubeZ(deckZ + 0.06, deckZ - 0.06, r, r, y),
        parts: [
          [tubeZ(deckZ + 0.072, deckZ + 0.058, r + 0.003, r + 0.003, y), STEEL_LIGHT],
          [tubeZ(deckZ - 0.058, deckZ - 0.072, r + 0.003, r + 0.003, y), STEEL_LIGHT],
          ...[0.035, -0.035].map((dz): Part => [box(0.03, 0.016, 0.012, 0, deckY + 0.005, deckZ + dz), STEEL_LIGHT]),
          ...filled([0.034, 0, -0.034].map((dz): Point => [0, y - r + BALL_R_M + 0.002, deckZ + dz])),
        ],
        traits: [capacity(3)],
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
          [tubeY(y1 - 0.004, y1 + 0.012, 0.04, 0.04, deckZ), STEEL_LIGHT],
          ...filled([...ring(y0 + 0.022, 0), ...ring(y0 + 0.046, Math.PI / 3)]),
        ],
        traits: [capacity(6)],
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
          ...filled(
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
        ],
        traits: [capacity(9)],
      };
    }
    case Feed.BOTTLE: {
      // a PET bottle upside down in a red cap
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
        parts: [
          [tubeY(deckY - 0.004, y0 - 0.012, 0.012, 0.012, deckZ), '#c8261c'],
          ...filled([y0 + 0.016, y0 + 0.04, y0 + 0.062].map((y, i): Point => [i === 1 ? 0.004 : -0.003, y, deckZ])),
        ],
        traits: [capacity(3), { says: 'cheap to fill', token: 'reload:fast' }],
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
              '#f4f1ea',
            ],
          ),
          ...filled(
            [-0.04, -0.012, 0.012, 0.04].map((dz): Point => [0, y - 0.02, deckZ + dz]),
            0.005,
          ),
        ],
        traits: [capacity(4), { says: 'plays a tune as it fires', token: 'sound:tape' }],
      };
    }
    case Feed.JAM_JAR: {
      // screwed in by its lid, the jar standing on it
      const r = 0.03,
        y0 = deckY + 0.012,
        y1 = y0 + 0.07;
      return {
        glass: tubeY(y0, y1, r, r, deckZ),
        parts: [
          [tubeY(deckY - 0.002, y0, r + 0.003, r + 0.003, deckZ), '#c8261c'],
          ...filled(
            [y0 + 0.02, y0 + 0.05].map((y, i): Point => [i ? 0.006 : -0.005, y, deckZ + (i ? -0.004 : 0.004)]),
            0.018,
          ),
        ],
        traits: [capacity(2), { says: 'big shots', token: 'size:big' }],
      };
    }
  }
}

// ---------- power: what drives the shots, under the barrel, with its hose to the body's back ----------

const Power = {
  CARTRIDGE: 'cartridge',
  BOTTLE: 'bottle',
  EXTINGUISHER: 'extinguisher',
  GASOL: 'gasol',
  ENERGY: 'energy',
  HOT_WATER: 'hot-water',
} as const;
type Power = (typeof Power)[keyof typeof Power];

function power(kind: Power, m: Mounts): Piece & { frontZ: number; bottomY: number } {
  const [, my, mz] = m.muzzle,
    r = { cartridge: 0.014, bottle: 0.02, extinguisher: 0.02, gasol: 0.024, energy: 0.017, 'hot-water': 0.024 }[kind],
    len = { cartridge: 0.08, bottle: 0.1, extinguisher: 0.11, gasol: 0.07, energy: 0.08, 'hot-water': 0.1 }[kind],
    y = my - 0.034 - r,
    z0 = mz + 0.005,
    z1 = z0 - len,
    // the hose from the valve at the back, round the right side, into the body's back
    route = (from: Point): Point[] => [
      from,
      [m.side + 0.02, y - 0.004, z0 + 0.03],
      [m.side + 0.028, (y + m.back[1]) / 2, (z0 + m.back[2]) / 2],
      [m.side + 0.01, m.back[1], m.back[2] - 0.01],
      [0, m.back[1], m.back[2]],
    ],
    // the hanger from the barrel down to it
    hanger: Part = [box(0.01, 0.034, 0.008, 0, my - 0.02, z0 - len / 2), STEEL_LIGHT],
    valve: Point = [0.012, y, z0 + 0.014],
    bottle = (colour: string, cap: string): Part[] => [
      [tubeZ(z0, z1, r, r, y), colour],
      [new THREE.SphereGeometry(r, 12, 6).translate(0, y, z1), colour],
      [tubeZ(z0, z0 + 0.018, r * 0.6, r * 0.6, y, 8), cap],
    ];
  switch (kind) {
    case Power.CARTRIDGE:
      return {
        parts: [...bottle(BARE_STEEL, STEEL), hanger, ...clampedHose(route(valve), HOSE_DARK, STEEL_LIGHT)],
        frontZ: z1 - r,
        bottomY: y - r,
        traits: [{ says: 'a weak push', token: 'speed:-20%' }],
      };
    case Power.BOTTLE:
      return {
        parts: [...bottle('#3fa58e', BRASS), hanger, ...clampedHose(route(valve), HOSE_DARK, BRASS)],
        frontZ: z1 - r,
        bottomY: y - r,
        traits: [{ says: 'a steady push', token: 'speed:+0' }],
      };
    case Power.EXTINGUISHER:
      return {
        parts: [
          ...bottle('#c8261c', STEEL),
          [box(0.012, 0.012, 0.03, 0, y + r + 0.004, z0 - 0.02), '#1c1c1c'],
          hanger,
          ...clampedHose(route(valve), HOSE_DARK, STEEL_LIGHT),
        ],
        frontZ: z1 - r,
        bottomY: y - r,
        traits: [{ says: 'fires faster', token: 'rate:high' }],
      };
    case Power.GASOL:
      return {
        parts: [...bottle('#5d7487', BRASS), hanger, ...clampedHose(route(valve), '#f2c84b', BRASS)],
        frontZ: z1 - r,
        bottomY: y - r,
        traits: [{ says: 'hold to charge a harder shot', token: 'charge' }],
      };
    case Power.ENERGY: {
      // two energy-drink cans taped side by side, drunk through a bendy straw: fast and loud, and it kicks
      const cans: Part[] = [-1, 1].flatMap((side): Part[] => [
        [tubeZ(z0, z1, r, r, y).translate(side * (r + 0.001), 0, 0), side < 0 ? '#9be22d' : '#1d1f22'],
        [tubeZ(z1, z1 - 0.004, r * 0.85, r * 0.85, y).translate(side * (r + 0.001), 0, 0), BARE_STEEL],
      ]);
      return {
        parts: [
          ...cans,
          [tubeZ(z0 - len * 0.35, z0 - len * 0.55, r + 0.003, r + 0.003, y).scale(2.1, 1, 1), DUCT_TAPE],
          hanger,
          ...clampedHose(route([0.012, y, z0 + 0.006]), '#f4f1ea', DUCT_TAPE, 0.003),
        ],
        frontZ: z1,
        bottomY: y - r,
        traits: [
          { says: 'fires very fast', token: 'rate:max' },
          { says: 'kicks hard', token: 'recoil:high' },
        ],
      };
    }
    case Power.HOT_WATER: {
      // a rubber hot-water bottle, bulging with gas: every shot leaves a stink behind it
      return {
        parts: [
          [new THREE.SphereGeometry(1, 12, 8).scale(0.034, r, len / 2).translate(0, y, (z0 + z1) / 2), '#8b2f24'],
          ...[-0.02, 0, 0.02].map(
            (dz): Part => [box(0.07, 0.003, 0.004, 0, y + r * 0.7, (z0 + z1) / 2 + dz), '#6e241c'],
          ),
          [tubeZ(z0 + 0.004, z0 + 0.018, 0.008, 0.008, y, 8), '#1c1c1c'],
          hanger,
          ...clampedHose(route(valve), '#6e241c', STEEL_LIGHT),
        ],
        frontZ: z1,
        bottomY: y - r,
        traits: [{ says: 'every shot trails a stink', token: 'trail:stink' }],
      };
    }
  }
}

// ---------- sights: on the barrel, just in front of the body ----------

const Sight = { NONE: 'none', IRON: 'iron', SCOPE: 'scope', SUPER: 'super' } as const;
type Sight = (typeof Sight)[keyof typeof Sight];

function sight(kind: Sight, m: Mounts, barrelTopY: number, barrelEndZ: number): Piece {
  const z0 = m.muzzle[2] - 0.01;
  switch (kind) {
    case Sight.NONE:
      return { parts: [], traits: [] };
    case Sight.IRON:
      return {
        parts: [
          [box(0.018, 0.012, 0.008, 0, barrelTopY + 0.006, z0), STEEL],
          [box(0.004, 0.014, 0.01, 0, barrelTopY + 0.007, barrelEndZ + 0.02), STEEL],
        ],
        traits: [],
      };
    case Sight.SCOPE:
    case Sight.SUPER: {
      const big = kind === Sight.SUPER,
        r = big ? 0.016 : 0.009,
        y = barrelTopY + 0.016 + r,
        z1 = z0 - (big ? 0.2 : 0.12);
      return {
        parts: [
          [tubeZ(z0, z1, r, r, y), STEEL],
          [tubeZ(z1, z1 - 0.03, r, r + 0.008, y), BRASS],
          [tubeZ(z0 + 0.02, z0, r + 0.005, r, y), BRASS],
          ...[z0 - 0.025, z1 + 0.025].map(
            (z): Part => [box(0.008, y - barrelTopY, 0.012, 0, (y + barrelTopY) / 2, z), STEEL_LIGHT],
          ),
          // the super scope's aerial, a pea on its tip: its shots find their way
          ...(big
            ? ([
                [tubeY(y + r - 0.002, y + r + 0.09, 0.0025, 0.0015, z1 + 0.04, 6), BRASS],
                [new THREE.IcosahedronGeometry(0.008, 1).translate(0, y + r + 0.096, z1 + 0.04), '#f5c842'],
              ] as Part[])
            : []),
        ],
        traits: big
          ? [
              { says: 'looks 6 times closer', token: 'scope:6' },
              { says: 'shots curve towards a target', token: 'homing' },
            ]
          : [{ says: 'looks 2 times closer', token: 'scope:2' }],
      };
    }
  }
}

// ---------- under: legs or a grip, at the front of the power ----------

const Under = { NONE: 'none', LEGS: 'legs', FRONT_GRIP: 'front-grip' } as const;
type Under = (typeof Under)[keyof typeof Under];

function under(kind: Under, z: number, y: number): Piece {
  switch (kind) {
    case Under.NONE:
      return { parts: [], traits: [] };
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
          [box(0.03, 0.012, 0.014, 0, y - 0.002, z), BRASS],
        ],
        traits: [{ says: 'rest it on something: no kick', token: 'kick:none' }],
      };
    case Under.FRONT_GRIP:
      return {
        parts: [
          [tubeY(y - 0.085, y, 0.015, 0.013, z), WOOD],
          [tubeY(y - 0.093, y - 0.085, 0.017, 0.017, z), BRASS],
        ],
        traits: [{ says: 'two hands: the spread widens slower', token: 'bloom:low' }],
      };
  }
}

// ---------- charms: what hangs off it, and its twist ----------

const Charm = { NONE: 'none', DICE: 'dice', PINE: 'pine', COIN: 'coin', SLOW_SIGN: 'slow-sign' } as const;
type Charm = (typeof Charm)[keyof typeof Charm];

function charm(kind: Charm, m: Mounts): Piece {
  const [x, y, z] = m.charm;
  switch (kind) {
    case Charm.NONE:
      return { parts: [], traits: [] };
    case Charm.DICE:
      return {
        parts: [
          [
            hose(
              [
                [x, y, z],
                [x - 0.01, y - 0.04, z + 0.008],
                [x - 0.012, y - 0.07, z + 0.004],
              ],
              0.0012,
            ),
            '#f4f1ea',
          ],
          [
            new THREE.BoxGeometry(0.022, 0.022, 0.022)
              .rotateY(0.5)
              .rotateX(0.3)
              .translate(x - 0.014, y - 0.086, z + 0.012),
            '#f4f1ea',
          ],
          [
            new THREE.BoxGeometry(0.022, 0.022, 0.022)
              .rotateY(-0.3)
              .rotateZ(0.4)
              .translate(x - 0.008, y - 0.11, z - 0.006),
            DANS,
          ],
        ],
        traits: [{ says: 'every shot rolls a random ammo', token: 'ammo:random' }],
      };
    case Charm.PINE:
      return {
        parts: [
          [
            hose(
              [
                [x, y, z],
                [x - 0.006, y - 0.03, z],
              ],
              0.001,
            ),
            '#f4f1ea',
          ],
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
            '#2f8f3a',
          ],
        ],
        traits: [{ says: 'you smell fine in your own stink', token: 'immune:stink' }],
      };
    case Charm.COIN:
      return {
        parts: [
          [
            hose(
              [
                [x, y, z],
                [x - 0.008, y - 0.04, z + 0.01],
                [x - 0.006, y - 0.07, z],
              ],
              0.0015,
            ),
            BARE_STEEL,
          ],
          [
            new THREE.CylinderGeometry(0.013, 0.013, 0.003, 12).rotateZ(Math.PI / 2).translate(x - 0.006, y - 0.084, z),
            BRASS,
          ],
        ],
        traits: [{ says: 'any shot might win: a knockout, or kronor', token: 'jackpot' }],
      };
    case Charm.SLOW_SIGN:
      return {
        parts: slowSign(0.05, x - 0.001, y - 0.02, z - 0.04),
        traits: [{ says: 'what it hits slows to 30 km/h', token: 'slow:30' }],
      };
  }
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

/** The model of a build, and its characteristics: what a player reads, and the weapon lab's console line. */
export function buildWeapon(build: Build): { model: THREE.Group; traits: Trait[]; recipe: string } {
  const b = body(build.body, build.gold),
    br = barrel(build.barrel, b.mounts),
    fd = feed(build.feed, b.mounts, AMMO_LOOK[build.ammo].colours),
    pw = power(build.power, b.mounts),
    st = sight(build.sight, b.mounts, br.topY, br.endZ),
    un = under(build.under, Math.max(pw.frontZ, br.endZ + 0.03) - 0.01, pw.bottomY),
    ch = charm(build.charm, b.mounts),
    pieces = [b, br, fd, pw, st, un, ch],
    traits = pieces.flatMap(p => p.traits),
    glass = fd.glass ?? new THREE.BufferGeometry(),
    draft: Draft = { name: 'Workshop', parts: pieces.flatMap(p => p.parts), glass };
  if (build.gold) traits.push({ says: 'legendary: gold leaf', token: 'legendary' });
  return {
    model: modelOf(draft).model,
    traits,
    recipe: `weapon new min-puffra ${build.ammo} ${traits.map(t => t.token).join(' ')}`,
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
      tailpipes: 'Tailpipes',
      speaker: 'Speaker',
    },
  },
  feed: {
    name: 'Feed',
    parts: {
      tube: 'Tube',
      jar: 'Jar',
      gumball: 'Gumball glass',
      bottle: 'PET bottle',
      cassette: 'Cassette',
      'jam-jar': 'Jam jar',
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
  sight: { name: 'Sight', parts: { none: 'None', iron: 'Iron sights', scope: 'Scope', super: 'Super scope' } },
  under: { name: 'Under', parts: { none: 'None', legs: 'Legs', 'front-grip': 'Front grip' } },
  charm: {
    name: 'Charm',
    parts: {
      none: 'None',
      dice: 'Fuzzy dice',
      pine: 'Pine tree',
      coin: 'Scratch coin',
      'slow-sign': 'Slow-vehicle sign',
    },
  },
  ammo: { name: 'Ammo', parts: { gegga: 'Gegga', pang: 'Pang', dans: 'Dans', stink: 'Stink (proposed)' } },
} as const;

/**
 * The default builds: the drafts' tiers and legendaries, rebuilt from parts. A starting point to change, not a level.
 */
export const DEFAULT_BUILDS: Record<string, Build> = {
  Ärtpuffra: {
    body: 'kiosken',
    gold: false,
    barrel: 'short',
    feed: 'tube',
    power: 'cartridge',
    sight: 'none',
    under: 'none',
    charm: 'none',
    ammo: 'gegga',
  },
  Pickadoll: {
    body: 'kiosken',
    gold: false,
    barrel: 'short',
    feed: 'jar',
    power: 'bottle',
    sight: 'iron',
    under: 'none',
    charm: 'none',
    ammo: 'gegga',
  },
  Trisspuffran: {
    body: 'kiosken',
    gold: true,
    barrel: 'bell',
    feed: 'gumball',
    power: 'bottle',
    sight: 'iron',
    under: 'none',
    charm: 'coin',
    ammo: 'gegga',
  },
  Luftgevär: {
    body: 'jaktlaget',
    gold: false,
    barrel: 'long',
    feed: 'tube',
    power: 'cartridge',
    sight: 'iron',
    under: 'none',
    charm: 'none',
    ammo: 'gegga',
  },
  Älgstudsare: {
    body: 'jaktlaget',
    gold: false,
    barrel: 'long',
    feed: 'tube',
    power: 'gasol',
    sight: 'scope',
    under: 'legs',
    charm: 'none',
    ammo: 'pang',
  },
  Guldärtpuffran: {
    body: 'jaktlaget',
    gold: true,
    barrel: 'spring',
    feed: 'tube',
    power: 'bottle',
    sight: 'super',
    under: 'legs',
    charm: 'none',
    ammo: 'gegga',
  },
  Kpisten: {
    body: 'skroten',
    gold: false,
    barrel: 'short',
    feed: 'jam-jar',
    power: 'cartridge',
    sight: 'none',
    under: 'none',
    charm: 'none',
    ammo: 'gegga',
  },
  Minigun: {
    body: 'skroten',
    gold: false,
    barrel: 'bundle',
    feed: 'jar',
    power: 'extinguisher',
    sight: 'none',
    under: 'front-grip',
    charm: 'none',
    ammo: 'pang',
  },
  Dunken: {
    body: 'epa',
    gold: false,
    barrel: 'speaker',
    feed: 'bottle',
    power: 'energy',
    sight: 'none',
    under: 'none',
    charm: 'slow-sign',
    ammo: 'dans',
  },
  Kassettbandaren: {
    body: 'raggarna',
    gold: false,
    barrel: 'tailpipes',
    feed: 'cassette',
    power: 'hot-water',
    sight: 'none',
    under: 'none',
    charm: 'dice',
    ammo: 'stink',
  },
  'Ljuva åren': {
    body: 'raggarna',
    gold: true,
    barrel: 'bell',
    feed: 'cassette',
    power: 'bottle',
    sight: 'none',
    under: 'none',
    charm: 'pine',
    ammo: 'dans',
  },
};

/** A build from the address's `build=` (slot:part pairs by commas), a part it doesn't know left as the first build's. */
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

export type { Build };
