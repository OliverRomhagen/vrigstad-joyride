import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BridgeIndex } from '../../../../src/world/bridges';
import { ROAD_WIDTH_M, RoadClass, Surface } from '../../../../src/world/data';
import { clamp } from '../../../../src/world/math';
import { cutAt, RoadRibbons, SURFACE_BLEND_M, TILE_M } from '../../../../src/world/mesh/road-ribbons';
import { type Point, RoadNetwork, ribbonLiftM, roadLiftM } from '../../../../src/world/roads';
import { makeWorld } from '../fixture';

const TERRAIN_M = 2;
const terrainAt = (heightM: number) => ({ heightAt: () => heightM });
// a primary road along z = 0, from x = -40 to 40
const MAIN_ROAD = { c: RoadClass.PRIMARY, n: 'Storgatan', p: [-40, 0, 40, 0] };
const SURFACE_COLOURS = [
  0x101010, 0x202020, 0x303030, 0x404040, 0x505050, 0x606060, 0x707070,
] as const satisfies Record<Surface, number>;

describe('RoadRibbons', () => {
  const asphalt = new THREE.Texture();
  const roads = new RoadNetwork(makeWorld({ r: [MAIN_ROAD] }), terrainAt(TERRAIN_M));
  const ribbons = new RoadRibbons(roads, terrainAt(TERRAIN_M), {
    asphalt,
    surfaceColours: SURFACE_COLOURS,
    centreLineColour: 0xffffff,
  });

  it('tints the asphalt it is given on the road, and not on the centre line', () => {
    expect(ribbons.meshes).toHaveLength(2);
    const [road, centreLine] = ribbons.meshes;
    expect((road.material as THREE.MeshLambertMaterial).map).toBe(asphalt);
    expect((centreLine.material as THREE.MeshLambertMaterial).map).toBeNull();
  });

  it('lifts the road its class height over the terrain', () => {
    const pos = ribbons.meshes[0].geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) expect(pos.getY(i)).toBeCloseTo(TERRAIN_M + roadLiftM(RoadClass.PRIMARY), 5);
  });

  it('leaves the asphalt to its owner on dispose', () => {
    let freed = false;
    asphalt.addEventListener('dispose', () => {
      freed = true;
    });
    ribbons.dispose();
    expect(freed).toBe(false);
  });
});

// RoadRibbons' sampling as it was before polyline.ts (#187), copied verbatim, so the move is proven not to change a vertex.
// Its UVs are left out: they moved to world space on purpose (#399).
function legacyRibbon(
  out: number[],
  points: Point[],
  width: number,
  lift: number,
  heightfield: { heightAt(x: number, z: number): number },
) {
  const STEP_M = 6;
  const q: Point[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP_M));
    for (let s = 1; s <= steps; s++) q.push([a[0] + ((b[0] - a[0]) * s) / steps, a[1] + ((b[1] - a[1]) * s) / steps]);
  }
  let pl: number[] = [];
  let pr: number[] = [];
  for (let i = 0; i < q.length; i++) {
    const a = q[Math.max(0, i - 1)];
    const b = q[Math.min(q.length - 1, i + 1)];
    let dx = b[0] - a[0];
    let dz = b[1] - a[1];
    const length = Math.hypot(dx, dz) || 1;
    dx /= length;
    dz /= length;
    const nx = (-dz * width) / 2;
    const nz = (dx * width) / 2;
    const l = [q[i][0] - nx, 0, q[i][1] - nz];
    const r = [q[i][0] + nx, 0, q[i][1] + nz];
    l[1] = heightfield.heightAt(l[0], l[2]) + lift;
    r[1] = heightfield.heightAt(r[0], r[2]) + lift;
    if (i > 0) {
      out.push(
        pl[0],
        pl[1],
        pl[2],
        l[0],
        l[1],
        l[2],
        r[0],
        r[1],
        r[2],
        pl[0],
        pl[1],
        pl[2],
        r[0],
        r[1],
        r[2],
        pr[0],
        pr[1],
        pr[2],
      );
    }
    pl = l;
    pr = r;
  }
}

