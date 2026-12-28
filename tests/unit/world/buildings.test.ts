import { describe, expect, it } from 'vitest';
import { BUILDING_CELL_M, BuildingIndex, forEachBuilding, roofParts } from '#world/buildings';
import { BuildingKind } from '#world/data';
import { pointInPolygon } from '#world/polygon';
import { makeWorld, square } from './fixture';

const HOUSE = square(0, 0, 10);
const indexWithHouse = () => new BuildingIndex(makeWorld({ b: [{ p: HOUSE, h: 5, k: BuildingKind.OTHER }] }));
/** whether every cell the index visits lists a footprint: an emptied one is dropped */
const everyCellListed = (index: BuildingIndex) => {
  let listed = true;
  index.forEachCell((gx, gz) => {
    if (!index.cellAt(gx, gz)?.length) listed = false;
  });
  return listed;
};

describe('collide', () => {
  it('leaves a circle clear of every wall alone', () => {
    const o = { x: 12, z: 5 };
    expect(indexWithHouse().collide(o, 1)).toBe(false);
    expect(o).toEqual({ x: 12, z: 5 });
  });

  it('leaves a circle alone that is inside the bounds but clear of the corner', () => {
    const o = { x: 11, z: 11 };
    expect(indexWithHouse().collide(o, 1.2)).toBe(false);
    expect(o).toEqual({ x: 11, z: 11 });
  });

  it('lets a circle through a footprint that stopped colliding, which stays in the list', () => {
    const index = indexWithHouse(),
      o = { x: 5, z: 5 };
    index.stopColliding(0);
    expect(index.collide(o, 1)).toBe(false);
    expect(index.footprints).toHaveLength(1);
    expect(everyCellListed(index)).toBe(true);
  });

  it('collides with a solid too, which is no building and stays out of the footprints', () => {
    const index = indexWithHouse(),
      o = { x: 50.5, z: 5 };
    index.addSolid(square(40, 0, 10));
    expect(index.collide(o, 1)).toBe(true);
    expect(o.x).toBeCloseTo(51);
    expect(index.footprints).toHaveLength(1);
  });

  it('pushes a circle that overlaps a wall out to touch it', () => {
    const o = { x: 10.5, z: 5 };
    expect(indexWithHouse().collide(o, 1)).toBe(true);
    expect(o.x).toBeCloseTo(11);
    expect(o.z).toBeCloseTo(5);
  });

  it('pushes a circle inside a footprint out through the nearest wall', () => {
    const o = { x: 9, z: 5 };
    expect(indexWithHouse().collide(o, 0.5)).toBe(true);
    expect(o.x).toBeCloseTo(10.5);
    expect(pointInPolygon(HOUSE, o.x, o.z)).toBe(false);
  });
});

describe('the lookup grid', () => {
  // HOUSE is in cell 0,0 of 40 m; the shed, x from 38 to 42 m and z from -2 to 2 m, straddles cells 0 and 1 across and -1
  // and 0 down
  const index = new BuildingIndex(
    makeWorld({
      b: [
        { p: HOUSE, h: 5, k: BuildingKind.OTHER },
        { p: square(38, -2, 4), h: 3, k: BuildingKind.OTHER },
      ],
    }),
  );

  it('lists the footprints filed in a cell', () => {
    expect(index.cellAt(0, 0)).toEqual([0, 1]);
    expect(index.cellAt(1, -1)).toEqual([1]);
  });

  it('has nothing in a cell no footprint reaches', () => {
    expect(index.cellAt(-1, 0)).toBeUndefined();
    expect(index.cellAt(0, 1)).toBeUndefined();
  });

  it('finds the cell a point is in', () => {
    expect(index.footprintsAt(39.9, -0.1)).toBe(index.cellAt(0, -1));
    expect(index.footprintsAt(40, 0)).toBe(index.cellAt(1, 0));
    expect(index.footprintsAt(-0.1, 5)).toBeUndefined();
  });

  it('visits every cell that lists a footprint', () => {
    const cells: string[] = [];
    index.forEachCell((gx, gz) => cells.push(`${gx},${gz}`));
    expect(cells.sort()).toEqual(['0,-1', '0,0', '1,-1', '1,0']);
  });
});

