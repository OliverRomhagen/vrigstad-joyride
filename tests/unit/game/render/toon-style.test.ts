import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import { GROUND_RELIEF_MATERIAL } from '#game/render/ground-materials';
import { HOUSE_FRAMES_MATERIAL, HOUSE_SHELLS_MATERIAL } from '#game/render/house-materials';
import { bakeInkEdges } from '#game/render/ink-edges';
import {
  INK_ANY_DISTANCE_FLAG,
  INK_COVERS_KEY,
  INK_EDGE_ATTRIBUTE,
  INK_FLAG,
  INK_KIND_KEY,
  INK_NO_FEET_FLAG,
  INK_SHARE_KEY,
  InkKind,
} from '#game/render/ink-flag';
import { hasFlakes, setFlakes } from '#game/render/paint-flakes';
import {
  FINISH_LEVELS,
  finishOf,
  INK_CREASE_DEG,
  INK_NEAR_COARSE_M,
  INK_NEAR_M,
  INK_NEAR_MARGIN_M,
  INK_PULL,
  TOON_FILL_SCALE,
  TOON_LEVELS,
  TOON_SUN_SCALE,
  ToonStyle,
  toonGradient,
} from '#game/render/toon-style';
import { PerfSection } from '#game/sim/perf';

const camera = new THREE.PerspectiveCamera();
// Records each mesh's material as the renderer sees it, which is only during render().
function recordingRenderer(scene: THREE.Scene) {
  const seen = new Map<THREE.Object3D, THREE.Material | THREE.Material[]>();
  const render = vi.fn(() => scene.traverse(o => o instanceof THREE.Mesh && seen.set(o, o.material)));
  return { render, seen };
}
const box = new THREE.BoxGeometry();

test('the gradient has one nearest-filtered texel per light level', () => {
  const gradient = toonGradient();
  expect(Array.from(gradient.image.data as Uint8Array)).toEqual([...TOON_LEVELS]);
  expect(gradient.magFilter).toBe(THREE.NearestFilter);
});

test('the levels change where three samples them: at a normal-light dot of -0.5, 0 and 0.5', () => {
  const texels = toonGradient().image.data as Uint8Array;
  // gradientmap_pars_fragment: coord = dot * 0.5 + 0.5, nearest texel
  const sample = (dot: number) => texels[Math.min(texels.length - 1, Math.floor((dot * 0.5 + 0.5) * texels.length))];
  expect([-0.9, -0.4, 0.1, 0.6, 1].map(sample)).toEqual([9, 45, 132, 255, 255]);
});

test('vehicle finishes come from the GLB material names, or metalness', () => {
  const named = (name: string, metalness = 0) => new THREE.MeshStandardMaterial({ name, metalness });
  expect(finishOf(named('Impala configurable body paint'))).toBe('paint');
  expect(finishOf(named('glazing envelope clay'))).toBe('glass');
  expect(finishOf(named('smoky blue grey glass'))).toBe('glass');
  expect(finishOf(named('police blue lenses'))).toBe('lamp');
  expect(finishOf(named('tail lamp red'))).toBe('lamp');
  expect(finishOf(named('tire charcoal'))).toBe('rubber');
  expect(finishOf(named('restrained satin chrome', 0.7))).toBe('metal');
  expect(finishOf(named('period wheel covers', 0.5))).toBe('metal');
  expect(finishOf(new THREE.MeshLambertMaterial())).toBe('paint');
  expect(finishOf(new THREE.MeshLambertMaterial({ name: HOUSE_SHELLS_MATERIAL }))).toBe('house');
  expect(finishOf(new THREE.MeshLambertMaterial({ name: GROUND_RELIEF_MATERIAL }))).toBe('ground');
  // the 3D window frames match the painted windows under them, which the house ramp would light as a pale wall
  expect(finishOf(new THREE.MeshLambertMaterial({ name: HOUSE_FRAMES_MATERIAL }))).toBe('paint');
});

test('each finish draws with its own ramp, shared between materials', () => {
  const scene = new THREE.Scene(),
    meshes = ['body paint', 'tail lamp red', 'smoky glass', 'roof paint'].map(
      name => new THREE.Mesh(box, new THREE.MeshStandardMaterial({ name })),
    );
  scene.add(...meshes);
  const renderer = recordingRenderer(scene);
  new ToonStyle(renderer).render(scene, camera);
  const ramps = meshes.map(m => (renderer.seen.get(m) as THREE.MeshToonMaterial).gradientMap as THREE.DataTexture);
  expect(Array.from(ramps[1].image.data as Uint8Array)).toEqual([...FINISH_LEVELS.lamp]);
  expect(Array.from(ramps[2].image.data as Uint8Array)).toEqual([...FINISH_LEVELS.glass]);
  expect(ramps[3]).toBe(ramps[0]);
});

test('the houses get more, finer bands, so two walls at different angles to the sun shade apart (#413)', () => {
  const scene = new THREE.Scene(),
    [house, car] = [HOUSE_SHELLS_MATERIAL, 'body paint'].map(
      name => new THREE.Mesh(box, new THREE.MeshLambertMaterial({ name })),
    );
  scene.add(house, car);
  const renderer = recordingRenderer(scene);
  new ToonStyle(renderer).render(scene, camera);
  // the light a material is drawn with at a normal-light dot, from the ramp the style gave it, sampled as three does
  // (gradientmap_pars_fragment: coord = dot * 0.5 + 0.5, nearest texel)
  const light = (mesh: THREE.Mesh, dot: number) => {
    const texels = ((renderer.seen.get(mesh) as THREE.MeshToonMaterial).gradientMap as THREE.DataTexture).image
      .data as Uint8Array;
    return texels[Math.min(texels.length - 1, Math.floor((dot * 0.5 + 0.5) * texels.length))];
  };
  // under a high sun every wall's dot is below 0.5: one facing the sun (0.45) and one turned from it (0.1) are lit the
  // same on the paint ramp, not on the house ramp
  expect(light(car, 0.45)).toBe(light(car, 0.1));
  expect(light(house, 0.45)).toBeGreaterThan(light(house, 0.1));
  // and every band is lighter than the one before it, so no two neighbours merge
  const levels: readonly number[] = FINISH_LEVELS.house;
  for (let i = 1; i < levels.length; i++) expect(levels[i]).toBeGreaterThan(levels[i - 1]);
});

