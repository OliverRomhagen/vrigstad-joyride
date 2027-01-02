// Places you can walk into: safehouses (lie low to lose your stars) and the trisslott kiosk on Torget; and Skroten, which you drive into to sell a car.
// Moved from src/game/main.ts (#177); render/places.ts draws them, and main.ts passes in the police, lying low and toasts. No three.js or DOM here.
import { type Label, RoadClass } from '#world/data';
import type { Heightfield } from '#world/heightfield';
import { GRILL_KIOSK, HEALTH_CENTRE, landmarkPoint, massBase } from '#world/landmarks';
import { pointInPolygon, segmentDistance } from '#world/polygon';
import type { RoadLine } from '#world/roads';
import { choice, command, described } from './command-args';
import type { Commands, Outcome } from './commands';
import { wrecked } from './health';
import { type Mark, MarkPurpose } from './interactions';
import { HOME } from './player';
import { RING_UV, yardToWorld } from './skroten-yard';

/** How long you lie low inside a safehouse to lose the stars (s). */
export const SAFE_S = 60;
/** A police car closer than this to a safehouse's door sees you go in, and you can't (m). */
export const SAFE_SEEN_M = 60;
const REACH_M = 2.2; // how close you stand to a place's ring to use it
const CAR_REACH_M = 4; // how close a car's middle comes to Skroten's ring to sell it
const DOOR_MIN_WALL_M = 2.5; // a wall shorter than this gets no door
const DOOR_OUT_M = 1.4; // the ring stands this far out from the door (m)
const STREET_CLASS_MAX = RoadClass.TRACK; // only roads below this class (up to service roads, not tracks or paths) count as the street a door faces

/** The safehouses: real houses, each picked by a point inside its footprint, and named after its street. */
export const SAFEHOUSES: readonly (readonly [name: string, x: number, z: number])[] = [
  ['Gästgivaregatan', 39.9, -43.6],
  ['Göransgatan', -379.5, -157.8],
  ['Sigfridsvägen', 340.2, 271.5],
  ['Backgränd', 91.7, 631.3],
];
const GRILL = GRILL_KIOSK.masses.hall;
const KIOSK_HATCH_V = 5.1; // the hatch's middle along Torggrillen's front, in the house's frame (m)
/**
 * The kiosk on Torget, in Torggrillen: its hatch is in the house's front, `hatchV` along it in the house's frame. (x, z)
 * is the middle of the house behind the hatch, `d` how deep the house is (m) and `turnRad` which way the hatch faces, as
 * a mesh's rotation.y: 0 is +z. Everything at the kiosk stands on the line through the hatch, `outM` from that middle
 * (kioskPoint): the front wall at d / 2, the back wall at -d / 2, and the counter's ring at `counterOutM`.
 */
export const KIOSK = {
  ...landmarkPoint(GRILL_KIOSK, GRILL.u1 / 2, KIOSK_HATCH_V),
  hatchV: KIOSK_HATCH_V,
  d: GRILL.u1,
  counterOutM: GRILL.u1 / 2 + 1.2,
  turnRad: Math.PI / 2 - GRILL_KIOSK.angle,
} as const;
/** The point `outM` in front of the kiosk's middle (m), out through its hatch; behind it when negative. */
export const kioskPoint = (outM: number) => landmarkPoint(GRILL_KIOSK, GRILL.u1 / 2 + outM, KIOSK.hatchV);
/** The height of Torggrillen's base (m), which its hatches are built on: level over the slope, not the ground at a wall. */
export const kioskBaseY = (heightfield: Pick<Heightfield, 'heightAt'>) => massBase(GRILL_KIOSK, GRILL, heightfield);
/** How far from the kiosk's wall `go kiosk` puts the car you drive (m): the widest car's half-width (about 1 m) and room to open a door. */
const KIOSK_CAR_FROM_WALL_M = 2.2;
const PORCH = HEALTH_CENTRE.masses.porch;
/** Where you come to after a knock-out: outside the health centre's doors, `yaw` towards them (radians, as `?at=`). */
export const WAKE_SPOT = {
  ...landmarkPoint(HEALTH_CENTRE, PORCH.u1 + 2.6, (PORCH.v0 + PORCH.v1) / 2),
  yaw: HEALTH_CENTRE.angle - Math.PI / 2,
} as const;
/** Skroten: its ring, just inside the yard's gate by the treatment plant (skroten-yard.ts). */
export const SKROTEN = yardToWorld(RING_UV.u, RING_UV.v);

