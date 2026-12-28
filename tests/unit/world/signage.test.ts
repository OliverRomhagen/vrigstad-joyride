import { describe, expect, it } from 'vitest';
import {
  DOOR_FRAME_TOP_M,
  DOOR_FRAME_W_M,
  DOOR_H_M,
  doorRoll,
  frontDoor,
  nearestStreetPoint,
} from '#world/building-doors';
import {
  type BuildingShape,
  forEachBuilding,
  groundWindowRows,
  groundWindowTopY,
  PLINTH_TOP_M,
  STOREY_M,
  WINDOW_SILL_M,
} from '#world/buildings';
import { BuildingKind, LandUse, type Poi, PoiKind, PoiMatch, type Road, RoadClass, RoadUse } from '#world/data';
import { Heightfield } from '#world/heightfield';
import {
  OUTBUILDING_FRAME_M,
  type OutbuildingDoor,
  OutbuildingDoorKind,
  outbuildingDoors,
} from '#world/outbuilding-doors';
import { RoadNetwork } from '#world/roads';
import { NAMES_BY_WORD } from '#world/sign-names';
import {
  planShopfronts,
  planSigns,
  SHOP_MARGIN_M,
  SHOPFRONT_H_M,
  SIGN_DEPTH_M,
  type SignStyle,
  signFor,
  signLook,
  stationNames,
} from '#world/signage';
import { makeWorld } from './fixture';

// A street along z = 0 and a 20 x 15 m building south of it (z 5..20, 300 m², 5.5 m high): its north wall is the front.
const street: Road = { c: RoadClass.STREET, n: 'Gatan', p: [-50, 0, 50, 0] };
const house = (x0: number, z0: number, w: number, d: number, extra = {}) => ({
  p: [x0, z0, x0 + w, z0, x0 + w, z0 + d, x0, z0 + d],
  h: 5.5,
  k: BuildingKind.OTHER,
  ...extra,
});
const poi = (i: number, k: PoiKind, s: string, extra: Partial<Poi> = {}): Poi => ({
  i,
  k,
  s,
  x: 0,
  z: 10,
  b: 0,
  m: PoiMatch.INSIDE,
  ...extra,
});
const plan = (pois: Poi[], b = [house(-10, 5, 20, 15)], r = [street]) => {
  const data = makeWorld({ b, r, poi: pois });
  return planSigns(data, new Heightfield(data), new RoadNetwork(data, new Heightfield(data)));
};

const fronts = (pois: Poi[], b = [house(-10, 5, 20, 15)], r = [street]) => {
  const data = makeWorld({ b, r, poi: pois });
  return planShopfronts(data, new Heightfield(data), new RoadNetwork(data, new Heightfield(data)));
};

describe('signFor', () => {
  it('uses generic Swedish words, never the name or brand', () => {
    const s = signFor({ k: PoiKind.FUEL, s: 'fuel' });
    expect(s?.text).toBe('Bensin');
    expect(signFor({ k: PoiKind.FOOD_SHOP, s: 'supermarket' })?.text).toBe('Livs');
    expect(signFor({ k: PoiKind.PHARMACY, s: 'pharmacy' })?.text).toBe('Apotek');
    expect(signFor({ k: PoiKind.RESTAURANT, s: 'fast_food', t: { cuisine: 'pizza' } })?.text).toBe('Pizzeria');
    expect(signFor({ k: PoiKind.CAFE, s: 'cafe' })?.text).toBe('Café');
  });

  it('tells the categories apart and gives a church nothing', () => {
    const board = (k: PoiKind, s: string) => signFor({ k, s })?.style.board;
    expect(
      new Set([
        board(PoiKind.FUEL, 'fuel'),
        board(PoiKind.FOOD_SHOP, 'supermarket'),
        board(PoiKind.PHARMACY, 'pharmacy'),
        board(PoiKind.RESTAURANT, 'restaurant'),
        board(PoiKind.BANK, 'bank'),
      ]).size,
    ).toBe(5);
    expect(signFor({ k: PoiKind.WORSHIP, s: 'place_of_worship' })).toBeNull();
    expect(signFor({ k: PoiKind.CIVIC, s: 'marketplace' })).toBeNull();
  });
});

