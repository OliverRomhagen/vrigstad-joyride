import { describe, expect, it } from 'vitest';
import { Breakables } from '#game/sim/breakables';
import {
  CAR_BREAKS_GLASS_MS,
  type FootPose,
  Glass,
  type Pane,
  paneOnSegment,
  panesAtCar,
  panesOf,
} from '#game/sim/glass-panes';
import { PHYSICS } from '#game/sim/physics-tunables';
import { GLASS_HARDNESS } from '#game/sim/sounds/impacts';
import { BUS_SHELTER, BUS_SHELTER_BACK_PANELS, BUS_SHELTER_PANES } from '#world/furniture/definitions';

// a shelter at the origin, open to the south (+z): its back's panels 0 to 2 run east–west just inside its north edge,
// 1 in the middle; 3 is the left (west) end and 4 the right (east)
const shelter = { id: 'osm:node/1', kind: 'bus-shelter', x: 0, z: 0, rotationY: 0, scale: 1 } as const;
const flat = () => 0;
const none = () => false;
const backZ = BUS_SHELTER_PANES[1].z;
const id = (k: number) => `osm:node/1:${k}`;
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
    expect(panes.map(p => p.id)).toEqual([0, 1, 2, 3, 4].map(id));
    const [westBack, back, eastBack, left, right] = panes;
    expect(back).toMatchObject({ x: 0, z: backZ, placementId: 'osm:node/1', k: 1 });
    expect(back.y).toBeCloseTo(2 + BUS_SHELTER_PANES[1].y);
    // three panels of one width between the corner posts, a post of the frame between each two
    const { widthM: w, frameM: t } = BUS_SHELTER,
      n = BUS_SHELTER_BACK_PANELS;
    expect(n).toBe(3);
    expect(back.hx).toBeCloseTo((w - 2 * t - (n - 1) * t) / n / 2);
    expect(westBack.hx).toBeCloseTo(back.hx);
    expect(eastBack.x - back.x).toBeCloseTo(2 * back.hx + t);
    expect(westBack.x).toBeCloseTo(-eastBack.x);
    expect(eastBack.x + eastBack.hx).toBeCloseTo(w / 2 - t); // up to the corner post
    expect(left.x).toBeLessThan(0);
    expect(right.x).toBeGreaterThan(0);
  });

  it('turns them with their placement, as three.js turns it', () => {
    const [, back, , left] = panesOf([{ ...shelter, x: 10, rotationY: Math.PI / 2 }], flat);
    expect(back.x).toBeCloseTo(10 + backZ); // the back now faces west
    expect(back.z).toBeCloseTo(0);
    // x' = x cos + z sin, z' = −x sin + z cos: the left end, at −x, comes round to +z
    expect(left.x).toBeCloseTo(10 + BUS_SHELTER_PANES[3].z);
    expect(left.z).toBeCloseTo(-BUS_SHELTER_PANES[3].x);
    expect(left.z).toBeGreaterThan(0);
  });
});

describe('a segment through the panes', () => {
  const panes = panesOf([shelter], flat),
    y = panes[0].y;

  it('finds the first pane along it, and where', () => {
    const at = { t: 0 };
    // from the open front, north through the back
    expect(paneOnSegment(panes, 0, y, 2, 0, y, -2, 0, none, at)).toBe(1);
    expect(at.t).toBeCloseTo((2 - backZ) / 4, 2);
    // from the east, through the right end first
    expect(paneOnSegment(panes, 5, y, -0.3, -5, y, -0.3, 0, none, at)).toBe(4);
  });

  it('misses above the glass, beside it, short of it, and a pane left out', () => {
    expect(paneOnSegment(panes, 0, 2.45, 2, 0, 2.45, -2, 0, none)).toBe(-1); // at the roof, over the glass
    expect(paneOnSegment(panes, 0, y, 2, 0, y, 0, 0, none)).toBe(-1); // stops inside the shelter
    expect(paneOnSegment(panes, 8, y, 2, 8, y, -2, 0, none)).toBe(-1);
    expect(paneOnSegment(panes, 0, y, 2, 0, y, -2, 0, p => p.k === 1)).toBe(-1);
  });
});