test('the relief-wearing ground shades smoothly both ways round flat ground at any hour (#1039)', () => {
  const ground = new THREE.Mesh(
      box,
      new THREE.MeshLambertMaterial({ name: GROUND_RELIEF_MATERIAL, normalScale: new THREE.Vector2(0.6, 0.6) }),
    ),
    car = new THREE.Mesh(
      box,
      new THREE.MeshLambertMaterial({ name: 'body paint', normalScale: new THREE.Vector2(0.6, 0.6) }),
    );
  const scene = new THREE.Scene().add(ground, car),
    renderer = recordingRenderer(scene);
  new ToonStyle(renderer).render(scene, camera);
  const toon = renderer.seen.get(ground) as THREE.MeshToonMaterial,
    map = toon.gradientMap as THREE.DataTexture,
    texels = map.image.data as Uint8Array;
  expect(map.magFilter).toBe(THREE.LinearFilter);
  // light at a normal-light dot as three's linear filter reads it: between the two nearest texel centres, clamped
  const light = (dot: number) => {
    const at = Math.min(texels.length - 1, Math.max(0, (dot * 0.5 + 0.5) * texels.length - 0.5)),
      i = Math.floor(at);
    return texels[i] + (texels[Math.min(i + 1, texels.length - 1)] - texels[i]) * (at - i);
  };
  // flat ground in the afternoon sun (0.75) and at dusk (0.5, a band's edge on the paint ramp): a few degrees towards
  // the sun is lighter, away is darker
  for (const flat of [0.75, 0.5, 0.1]) {
    expect(light(flat + 0.05)).toBeGreaterThan(light(flat));
    expect(light(flat - 0.05)).toBeLessThan(light(flat));
  }
  // through the paint's levels, and never darker for facing the sun more
  expect(Math.abs(light(-0.25) - TOON_LEVELS[1])).toBeLessThan(3); // within a texel's rounding
  expect(light(1)).toBe(TOON_LEVELS[3]);
  for (let i = 1; i < texels.length; i++) expect(texels[i]).toBeGreaterThanOrEqual(texels[i - 1]);
  // the strength is the ground's own, a copy; every other toon copy keeps three's default
  expect(toon.normalScale.x).toBe(0.6);
  expect(toon.normalScale).not.toBe(ground.material.normalScale);
  expect((renderer.seen.get(car) as THREE.MeshToonMaterial).normalScale.x).toBe(1);
});

test('light shifts from the fill to the sun while drawing, and back after', () => {
  const scene = new THREE.Scene(),
    fill = new THREE.HemisphereLight(0xffffff, 0x888888, 2),
    sun = new THREE.DirectionalLight(0xffffff, 3);
  scene.add(fill, sun);
  let during: number[] = [];
  new ToonStyle({
    render: () => {
      during = [fill.intensity, sun.intensity];
    },
  }).render(scene, camera);
  expect(during[0]).toBeCloseTo(2 * TOON_FILL_SCALE);
  expect(during[1]).toBeCloseTo(3 * TOON_SUN_SCALE);
  expect([fill.intensity, sun.intensity]).toEqual([2, 3]);
});

test('a mesh the swap fails on leaves the materials and lights as they were, and fails only once', () => {
  const scene = new THREE.Scene(),
    fill = new THREE.HemisphereLight(0xffffff, 0x888888, 2),
    paint = new THREE.MeshLambertMaterial(),
    house = new THREE.Mesh(box, paint),
    broken = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial()); // no positions to find edges in
  broken.userData[INK_FLAG] = true;
  scene.add(fill, house, broken);
  const renderer = recordingRenderer(scene),
    style = new ToonStyle(renderer);
  expect(() => style.render(scene, camera)).toThrow();
  expect(renderer.render).not.toHaveBeenCalled();
  expect(house.material).toBe(paint);
  expect(fill.intensity).toBe(2);
  style.render(scene, camera); // the mesh is skipped from then on, so the light isn't scaled twice
  expect(renderer.render).toHaveBeenCalledOnce();
  expect(fill.intensity).toBe(2);
});

test("the walk and putting its swap back are timed apart from three's render (#359)", () => {
  const scene = new THREE.Scene(),
    paint = new THREE.MeshLambertMaterial(),
    house = new THREE.Mesh(box, paint);
  scene.add(house);
  // what each lap saw: whether three was drawing yet, and the house's material then
  const laps: [PerfSection, boolean, THREE.Material | THREE.Material[]][] = [];
  const renderer = recordingRenderer(scene),
    style = new ToonStyle(renderer, {
      lap: section => laps.push([section, renderer.render.mock.calls.length > 0, house.material]),
    });
  style.render(scene, camera);
  expect(laps.map(([section]) => section)).toEqual([
    PerfSection.SCENE_WALK,
    PerfSection.RENDER,
    PerfSection.SCENE_WALK,
  ]);
  expect(laps[0][1]).toBe(false); // the walk is booked before three draws
  expect(laps[1][1]).toBe(true); // and three's render once it has
  expect(laps[1][2]).not.toBe(paint); // before the swap is put back
  expect(laps[2][2]).toBe(paint); // which is booked to the walk again
});

test("a geometry's ink lines are disposed with it", () => {
  const scene = new THREE.Scene(),
    geometry = new THREE.BoxGeometry(),
    crate = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial());
  crate.userData[INK_FLAG] = true;
  scene.add(crate);
  new ToonStyle({ render: () => {} }).render(scene, camera);
  const disposed = vi.fn();
  (crate.children[0] as THREE.LineSegments).geometry.addEventListener('dispose', disposed);
  geometry.dispose();
  geometry.dispose();
  expect(disposed).toHaveBeenCalledOnce();
});