describe('signLook', () => {
  const look = (i: number, k: PoiKind, s: string) => signLook({ i, k, s }, signFor({ k, s })?.style as SignStyle);
  const ids = Array.from({ length: 200 }, (_, i) => 612268700 + i);

  it('is the same every time, and differs from shop to shop', () => {
    const looks = ids.map(i => look(i, PoiKind.SHOP, 'hairdresser'));
    expect(ids.map(i => look(i, PoiKind.SHOP, 'hairdresser'))).toEqual(looks);
    expect(new Set(looks.map(l => l.layout))).toEqual(new Set(['frame', 'foot', 'mark', 'stripes']));
    expect(new Set(looks.map(l => l.face)).size).toBeGreaterThan(2);
    expect(new Set(looks.map(l => l.board)).size).toBeGreaterThan(4);
  });

  it('gives a mark only to a trade that has one, and three stripes only to a striped sign', () => {
    for (const i of ids) {
      const barber = look(i, PoiKind.SHOP, 'hairdresser');
      expect(barber.mark).toBe(barber.layout === 'mark' ? 'scissors' : null);
      expect(barber.stripes).toHaveLength(barber.layout === 'stripes' ? 3 : 0);
      expect(look(i, PoiKind.SHOP, 'sports').layout).not.toBe('mark');
    }
  });

  it('signs a pharmacy and a school soberly, in the colour of their kind', () => {
    for (const i of ids)
      for (const [k, s] of [
        [PoiKind.PHARMACY, 'pharmacy'],
        [PoiKind.SCHOOL, 'school'],
      ] as const)
        expect(look(i, k, s)).toMatchObject({ face: 'Arimo', stripes: [], board: signFor({ k, s })?.style.board });
  });
});