describe('RoadRibbons after the move to polyline.ts', () => {
  // curves, a slope, a very short span, a repeated vertex and a hairpin
  const hilly = { heightAt: (x: number, z: number) => 0.13 * x - 0.07 * z + Math.sin(x * 0.11) * 1.7 };
  const lines = [
    { c: RoadClass.PRIMARY, n: '', p: [-40, 0, -10, 3, 0, 12, 4, 30, 4, 30.4, 30, 31] },
    { c: RoadClass.STREET, n: '', p: [10, -40, 12, -12, 12, -12, 30, -11, 13, -10] },
    { c: RoadClass.PATH, n: '', p: [-30, 30, -29.9, 30.05] },
  ];
  const ribbons = new RoadRibbons(new RoadNetwork(makeWorld({ r: lines }), hilly), hilly, {
    asphalt: new THREE.Texture(),
    surfaceColours: SURFACE_COLOURS,
    centreLineColour: 0xffffff,
  });

  it('gives exactly the vertices the old sampling gave', () => {
    const want: number[][] = [[], [], [], [], [], [], []];
    for (const l of lines) {
      const p: Point[] = [];
      for (let i = 0; i < l.p.length; i += 2) p.push([l.p[i], l.p[i + 1]]);
      // softer surfaces sit a little lower since #399; the sampling is what this pins
      legacyRibbon(want[l.c], p, ROAD_WIDTH_M[l.c], ribbonLiftM(l), hilly);
      if (l.c < 2) legacyRibbon(want[6], p, 0.2, 0.3, hilly);
    }
    const got = ribbons.meshes.map(m => Array.from(m.geometry.getAttribute('position').array as Float32Array));
    const f32 = (a: number[]) => Array.from(new Float32Array(a));
    expect(got).toEqual(want.filter(a => a.length).map(f32)); // the UVs moved to world space on purpose (#399)
  });

  it('puts the l edge on the left of the way, as OSM means left', () => {
    // a way heading north (towards -z): its left is west (-x)
    const north = new RoadRibbons(
      new RoadNetwork(makeWorld({ r: [{ c: RoadClass.STREET, n: '', p: [0, 10, 0, -10] }] }), terrainAt(0)),
      terrainAt(0),
      {
        asphalt: new THREE.Texture(),
        surfaceColours: SURFACE_COLOURS,
        centreLineColour: 0xffffff,
      },
    );
    const pos = north.meshes[0].geometry.getAttribute('position');
    // each quad is pl, l, r, pl, r, pr: vertex 1 is the l edge, vertex 2 the r edge
    expect(pos.getX(1)).toBeCloseTo(-ROAD_WIDTH_M[RoadClass.STREET] / 2, 6);
    expect(pos.getX(2)).toBeCloseTo(ROAD_WIDTH_M[RoadClass.STREET] / 2, 6);
  });
});