test('a mesh with no vertices gets no ink lines, which would be drawn empty each frame', () => {
  const scene = new THREE.Scene(),
    empty = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial()),
    crate = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial());
  empty.geometry.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
  for (const m of [empty, crate]) m.userData[INK_FLAG] = true;
  scene.add(empty, crate);
  new ToonStyle({ render: () => {} }).render(scene, camera);
  expect(empty.children).toHaveLength(0);
  expect(crate.children).toHaveLength(1);
});

test('meshes under one share key get one set of lines, kept when a geometry they were built from is disposed', () => {
  const scene = new THREE.Scene(),
    painted = (colour: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial({ color: colour }));
      mesh.userData[INK_FLAG] = true;
      mesh.userData[INK_SHARE_KEY] = 'car:volvo';
      return mesh;
    },
    first = painted(0x3a7f9c),
    second = painted(0xaa2222);
  scene.add(first, second);
  new ToonStyle({ render: () => {} }).render(scene, camera);
  const lines = (first.children[0] as THREE.LineSegments).geometry;
  expect((second.children[0] as THREE.LineSegments).geometry).toBe(lines);
  const disposed = vi.fn();
  lines.addEventListener('dispose', disposed);
  first.geometry.dispose(); // a respray: the body in a mixed colour is swapped and freed
  expect(disposed).not.toHaveBeenCalled();
});

test('inked objects get crease lines on opaque meshes, once, sharing edges per geometry', () => {
  const scene = new THREE.Scene(),
    car = new THREE.Group(),
    body = new THREE.Mesh(box, new THREE.MeshStandardMaterial()),
    door = new THREE.Mesh(box, new THREE.MeshStandardMaterial()),
    glass = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.3 })),
    house = new THREE.Mesh(box, new THREE.MeshLambertMaterial());
  car.userData[INK_FLAG] = true;
  car.add(body, door, glass);
  scene.add(car, house);
  const style = new ToonStyle({ render: () => {} });
  style.render(scene, camera);
  style.render(scene, camera);
  const ink = (mesh: THREE.Mesh) => mesh.children.filter(o => o instanceof THREE.LineSegments) as THREE.LineSegments[];
  expect(ink(body)).toHaveLength(1);
  expect(ink(door)[0].geometry).toBe(ink(body)[0].geometry);
  expect(ink(body)[0].geometry.getAttribute('position').count).toBe(24); // a box's twelve edges (ink-edges.test.ts)
  expect(ink(glass)).toHaveLength(0);
  expect(ink(house)).toHaveLength(0);
});

test('only a mesh that asks for it loses the line along its open feet', () => {
  // a 4 m wall with no floor, from y = 0 to 3: top, two sides and a foot
  const wall = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([0, 0, 0, 4, 0, 0, 4, 3, 0, 0, 0, 0, 4, 3, 0, 0, 3, 0], 3),
    );
    return new THREE.Mesh(g, new THREE.MeshLambertMaterial());
  };
  const scene = new THREE.Scene(),
    prop = wall(),
    shells = wall();
  prop.userData[INK_FLAG] = true;
  shells.userData[INK_FLAG] = true;
  shells.userData[INK_NO_FEET_FLAG] = true;
  scene.add(prop, shells);
  new ToonStyle({ render: () => {} }).render(scene, camera);
  const segments = (mesh: THREE.Mesh) =>
    (mesh.children[0] as THREE.LineSegments).geometry.getAttribute('position').count / 2;
  expect(segments(prop)).toBe(4);
  expect(segments(shells)).toBe(3);
});

test("a mesh not flagged gets three's EdgesGeometry lines, even where inkEdges would draw others", () => {
  // a roof and its overhang in one plane, the overhang wound the other way: EdgesGeometry draws the edge between them,
  // inkEdges flips the normal and draws none; a car part like this keeps its line
  const roofAndOverhang = [
    [0, 3, 0, 4, 3, 0, 4, 4, -2, 0, 3, 0, 4, 4, -2, 0, 4, -2],
    [0, 3, 0, 4, 3, 0, 4, 2.8, 0.4, 0, 3, 0, 4, 2.8, 0.4, 0, 2.8, 0.4],
  ].flat();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(roofAndOverhang, 3));
  const scene = new THREE.Scene(),
    prop = new THREE.Mesh(g, new THREE.MeshLambertMaterial()),
    shells = new THREE.Mesh(g, new THREE.MeshLambertMaterial());
  for (const o of [prop, shells]) o.userData[INK_FLAG] = true;
  shells.userData[INK_NO_FEET_FLAG] = true;
  scene.add(prop, shells);
  new ToonStyle({ render: () => {} }).render(scene, camera);
  const lines = (mesh: THREE.Mesh) => (mesh.children[0] as THREE.LineSegments).geometry.getAttribute('position');
  const alongTheJoin = (mesh: THREE.Mesh) => {
    const p = lines(mesh);
    let n = 0;
    for (let i = 0; i < p.count; i += 2) if (p.getY(i) === 3 && p.getY(i + 1) === 3) n++;
    return n;
  };
  expect(lines(prop).array).toEqual(new THREE.EdgesGeometry(g, 34).getAttribute('position').array);
  expect(alongTheJoin(prop)).toBe(1);
  expect(alongTheJoin(shells)).toBe(0);
});