/** Where `go` takes you; `h` turns the car you drive that way when you get there (a car's heading, radians). */
export interface GoSpot {
  x: number;
  z: number;
  name: string;
  h?: number;
  /** where the car you drive goes instead, when the spot is for you on foot, such as the kiosk's ring by its wall */
  car?: CarSpot;
}
/** Where `go` puts the car you drive, and its heading (radians). */
export interface CarSpot {
  x: number;
  z: number;
  h: number;
}
/** A spot `go` works out as it runs, such as by a car that moves: the spot, or `refuse(…)` when there is none. */
export type GoTarget = GoSpot | (() => GoSpot | Outcome);
/** the `go` command's name and the other names it answers to, for code that reads a line of it (built-in-macros.ts) */
export const GO_COMMAND = { NAME: 'go', ALIASES: ['tp'] } as const;

/** Why `go` didn't take you to a spot it works out as it runs, by name (`outcome.code`). */
export const GO_REFUSAL = {
  /** a spot for you on foot, refused in a car: `go traffic` (you take the car), `go person`, `go frisor` (a car couldn't leave the salon), and the RC stand's */
  IN_CAR: 'in-car',
  /** no traffic car that isn't wrecked */
  NO_TRAFFIC: 'no-traffic',
  /** `go knallen` (lab knallen) before his code has loaded */
  NO_KNALLEN: 'no-knallen',
  /** `go rc` before the toys' code has loaded */
  NO_RC: 'no-rc',
  /** `go person`: nobody in the crowd who could be talked to */
  NO_PERSON: 'no-person',
} as const;

/** What a place is: a safehouse to lie low in, the kiosk on Torget, or Skroten's ring, which you drive onto. */
export const PlaceKind = { SAFE: 'safe', KIOSK: 'kiosk', SKROT: 'skrot' } as const;
export type PlaceKind = (typeof PlaceKind)[keyof typeof PlaceKind];

/** A place's ring on the ground (m): round where you stand to use it (REACH_M is a little wider). */
const PLACE_RING_M = 1.25;
/** Skroten's ring is this much wider than the others, round a car. */
const SKROT_RING_SCALE = 3;
/** What each kind of place's mark is for. */
const PLACE_PURPOSE: Record<PlaceKind, MarkPurpose> = {
  [PlaceKind.SAFE]: MarkPurpose.HIDE,
  [PlaceKind.KIOSK]: MarkPurpose.SHOP,
  [PlaceKind.SKROT]: MarkPurpose.CARS,
};
/** What the minimap and the M map draw: the places' kinds, and NAME_ONLY for a name alone, with nothing to use there, as Slättsjöbadet (#2602) */
export const MapPlaceKind = { ...PlaceKind, NAME_ONLY: 'name' } as const;
export type MapPlaceKind = (typeof MapPlaceKind)[keyof typeof MapPlaceKind];
/** What the minimap and the M map draw: the places, and names alone */
export type MapPlace = Pick<Place, 'name' | 'x' | 'z'> & { kind: MapPlaceKind };

/** The places and `names` as the maps draw them: the names only there, so they get no ring, offer or `go` of their own. */
export function onMaps(list: readonly Place[], names: readonly Pick<Label, 't' | 'x' | 'z'>[]): MapPlace[] {
  return [...list, ...names.map(l => ({ kind: MapPlaceKind.NAME_ONLY, name: l.t, x: l.x, z: l.z }))];
}