describe('RoadRibbons by surface (#399)', () => {
  // two streets in one class mesh, apart: a mapped paving one and an untagged one, which surfaceOf makes asphalt
  const lines = [
    { c: RoadClass.STREET, n: '', p: [0, 0, 30, 0], sf: Surface.PAVING },
    { c: RoadClass.STREET, n: '', p: [40, 0, 40, 30] },
  ];
  const ribbons = new RoadRibbons(new RoadNetwork(makeWorld({ r: lines }), terrainAt(0)), terrainAt(0), {
    asphalt: new THREE.Texture(),
    surfaceColours: SURFACE_COLOURS,
    centreLineColour: 0xffffff,
  });
  const [street] = ribbons.meshes;

  it('colours each road by its surface, per vertex, on a white material', () => {
    expect(ribbons.meshes).toHaveLength(1); // still one mesh for the class
    expect((street.material as THREE.MeshLambertMaterial).vertexColors).toBe(true);
    expect((street.material as THREE.MeshLambertMaterial).color.getHex()).toBe(0xffffff);
    const pos = street.geometry.getAttribute('position'),
      col = street.geometry.getAttribute('color'),
      paving = ribbons.surfaceColour(Surface.PAVING, new THREE.Color()),
      asphalt = ribbons.surfaceColour(Surface.ASPHALT, new THREE.Color());
    expect(col.count).toBe(pos.count);
    // the paving street is first in the data, so its vertices lead the buffer: 30 m at 6 m a step, five quads of six
    const pavingVertices = 5 * 6;
    for (let i = 0; i < pos.count; i++) {
      const want = i < pavingVertices ? paving : asphalt;
      expect([col.getX(i), col.getY(i), col.getZ(i)]).toEqual([want.r, want.g, want.b].map(v => Math.fround(v)));
    }
    expect(paving.equals(new THREE.Color(SURFACE_COLOURS[Surface.PAVING]).convertSRGBToLinear())).toBe(true);
  });

  it('sits a softer surface lower than a harder one of its class, so the harder draws on top where they meet', () => {
    const pos = street.geometry.getAttribute('position');
    // flat terrain at 0: the first five quads are the paving street, the rest the asphalt one
    const pavingY = pos.getY(0),
      asphaltY = pos.getY(pos.count - 1);
    expect(asphaltY).toBeCloseTo(roadLiftM(RoadClass.STREET), 6);
    expect(asphaltY - pavingY).toBeGreaterThan(0.004);
    // still above the class below it
    expect(pavingY).toBeGreaterThan(roadLiftM(RoadClass.SERVICE));
  });

  it('copies a surface colour out, so a caller that changes it changes nothing else', () => {
    const out = ribbons.surfaceColour(Surface.PAVING, new THREE.Color()).multiplyScalar(0.5);
    expect(ribbons.surfaceColour(Surface.PAVING, new THREE.Color()).equals(out)).toBe(false);
  });

  it('maps the asphalt in world space, so overlapping ribbons show the same speckle', () => {
    const pos = street.geometry.getAttribute('position'),
      uv = street.geometry.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) {
      expect(uv.getX(i)).toBeCloseTo(pos.getX(i) / TILE_M, 5);
      expect(uv.getY(i)).toBeCloseTo(pos.getZ(i) / TILE_M, 5);
    }
  });
});