describe('planSigns', () => {
  it('signs a shop with an invented name and what it sells', () => {
    const [florist] = plan([poi(1, PoiKind.SHOP, 'florist', { n: 'Riktiga Blomman' })]);
    expect(NAMES_BY_WORD.Blommor).toContainEqual({ text: florist.text, small: florist.small });
    const [library] = plan([poi(1, PoiKind.LIBRARY, 'library')]);
    expect(library).toMatchObject({ text: 'Bibliotek', small: null });
  });

  it('gives names only to the signs it puts up, so a trade twice on one building takes one name', () => {
    // as many barbers as there are barbers' names in the first building, one sign between them, and one more next door
    const many = NAMES_BY_WORD.Frisör!.length,
      barbers = Array.from({ length: many }, (_, i) => poi(i + 1, PoiKind.SHOP, 'hairdresser')),
      nextDoor = poi(many + 1, PoiKind.SHOP, 'hairdresser', { x: 25, b: 1 }),
      signs = plan([...barbers, nextDoor], [house(-10, 5, 20, 15), house(15, 5, 20, 15)]);
    expect(signs).toHaveLength(2);
    for (const sign of signs) expect(NAMES_BY_WORD.Frisör).toContainEqual({ text: sign.text, small: sign.small });
  });

  it('takes no name for a sign the door leaves out, so the same trade next door gets it', () => {
    // a low 6 m wall whose house door is where its only sign would go, with no room over it or beside it; both hotels
    // hash to the same name first, and the lower id would take it
    const doored = house(-40, 5, 6, 12, { h: 3.8 }),
      nextDoor = poi(5, PoiKind.LODGING, 'hotel', { x: 25, b: 1 }),
      alone = plan([{ ...nextDoor, b: 0 }], [house(15, 5, 20, 15)]),
      signs = plan([poi(1, PoiKind.LODGING, 'hotel', { x: -37 }), nextDoor], [doored, house(15, 5, 20, 15)]);
    expect(plan([poi(1, PoiKind.LODGING, 'hotel', { x: -37 })], [doored])).toEqual([]);
    expect(signs.map(s => [s.text, s.small])).toEqual(alone.map(s => [s.text, s.small]));
    expect(signs.map(s => s.text)).toEqual(['Monte Carlo']);
  });

  it('calls a petrol station the same on its wall as on its canopy, also when another gets no sign', () => {
    // the first building has room for one sign, so its other stations are named only on their canopies, and take every name
    const many = NAMES_BY_WORD.Bensin!.length;
    const pois = Array.from({ length: many + 1 }, (_, i) =>
        poi(i + 1, PoiKind.FUEL, 'fuel', i < many ? {} : { x: 25, b: 1 }),
      ),
      signs = plan(pois, [house(-10, 5, 20, 15), house(15, 5, 20, 15)]),
      names = stationNames(pois);
    expect(signs).toHaveLength(2);
    for (const sign of signs) expect(sign.text).toBe(names.get(pois[sign.poi].i)?.text);
  });

  it('puts the sign on the wall that faces the street, above the windows, scaled to the wall', () => {
    const [sign] = plan([poi(1, PoiKind.PHARMACY, 'pharmacy', { n: 'Apotek Riktigt', br: 'Kedjan' })]);
    expect(sign).toMatchObject({ text: 'Apotek', nx: 0, nz: -1 });
    expect(sign.z).toBeCloseTo(5 - SIGN_DEPTH_M, 5);
    expect(sign.x).toBeCloseTo(0, 5);
    expect(sign.y).toBeGreaterThan(2.4); // over the ground floor's windows, which end 2.15 m above the base
    expect(sign.y + sign.h / 2).toBeLessThan(5.5);
    expect(sign.w).toBeLessThanOrEqual(20);
    expect(JSON.stringify(sign)).not.toMatch(/Riktigt|Kedjan/);
  });

  it('starts above the real window top, which the window tile stretches on a low wall', () => {
    const [sign] = plan([poi(1, PoiKind.PHARMACY, 'pharmacy')], [house(-10, 5, 20, 15, { h: 6.5 })]);
    const windowTop = groundWindowTopY(0, 6.5);
    expect(windowTop).toBeCloseTo(0.2 + 2.32, 2); // 6.3 m of wall is two rows of 3.025 m, and a window ends 2.15/2.8 up its row, on top of the 0.2 m base
    expect(sign.y - sign.h / 2).toBeGreaterThanOrEqual(windowTop);
  });

  it('centres the sign on a gable end, which the roof splits at its ridge', () => {
    // 8 m wide, its ridge running north-south, so the north wall towards the street is a gable end
    const [sign] = plan([poi(1, PoiKind.PHARMACY, 'pharmacy')], [house(-4, 5, 8, 15, { g: [0, 5, 0, 20, 4] })]);
    expect(sign).toMatchObject({ nx: 0, nz: -1 });
    expect(sign.x).toBeCloseTo(0, 5);
  });

  it('prefers a long wall to a short one when both face the street', () => {
    // a street at the corner: the 20 m north wall and the 6 m west wall both look towards it
    const west = { c: RoadClass.STREET, n: 'Hörn', p: [-16, 0, -16, 40] };
    const [sign] = plan([poi(1, PoiKind.FOOD_SHOP, 'supermarket')], [house(-10, 5, 20, 6)], [street, west]);
    expect(sign.nz).toBe(-1);
  });

  it('leaves out what is not surely in the building: nearest-building guesses and unmatched POIs', () => {
    expect(plan([poi(1, PoiKind.PHARMACY, 'pharmacy', { m: PoiMatch.NEAREST })])).toEqual([]);
    expect(plan([poi(1, PoiKind.PHARMACY, 'pharmacy', { b: undefined, m: undefined })])).toEqual([]);
  });

  it('accepts a POI that is the building itself', () => {
    expect(plan([poi(1, PoiKind.PHARMACY, 'pharmacy', { m: PoiMatch.SAME_ELEMENT })])).toHaveLength(1);
  });

  it('skips a church, a shed, a low building, and a building with no street near', () => {
    const p = [poi(1, PoiKind.FOOD_SHOP, 'supermarket')];
    expect(plan(p, [house(-10, 5, 20, 15, { k: BuildingKind.CHURCH })])).toEqual([]);
    expect(plan(p, [house(-3, 5, 5, 5)])).toEqual([]); // 25 m²
    expect(plan(p, [house(-10, 5, 20, 15, { h: 2.8 })])).toEqual([]); // no room above the windows
    expect(plan(p, [house(-10, 100, 20, 15)])).toEqual([]); // 100 m from the street
  });

  it('uses the wall that faces the street, wherever that is, and no path', () => {
    // the street is north; a building whose only long wall faces south, behind a 5 m north wall, still has a north wall
    const side = { c: RoadClass.STREET, n: 'Bakom', p: [-50, 60, 50, 60] };
    const [sign] = plan([poi(1, PoiKind.PHARMACY, 'pharmacy')], [house(-10, 5, 20, 15)], [side]);
    expect(sign.nz).toBe(1);
    expect(
      plan([poi(1, PoiKind.PHARMACY, 'pharmacy')], [house(-10, 5, 20, 15)], [{ ...side, c: RoadClass.PATH }]),
    ).toEqual([]);
  });

  it('ignores sidewalks as streets', () => {
    const data = makeWorld({
      b: [house(-10, 5, 20, 15)],
      r: [{ ...street, s: RoadUse.SIDEWALK }],
      poi: [poi(1, PoiKind.PHARMACY, 'pharmacy')],
    });
    expect(planSigns(data, new Heightfield(data), new RoadNetwork(data, new Heightfield(data)))).toEqual([]);
  });

  it('shares a facade between businesses without overlap, and one trade once', () => {
    const signs = plan([
      poi(1, PoiKind.PHARMACY, 'pharmacy'),
      poi(2, PoiKind.CAFE, 'cafe'),
      poi(3, PoiKind.CAFE, 'ice_cream', { n: 'Annat' }),
      poi(4, PoiKind.CAFE, 'cafe'), // a second Café: one sign
    ]);
    expect(signs.map(s => s.poi)).toEqual([0, 1, 2]);
    const spans = signs.map(s => [s.x - s.w / 2, s.x + s.w / 2]).sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < spans.length; i++) expect(spans[i][0]).toBeGreaterThanOrEqual(spans[i - 1][1]);
    for (const [a, b] of spans) expect(a >= -10 && b <= 10).toBe(true);
  });

  it('keeps clear of the front door: over it where the wall has room, else beside it', () => {
    // the same shop house at many spots along the street, so its door lands on each of its window boundaries; gabled
    // too, its ridge running north-south 6 m from the west end, so the roof's ring splits the north wall unevenly and the door is on one part
    const overByGable = [0, 0];
    for (let x0 = -40; x0 <= 20; x0 += 0.7) {
      for (const [h, gabled] of [
        [5.5, false],
        [4.4, false],
        [5.5, true],
      ] as const) {
        const ridge: [number, number, number, number, number] = [x0 + 6, 5, x0 + 6, 20, 10];
        const data = makeWorld({
          b: [house(x0, 5, 20, 15, gabled ? { h, g: ridge } : { h })],
          r: [street],
          poi: [poi(1, PoiKind.PHARMACY, 'pharmacy')],
        });
        const heightfield = new Heightfield(data);
        const roads = new RoadNetwork(data, heightfield);
        let shape: BuildingShape | undefined;
        forEachBuilding(data, heightfield, s => {
          shape = s;
        });
        if (!shape) throw new Error('no building');
        const door = frontDoor(shape, nearestStreetPoint(data, roads, shape.centre.x, shape.centre.z), doorRoll(shape));
        const [sign] = planSigns(data, heightfield, roads);
        if (!door || !sign) continue;
        // the door's wall runs along the roof's ring, eastwards on the north wall, which faces the street as the sign's does
        const from = shape.ring[door.wall];
        const to = shape.ring[(door.wall + 1) % shape.ring.length];
        expect([from.z, to.z]).toEqual([5, 5]);
        const doorX = from.x + door.along,
          doorTop = PLINTH_TOP_M + DOOR_H_M + DOOR_FRAME_TOP_M;
        const besideIt = Math.abs(sign.x - doorX) >= sign.w / 2 + DOOR_FRAME_W_M / 2;
        const aboveIt = sign.y - sign.h / 2 >= doorTop;
        expect(besideIt || aboveIt).toBe(true);
        if (aboveIt && !besideIt) overByGable[Number(gabled)]++;
        expect(sign.y + sign.h / 2).toBeLessThanOrEqual(h - 0.25);
      }
    }
    for (const over of overByGable) expect(over).toBeGreaterThan(0); // some doors did fall under the sign's first place
  });

  it('keeps clear of every door of a workshop: over the loading doors, or beside them under a low roof', () => {
    // 60 m of wall on industrial land: a loading door in the middle of each half, one with a door for people beside it
    for (const [h, over] of [
      [7, true],
      [3.8, false],
    ] as const) {
      const data = makeWorld({
        b: [house(-30, 5, 60, 15, { h })],
        r: [street],
        l: [{ k: LandUse.INDUSTRIAL, p: [-50, 1, 50, 1, 50, 40, -50, 40] }],
        poi: [poi(1, PoiKind.SERVICE, 'car_wash'), poi(2, PoiKind.POST, 'post_office')], // no shop, whose glazed front would replace the doors
      });
      const field = new Heightfield(data),
        roads = new RoadNetwork(data, field),
        doors: OutbuildingDoor[] = [];
      forEachBuilding(data, field, (shape, i) => doors.push(...(outbuildingDoors(data, roads)(shape, i) ?? [])));
      expect(doors.map(d => d.kind)).toEqual([
        OutbuildingDoorKind.LOADING,
        OutbuildingDoorKind.LOADING,
        OutbuildingDoorKind.PERSONNEL,
      ]);
      const signs = planSigns(data, field, roads);
      expect(signs).toHaveLength(2);
      for (const s of signs)
        for (const d of doors) {
          const isOver = s.y - s.h / 2 >= d.heightM + OUTBUILDING_FRAME_M,
            isBeside = Math.abs(s.x - d.x) >= s.w / 2 + d.widthM / 2 + OUTBUILDING_FRAME_M;
          expect(isOver || isBeside).toBe(true);
          if (d.kind === OutbuildingDoorKind.LOADING && !isBeside) expect(over).toBe(true); // the lower door for people can have the sign over it
        }
    }
  });

  it('drops what does not fit, the lower priority first', () => {
    // a 6 m wall holds two signs of 2.2 m beside a door with no canopy over it: this house's roll gives it none
    const signs = plan(
      [poi(1, PoiKind.SHOP, 'florist'), poi(2, PoiKind.FUEL, 'fuel'), poi(3, PoiKind.CAFE, 'cafe')],
      [house(-4, 5, 6, 10)],
    );
    expect(signs.map(s => s.poi).sort()).toEqual([1, 2]); // the fuel and the café
  });
});

