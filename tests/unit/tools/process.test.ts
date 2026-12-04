import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  CrossingKind,
  FurnitureCode,
  Kerb,
  ParkingKind,
  ParkingOrientation,
  RoadUse,
  SideState,
  StreetParking,
  Surface,
  type WorldData,
} from '../../../src/world/data';

// Runs tools/process.py on a hand-made Overpass answer. Positions are given in world metres and turned into lat/lon
// with the script's own projection, so each expected value can be worked out by hand.
const LAT0 = 57.3555;
const LON0 = 14.4756;
const MLAT = 111360;
const MLON = 111320 * Math.cos((LAT0 * Math.PI) / 180);
const ll = (x: number, z: number) => ({ lat: LAT0 - z / MLAT, lon: LON0 + x / MLON });
const node = (id: number, x: number, z: number, tags: Record<string, string>) => ({
  type: 'node',
  id,
  ...ll(x, z),
  tags,
});
const way = (
  id: number,
  pts: [number, number][],
  tags: Record<string, string>,
  nodes = pts.map((_, k) => id * 100 + k),
) => ({
  type: 'way',
  id,
  nodes,
  geometry: pts.map(([x, z]) => ll(x, z)),
  tags,
});
const ring = (x0: number, z0: number, w: number, h: number): [number, number][] => [
  [x0, z0],
  [x0 + w, z0],
  [x0 + w, z0 + h],
  [x0, z0 + h],
  [x0, z0],
];

// the church way must be there (process.py splits its tower out); 13 corners
const church = Array.from({ length: 13 }, (_, k): [number, number] => {
  const a = (k / 13) * Math.PI * 2;
  return [-300 + 10 * Math.cos(a), 10 * Math.sin(a)];
});
church.push(church[0]);

const street = way(
  1,
  [
    [1400, 0],
    [1600, 0],
    [1600, 10],
    [1400, 10],
  ],
  {
    highway: 'residential',
    name: 'Kantgatan',
    sidewalk: 'left',
    'sidewalk:left:width': '2.5',
    'parking:right': 'lane',
    'parking:right:orientation': 'parallel',
    surface: 'asphalt',
  },
);
const elements = [
  way(48762655, church, { building: 'church' }),
  // a house the tests' own BUILDING_SHIFT moves; centred where that table expects its outline
  way(48807861, ring(-80.5, -26.1, 10, 10), { building: 'yes' }),
  street,
  street, // a duplicate, as a union of selectors can return
  { type: 'way', id: 2, nodes: [1, 2], tags: { highway: 'residential' } }, // no geometry: skipped, not a crash
  way(
    3,
    [
      [0, 6],
      [50, 6],
    ],
    { highway: 'footway', footway: 'sidewalk' },
  ),
  way(
    4,
    [
      [20, 0],
      [20, -15],
    ],
    { highway: 'service', service: 'driveway' },
  ),
  way(
    5,
    [
      [0, 0],
      [50, 0],
    ],
    { highway: 'residential', 'parking:lane:left': 'perpendicular', 'parking:lane:left:perpendicular': 'on_kerb' },
    [7, 8],
  ),
  node(7, 0, 0, { highway: 'crossing', crossing: 'zebra', kerb: 'lowered' }),
  node(9, 300, 300, { crossing: 'unmarked' }),
  node(10, 40, 40, { kerb: 'raised' }),
  node(11, 5000, 0, { natural: 'tree' }), // outside the world
  node(12, 60, 60, { natural: 'tree' }),
  way(
    13,
    [
      [100, 100],
      [116, 100],
    ],
    { natural: 'tree_row' },
  ),
  {
    type: 'relation',
    id: 14,
    tags: { type: 'multipolygon', amenity: 'parking', surface: 'gravel', capacity: '12' },
    members: [
      { type: 'way', ref: 1, role: 'outer', geometry: ring(-100, -100, 40, 30).map(([x, z]) => ll(x, z)) },
      { type: 'way', ref: 2, role: 'inner', geometry: ring(-90, -90, 10, 10).map(([x, z]) => ll(x, z)) },
    ],
  },
  way(15, ring(200, 200, 20, 20), { amenity: 'parking', parking: 'underground' }),
  way(16, ring(-200, -200, 20, 20), { amenity: 'parking', parking: 'carports' }),
  way(17, ring(-195, -195, 2.5, 5), { amenity: 'parking_space' }),
  // street furniture (#144)
  node(20, 10, 20, { highway: 'street_lamp' }),
  node(21, 12.04, 20, { amenity: 'bench', direction: 'SW' }),
  node(22, 14, 20, { amenity: 'bench', direction: '95' }),
  node(23, 16, 20, { amenity: 'bench', direction: 'towards the lake' }), // doesn't parse: left out
  way(24, ring(30, 30, 2, 0.6), { amenity: 'bench' }), // a way-mapped bench: its middle
  node(25, 18, 20, { amenity: 'waste_basket' }),
  node(26, 22, 20, { highway: 'bus_stop', name: 'Vrigstad Torget', kerb: 'raised' }),
  node(27, 5000, 20, { amenity: 'bench' }), // outside the world: dropped
  node(28, 24, 20, { leisure: 'picnic_table' }), // counted only
  node(31, 26, 20, { man_made: 'street_cabinet' }),
  way(
    29,
    [
      [0, 50],
      [80, 50],
    ],
    { highway: 'residential', lit: 'yes' },
  ),
  way(
    30,
    [
      [0, 60],
      [80, 60],
    ],
    { highway: 'residential', lit: 'automatic' }, // neither yes nor no: left out
  ),
  way(
    40,
    [
      [1200, 400],
      [1300, 400],
    ],
    { highway: 'raceway', name: 'Hagabanan' },
  ),
  way(
    42,
    [
      [1250, 390],
      [1250, 410],
    ],
    { highway: 'footway', bridge: 'yes', layer: '1' }, // over the raceway
  ),
  way(
    41,
    [
      [-200, 1050],
      [-200, 1150],
    ],
    { highway: 'residential' }, // crosses the south edge, which stays at z 1100
  ),
];