describe('RoadRibbons where the surface changes (#399)', () => {
  // a gravel track leaving the middle of an asphalt street, north from (0, 0), and a second street continuing the first.
  // The track's second node is 2 m past the street's edge, so a sampled vertex falls inside the fade
  const edgeM = ROAD_WIDTH_M[RoadClass.STREET] / 2;
  const lines = [
    { c: RoadClass.STREET, n: '', p: [-30, 0, 0, 0, 30, 0] },
    { c: RoadClass.TRACK, n: '', p: [0, 0, 0, -(edgeM + 2), 0, -30] },
    { c: RoadClass.STREET, n: '', p: [30, 0, 60, 0] },
  ];
  const ribbons = new RoadRibbons(new RoadNetwork(makeWorld({ r: lines }), terrainAt(0)), terrainAt(0), {
    asphalt: new THREE.Texture(),
    surfaceColours: SURFACE_COLOURS,
    centreLineColour: 0xffffff,
  });
  const meshOf = (c: RoadClass) =>
    ribbons.meshes.find(m => m.geometry.getAttribute('color') && m.renderOrder === 6 - c)!;
  const colourAt = (m: THREE.Mesh, i: number) => {
    const col = m.geometry.getAttribute('color');
    return new THREE.Color(col.getX(i), col.getY(i), col.getZ(i));
  };
  const asphalt = ribbons.surfaceColour(Surface.ASPHALT, new THREE.Color()),
    gravel = ribbons.surfaceColour(Surface.GRAVEL, new THREE.Color());
  const expectColour = (c: THREE.Color, want: THREE.Color) => {
    for (const k of ['r', 'g', 'b'] as const) expect(c[k]).toBeCloseTo(want[k], 5);
  };

  it('fades the softer road in from the harder road’s edge over SURFACE_BLEND_M, and no further', () => {
    const track = meshOf(RoadClass.TRACK),
      pos = track.geometry.getAttribute('position');
    const seen = new Set<string>();
    for (let i = 0; i < pos.count; i++) {
      const along = -pos.getZ(i), // the track runs north from the junction, towards -z
        t = Math.min(1, Math.max(0, (along - edgeM) / SURFACE_BLEND_M));
      expectColour(colourAt(track, i), new THREE.Color().lerpColors(asphalt, gravel, t));
      for (const [name, at] of [
        ['edge', edgeM],
        ['inside', edgeM + 2],
        ['end', edgeM + SURFACE_BLEND_M],
      ] as const)
        if (Math.abs(along - at) < 1e-4) seen.add(name);
    }
    // a vertex at each end of the fade, whatever the sampling, and the one in the middle of it
    expect([...seen].sort()).toEqual(['edge', 'end', 'inside']);
  });

  it('cuts a polyline at the distances that fall inside it, and nowhere else', () => {
    expect(
      cutAt(
        [
          [0, 0],
          [10, 0],
          [10, 10],
        ],
        [-1, 0, 4, 10, 15, 25],
      ),
    ).toEqual([
      [0, 0],
      [4, 0],
      [10, 0],
      [10, 5],
      [10, 10],
    ]);
  });

  it('starts the fade at the node where the harder road ends there, as a street turns to paving', () => {
    // two streets end to end at x = 0: asphalt to the west, paving to the east. The asphalt ribbon stops at the node
    const turn = new RoadRibbons(
      new RoadNetwork(
        makeWorld({
          r: [
            { c: RoadClass.STREET, n: '', p: [-30, 0, 0, 0] },
            { c: RoadClass.STREET, n: '', p: [0, 0, 2, 0, 30, 0], sf: Surface.PAVING },
          ],
        }),
        terrainAt(0),
      ),
      terrainAt(0),
      { asphalt: new THREE.Texture(), surfaceColours: SURFACE_COLOURS, centreLineColour: 0xffffff },
    );
    const paving = turn.surfaceColour(Surface.PAVING, new THREE.Color()),
      mesh = turn.meshes.find(m => m.geometry.getAttribute('color'))!,
      pos = mesh.geometry.getAttribute('position');
    let checked = 0;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      if (x <= 1e-6) continue; // the asphalt street's own vertices
      expectColour(colourAt(mesh, i), new THREE.Color().lerpColors(asphalt, paving, Math.min(1, x / SURFACE_BLEND_M)));
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });

  // the gravel track's colour at each of its vertices, by how far along (dx, dz) from the node at (0, 0) it lies
  const trackFade = (
    r: { c: RoadClass; n: string; p: number[]; sf?: Surface }[],
    [dx, dz]: Point,
    skip?: (ri: number) => boolean,
  ) => {
    const built = new RoadRibbons(new RoadNetwork(makeWorld({ r }), terrainAt(0)), terrainAt(0), {
      asphalt: new THREE.Texture(),
      surfaceColours: SURFACE_COLOURS,
      centreLineColour: 0xffffff,
      skip,
    });
    const mesh = built.meshes.find(m => m.geometry.getAttribute('color') && m.renderOrder === 6 - RoadClass.TRACK)!,
      pos = mesh.geometry.getAttribute('position');
    return Array.from({ length: pos.count }, (_, i) => ({
      along: pos.getX(i) * dx + pos.getZ(i) * dz,
      colour: colourAt(mesh, i),
    }));
  };

  it('starts the fade further along a track that leaves the street at an angle, where it comes out from under it', () => {
    // north-east at 30° to the street: the track's centre leaves the street's edge half its width / sin 30° along
    const s = Math.sin(Math.PI / 6),
      c = Math.cos(Math.PI / 6),
      startM = edgeM / s;
    const fade = trackFade(
      [
        { c: RoadClass.STREET, n: '', p: [-30, 0, 0, 0, 30, 0] },
        { c: RoadClass.TRACK, n: '', p: [0, 0, 30 * c, -30 * s] },
      ],
      [c, -s],
    );
    for (const { along, colour } of fade)
      expectColour(
        colour,
        new THREE.Color().lerpColors(asphalt, gravel, clamp((along - startM) / SURFACE_BLEND_M, 0, 1)),
      );
    expect(fade.some(v => Math.abs(v.along - startM) < 1e-4)).toBe(true);
  });

  it('fades from the hardest surface at the node, and leaves out the roads that draw no ribbon', () => {
    const roadsHere = [
      { c: RoadClass.STREET, n: '', p: [-30, 0, 0, 0, 30, 0], sf: Surface.PAVING },
      { c: RoadClass.SERVICE, n: '', p: [0, 0, 0, 30] }, // asphalt, harder than the paving, ending at the node
      { c: RoadClass.TRACK, n: '', p: [0, 0, 0, -30] },
    ];
    // the asphalt service road ends at the node, so the fade starts there, from asphalt
    for (const { along, colour } of trackFade(roadsHere, [0, -1]))
      expectColour(colour, new THREE.Color().lerpColors(asphalt, gravel, clamp(along / SURFACE_BLEND_M, 0, 1)));
    // with the service road skipped, as a footbridge is, it fades from the paving street's edge instead
    const paving = ribbons.surfaceColour(Surface.PAVING, new THREE.Color());
    for (const { along, colour } of trackFade(roadsHere, [0, -1], ri => ri === 1))
      expectColour(
        colour,
        new THREE.Color().lerpColors(paving, gravel, clamp((along - edgeM) / SURFACE_BLEND_M, 0, 1)),
      );
  });

  it('leaves the harder road, and roads meeting one of their own surface, as they are', () => {
    const streets = meshOf(RoadClass.STREET),
      n = streets.geometry.getAttribute('color').count;
    for (let i = 0; i < n; i++) {
      const c = colourAt(streets, i);
      for (const k of ['r', 'g', 'b'] as const) expect(c[k]).toBeCloseTo(asphalt[k], 6); // stored as float32
    }
  });
});