describe("a car's body at the panes", () => {
  const panes = panesOf([shelter], flat);

  it('finds the pane a car is about to drive into, within its margin', () => {
    const out: number[] = [];
    // from the north, heading south (+z, h = π), its nose 0.5 m short of the back
    const c = car(0, backZ - 2.75, Math.PI);
    expect(panesAtCar(panes, c, 0, 0, flat, 0.1, none, out)).toBe(0);
    // 1.8 m wide, square on to the middle panel: it takes the panels either side too
    expect(panesAtCar(panes, c, 0, 0, flat, 0.6, none, out)).toBe(3);
    expect(out).toEqual([0, 1, 2]);
  });

  it('reaches further only ahead, where this step takes it, and back in reverse', () => {
    const out: number[] = [];
    // its nose 0.5 m short of the back: this step's 0.6 m takes it there, driving forward
    expect(panesAtCar(panes, car(0, backZ - 2.75, Math.PI), 0.6, 0, flat, 0, none, out)).toBe(3);
    // the same car facing away, reversing into it
    expect(panesAtCar(panes, car(0, backZ - 2.75, 0), -0.6, 0, flat, 0, none, out)).toBe(3);
    // driving past along the back, 0.4 m off it at 20 m/s: not touched, however far it moves this step
    const past = car(0, backZ - 0.9 - 0.4, Math.PI / 2);
    expect(panesAtCar(panes, past, 20 / 60, 0, flat, 0.15, none, [])).toBe(0);
  });

  it('leaves a car high over the glass alone', () => {
    expect(panesAtCar(panes, car(0, backZ - 2.5, Math.PI), 0, 4, flat, 0.6, none, [])).toBe(0);
  });
});