describe('planShopfronts', () => {
  it('puts a glazed front with an entrance on the street wall of a building with a shop', () => {
    // one storey, 4 m: the glass gets its whole height with a sign's room above it
    const [f] = fronts([poi(1, PoiKind.FOOD_SHOP, 'supermarket')], [house(-10, 5, 20, 15, { h: 4 })]);
    expect(f).toMatchObject({ building: 0, nx: 0, nz: -1, len: 20 }); // the north wall, towards the street
    expect(f.y0).toBeCloseTo(PLINTH_TOP_M, 6);
    expect(f.y1 - f.y0).toBeCloseTo(SHOPFRONT_H_M, 6);
    // the entrance, and some glass on each side of it, all inside the wall's ends
    const door0 = f.entranceAt - f.entranceW / 2;
    const door1 = f.entranceAt + f.entranceW / 2;
    expect(door0).toBeGreaterThanOrEqual(SHOP_MARGIN_M + 0.8 - 1e-9);
    expect(f.len - SHOP_MARGIN_M - door1).toBeGreaterThanOrEqual(0.8 - 1e-9);
    expect([1.2, 1.6]).toContain(f.entranceW);
    expect(f.doubleEntrance).toBe(f.entranceW === 1.6);
    expect(f.entranceH).toBeLessThanOrEqual(2.3);
    expect(f.entranceH).toBeLessThan(f.y1 - f.y0);
  });

  it('leaves houses, unsure matches and churches alone', () => {
    expect(fronts([])).toEqual([]);
    expect(fronts([poi(1, PoiKind.SHOP, 'bakery', { m: PoiMatch.NEAREST })])).toEqual([]);
    expect(fronts([poi(1, PoiKind.BANK, 'bank')])).toEqual([]); // a bank has a sign, but no shop window
    expect(fronts([poi(1, PoiKind.SHOP, 'bakery')], [house(-10, 5, 20, 15, { k: BuildingKind.CHURCH })])).toEqual([]);
  });

  it('skips a wall too short for an entrance with glass each side', () => {
    expect(fronts([poi(1, PoiKind.CAFE, 'cafe')], [house(-2, 5, 3.6, 15)])).toEqual([]);
  });

  it('is the same wall every time, and the shop sign hangs over its glass', () => {
    const pois = [poi(1, PoiKind.PHARMACY, 'pharmacy')];
    expect(fronts(pois)).toEqual(fronts(pois));
    const [f] = fronts(pois);
    const [sign] = plan(pois);
    expect(sign.y - sign.h / 2).toBeGreaterThanOrEqual(f.y1);
    expect(sign.y - sign.h / 2).toBeGreaterThan(groundWindowTopY(0, 5.5));
  });

  it('keeps the glass no lower than the windows it replaces on a tall single storey', () => {
    // 4.5 m with one row of windows, stretched tall: their tops are above SHOPFRONT_H_M, so the glass reaches them
    const tall = house(-10, 5, 20, 15, { h: 4.5 });
    const [f] = fronts([poi(1, PoiKind.SHOP, 'bakery')], [tall]);
    expect(f).toBeDefined();
    expect(groundWindowTopY(0, 4.5)).toBeGreaterThan(PLINTH_TOP_M + SHOPFRONT_H_M);
    expect(f.y1).toBeCloseTo(groundWindowTopY(0, 4.5), 6);
  });

  it("keeps the glass and the sign over it below the next storey's windows", () => {
    // the default 5.5 m building has two storeys of windows: the sign ends under the upper ones' sill
    const pois = [poi(1, PoiKind.SHOP, 'florist')];
    const [f] = fronts(pois);
    const [sign] = plan(pois);
    const { yb, yt, rows } = groundWindowRows(0, 5.5);
    expect(rows).toBe(2);
    const upperSill = yb + ((yt - yb) / rows) * (1 + WINDOW_SILL_M / STOREY_M);
    expect(f).toBeDefined();
    expect(sign.y - sign.h / 2).toBeGreaterThanOrEqual(f.y1);
    expect(sign.y + sign.h / 2).toBeLessThan(upperSill);
    expect(f.y1 - f.y0).toBeLessThan(SHOPFRONT_H_M); // lowered to make the room
  });
});