test('two meshes that share a geometry each get their own lines, with and without feet, and the flag is not inherited', () => {
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, 0, 0, 4, 0, 0, 4, 3, 0, 0, 0, 0, 4, 3, 0, 0, 3, 0], 3),
  );
  const scene = new THREE.Scene(),
    group = new THREE.Group(),
    prop = new THREE.Mesh(g, new THREE.MeshLambertMaterial()),
    shells = new THREE.Mesh(g, new THREE.MeshLambertMaterial()),
    child = new THREE.Mesh(g, new THREE.MeshLambertMaterial());
  for (const o of [prop, shells, group]) o.userData[INK_FLAG] = true;
  shells.userData[INK_NO_FEET_FLAG] = true;
  group.userData[INK_NO_FEET_FLAG] = true; // on a group it says nothing about the meshes under it
  group.add(child);
  scene.add(prop, shells, group);
  new ToonStyle({ render: () => {} }).render(scene, camera);
  const segments = (mesh: THREE.Mesh) =>
    (mesh.children[0] as THREE.LineSegments).geometry.getAttribute('position').count / 2;
  expect([segments(prop), segments(shells), segments(child)]).toEqual([4, 3, 4]);
});

test('ink lines stay on far-off parts of a mesh, and are pulled towards the camera to show over the faces beside them', () => {
  // the village shells' meshes are at the origin with world-coordinate vertices: scaling lines about it moved them
  const scene = new THREE.Scene(),
    shells = new THREE.Mesh(box.clone().translate(900, 0, 0), new THREE.MeshLambertMaterial());
  shells.userData[INK_FLAG] = true;
  scene.add(shells);
  new ToonStyle({ render: () => {} }).render(scene, camera);
  const [lines] = shells.children as THREE.LineSegments[];
  expect(lines.scale.equals(new THREE.Vector3(1, 1, 1))).toBe(true);
  const shader = { vertexShader: 'void main() {\n#include <project_vertex>\n}' };
  (lines.material as THREE.Material).onBeforeCompile(
    shader as THREE.WebGLProgramParametersWithUniforms,
    {} as THREE.WebGLRenderer,
  );
  // along the line of sight, about the camera: the same place on screen, only nearer
  expect(shader.vertexShader).toContain(`mvPosition.xyz *= ${(1 - INK_PULL).toFixed(6)};`);
  expect(shader.vertexShader.indexOf('mvPosition.xyz *=')).toBeGreaterThan(
    shader.vertexShader.indexOf('<project_vertex>'),
  );
});

test('lit materials draw as toon copies and are put back after the frame', () => {
  const scene = new THREE.Scene(),
    texture = new THREE.Texture(),
    lambert = new THREE.MeshLambertMaterial({ map: texture, vertexColors: true, side: THREE.DoubleSide }),
    phong = new THREE.MeshPhongMaterial({ color: 0x336699 }),
    basic = new THREE.MeshBasicMaterial(),
    a = new THREE.Mesh(box, lambert),
    b = new THREE.Mesh(box, lambert),
    c = new THREE.Mesh(box, phong),
    d = new THREE.Mesh(box, basic);
  scene.add(a, b, c, d);
  const renderer = recordingRenderer(scene);
  new ToonStyle(renderer).render(scene, camera);
  const toonA = renderer.seen.get(a) as THREE.MeshToonMaterial;
  expect(toonA).toBeInstanceOf(THREE.MeshToonMaterial);
  expect(toonA).toMatchObject({ map: texture, vertexColors: true, side: THREE.DoubleSide });
  expect(renderer.seen.get(b)).toBe(toonA); // a shared material stays shared
  expect((renderer.seen.get(c) as THREE.MeshToonMaterial).color.equals(phong.color)).toBe(true);
  expect(renderer.seen.get(d)).toBe(basic);
  expect([a.material, b.material, c.material, d.material]).toEqual([lambert, lambert, phong, basic]);
});

test('what the game animates on its materials reaches the next frame', () => {
  const scene = new THREE.Scene(),
    beacon = new THREE.MeshStandardMaterial({ emissive: 0x176cff }),
    mesh = new THREE.Mesh(box, beacon);
  scene.add(mesh);
  const renderer = recordingRenderer(scene),
    style = new ToonStyle(renderer);
  style.render(scene, camera);
  beacon.emissiveIntensity = 1.8;
  beacon.color.set(0xff0000);
  style.render(scene, camera);
  const toon = renderer.seen.get(mesh) as THREE.MeshToonMaterial;
  expect(toon.emissiveIntensity).toBe(1.8);
  expect(toon.color.equals(beacon.color)).toBe(true);
});

test('material arrays, instanced trees and custom materials', () => {
  const scene = new THREE.Scene(),
    walls = new THREE.MeshLambertMaterial(),
    glass = new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.4 }),
    sky = new THREE.ShaderMaterial(),
    water = new THREE.MeshLambertMaterial(),
    building = new THREE.Mesh(box, [walls, glass]),
    trees = new THREE.InstancedMesh(box, walls, 4),
    dome = new THREE.Mesh(box, sky),
    lake = new THREE.Mesh(box, water),
    gold = new THREE.MeshStandardMaterial({ color: '#d9c25a' }),
    car = new THREE.Mesh(box, gold);
  water.onBeforeCompile = () => {}; // its colour comes from the patched shader, which a toon copy would lose
  setFlakes(gold, true); // a metallic paint: its colour is its own, the flakes only add glints
  scene.add(building, trees, dome, lake, car);
  const renderer = recordingRenderer(scene),
    style = new ToonStyle(renderer);
  style.render(scene, camera);
  const [toonWalls, toonGlass] = renderer.seen.get(building) as THREE.MeshToonMaterial[];
  expect(toonWalls).toBeInstanceOf(THREE.MeshToonMaterial);
  expect(toonGlass).toMatchObject({ transparent: true, opacity: 0.4 });
  expect(renderer.seen.get(trees)).toBe(toonWalls); // trees get the bands, and no lines: they aren't flagged
  expect(trees.children).toHaveLength(0);
  expect(renderer.seen.get(dome)).toBe(sky);
  expect(renderer.seen.get(lake)).toBe(water);
  expect(renderer.seen.get(car)).toBeInstanceOf(THREE.MeshToonMaterial); // goes toon among the other cars
  expect(hasFlakes(renderer.seen.get(car) as THREE.Material)).toBe(true); // and keeps its sparkle
  expect((renderer.seen.get(car) as THREE.MeshToonMaterial).color.equals(gold.color)).toBe(true); // in its own paint
  expect(building.material).toEqual([walls, glass]);
  expect(trees.material).toBe(walls);
  setFlakes(gold, false); // resprayed in a plain paint: its toon copy stops sparkling too
  style.render(scene, camera);
  expect(hasFlakes(renderer.seen.get(car) as THREE.Material)).toBe(false);
});

