import { describe, expect, it } from 'vitest';
import { Commands, refuse } from '#game/commands';
import { DMG_MAX } from '#game/health';
import {
  type CarSpot,
  GO_REFUSAL,
  KIOSK,
  kioskPoint,
  MapPlaceKind,
  onMaps,
  Places,
  type PlacesDeps,
  SKROTEN,
  streetDoor,
} from '#game/places';
import { HOME, OUT_OF_REACH_M } from '#game/player';
import { RoadClass } from '#world/data';
import { GRILL_KIOSK } from '#world/landmarks';
import { BEACH_LABEL } from '#world/slattsjon';
import { square } from '../world/fixture';

// A road from a to b, a primary road unless `c` says otherwise.
const road = (ax: number, az: number, bx: number, bz: number, c: RoadClass = RoadClass.PRIMARY) => ({
  p: [
    [ax, az],
    [bx, bz],
  ] as [number, number][],
  c,
});

// The Gästgivaregatan safehouse is the house around (39.9, -43.6): a 20 m square, with a street 10 m north of it.
function places(o: Partial<PlacesDeps> = {}) {
  const toasts: string[] = [],
    lyingLow: number[] = [];
  const g: PlacesDeps = {
    footprints: [{ p: square(30, -50, 20) }],
    roads: [road(0, -60, 80, -60)],
    police: [],
    stars: 0,
    lieLow: s => lyingLow.push(s),
    toast: m => toasts.push(m),
    ...o,
  };
  return { places: new Places(g), toasts, lyingLow };
}

// streetDoor, with -0 turned into 0 so toEqual can compare it
const door = (...a: Parameters<typeof streetDoor>) => {
  const d = streetDoor(...a);
  return d && { mx: d.mx + 0, mz: d.mz + 0, nx: d.nx + 0, nz: d.nz + 0 };
};

describe('streetDoor', () => {
  it('puts the door in the middle of the wall nearest the street, facing out', () => {
    // a 10 m house at the origin with a street 5 m north of it (z points south)
    expect(door(square(0, 0, 10), [road(-20, -5, 30, -5)])).toEqual({ mx: 5, mz: 0, nx: 0, nz: -1 });
    expect(door(square(0, 0, 10), [road(15, -20, 15, 30)])).toEqual({ mx: 10, mz: 5, nx: 1, nz: 0 });
  });

  it('faces a street, not a nearer track', () => {
    const roads = [road(-20, -1, 30, -1, RoadClass.TRACK), road(15, -20, 15, 30, RoadClass.SERVICE)];
    expect(door(square(0, 0, 10), roads)).toEqual({ mx: 10, mz: 5, nx: 1, nz: 0 });
  });

  it('has no door on a house whose walls are all shorter than 2.5 m', () => {
    expect(door(square(0, 0, 2), [road(-20, -5, 30, -5)])).toBeNull();
  });
});