describe('the glass', () => {
  // knocked: the shelter's foot where its body lies once a car or a shot knocked it off its stand; null while it stands
  const setup = (knocked: FootPose | null = null) => {
    const panes: Pane[] = panesOf([shelter], flat),
      breakables = new Breakables(),
      broke: string[] = [],
      mended: string[] = [],
      sounds: number[] = [],
      vandalised = { n: 0, atYou: false, x: Number.NaN, z: Number.NaN },
      cars: ReturnType<typeof car>[] = [];
    let nowS = 0;
    const glass = new Glass(
      {
        breakables,
        nowS: () => nowS,
        groundAt: flat,
        knockedPose: (_id, out) => {
          if (knocked) Object.assign(out, knocked);
          return !!knocked;
        },
        broke: p => broke.push(p.id),
        mended: p => mended.push(p.id),
        sounded: (_x, _y, _z, hardness) => sounds.push(hardness),
        vandalised: at => {
          vandalised.n++;
          vandalised.atYou = !at;
          vandalised.x = at?.x ?? Number.NaN;
          vandalised.z = at?.z ?? Number.NaN;
        },
        cars: () => cars,
      },
      panes,
    );
    return {
      glass,
      breakables,
      broke,
      mended,
      sounds,
      vandalised,
      cars,
      y: panes[1].y,
      at: (s: number) => {
        nowS = s;
      },
    };
  };

  it('breaks the back under a car driven into it fast enough, with one sound, and not under a slow one', () => {
    const { glass, broke, sounds } = setup();
    const nose = backZ - 2.35; // its nose 0.1 m short of the back
    expect(glass.drive(car(0, nose, Math.PI, CAR_BREAKS_GLASS_MS - 0.5), 1 / 60)).toBe(0);
    expect(glass.drive(car(0, nose, Math.PI, CAR_BREAKS_GLASS_MS), 1 / 60)).toBe(3);
    expect(broke).toEqual([0, 1, 2].map(id));
    // one sound for the three, at the slowest that breaks them: no softer than a swing, and harder for more panes
    expect(sounds).toEqual([GLASS_HARDNESS.CAR_LEAST + GLASS_HARDNESS.MORE_PANES]);
    expect(glass.drive(car(0, nose, Math.PI, 20), 1 / 60)).toBe(0); // broken already
  });

  it('tells where a broken pane is missing, on a shelter still standing', () => {
    const { glass, y } = setup();
    expect(glass.brokenPaneAt(0, y, backZ + 0.03)).toBeNull(); // still whole
    expect(glass.shot(0, y, 3, 0, y, -3)).toBe('osm:node/1');
    expect(glass.brokenPaneAt(0, y, backZ + 0.03)).toBe('osm:node/1'); // the frame's face, in the opening
    expect(glass.brokenPaneAt(0, 2.45, backZ)).toBeNull(); // at the roof, above where the glass was
    expect(glass.brokenPaneAt(3, y, -0.3)).toBeNull(); // the right end, still whole
  });

  it('counts the opening only across the glass: the posts beside a broken pane still stop a shot', () => {
    const { glass, y } = setup(),
      [, back] = panesOf([shelter], flat);
    glass.shot(0, y, 3, 0, y, -3); // the middle panel
    expect(glass.brokenPaneAt(back.hx - 0.01, y, backZ + 0.03)).toBe('osm:node/1'); // at the opening's edge
    expect(glass.brokenPaneAt(back.hx + BUS_SHELTER.frameM / 2, y, backZ + 0.03)).toBeNull(); // the post beside it
    expect(glass.brokenPaneAt(0, back.y - back.hy - 0.03, backZ + 0.03)).toBeNull(); // the frame under the glass
  });

  it("doesn't break a pane behind a wall on a swing", () => {
    const { glass, broke, y } = setup();
    expect(glass.swing(3, y, -0.3, -1, 0, 2.1, () => true)).toBe(false);
    expect(glass.swing(3, y, -0.3, -1, 0, 2.1, () => false)).toBe(true);
    expect(broke).toEqual([id(4)]);
  });

  it('hits the panes where the furniture stands after a rebuild, keeping the record', () => {
    const { glass, breakables, y } = setup();
    glass.shot(0, y, 3, 0, y, -3);
    glass.setPanes(panesOf([{ ...shelter, x: 20 }], flat));
    expect(glass.shot(0, y, 3, 0, y, -3)).toBeNull(); // nothing at the old place
    expect(glass.shot(20, y, 3, 20, y, -3)).toBeNull(); // its back still broken
    expect(breakables.isBroken(id(1))).toBe(true);
    expect(glass.swing(23, y, -0.3, -1, 0, 2.1)).toBe(true); // its right end, where it now stands
  });

  it("breaks the first pane on a shot's way, and in a swing's reach", () => {
    const { glass, broke, y } = setup();
    expect(glass.shot(0, y, 3, 0, y, -3)).toBe('osm:node/1');
    expect(glass.swing(3, y, -0.3, -1, 0, 2.1)).toBe(true); // from the east, into the right end
    expect(glass.swing(3, y, -0.3, 1, 0, 2.1)).toBe(false); // facing away
    expect(broke).toEqual([id(1), id(4)]);
  });

  it("counts a swing or a car that breaks glass as vandalism, once a hit, and not a gun's shot, a crime already", () => {
    const { glass, vandalised, y } = setup();
    expect(glass.shot(0, y, 3, 0, y, -3)).toBe('osm:node/1');
    expect(vandalised.n).toBe(0);
    expect(glass.swing(3, y, -0.3, -1, 0, 2.1)).toBe(true);
    expect(vandalised.n).toBe(1);
    expect(vandalised.atYou).toBe(true); // where you swung
    expect(glass.swing(3, y, -0.3, -1, 0, 2.1)).toBe(false); // nothing left to break there
    expect(vandalised.n).toBe(1);
    const other = setup();
    expect(other.glass.drive(car(0, backZ - 2.35, Math.PI, 12), 1 / 60)).toBe(3); // three panels in one hit
    expect(other.vandalised.n).toBe(1);
    expect(other.vandalised.atYou).toBe(true); // at your car
  });

  it("counts glass broken by a throw or the hook as vandalism: they're no gun's shot", () => {
    const { glass, vandalised, y } = setup();
    expect(glass.shot(0, y, 3, 0, y, -3, false)).toBe('osm:node/1');
    expect(vandalised.n).toBe(1);
    // where the pane broke, the middle panel at the shelter's back, not where it was thrown from, but out of the wall the
    // glass sits in, on the side the throw came from: inside the shelter, thrown from its front
    expect(vandalised.atYou).toBe(false);
    expect(vandalised.x).toBeCloseTo(0, 1);
    expect(vandalised.z).toBeGreaterThan(backZ + 0.3);
    expect(vandalised.z).toBeLessThan(backZ + 1);
    expect(glass.shot(3, y, -0.3, -3, y, -0.3, true)).toBe('osm:node/1'); // a gun's, through the ends
    expect(vandalised.n).toBe(1);
  });

  it('breaks an end pane with a shot through the opening where the back pane is out', () => {
    const { glass, broke, y } = setup();
    expect(glass.shot(0, y, -3, 0, y, 3)).toBe('osm:node/1'); // from behind: the middle panel breaks, and only it
    expect(broke).toEqual([id(1)]);
    // from just behind, through its opening at a slant, past the whole panel beside it, on to the right end
    expect(glass.shot(0, y, -0.9, 2.5, y, -0.1)).toBe('osm:node/1');
    expect(broke).toEqual([id(1), id(4)]);
  });

  it('breaks a pane where its knocked-over shelter lies, not where it stood', () => {
    // shoved 5 m east and tipped onto its back: turned −90° about x, its up goes to −z and its back (−z) goes down
    const tip = -Math.PI / 2,
      { glass, broke, y } = setup({ x: 5, y: 0, z: 0, qx: Math.sin(tip / 2), qy: 0, qz: 0, qw: Math.cos(tip / 2) });
    expect(glass.shot(0, y, 3, 0, y, -3)).toBeNull(); // nothing where it stood
    // the back's middle (0, y, z) turned so: (0, z, −y) from the foot, lying flat just off the ground, y m north
    const back = BUS_SHELTER_PANES[1];
    expect(glass.shot(5, 3, -back.y, 5, -1, -back.y)).toBe('osm:node/1');
    expect(broke).toEqual([id(1)]);
  });

  it('puts a pane back once its time has come and the player is far from it, as a knocked prop', () => {
    const { glass, mended, breakables, y, at } = setup(),
      near = { x: 10, z: 0 },
      far = { x: 0, z: PHYSICS.PROP_RESPAWN_M + 1 };
    glass.shot(0, y, 3, 0, y, -3);
    at(PHYSICS.PROP_RESPAWN_S - 1);
    glass.step(far);
    expect(mended).toEqual([]); // not due yet
    at(PHYSICS.PROP_RESPAWN_S);
    glass.step(near);
    expect(mended).toEqual([]); // due, but in sight
    at(PHYSICS.PROP_RESPAWN_S + 0.5);
    glass.step(far);
    expect(mended).toEqual([]); // checked again only a second on
    at(PHYSICS.PROP_RESPAWN_S + 1);
    glass.step(far);
    expect(mended).toEqual([id(1)]);
    expect(breakables.isBroken(id(1))).toBe(false);
  });

  it('waits to put a pane back while a car stands in its shelter, whoever broke it', () => {
    const { glass, mended, cars, y, at } = setup(),
      far = { x: 0, z: PHYSICS.PROP_RESPAWN_M + 1 };
    glass.shot(0, y, 3, 0, y, -3);
    cars.push(car(0, 1, Math.PI / 2)); // parked across the shelter's open front, its body in the footprint
    at(PHYSICS.PROP_RESPAWN_S);
    glass.step(far);
    expect(mended).toEqual([]);
    cars[0] = car(0, 4, Math.PI / 2); // driven out onto the road
    at(PHYSICS.PROP_RESPAWN_S + 1);
    glass.step(far);
    expect(mended).toEqual([id(1)]);
  });

  it("reads the props' time and distance at each check, so tuning them applies at once", () => {
    const { S, M } = { S: PHYSICS.PROP_RESPAWN_S, M: PHYSICS.PROP_RESPAWN_M };
    try {
      const { glass, mended, y, at } = setup();
      glass.shot(0, y, 3, 0, y, -3);
      at(10);
      glass.step({ x: 10, z: 0 });
      expect(mended).toEqual([]);
      PHYSICS.PROP_RESPAWN_S = 5;
      PHYSICS.PROP_RESPAWN_M = 5;
      at(11);
      glass.step({ x: 10, z: 0 });
      expect(mended).toEqual([id(1)]);
    } finally {
      PHYSICS.PROP_RESPAWN_S = S;
      PHYSICS.PROP_RESPAWN_M = M;
    }
  });
});