test('a material swapped into a material array draws as its own toon copy', () => {
  const scene = new THREE.Scene(),
    red = new THREE.MeshLambertMaterial({ color: 0xff0000 }),
    blue = new THREE.MeshLambertMaterial({ color: 0x0000ff }),
    materials: THREE.Material[] = [new THREE.MeshLambertMaterial(), red],
    building = new THREE.Mesh(box, materials);
  scene.add(building);
  const renderer = recordingRenderer(scene),
    style = new ToonStyle(renderer);
  style.render(scene, camera);
  materials[1] = blue; // repainted in place: the same array
  style.render(scene, camera);
  const [, toon] = renderer.seen.get(building) as THREE.MeshToonMaterial[];
  expect(toon.color.equals(blue.color)).toBe(true);
});

test('a flat-shaded material stays faceted', () => {
  const scene = new THREE.Scene(),
    stone = new THREE.Mesh(box, new THREE.MeshLambertMaterial({ flatShading: true })),
    wall = new THREE.Mesh(box, new THREE.MeshLambertMaterial());
  scene.add(stone, wall);
  const renderer = recordingRenderer(scene);
  new ToonStyle(renderer).render(scene, camera);
  expect(renderer.seen.get(stone)).toMatchObject({ flatShading: true });
  expect(renderer.seen.get(wall)).toMatchObject({ flatShading: false });
});

test('disposing a game material disposes its toon copy', () => {
  const scene = new THREE.Scene(),
    paint = new THREE.MeshLambertMaterial(),
    mesh = new THREE.Mesh(box, paint);
  scene.add(mesh);
  const renderer = recordingRenderer(scene);
  new ToonStyle(renderer).render(scene, camera);
  const disposed = vi.fn();
  (renderer.seen.get(mesh) as THREE.Material).addEventListener('dispose', disposed);
  paint.dispose();
  expect(disposed).toHaveBeenCalledOnce();
});

test('a failing render still puts the game materials back', () => {
  const scene = new THREE.Scene(),
    paint = new THREE.MeshLambertMaterial(),
    mesh = new THREE.Mesh(box, paint);
  scene.add(mesh);
  const style = new ToonStyle({
    render: () => {
      throw new Error('context lost');
    },
  });
  expect(() => style.render(scene, camera)).toThrow('context lost');
  expect(mesh.material).toBe(paint);
});

test('cockpit clipping stays on the toon material used for the draw', () => {
  const scene = new THREE.Scene();
  const planes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 1)];
  const paint = new THREE.MeshStandardMaterial({ clippingPlanes: planes, clipIntersection: true, clipShadows: true });
  const body = new THREE.Mesh(box, paint);
  scene.add(body);
  const renderer = recordingRenderer(scene);
  new ToonStyle(renderer).render(scene, camera);
  const drawn = renderer.seen.get(body) as THREE.Material;
  expect(drawn.clippingPlanes).toBe(planes);
  expect(drawn.clipIntersection).toBe(true);
  expect(drawn.clipShadows).toBe(true);
  expect(body.material).toBe(paint);
});

test("a small thing's ink is drawn only near the camera, less far on a touch screen", () => {
  const scene = new THREE.Scene(),
    crate = new THREE.Mesh(box, new THREE.MeshLambertMaterial()),
    eye = new THREE.PerspectiveCamera();
  crate.userData[INK_FLAG] = true;
  scene.add(crate);
  const lines = () => crate.children[0] as THREE.LineSegments;
  for (const [style, near] of [
    [new ToonStyle({ render: () => {} }), INK_NEAR_M],
    [new ToonStyle({ render: () => {} }, { coarse: true }), INK_NEAR_COARSE_M],
  ] as const) {
    crate.clear();
    style.render(scene, eye); // builds the lines
    scene.updateMatrixWorld();
    // shown inside the cut-off; once shown, kept until past it by the margin, so it doesn't flicker at the cut-off;
    // once hidden, shown again only inside the cut-off
    for (const [z, drawn] of [
      [near - 5, true],
      [near + INK_NEAR_MARGIN_M - 2, true],
      [near + INK_NEAR_MARGIN_M + 2, false],
      [near + 2, false],
      [near - 5, true],
    ] as const) {
      eye.position.set(0, 0, z);
      eye.updateMatrixWorld();
      style.render(scene, eye);
      expect(lines().visible).toBe(drawn);
    }
  }
});

test('a hidden mesh, and what it holds, keeps its own material and gets no ink until it shows', () => {
  const scene = new THREE.Scene(),
    chunk = new THREE.Group(),
    lambert = new THREE.MeshLambertMaterial(),
    tree = new THREE.Mesh(box, lambert),
    lamp = new THREE.Mesh(box, lambert),
    renderer = { render: vi.fn() },
    style = new ToonStyle(renderer),
    drawn: (THREE.Material | THREE.Material[])[] = [];
  renderer.render.mockImplementation(() => drawn.push(tree.material, lamp.material));
  chunk.userData[INK_FLAG] = true;
  chunk.add(tree);
  scene.add(chunk, lamp);
  chunk.visible = false;
  lamp.visible = false;
  style.render(scene, camera);
  expect(drawn).toEqual([lambert, lambert]);
  expect(tree.children).toHaveLength(0);
  chunk.visible = true;
  lamp.visible = true;
  style.render(scene, camera);
  expect(drawn[2]).toBeInstanceOf(THREE.MeshToonMaterial);
  expect(drawn[3]).toBe(drawn[2]);
  expect(tree.children.filter(o => o instanceof THREE.LineSegments)).toHaveLength(1);
});