describe('addFootprint', () => {
  it('adds an outline after the data, which things then collide with', () => {
    const index = indexWithHouse();
    expect(index.addFootprint(square(30, 30, 3))).toBe(1);
    expect(index.footprints[1]).toMatchObject({ x0: 30, x1: 33, z0: 30, z1: 33 });
    expect(index.collide({ x: 31.5, z: 34 }, 1.5)).toBe(true);
  });

  it('files an outline in every cell its bounds touch', () => {
    const index = new BuildingIndex(makeWorld());
    index.addFootprint(square(38, 38, 4)); // straddles the cell corner at (40, 40)
    // each circle overlaps one corner of the outline and stays inside a single 40 m cell, so it only finds it through that cell
    for (const [x, z] of [
      [37.5, 37.5],
      [42.5, 37.5],
      [37.5, 42.5],
      [42.5, 42.5],
    ])
      expect(index.collide({ x, z }, 1)).toBe(true);
  });
});

describe('replaceFootprint', () => {
  const cellsOf = (index: BuildingIndex) => {
    const cells: (readonly [string, number[]])[] = [];
    index.forEachCell((gx, gz) =>
      cells.push([`${gx},${gz}`, [...(index.cellAt(gx, gz) ?? [])].sort((a, b) => a - b)] as const),
    );
    return cells.sort(([a], [b]) => (a < b ? -1 : 1));
  };
  const at = (index: BuildingIndex, x: number) => index.collide({ x, z: 5 }, 0.5);

  it('moves a house: no collision at the old spot, collision at the new one', () => {
    const index = indexWithHouse();
    index.replaceFootprint(0, square(30, 0, 10));
    expect(at(index, 5)).toBe(false);
    expect(at(index, 35)).toBe(true);
  });

  it('keeps every cell in step with the footprints bounds, across cell borders', () => {
    const index = new BuildingIndex(
      makeWorld({
        b: [
          { p: HOUSE, h: 5, k: BuildingKind.OTHER },
          { p: square(100, 100, 10), h: 5, k: BuildingKind.OTHER },
        ],
      }),
    );
    index.replaceFootprint(0, square(30, 30, 20)); // straddles the cell corner at (40, 40)
    const cell = BUILDING_CELL_M;
    for (let gx = -2; gx < 6; gx++) {
      for (let gz = -2; gz < 6; gz++) {
        const listed = index.cellAt(gx, gz) ?? [];
        index.footprints.forEach((f, i) => {
          const touches = f.x0 < (gx + 1) * cell && f.x1 >= gx * cell && f.z0 < (gz + 1) * cell && f.z1 >= gz * cell;
          // a bound exactly on a cell border is filed in the cell it starts, as floor() puts it
          const filed =
            Math.floor(f.x0 / cell) <= gx &&
            gx <= Math.floor(f.x1 / cell) &&
            Math.floor(f.z0 / cell) <= gz &&
            gz <= Math.floor(f.z1 / cell);
          expect(listed.includes(i), `footprint ${i} in cell ${gx},${gz}`).toBe(filed);
          if (touches) expect(filed).toBe(true);
        });
      }
    }
    expect(everyCellListed(index)).toBe(true);
  });

  it('gives the grid of a fresh index when a house moves back', () => {
    const world = makeWorld({
      b: [
        { p: square(30, 30, 20), h: 5, k: BuildingKind.OTHER },
        { p: square(100, 100, 10), h: 5, k: BuildingKind.OTHER },
      ],
    });
    const index = new BuildingIndex(world);
    index.replaceFootprint(0, square(200, 0, 5));
    index.replaceFootprint(0, square(30, 30, 20));
    expect(cellsOf(index)).toEqual(cellsOf(new BuildingIndex(world)));
    expect(index.footprints).toEqual(new BuildingIndex(world).footprints);
  });

  it('collides with an added house at its place, and stops after stopColliding', () => {
    const index = indexWithHouse();
    const added = index.addFootprint(square(60, 0, 10));
    expect(added).toBe(1);
    expect(at(index, 65)).toBe(true);
    index.replaceFootprint(added, square(90, 0, 10));
    expect(at(index, 65)).toBe(false);
    expect(at(index, 95)).toBe(true);
    index.stopColliding(added);
    expect(at(index, 95)).toBe(false);
    expect(index.cellAt(2, 0)).toBeUndefined();
    expect(everyCellListed(index)).toBe(true);
  });
});