/** The id of a place's mark (its ring on the ground), which the offers made there name. */
export const placeMark = (pl: Pick<Place, 'name'>) => 'place:' + pl.name;
/** the kiosk's name as a place, and the id of its mark */
const KIOSK_NAME = 'Kiosken';
export const KIOSK_MARK = placeMark({ name: KIOSK_NAME });

export interface Place {
  kind: PlaceKind;
  name: string;
  x: number;
  z: number;
  /** the way you face when `go` takes you there (rad, 0 north): the kiosk's counter, with the camera out on the square */
  h?: number;
  /** where `go` puts the car you drive instead: clear of the kiosk's wall, side-on to it */
  car?: CarSpot;
  /** a safehouse's door, and its house's outline, which the door's ground and plinth come from */
  door?: Door;
  outline?: readonly number[];
}
/** A door: the middle of its wall, and the wall's outward normal. */
export interface Door {
  mx: number;
  mz: number;
  nx: number;
  nz: number;
}

/** The middle of the wall of `poly` (a flat [x, z, ...] outline) that is closest to a street, facing out; null when no wall is long enough. */
export function streetDoor(poly: readonly number[], roads: readonly Pick<RoadLine, 'p' | 'c'>[]): Door | null {
  const p = poly as number[];
  let best = 1e9,
    door: Door | null = null;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const ex = p[i] - p[j],
      ez = p[i + 1] - p[j + 1],
      len = Math.hypot(ex, ez);
    if (len < DOOR_MIN_WALL_M) continue;
    const mx = (p[i] + p[j]) / 2,
      mz = (p[i + 1] + p[j + 1]) / 2;
    let d = 1e9;
    for (const r of roads)
      if (r.c < STREET_CLASS_MAX)
        for (let k = 1; k < r.p.length; k++)
          d = Math.min(d, segmentDistance(mx, mz, r.p[k - 1][0], r.p[k - 1][1], r.p[k][0], r.p[k][1]));
    if (d < best) {
      best = d;
      let nx = ez / len,
        nz = -ex / len;
      if (pointInPolygon(p, mx + nx * 0.5, mz + nz * 0.5)) {
        nx = -nx;
        nz = -nz;
      }
      door = { mx, mz, nx, nz };
    }
  }
  return door;
}

type Point = { x: number; z: number };
/** What the places read from the rest of the game. */
export interface PlacesDeps {
  footprints: readonly { p: readonly number[] }[];
  roads: readonly Pick<RoadLine, 'p' | 'c'>[];
  police: readonly (Point & { dmg: number })[];
  readonly stars: number;
  lieLow(secs: number): void; // starts the countdown that clears the stars
  toast(msg: string, secs?: number): void;
}

/** The safehouses and the kiosk, and which one you are inside. */
export class Places {
  readonly list: Place[] = [];
  inside: Place | null = null;
  private readonly g: PlacesDeps;

  constructor(g: PlacesDeps) {
    this.g = g;
    for (const [name, x, z] of SAFEHOUSES) {
      const b = g.footprints.find(b => pointInPolygon(b.p as number[], x, z));
      const door = b && streetDoor(b.p, g.roads);
      if (!door) continue;
      this.list.push({
        kind: PlaceKind.SAFE,
        name,
        x: door.mx + door.nx * DOOR_OUT_M,
        z: door.mz + door.nz * DOOR_OUT_M,
        door,
        outline: b.p,
      });
    }
    this.list.push({
      kind: PlaceKind.KIOSK,
      name: KIOSK_NAME,
      ...kioskPoint(KIOSK.counterOutM),
      h: -KIOSK.turnRad,
      // a car faced to the counter would have its nose in the house: it stands side-on, along the wall
      car: { ...kioskPoint(KIOSK.d / 2 + KIOSK_CAR_FROM_WALL_M), h: -KIOSK.turnRad + Math.PI / 2 },
    });
    this.list.push({ kind: PlaceKind.SKROT, name: 'Skroten', x: SKROTEN.x, z: SKROTEN.z });
  }