test('a mesh that joins an inked group later, as a car model does once it loads, gets its ink then', () => {
  const scene = new THREE.Scene(),
    car = new THREE.Group(),
    style = new ToonStyle({ render: () => {} });
  car.userData[INK_FLAG] = true;
  scene.add(car);
  style.render(scene, camera);
  const model = new THREE.Mesh(box, new THREE.MeshStandardMaterial());
  car.add(model);
  style.render(scene, camera);
  style.render(scene, camera);
  expect(model.children.filter(o => o instanceof THREE.LineSegments)).toHaveLength(1);
});

test('with the ink off, a mesh that turns up gets no lines until the ink is back on', () => {
  const scene = new THREE.Scene(),
    car = new THREE.Group(),
    style = new ToonStyle({ render: () => {} }),
    eye = new THREE.PerspectiveCamera(),
    lines = (mesh: THREE.Mesh) => mesh.children.filter(o => o instanceof THREE.LineSegments);
  car.userData[INK_FLAG] = true;
  scene.add(car);
  style.ink = false;
  const model = new THREE.Mesh(box, new THREE.MeshStandardMaterial());
  car.add(model);
  style.render(scene, eye);
  expect(lines(model)).toHaveLength(0);
  style.ink = true;
  eye.position.set(0, 0, INK_NEAR_M + 40);
  eye.updateMatrixWorld();
  style.render(scene, eye);
  expect(lines(model)).toHaveLength(1);
  expect(lines(model)[0].visible).toBe(false); // judged by distance in the frame it's built: too far
});

test("a small thing's ink is judged again on the first frame back on, after the camera moved while it was off", () => {
  const scene = new THREE.Scene(),
    crate = new THREE.Mesh(box, new THREE.MeshLambertMaterial()),
    style = new ToonStyle({ render: () => {} }),
    eye = new THREE.PerspectiveCamera();
  crate.userData[INK_FLAG] = true;
  scene.add(crate);
  eye.position.set(0, 0, 5);
  eye.updateMatrixWorld();
  style.render(scene, eye);
  const lines = crate.children[0];
  expect(lines.visible).toBe(true);
  style.ink = false;
  eye.position.set(0, 0, INK_NEAR_M + 40);
  eye.updateMatrixWorld();
  style.render(scene, eye);
  expect(lines.visible).toBe(true); // not judged while the ink is off
  style.ink = true;
  style.render(scene, eye);
  expect(lines.visible).toBe(false);
});

test("a lone house's chunk of the village's ink is drawn from any distance, though the chunk is small", () => {
  const scene = new THREE.Scene(),
    house = new THREE.BoxGeometry(4, 4, 4).toNonIndexed().translate(-500, 0, 75), // a few metres across, far from Torget
    // one chunk of the house shells, its origin at Torget, with one house in it; and the same house as a thing of its own
    [chunk, shed] = [0, 1].map(() => new THREE.Mesh(house.clone(), new THREE.MeshLambertMaterial())),
    eye = new THREE.PerspectiveCamera(),
    style = new ToonStyle({ render: () => {} });
  for (const m of [chunk, shed]) m.userData[INK_FLAG] = true;
  chunk.userData[INK_ANY_DISTANCE_FLAG] = true;
  scene.add(chunk, shed);
  eye.position.set(805, 0, 75); // 1.3 km from the house
  style.render(scene, eye); // builds the lines
  style.render(scene, eye);
  expect(chunk.children).toHaveLength(1);
  expect(chunk.children[0].visible).toBe(true); // left to the camera's culling, not hidden by distance
  expect(shed.children[0].visible).toBe(false); // a small thing, past the reach
});

test('a mesh drawn before its group is flagged gets its ink once the flag is set', () => {
  const scene = new THREE.Scene(),
    car = new THREE.Group(),
    model = new THREE.Mesh(box, new THREE.MeshStandardMaterial()),
    style = new ToonStyle({ render: () => {} });
  car.add(model);
  scene.add(car);
  style.render(scene, camera);
  expect(model.children).toHaveLength(0);
  car.userData[INK_FLAG] = true;
  style.render(scene, camera);
  style.render(scene, camera);
  expect(model.children.filter(o => o instanceof THREE.LineSegments)).toHaveLength(1);
});

test("a thing's ink is judged by its nearest side as drawn: scaled up, it isn't small", () => {
  const scene = new THREE.Scene(),
    eye = new THREE.PerspectiveCamera(),
    style = new ToonStyle({ render: () => {} }),
    sign = new THREE.Mesh(new THREE.SphereGeometry(5, 8, 4), new THREE.MeshLambertMaterial()), // 10 m across
    big = new THREE.Mesh(new THREE.SphereGeometry(5, 8, 4), new THREE.MeshLambertMaterial());
  big.scale.setScalar(10); // 100 m across as drawn, though its geometry is 10
  for (const m of [sign, big]) m.userData[INK_FLAG] = true;
  sign.position.set(0, 0, -(INK_NEAR_M + 3)); // its near side 2 m inside the reach, its centre 3 m past it
  big.position.set(0, 0, 500);
  scene.add(sign, big);
  style.render(scene, eye); // builds the lines
  style.render(scene, eye);
  expect(sign.children[0].visible).toBe(true);
  expect(big.children[0].visible).toBe(true); // 450 m to its near side: not a small thing, so not hidden by distance
  eye.position.set(0, 0, 10); // 8 m further from the sign: past the reach
  eye.updateMatrixWorld();
  style.render(scene, eye);
  expect(sign.children[0].visible).toBe(false);
});

test('the ink is judged from where the camera is this frame, before three updates it', () => {
  const scene = new THREE.Scene(),
    crate = new THREE.Mesh(box, new THREE.MeshLambertMaterial()),
    eye = new THREE.PerspectiveCamera(),
    style = new ToonStyle({ render: () => {} });
  crate.userData[INK_FLAG] = true;
  scene.add(crate);
  eye.position.set(0, 0, 1000);
  eye.updateMatrixWorld();
  style.render(scene, eye); // builds the lines, far off
  style.render(scene, eye);
  expect(crate.children[0].visible).toBe(false);
  eye.position.set(0, 0, 5); // a respawn beside it: the camera is moved, its matrix not yet updated
  style.render(scene, eye);
  expect(crate.children[0].visible).toBe(true);
  expect(scene.matrixWorldAutoUpdate).toBe(true); // three's own update is back on after the draw
});

