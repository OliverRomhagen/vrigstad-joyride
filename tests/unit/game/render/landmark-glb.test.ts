import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { freeChurches, loadFreeChurches } from '#game/render/landmark-glb';
import { LandmarkModel } from '#game/render/landmark-kit';
import { type Landmark, MISSIONSKYRKAN, massRoofAt, PINGSTKYRKAN } from '#world/landmarks';

const flat = { heightAt: () => 0 };
const lights = () => ({ litWindows: { add: vi.fn() }, windowSpill: { add: vi.fn() } });
const load = async (name: string) => {
  const b = fs.readFileSync(`src/public/media/buildings/${name}.glb`);
  return (await new GLTFLoader().parseAsync(new Uint8Array(b).buffer, '')).scene;
};
const churches: [string, Landmark][] = [
  ['pingstkyrkan', PINGSTKYRKAN],
  ['missionskyrkan', MISSIONSKYRKAN],
];

it.each(churches)("%s's model stands on its masses: the roofs you walk on are the ones you see", async (name, l) => {
  const scene = await load(name);
  scene.updateMatrixWorld(true);
  const down = new THREE.Raycaster(),
    off: string[] = [];
  scene.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    o.material.side = THREE.DoubleSide;
    expect(o.material.name).toMatch(/^#[0-9a-f]{6}$/); // what LandmarkModel.model paints it by
  });
  for (const [part, m] of Object.entries(l.masses))
    for (const a of [0.15, 0.35, 0.65, 0.85])
      for (const b of [0.15, 0.35, 0.65, 0.85]) {
        const u = m.u0 + a * (m.u1 - m.u0),
          v = m.v0 + b * (m.v1 - m.v0),
          // the highest mass there, as landmarkRoofAt has it
          roof = Math.max(
            ...Object.values(l.masses)
              .filter(o => u > o.u0 && u < o.u1 && v > o.v0 && v < o.v1)
              .map(o => massRoofAt(o, u, v)),
          );
        down.set(new THREE.Vector3(u, 50, v), new THREE.Vector3(0, -1, 0));
        const top = down.intersectObject(scene, true)[0]?.point.y ?? -99;
        // the highest roof close by: a taller mass's eaves and verges hang out over its neighbours
        const near = Math.max(
          ...Object.values(l.masses)
            .filter(o => u > o.u0 - 0.8 && u < o.u1 + 0.8 && v > o.v0 - 0.8 && v < o.v1 + 0.8)
            .map(o => massRoofAt(o, u, v)),
        );
        if (top < roof - 0.5 || top > near + 0.8) off.push(`${part} at ${u}, ${v}: ${top} for ${roof}`);
      }
  expect(off).toEqual([]);
});

it('draws the models, and lights their windows', async () => {
  const builds = freeChurches({ pingst: await load('pingstkyrkan'), mission: await load('missionskyrkan') });
  for (const [l, build] of builds) {
    const deps = lights(),
      m = new LandmarkModel(l, flat, deps);
    build(m);
    expect(m.positions.length).toBeGreaterThan(9000);
    expect(m.colours).toHaveLength(m.positions.length);
    expect(m.positions.every(Number.isFinite)).toBe(true);
    expect(deps.litWindows.add.mock.calls.length).toBeGreaterThan(5);
  }
});

it('draws the plain masses when the models fail to load', async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    const counter = { ask: vi.fn(), settle: vi.fn() },
      models = await loadFreeChurches(counter);
    expect(models).toEqual({ pingst: null, mission: null });
    // the loading screen counts both, and says they failed
    expect(counter.ask).toHaveBeenCalledTimes(2);
    expect(counter.settle.mock.calls).toEqual([[true], [true]]);
    for (const [l, build] of freeChurches(models)) {
      const m = new LandmarkModel(l, flat, lights());
      build(m);
      expect(m.positions.length).toBeGreaterThan(0);
    }
  } finally {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  }
});