describe('RoadRibbons on a bridge (#238)', () => {
  const asphalt = new THREE.Texture();
  const slope = { heightAt: (x: number) => 5 + 0.02 * x };
  const world = makeWorld({
    r: [
      { c: RoadClass.PRIMARY, n: '', p: [-40, 0, -10, 0], i: 1 },
      { c: RoadClass.PRIMARY, n: '', p: [-10, 0, 10, 0], i: 2, br: { l: 1 } },
    ],
  });
  const roads = new RoadNetwork(world, slope);
  const options = { asphalt, surfaceColours: SURFACE_COLOURS, centreLineColour: 0xffffff };
  const plain = new RoadRibbons(roads, slope, options);
  const bridges = new BridgeIndex(world, slope);
  const onDeck = new RoadRibbons(roads, slope, { ...options, heightOf: bridges.ribbonHeight.bind(bridges) });
  const positions = (r: RoadRibbons) => Array.from(r.meshes[0].geometry.getAttribute('position').array);

  it('leaves every other road exactly as it was', () => {
    // the approach is the first road, so its vertices lead the buffer
    const approach = 5 * 6 * 3; // 30 m at 6 m a step: five quads of six vertices, three numbers each
    expect(positions(onDeck).slice(0, approach)).toEqual(positions(plain).slice(0, approach));
  });

  it('follows the deck every metre on the bridge, matching groundAt', () => {
    const pos = onDeck.meshes[0].geometry.getAttribute('position');
    const ground = new RoadNetwork(world, slope, bridges);
    let n = 0;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      if (x <= -10) continue;
      n++;
      // the ribbon's edge is inside the deck, so the ground there is the carriageway's surface
      expect(pos.getY(i)).toBeCloseTo(ground.groundAt(x, pos.getZ(i) * 0.999), 5);
    }
    expect(n).toBe(20 * 6 - 3); // the first quad's three vertices at x = -10 are skipped with the approach's
    // the crest in the middle, where the slope's terrain is 5 m
    for (let i = 0; i < pos.count; i++)
      if (Math.abs(pos.getX(i)) < 1e-6) expect(pos.getY(i)).toBeCloseTo(5 + roadLiftM(RoadClass.PRIMARY) + 0.25, 5);
  });
});

describe('RoadRibbons skipping a road (#238)', () => {
  it('draws no ribbon for a road it is told to skip, and every other road as before', () => {
    const asphalt = new THREE.Texture();
    const roads = new RoadNetwork(
      makeWorld({ r: [MAIN_ROAD, { c: RoadClass.PATH, n: '', p: [0, -40, 0, 40] }] }),
      terrainAt(0),
    );
    const options = { asphalt, surfaceColours: SURFACE_COLOURS, centreLineColour: 0xffffff };
    const all = new RoadRibbons(roads, terrainAt(0), options);
    const skipped = new RoadRibbons(roads, terrainAt(0), { ...options, skip: ri => ri === 1 });
    // the path's mesh is gone; the primary road's and its centre line's are the same
    expect(skipped.meshes).toHaveLength(all.meshes.length - 1);
    const position = (r: RoadRibbons, i: number) => Array.from(r.meshes[i].geometry.getAttribute('position').array);
    expect(position(skipped, 0)).toEqual(position(all, 0));
  });
});