test('a thing that jumps with the camera, as the player does on a respawn, keeps its ink on that frame', () => {
  const scene = new THREE.Scene(),
    person = new THREE.Mesh(box, new THREE.MeshLambertMaterial()),
    eye = new THREE.PerspectiveCamera(),
    style = new ToonStyle({ render: () => {} });
  person.userData[INK_FLAG] = true;
  scene.add(person);
  eye.position.set(0, 0, 5);
  style.render(scene, eye); // builds the lines
  for (const o of [person, eye]) o.position.x += 1000; // both moved, neither matrix updated yet
  style.render(scene, eye);
  expect(person.children[0].visible).toBe(true);
});

test('an instanced mesh gets no ink lines: they would be drawn once, where the mesh is, not where its instances are', () => {
  const scene = new THREE.Scene(),
    crowd = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial(), 4);
  crowd.userData[INK_FLAG] = true;
  scene.add(crowd);
  new ToonStyle({ render: () => {} }).render(scene, camera);
  expect(crowd.children).toHaveLength(0);
});

// with the WebGPU renderer, the ink is drawn in one pass over the screen (ink-pass.ts), so the style marks what it reads instead
function screenInkStyle(renderer: { render: () => void }) {
  const pass = { render: vi.fn(), dispose: vi.fn() };
  const make = vi.fn(() => pass);
  return { style: new ToonStyle(renderer, { screenInk: make }), make, pass };
}

test('with the ink pass, no mesh gets lines, and each is marked with its kind of ink and whether it covers', () => {
  const scene = new THREE.Scene(),
    car = new THREE.Group(),
    body = new THREE.Mesh(box, new THREE.MeshLambertMaterial()),
    glass = new THREE.Mesh(box, new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.5 })),
    houses = new THREE.Mesh(box, new THREE.MeshLambertMaterial()),
    ground = new THREE.Mesh(box, new THREE.MeshLambertMaterial());
  car.userData[INK_FLAG] = true;
  car.add(body, glass);
  houses.userData[INK_FLAG] = true;
  houses.userData[INK_ANY_DISTANCE_FLAG] = true;
  scene.add(car, houses, ground);
  screenInkStyle({ render: () => {} }).style.render(scene, camera);
  expect(body.children).toHaveLength(0);
  expect([body, glass, houses, ground].map(m => m.userData[INK_KIND_KEY])).toEqual([
    InkKind.SMALL,
    InkKind.NONE, // no ink across glass, as with the lines
    InkKind.ANY_DISTANCE,
    InkKind.NONE,
  ]);
  expect([body, glass, houses, ground].map(m => m.userData[INK_COVERS_KEY])).toEqual([1, 0, 1, 1]);
});

test("with the ink pass, an inked mesh's geometry gets its ink edges baked in, in place, and the rest none", () => {
  const scene = new THREE.Scene(),
    car = new THREE.Group(),
    body = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial()),
    glass = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.5 })),
    ground = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial());
  car.userData[INK_FLAG] = true;
  car.add(body, glass);
  scene.add(car, ground);
  const geometry = body.geometry,
    { style } = screenInkStyle({ render: () => {} });
  style.render(scene, camera);
  expect(body.geometry).toBe(geometry); // the same geometry, so whoever frees it frees the baked one
  expect(body.geometry.hasAttribute(INK_EDGE_ATTRIBUTE)).toBe(true);
  expect(body.geometry.index).toBeNull();
  expect([glass, ground].map(m => m.geometry.hasAttribute(INK_EDGE_ATTRIBUTE))).toEqual([false, false]);
  body.geometry = new THREE.BoxGeometry(); // a respray gives the body a new geometry
  style.render(scene, camera);
  expect(body.geometry.hasAttribute(INK_EDGE_ATTRIBUTE)).toBe(true);
});

test('with the ink pass, nothing is baked on a frame the pass does not draw, and a mesh is baked once it does', () => {
  const inked = () => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial());
    mesh.userData[INK_FLAG] = true;
    return mesh;
  };
  const scene = new THREE.Scene(),
    body = inked(),
    { style } = screenInkStyle({ render: () => {} });
  scene.add(body);
  style.ink = false; // the Outlines setting off
  style.render(scene, camera);
  expect(body.geometry.hasAttribute(INK_EDGE_ATTRIBUTE)).toBe(false);
  style.ink = true;
  style.render(scene, camera);
  expect(body.geometry.hasAttribute(INK_EDGE_ATTRIBUTE)).toBe(true);

  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}),
    broken = new ToonStyle(
      { render: () => {} },
      {
        screenInk: () => {
          throw new Error('no pipeline');
        },
      },
    ),
    later = inked();
  const world = new THREE.Scene();
  world.add(later);
  broken.render(world, camera); // the pass is given up on its first frame, before the walk would bake
  expect(later.geometry.hasAttribute(INK_EDGE_ATTRIBUTE)).toBe(false);
  warn.mockRestore();

  // a camera the pass isn't made for (only a perspective one is) draws plainly, and bakes nothing
  const flat = inked(),
    overhead = new THREE.Scene();
  overhead.add(flat);
  screenInkStyle({ render: () => {} }).style.render(overhead, new THREE.OrthographicCamera());
  expect(flat.geometry.hasAttribute(INK_EDGE_ATTRIBUTE)).toBe(false);
});