describe('roofParts', () => {
  const outline = [
    { x: 0, z: 0 },
    { x: 10, z: 0 },
    { x: 10, z: 6 },
    { x: 0, z: 6 },
  ];

  it('gives a flat roof one face at the wall top', () => {
    const { ring, yAt, sides } = roofParts(outline, undefined, 4);
    expect(ring).toBe(outline);
    expect(sides).toEqual([outline]);
    expect(yAt({ x: 5, z: 3 })).toBe(4);
  });

  it('cuts the outline where it crosses the ridge, and rises to it', () => {
    // a ridge along z = 3, over a roof 3 m wide each side
    const { ring, yAt, sides } = roofParts(outline, [0, 3, 10, 3, 3], 4);
    expect(ring).toHaveLength(6);
    expect(ring).toContainEqual({ x: 10, z: 3 });
    expect(ring).toContainEqual({ x: 0, z: 3 });
    expect(sides).toHaveLength(2);
    for (const side of sides) expect(side).toHaveLength(4);
    expect(yAt({ x: 10, z: 3 })).toBeCloseTo(4 + 2.1);
    expect(yAt({ x: 0, z: 0 })).toBeCloseTo(4);
  });

  it('adds no second point on a corner that lies on the ridge, which rounding puts a hair off it', () => {
    // this ridge puts (4.359, 1.447), a point on its line, 2e-16 m off it
    const ridge: [number, number, number, number, number] = [0.4, 0.3, 11.1, 3.4, 3];
    const l = Math.hypot(10.7, 3.1),
      [ux, uz, nx, nz] = [10.7 / l, 3.1 / l, -3.1 / l, 10.7 / l],
      at = (u: number, n: number) => ({ x: 4.359 + ux * u + nx * n, z: 1.447 + uz * u + nz * n });
    const { ring, sides } = roofParts([at(-3, -2), at(0, 0), at(0, 2), at(-3, 2)], ridge, 4);
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        d = ring[(i + 1) % ring.length];
      expect(Math.hypot(d.x - a.x, d.z - a.z)).toBeGreaterThan(1e-3);
    }
    for (const side of sides) expect(side).toContainEqual({ x: 4.359, z: 1.447 });
  });

  it('caps how high a wide roof rises', () => {
    const wide = outline.map(v => ({ x: v.x * 4, z: v.z * 4 }));
    expect(roofParts(wide, [0, 12, 40, 12, 12], 0).yAt({ x: 20, z: 12 })).toBeCloseTo(5);
  });
});

describe('forEachBuilding', () => {
  // ground rises 1 m every 50 m eastwards
  const slope = { heightAt: (x: number) => (x + 50) / 50 };

  it('visits the buildings in data order, with walls from below the lowest corner to the height over the highest', () => {
    const world = makeWorld({
      b: [
        { p: square(0, 0, 10), h: 5, k: BuildingKind.OTHER },
        { p: square(-40, 0, 20), h: 8, k: BuildingKind.CHURCH, s: 12 },
      ],
    });
    const seen: { kind: number; lo: number; hi: number; base: number; top: number; area: number }[] = [];
    forEachBuilding(world, slope, ({ building, lo, hi, base, top, area }) =>
      seen.push({ kind: building.k, lo, hi, base, top, area }),
    );
    expect(seen).toHaveLength(2);
    expect(seen[0]).toMatchObject({ kind: BuildingKind.OTHER, area: 100 });
    expect(seen[0].lo).toBeCloseTo(1);
    expect(seen[0].hi).toBeCloseTo(1.2);
    expect(seen[0].base).toBeCloseTo(0);
    expect(seen[0].top).toBeCloseTo(6.2);
    expect(seen[1]).toMatchObject({ kind: BuildingKind.CHURCH, area: 400 });
  });

  it('gives the winding, which flips with the outline', () => {
    const p = square(0, 0, 10);
    const reversed: number[] = [];
    for (let i = p.length - 2; i >= 0; i -= 2) reversed.push(p[i], p[i + 1]);
    const windings: number[] = [];
    forEachBuilding(
      makeWorld({
        b: [
          { p, h: 3, k: BuildingKind.OTHER },
          { p: reversed, h: 3, k: BuildingKind.OTHER },
        ],
      }),
      slope,
      s => windings.push(s.winding),
    );
    expect(windings).toEqual([1, -1]);
  });
});