  /** Each place's mark: a ring round where you stand to use it, in its purpose's colour. */
  get marks(): Mark[] {
    return this.list.map(p => ({
      id: placeMark(p),
      purpose: PLACE_PURPOSE[p.kind],
      x: p.x,
      z: p.z,
      radiusM: p.kind === PlaceKind.SKROT ? PLACE_RING_M * SKROT_RING_SCALE : PLACE_RING_M,
    }));
  }

  /** The place whose ring you stand on, if any; Skroten is only for cars. */
  nearest(x: number, z: number) {
    for (const p of this.list) if (p.kind !== PlaceKind.SKROT && Math.hypot(p.x - x, p.z - z) < REACH_M) return p;
    return null;
  }

  /**
   * go <place> (also tp): takes you to Torget, to a place's ring (the kiosk, Skroten, a safehouse by its street) or to one of `more`
   * (Skroten's workshop lift, a traffic car's door), in the car if you are in one. `goTo` moves you, or the car you drive to
   * `car` where the spot has one, and says where you are.
   */
  registerCommands(
    commands: Pick<Commands, 'register'>,
    goTo: (x: number, z: number, name: string, h?: number, car?: CarSpot) => string,
    more: Readonly<Record<string, GoTarget>> = {},
  ) {
    const spots = new Map<string, GoTarget>([['torget', { ...HOME, name: 'Torget' }]]);
    for (const p of this.list) spots.set(p.kind === PlaceKind.KIOSK ? 'kiosk' : p.name.toLowerCase(), p);
    for (const [key, spot] of Object.entries(more)) spots.set(key, spot);
    const names = [...spots.keys()];
    commands.register(
      GO_COMMAND.NAME,
      command({
        help: 'go to a place, in the car if you are in one',
        examples: ['go skroten', 'go torget'],
        aliases: [...GO_COMMAND.ALIASES],
        args: [
          described(
            choice('place', names),
            "Torget, the kiosk, Skroten, its workshop, a safehouse by its street, or the nearest traffic car's door",
          ),
        ],
        run: ({ place }) => {
          const target = spots.get(place)!, // choice() only gives back a name from the list
            spot = typeof target === 'function' ? target() : target;
          if ('ok' in spot) return spot;
          return goTo(spot.x, spot.z, spot.name, spot.h, spot.car);
        },
      }),
    );
  }

  /** Skroten, if a car stands on its ring here. */
  skrotenAt(x: number, z: number) {
    for (const p of this.list) if (p.kind === PlaceKind.SKROT && Math.hypot(p.x - x, p.z - z) < CAR_REACH_M) return p;
    return null;
  }

  /** Goes into a safehouse, unless a police car can see you; true when you went in. */
  enter(p: Place, you: Point & { speed: number }) {
    const g = this.g;
    if (g.police.some(c => !wrecked(c) && Math.hypot(c.x - p.x, c.z - p.z) < SAFE_SEEN_M)) {
      g.toast('The police can see you. Get further ahead of them before you go inside.', 3);
      return false;
    }
    this.inside = p;
    g.lieLow(SAFE_S);
    you.x = p.x;
    you.z = p.z;
    you.speed = 0;
    g.toast(
      g.stars
        ? 'You slip inside. Stay put for a minute and the police give up.'
        : 'Home sweet home. Nobody is looking for you.',
    );
    return true;
  }

  /** Steps back outside; true when you were inside. */
  leave() {
    if (!this.inside) return false;
    this.inside = null;
    if (this.g.stars) this.g.toast('Back outside, and still wanted.', 2.5);
    return true;
  }
}