test('with the ink pass, a mesh drawn before another baked their shared geometry has its shader built again once inked', () => {
  // already non-indexed, so the bake adds the edges without changing the attributes a shader built before it reads
  const shared = new THREE.BoxGeometry().toNonIndexed(),
    scene = new THREE.Scene(),
    first = new THREE.Mesh(shared, new THREE.MeshLambertMaterial()),
    later = new THREE.Mesh(shared, new THREE.MeshLambertMaterial()),
    { style } = screenInkStyle({ render: () => {} });
  scene.add(later);
  style.render(scene, camera); // later is drawn without ink, before the geometry has its edges
  first.userData[INK_FLAG] = true;
  scene.add(first);
  style.render(scene, camera); // first bakes the geometry
  expect(shared.hasAttribute(INK_EDGE_ATTRIBUTE)).toBe(true);
  const version = later.material.version;
  later.userData[INK_FLAG] = true;
  style.render(scene, camera);
  expect(later.material.version).toBeGreaterThan(version);
  style.render(scene, camera); // once, not every frame
  expect(later.material.version).toBe(version + 1);

  // a mesh inked from its first frame on a baked geometry has no shader built without the edges
  const fresh = new THREE.Mesh(shared, new THREE.MeshLambertMaterial());
  fresh.userData[INK_FLAG] = true;
  scene.add(fresh);
  style.render(scene, camera);
  expect(fresh.material.version).toBe(0);
});

test('with the ink pass, a mesh first drawn on a baked geometry without ink keeps its shader once inked', () => {
  // a cat: its coat's geometry is baked when it's built, and the cat is inked only once it rides a car (#1959)
  const baked = new THREE.BoxGeometry().toNonIndexed(),
    scene = new THREE.Scene(),
    cat = new THREE.Mesh(baked, new THREE.MeshLambertMaterial()),
    { style } = screenInkStyle({ render: () => {} });
  bakeInkEdges(baked, INK_CREASE_DEG);
  scene.add(cat);
  style.render(scene, camera); // on the ground, without ink
  const version = cat.material.version;
  cat.userData[INK_FLAG] = true; // gets into a car
  style.render(scene, camera);
  style.render(scene, camera);
  expect(cat.material.version).toBe(version);
});

test('with the ink pass, a mesh inked while outlines are off has its shader built again once another bakes their geometry', () => {
  const shared = new THREE.BoxGeometry().toNonIndexed(),
    scene = new THREE.Scene(),
    other = new THREE.Mesh(shared, new THREE.MeshLambertMaterial()),
    later = new THREE.Mesh(shared, new THREE.MeshLambertMaterial()),
    { style } = screenInkStyle({ render: () => {} });
  other.userData[INK_FLAG] = true;
  scene.add(other, later);
  style.ink = false; // nothing baked yet: later is first drawn by the pass below, with no ink
  style.render(scene, camera);
  style.ink = true;
  other.userData[INK_FLAG] = false;
  style.render(scene, camera);
  expect(shared.hasAttribute(INK_EDGE_ATTRIBUTE)).toBe(false);
  style.ink = false; // later is inked while the pass doesn't draw
  later.userData[INK_FLAG] = true;
  other.userData[INK_FLAG] = true;
  style.render(scene, camera);
  const version = later.material.version;
  style.ink = true; // other is walked first and bakes the geometry
  style.render(scene, camera);
  expect(shared.hasAttribute(INK_EDGE_ATTRIBUTE)).toBe(true);
  expect(later.material.version).toBe(version + 1);
});

test('with the ink pass, the frame is drawn through it, and by the renderer while outlines are off', () => {
  const scene = new THREE.Scene(),
    renderer = { render: vi.fn() },
    { style, make, pass } = screenInkStyle(renderer);
  style.render(scene, camera);
  style.render(scene, camera);
  expect(make).toHaveBeenCalledTimes(1); // made once, on the first frame
  expect(pass.render).toHaveBeenCalledTimes(2);
  expect(renderer.render).not.toHaveBeenCalled();
  style.ink = false;
  style.render(scene, camera);
  expect(renderer.render).toHaveBeenCalledTimes(1);
  expect(pass.render).toHaveBeenCalledTimes(2);
});

test('with the ink pass, turning outlines off and on again keeps the same pass', () => {
  const scene = new THREE.Scene(),
    { style, make, pass } = screenInkStyle({ render: () => {} });
  style.render(scene, camera);
  style.ink = false;
  style.render(scene, camera);
  style.ink = true;
  style.render(scene, camera);
  expect(make).toHaveBeenCalledTimes(1); // not remade: three would keep each mesh's state for the old one
  expect(pass.dispose).not.toHaveBeenCalled();
});

test('with the ink pass, a new camera gets a new pass and the old one is freed', () => {
  const scene = new THREE.Scene(),
    { style, make, pass } = screenInkStyle({ render: () => {} });
  style.render(scene, camera);
  style.render(scene, new THREE.PerspectiveCamera());
  expect(make).toHaveBeenCalledTimes(2);
  expect(pass.dispose).toHaveBeenCalledTimes(1);
});

test('a pass that fails to build or draw is given up once, and the world is drawn plainly from then on', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}),
    scene = new THREE.Scene(),
    renderer = { render: vi.fn() },
    { style, make, pass } = screenInkStyle(renderer);
  pass.render.mockImplementation(() => {
    throw new Error('no shader');
  });
  style.render(scene, camera);
  style.render(scene, camera);
  expect(pass.render).toHaveBeenCalledTimes(1); // not tried again every frame
  expect(pass.dispose).toHaveBeenCalledTimes(1);
  expect(renderer.render).toHaveBeenCalledTimes(2); // the failed frame too, so it isn't blank

  const makeBroken = vi.fn(() => {
      throw new Error('no pipeline');
    }),
    broken = new ToonStyle(renderer, { screenInk: makeBroken });
  broken.render(scene, camera);
  broken.render(scene, camera);
  expect(renderer.render).toHaveBeenCalledTimes(4);
  expect(make).toHaveBeenCalledTimes(1);
  expect(makeBroken).toHaveBeenCalledTimes(1);
  expect(warn).toHaveBeenCalledTimes(2); // once for each style
  warn.mockRestore();
});
