import { describe, expect, it } from 'vitest';
import { Breakables, PANE_BACK_S } from '#game/sim/breakables';
import { CAR_BREAKS_GLASS_MS, Glass, type Pane, paneOnSegment, panesAtCar, panesOf } from '#game/sim/glass-panes';
import { BUS_SHELTER, BUS_SHELTER_PANES } from '#world/furniture/definitions';

// a shelter at the origin, open to the south (+z): its back pane 0 runs east–west just inside its north edge
const shelter = { id: 'osm:node/1', kind: 'bus-shelter', x: 0, z: 0, rotationY: 0, scale: 1 } as const;
const flat = () => 0;
const none = () => false;
const backZ = BUS_SHELTER_PANES[0].z;
// a car 4.5 m long and 1.8 m wide: its capsule reaches 2.25 m ahead of its middle
const car = (x: number, z: number, h: number, v = 0) => ({
  x,
  z,
  h,
  vh: h,
  v,
  air: 0,
  T: { lengthM: 4.5, widthM: 1.8 },
});

describe('the panes where they stand', () => {
  it("lists a shelter's back and ends, with their ids, in the world", () => {
    const panes = panesOf([shelter, { ...shelter, id: 'gen:bench', kind: 'bench' }], () => 2);
    expect(panes.map(p => p.id)).toEqual(['osm:node/1:0', 'osm:node/1:1', 'osm:node/1:2']);
    const [back, left, right] = panes;
    expect(back).toMatchObject({ x: 0, z: backZ, placement: 0, k: 0 });
    expect(back.y).toBeCloseTo(2 + BUS_SHELTER_PANES[0].y);
    expect(back.hx).toBeCloseTo(BUS_SHELTER.widthM / 2 - BUS_SHELTER.frameM);
    expect(left.x).toBeLessThan(0);
    expect(right.x).toBeGreaterThan(0);
  });

  it('turns them with their placement', () => {
    const [back] = panesOf([{ ...shelter, x: 10, rotationY: Math.PI / 2 }], flat);
    expect(back.x).toBeCloseTo(10 + backZ); // the back now faces west
    expect(back.z).toBeCloseTo(0);
  });
});

describe('a segment through the panes', () => {
  const panes = panesOf([shelter], flat),
    y = panes[0].y;

  it('finds the first pane along it, and where', () => {
    const at = { t: 0 };
    // from the open front, north through the back
    expect(paneOnSegment(panes, 0, y, 2, 0, y, -2, 0, none, at)).toBe(0);
    expect(at.t).toBeCloseTo((2 - backZ) / 4, 2);
    // from the east, through the right end first
    expect(paneOnSegment(panes, 5, y, -0.3, -5, y, -0.3, 0, none, at)).toBe(2);
  });

  it('misses above the glass, beside it, short of it, and a pane left out', () => {
    expect(paneOnSegment(panes, 0, 2.45, 2, 0, 2.45, -2, 0, none)).toBe(-1); // at the roof, over the glass
    expect(paneOnSegment(panes, 0, y, 2, 0, y, 0, 0, none)).toBe(-1); // stops inside the shelter
    expect(paneOnSegment(panes, 8, y, 2, 8, y, -2, 0, none)).toBe(-1);
    expect(paneOnSegment(panes, 0, y, 2, 0, y, -2, 0, p => p.k === 0)).toBe(-1);
  });
});

describe("a car's body at the panes", () => {
  const panes = panesOf([shelter], flat);

  it('finds the pane a car is about to drive into, within its margin', () => {
    const out: number[] = [];
    // from the north, heading south (+z, h = π), its nose 0.5 m short of the back
    const c = car(0, backZ - 2.75, Math.PI);
    expect(panesAtCar(panes, c, 0, flat, 0.1, none, out)).toBe(0);
    expect(panesAtCar(panes, c, 0, flat, 0.6, none, out)).toBe(1);
    expect(out).toEqual([0]);
  });

  it('leaves a car high over the glass alone', () => {
    expect(panesAtCar(panes, car(0, backZ - 2.5, Math.PI), 3, flat, 0.6, none, [])).toBe(0);
  });
});

describe('the glass', () => {
  const setup = (standing = true) => {
    const panes: Pane[] = panesOf([shelter], flat),
      breakables = new Breakables(),
      broke: string[] = [],
      mended: string[] = [],
      sounds: number[] = [];
    let nowS = 0;
    const glass = new Glass({
      panes,
      breakables,
      nowS: () => nowS,
      groundAt: flat,
      standing: () => standing,
      broke: p => broke.push(p.id),
      mended: p => mended.push(p.id),
      sounded: (_x, _y, _z, hardness) => sounds.push(hardness),
    });
    return {
      glass,
      breakables,
      broke,
      mended,
      sounds,
      y: panes[0].y,
      at: (s: number) => {
        nowS = s;
      },
    };
  };

  it('breaks the back under a car driven into it fast enough, with one sound, and not under a slow one', () => {
    const { glass, broke, sounds } = setup();
    const nose = backZ - 2.35; // its nose 0.1 m short of the back
    expect(glass.drive(car(0, nose, Math.PI, CAR_BREAKS_GLASS_MS - 0.5), 1 / 60)).toBe(0);
    expect(glass.drive(car(0, nose, Math.PI, CAR_BREAKS_GLASS_MS), 1 / 60)).toBe(1);
    expect(broke).toEqual(['osm:node/1:0']);
    expect(sounds).toHaveLength(1);
    expect(glass.drive(car(0, nose, Math.PI, 20), 1 / 60)).toBe(0); // broken already
  });

  it("breaks the first pane on a shot's way, and in a swing's reach", () => {
    const { glass, broke, y } = setup();
    expect(glass.shot(0, y, 3, 0, y, -3)).toBe(true);
    expect(glass.swing(3, y, -0.3, -1, 0, 2.1)).toBe(true); // from the east, into the right end
    expect(glass.swing(3, y, -0.3, 1, 0, 2.1)).toBe(false); // facing away
    expect(broke).toEqual(['osm:node/1:0', 'osm:node/1:2']);
  });

  it("breaks nothing on a shelter that isn't standing", () => {
    const { glass, broke, y } = setup(false);
    expect(glass.shot(0, y, 3, 0, y, -3)).toBe(false);
    expect(broke).toEqual([]);
  });

  it('puts a pane back once its time has come', () => {
    const { glass, mended, breakables, y, at } = setup();
    glass.shot(0, y, 3, 0, y, -3);
    at(PANE_BACK_S - 1);
    glass.step();
    expect(mended).toEqual([]);
    at(PANE_BACK_S);
    glass.step();
    expect(mended).toEqual(['osm:node/1:0']);
    expect(breakables.isBroken('osm:node/1:0')).toBe(false);
  });
});