describe('forEachBuilding centre', () => {
  it("gives the middle of the footprint's bounds, wherever its corners crowd", () => {
    // an L, 20 m by 10 m, with five of its six corners in its west half
    const centres: { x: number; z: number }[] = [];
    forEachBuilding(
      makeWorld({ b: [{ p: [0, 0, 20, 0, 20, 4, 6, 4, 6, 10, 0, 10], h: 3, k: BuildingKind.OTHER }] }),
      { heightAt: () => 0 },
      s => centres.push(s.centre),
    );
    expect(centres).toEqual([{ x: 10, z: 5 }]);
  });
});

describe('BuildingIndex barriers', () => {
  it('contains the points inside a footprint, and not those beside it', () => {
    const index = new BuildingIndex(
      makeWorld({ b: [{ p: [0, 0, 10, 0, 10, 4, 4, 4, 4, 10, 0, 10], h: 5, k: BuildingKind.OTHER }] }),
    );
    expect(index.contains(2, 8)).toBe(true);
    expect(index.contains(8, 8)).toBe(false); // in the L's corner, within its bounds
    expect(index.contains(-1, 2)).toBe(false);
  });

  it('pushes out from a barrier as from a wall, and reports the hit', () => {
    const index = new BuildingIndex(makeWorld());
    const fence = {
      collide(o: { x: number; z: number }, r: number) {
        if (o.z >= r) return false;
        o.z = r;
        return true;
      },
    };
    index.addBarrier(fence);
    const o = { x: 0, z: 0.2 };
    expect(index.collide(o, 1)).toBe(true);
    expect(o.z).toBe(1);
    expect(index.collide({ x: 0, z: 5 }, 1)).toBe(false);
  });
});

describe('BuildingIndex.clearOf', () => {
  it('is false across a footprint and true beside it', () => {
    const index = indexWithHouse(); // a 10 m square at the origin
    expect(index.clearOf(5, -5, 5, 15)).toBe(false);
    expect(index.clearOf(-5, 0, -5, 10)).toBe(true);
    expect(index.clearOf(10, 5, 20, 5)).toBe(true); // starts at the wall, runs away from it
  });

  it('is false across a solid, and true when the wall is far off the segment', () => {
    const index = indexWithHouse();
    index.addSolid(square(40, 0, 10));
    expect(index.clearOf(35, 5, 55, 5)).toBe(false);
    expect(index.clearOf(35, -5, 55, -5)).toBe(true); // just north of it
  });

  it('ignores a footprint in another part of the world', () => {
    const index = new BuildingIndex(makeWorld());
    index.addFootprint(square(500, 500, 10));
    expect(index.clearOf(0, 0, 100, 100)).toBe(true);
  });
});

describe('BuildingIndex.crossings', () => {
  // two houses side by side along x, 10 m square, in different 40 m cells: x 30–40 and 50–60
  const houses = () =>
    new BuildingIndex(makeWorld({ b: [30, 50].map(x => ({ p: square(x, 0, 10), h: 5, k: BuildingKind.OTHER })) }));

  it('counts each house a line passes through once', () => {
    const index = houses();
    expect(index.crossings(0, 5, 100, 5)).toBe(2);
    expect(index.crossings(0, 5, 45, 5)).toBe(1);
    expect(index.crossings(0, 20, 100, 20)).toBe(0); // past them
    expect(index.crossings(35, 5, 36, 5)).toBe(1); // inside one
  });

  it('stops counting at max', () => {
    expect(houses().crossings(0, 5, 100, 5, 1)).toBe(1);
  });

  it('follows a house that stops colliding, or moves', () => {
    const index = houses();
    index.stopColliding(0);
    expect(index.crossings(0, 5, 100, 5)).toBe(1);
    index.replaceFootprint(0, square(30, 30, 10));
    expect(index.crossings(0, 5, 100, 5)).toBe(1);
    expect(index.crossings(0, 35, 100, 35)).toBe(1);
  });
});