// The tests' own table of moved outlines, in place of process.py's: way id -> [dx, dz, centroid x, centroid z].
// So this world needn't hold a way for every house the real table lists.
const MOVED_WAY = 48807861;
const BUILDING_SHIFT: Record<number, number[]> = { [MOVED_WAY]: [-1.5, -5, -75.5, -21.1] };

// runs tools/process.py on an Overpass answer in a temp dir; a failed assert throws with the script's stderr
const runProcess = (els: readonly unknown[], shift = BUILDING_SHIFT) => {
  const dir = mkdtempSync(join(tmpdir(), 'process-'));
  try {
    copyFileSync('data/raw/tile.png', join(dir, 'tile.png'));
    writeFileSync(join(dir, 'osm.json'), JSON.stringify({ elements: els }));
    const log = execFileSync('python3', ['tools/process.py', dir, join(dir, 'out.json')], {
      encoding: 'utf8',
      stdio: 'pipe',
      env: { ...process.env, BUILDING_SHIFT: JSON.stringify(shift) },
    });
    return { log, out: JSON.parse(readFileSync(join(dir, 'out.json'), 'utf8')) as WorldData };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

let out: WorldData;
let log = '';

beforeAll(() => {
  ({ out, log } = runProcess(elements));
});

describe('tools/process.py world bounds', () => {
  it('writes the rectangle and its elevation grid, 25 m apart', () => {
    expect(out.bounds).toEqual([-1100, -1100, 1500, 1100]);
    expect(out.nx).toBe(105);
    expect(out.nz).toBe(89);
    expect(out.elev).toHaveLength(105 * 89);
  });

  it('keeps the south edge at z 1100', () => {
    expect(out.r.find(r => r.i === 41)?.p).toEqual([-200, 1050, -200, 1100]);
  });

  it('keeps the raceway out of the road network', () => {
    expect(out.r.some(r => r.i === 40)).toBe(false);
  });

  it('keeps a footbridge over the raceway on the ground, as a plain footway', () => {
    const r = out.r.find(r => r.i === 42);
    expect(r?.c).toBe(5);
    expect(r?.br).toBeUndefined();
    expect(log).toContain('bridges over the raceway, kept on the ground: 1');
  });
});

describe('tools/process.py motocross track (rc)', () => {
  // a raceway: a start straight from (1100, 380) to the lap line at (1200, 400), then a 100 m square back to it; node 5
  // repeats node 1, which is how the script finds the loop. The second, out at x 1600, is past the east edge and left out.
  const track = way(
    60,
    [
      [1100, 380],
      [1200, 400],
      [1300, 400],
      [1300, 500],
      [1200, 500],
      [1200, 400],
    ],
    { highway: 'raceway', name: 'Testbanan' },
  );
  const outside = way(
    61,
    [
      [1600, 400],
      [1700, 400],
      [1700, 500],
      [1600, 400],
    ],
    { highway: 'raceway' },
  );
  const r = runProcess([...elements, track, outside]).out.rc ?? [];

  it('writes the track inside the world, and leaves out one past its edge', () => {
    expect(r.map(t => t.i)).toEqual([60]);
  });

  it('closes the loop on the lap line, and passes through every OSM node', () => {
    const loop = r[0].loop;
    expect(loop.slice(0, 2)).toEqual([1200, 400]);
    for (const [x, z] of [
      [1300, 400],
      [1300, 500],
      [1200, 500],
    ]) {
      const near = Array.from({ length: loop.length / 2 }, (_, k) => Math.hypot(loop[2 * k] - x, loop[2 * k + 1] - z));
      expect(Math.min(...near)).toBeLessThan(0.2);
    }
  });

  it('keeps a 400 m square near its length, so its corners bulge only a few metres', () => {
    // the square's corners bulge about 6 m, and the length stays near its 400 m polygon; the real track is 2.6 m at worst
    const loop = r[0].loop;
    const n = loop.length / 2;
    let len = 0;
    for (let k = 0; k < n; k++)
      len += Math.hypot(loop[2 * ((k + 1) % n)] - loop[2 * k], loop[2 * ((k + 1) % n) + 1] - loop[2 * k + 1]);
    expect(len).toBeGreaterThan(395);
    expect(len).toBeLessThan(415);
  });

  it('runs the start straight from its first node to the lap line', () => {
    const start = r[0].start ?? [];
    expect(start.slice(0, 2)).toEqual([1100, 380]);
    expect(start.slice(-2)).toEqual([1200, 400]);
  });
});

describe('tools/process.py street furniture data', () => {
  it('keeps mapped lamps, benches, bins and bus stops, with a bench direction when it parses', () => {
    expect(out.fu).toEqual([
      { i: 20, k: FurnitureCode.STREET_LAMP, x: 10, z: 20 },
      { i: 21, k: FurnitureCode.BENCH, x: 12, z: 20, d: 225 },
      { i: 22, k: FurnitureCode.BENCH, x: 14, z: 20, d: 95 },
      { i: 23, k: FurnitureCode.BENCH, x: 16, z: 20 },
      { i: 24, e: 'w', k: FurnitureCode.BENCH, x: 31, z: 30.3 }, // a way: nodes and ways number separately
      { i: 25, k: FurnitureCode.WASTE_BASKET, x: 18, z: 20 },
      { i: 26, k: FurnitureCode.BUS_STOP, x: 22, z: 20 },
      { i: 31, k: FurnitureCode.STREET_CABINET, x: 26, z: 20 },
    ]);
    expect(log).toContain('picnic tables 1 (counted only); 1 outside the world');
  });
  it('keeps lit=yes and lit=no on roads, and nothing else', () => {
    expect(out.r.find(r => r.i === 29)?.lt).toBe(1);
    expect(out.r.find(r => r.i === 30)?.lt).toBeUndefined();
    expect(out.r.find(r => r.i === 1)?.lt).toBeUndefined();
  });
});

describe('tools/process.py buildings', () => {
  it('moves an outline listed in BUILDING_SHIFT by its offset', () => {
    expect(out.b.map(b => b.p)).toContainEqual([-82, -31.1, -72, -31.1, -72, -21.1, -82, -21.1]);
  });

  // the fixture with the moved way replaced, or dropped for undefined
  const withMoved = (moved: ReturnType<typeof way> | undefined) =>
    elements.flatMap(e => (e.type === 'way' && e.id === MOVED_WAY ? (moved ? [moved] : []) : [e]));
  const movedRing = ring(-80.5, -26.1, 10, 10);

  it('fails the build when a listed outline was re-traced', () => {
    const retraced = way(MOVED_WAY, ring(-80.3, -26.1, 10, 10), { building: 'yes' }); // 0.2 m east
    expect(() => runProcess(withMoved(retraced))).toThrow(/way 48807861 was re-traced/);
  });

  it('keeps a listed outline that only gained a corner on an edge', () => {
    const [a, b, ...rest] = movedRing;
    const entrance = way(MOVED_WAY, [a, [(a[0] + b[0]) / 2, a[1]], b, ...rest], { building: 'yes' });
    expect(() => runProcess(withMoved(entrance))).not.toThrow();
  });

  it('fails the build when a listed way is no longer a building outline', () => {
    const msg = /BUILDING_SHIFT ways not found as building outlines in osm\.json .*: \[48807861\]/;
    expect(() => runProcess(withMoved(undefined))).toThrow(msg);
    expect(() => runProcess(withMoved(way(MOVED_WAY, movedRing, { amenity: 'bank' })))).toThrow(msg);
  });

  it('fails the build when the offset moves a listed outline out of the world', () => {
    const farEast = { [MOVED_WAY]: [2000, 0, -75.5, -21.1] };
    expect(() => runProcess(elements, farEast)).toThrow(/way 48807861 is moved out of the world/);
  });

  it('fails the build when a listed outline has no area', () => {
    const flat = way(
      MOVED_WAY,
      [
        [-80, -21],
        [-75, -21],
        [-70, -21],
        [-80, -21],
      ],
      { building: 'yes' },
    );
    expect(() => runProcess(withMoved(flat))).toThrow(/way 48807861 has no area/);
  });
});

describe('tools/process.py streetscape data', () => {
  it('de-duplicates by type and id, and skips incomplete elements', () => {
    expect(out.r.filter(r => r.i === 1)).toHaveLength(2); // two pieces of one way, not four
    expect(out.r.some(r => r.i === 2)).toBe(false);
    expect(log).toContain("skipped, incomplete geometry: {'way': 1}");
  });

  it('keeps OSM ids, piece numbers and the way direction through clipping', () => {
    const pieces = out.r.filter(r => r.i === 1);
    expect(pieces.map(r => r.j)).toEqual([0, 1]);
    expect(pieces[0].p).toEqual([1400, 0, 1500, 0]); // eastward, as mapped, cut at the world's east edge
    expect(pieces[1].p).toEqual([1500, 10, 1400, 10]); // westward, as mapped
    // so the sidewalk stays on the way's own left in both pieces
    for (const r of pieces) expect(r.sw).toEqual([SideState.PRESENT, SideState.ABSENT]);
    expect(out.r.find(r => r.i === 5)?.j).toBeUndefined();
  });

  it('reduces tags to codes', () => {
    const r = out.r.find(r => r.i === 1)!;
    expect(r.sww).toEqual([2.5, 0]);
    expect(r.sf).toBe(Surface.ASPHALT);
    expect(r.pk).toEqual([StreetParking.UNKNOWN, StreetParking.LANE]);
    expect(r.po).toEqual([ParkingOrientation.UNKNOWN, ParkingOrientation.PARALLEL]);
    const old = out.r.find(r => r.i === 5)!;
    expect(old.pk).toEqual([StreetParking.ON_KERB, StreetParking.UNKNOWN]);
    expect(old.po).toEqual([ParkingOrientation.PERPENDICULAR, ParkingOrientation.UNKNOWN]);
    expect(old.sw).toBeUndefined(); // no tag is unknown, and unknown is not written
    expect(out.r.find(r => r.i === 3)?.s).toBe(RoadUse.SIDEWALK);
    expect(out.r.find(r => r.i === 4)?.s).toBe(RoadUse.DRIVEWAY);
  });

  it('ties crossing nodes to road vertices and keeps the rest free-standing', () => {
    const r5 = out.r.findIndex(r => r.i === 5);
    expect(out.x).toEqual([
      { i: 7, x: 0, z: 0, k: CrossingKind.MARKED, kb: Kerb.LOWERED, r: r5, v: 0 },
      { i: 9, x: 300, z: 300, k: CrossingKind.UNMARKED },
    ]);
    expect(out.kb).toEqual([
      { i: 10, x: 40, z: 40, kb: Kerb.RAISED },
      { i: 26, x: 22, z: 20, kb: Kerb.RAISED }, // the bus stop, which is street furniture too
    ]);
  });

  it('keeps ground parking with its hole, drops underground parking, and keeps spaces apart', () => {
    expect(out.pa?.map(a => a.i)).toEqual([14, 16]);
    const [lot, carports] = out.pa!;
    expect(lot.sf).toBe(Surface.GRAVEL);
    expect(lot.cap).toBe(12);
    expect(lot.k).toBe(ParkingKind.SURFACE);
    expect(lot.h).toHaveLength(1);
    expect(carports.k).toBe(ParkingKind.CARPORTS);
    expect(out.ps).toEqual([{ i: 17, p: [-195, -195, -192.5, -195, -192.5, -190, -195, -190] }]);
  });

  it('keeps trees inside the world and samples tree rows every 8 m', () => {
    expect(out.t).toEqual([60, 60, 100, 100, 108, 100, 116, 100]);
  });
});