describe('Places', () => {
  // E reaches nothing below from a roof this high over the ground (game.onRoof, actions.ts), so nobody buys at the hatch
  // or knocks at the back from Torggrillen's roof, though both reach checks measure on the ground only (#2515). This pins
  // the eaves over the house's base, which stands at its highest corner: the ground under the roof rises over that base
  // by no more than Torget's gentle slope allows, well inside the 0.85 m the eaves have to spare
  it("keeps Torggrillen's roof out of reach of the kiosk below", () => {
    expect(GRILL_KIOSK.masses.hall.eaveM).toBeGreaterThanOrEqual(OUT_OF_REACH_M);
  });

  it('has a ring outside each safehouse door that is found, then the kiosk counter and Skroten', () => {
    const { places: p } = places();
    expect(p.list).toEqual([
      {
        kind: 'safe',
        name: 'Gästgivaregatan',
        x: 40,
        z: -51.4,
        door: { mx: 40, mz: -50, nx: 0, nz: -1 },
        outline: expect.any(Array),
      },
      {
        kind: 'kiosk',
        name: 'Kiosken',
        ...kioskPoint(KIOSK.counterOutM),
        h: -KIOSK.turnRad,
        car: { ...kioskPoint(KIOSK.d / 2 + 2.2), h: -KIOSK.turnRad + Math.PI / 2 },
      },
      { kind: 'skrot', name: 'Skroten', x: SKROTEN.x, z: SKROTEN.z },
    ]);
  });

  it('takes you to Torget, the kiosk, Skroten, its lift or a safehouse with go, turned where a spot says', () => {
    const { places: p } = places(),
      c = new Commands(),
      went: [number, number, number | undefined, CarSpot | undefined][] = [];
    p.registerCommands(
      c,
      (x, z, name, h, car) => {
        went.push([x, z, h, car]);
        return 'You are at ' + name + '.';
      },
      { verkstan: { x: 50, z: 60, name: "Plåt-Pelle's lift", h: 1.5 } },
    );
    expect(c.run('go Skroten')).toBe('You are at Skroten.');
    expect(went.at(-1)).toEqual([SKROTEN.x, SKROTEN.z, undefined, undefined]); // a car keeps its heading
    expect(c.run('go torget')).toBe('You are at Torget.');
    expect(went.at(-1)).toEqual([HOME.x, HOME.z, undefined, undefined]);
    expect(c.run('go kiosk')).toBe('You are at Kiosken.');
    const [x, z, h, car] = went.at(-1)!; // facing the hatch
    expect(x + 1.2 * Math.sin(h!)).toBeCloseTo(kioskPoint(KIOSK.d / 2).x, 6);
    expect(z - 1.2 * Math.cos(h!)).toBeCloseTo(kioskPoint(KIOSK.d / 2).z, 6);
    // a car stands side-on to the wall, 2.2 m out, so no part of it is in the house
    expect(Math.hypot(car!.x - kioskPoint(KIOSK.d / 2).x, car!.z - kioskPoint(KIOSK.d / 2).z)).toBeCloseTo(2.2, 6);
    expect(Math.sin(car!.h) * (x - car!.x) - Math.cos(car!.h) * (z - car!.z)).toBeCloseTo(0, 6);
    expect(c.run('go gästgivaregatan')).toBe('You are at Gästgivaregatan.');
    expect(c.run('go mars')).toBe(
      'No place called mars. Pick one of: gästgivaregatan, kiosk, skroten, torget, verkstan. Usage: go <place>',
    );
    expect(c.run('tp kiosk')).toBe('You are at Kiosken.');
    expect(c.complete('go ')).toEqual(['gästgivaregatan', 'kiosk', 'skroten', 'torget', 'verkstan']);
    expect(c.run('go verkstan')).toBe("You are at Plåt-Pelle's lift.");
    expect(went.at(-1)).toEqual([50, 60, 1.5, undefined]); // turned to drive in
  });

  it('works out a spot of go as it runs, and passes on its refusal', () => {
    const { places: p } = places(),
      c = new Commands(),
      went: [number, number][] = [];
    let at: { x: number; z: number } | null = { x: 5, z: 6 };
    p.registerCommands(
      c,
      (x, z, name) => {
        went.push([x, z]);
        return 'You are at ' + name + '.';
      },
      { traffic: () => (at ? { ...at, name: "a traffic car's door" } : refuse(GO_REFUSAL.NO_TRAFFIC, 'No traffic.')) },
    );
    expect(c.run('go traffic')).toBe("You are at a traffic car's door.");
    at = { x: 7, z: 8 };
    c.run('go traffic');
    expect(went).toEqual([
      [5, 6],
      [7, 8],
    ]);
    at = null;
    expect(c.execute('go traffic')).toMatchObject({ ok: false, code: GO_REFUSAL.NO_TRAFFIC });
  });

  it('finds Skroten for a car within 4 m of its ring, never for you on foot', () => {
    const { places: p } = places();
    expect(p.skrotenAt(SKROTEN.x + 3.9, SKROTEN.z)?.name).toBe('Skroten');
    expect(p.skrotenAt(SKROTEN.x + 4.1, SKROTEN.z)).toBeNull();
    expect(p.nearest(SKROTEN.x, SKROTEN.z)).toBeNull();
  });

  it('finds the place whose ring you stand on, within 2.2 m', () => {
    const { places: p } = places();
    expect(p.nearest(40, -49.3)?.name).toBe('Gästgivaregatan');
    expect(p.nearest(40, -49.1)).toBeNull();
  });

  it('lets you lie low inside, and back out', () => {
    const { places: p, toasts, lyingLow } = places({ stars: 2 }),
      safe = p.list[0],
      you = { x: 41, z: -52, speed: 4 };
    expect(p.enter(safe, you)).toBe(true);
    expect(p.inside).toBe(safe);
    expect(you).toEqual({ x: 40, z: -51.4, speed: 0 });
    expect(lyingLow).toEqual([60]);
    expect(p.leave()).toBe(true);
    expect(p.inside).toBeNull();
    expect(toasts.at(-1)).toBe('Back outside, and still wanted.');
    expect(p.leave()).toBe(false);
  });

  it('keeps you out while a working police car is within 60 m', () => {
    const police = [{ x: 40, z: 8, dmg: 0 }]; // 59.4 m from the ring
    const { places: p, lyingLow } = places({ police }),
      you = { x: 40, z: -51.4, speed: 0 };
    expect(p.enter(p.list[0], you)).toBe(false);
    expect(p.inside).toBeNull();
    expect(lyingLow).toEqual([]);
    police[0].dmg = DMG_MAX; // a wrecked one can't see you
    expect(p.enter(p.list[0], you)).toBe(true);
  });
});

describe('onMaps', () => {
  it('adds names to what the maps draw, as names alone: no place of its own to use or go to', () => {
    const { places: p } = places(),
      before = [...p.list],
      beach = BEACH_LABEL,
      drawn = onMaps(p.list, [beach]);
    expect(drawn).toEqual([...before, { kind: MapPlaceKind.NAME_ONLY, name: 'Slättsjöbadet', x: -585, z: -922 }]);
    expect(p.list).toEqual(before); // no ring, offer or `go` for it
    expect(p.nearest(beach.x, beach.z)).toBeNull();
    expect(p.marks.map(m => m.id)).not.toContain('place:Slättsjöbadet');
  });
});
