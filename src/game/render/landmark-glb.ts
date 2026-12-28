// The landmarks modelled in Blender rather than of landmark-kit.ts's parts: Pingstkyrkan and Missionskyrkan
// (tools/buildings/free_churches.py). Their triangles go into the same vertex-coloured mesh as the other landmarks', so
// they are shaded and inked alike; which windows are lit in the dark is said here, over the model's glass.
import type * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { type Landmark, MISSIONSKYRKAN, PINGSTKYRKAN, WallSide } from '#world/landmarks';
import { HOUSE_WHITE } from './house-meshes';
import type { LandmarkModel } from './landmark-kit';
import { outBy } from './landmark-parts';

const { NORTH, SOUTH, WEST, EAST } = WallSide;

/** Each church's model; null when it didn't load, and it is drawn as its plain masses. */
export interface FreeChurchModels {
  pingst: THREE.Object3D | null;
  mission: THREE.Object3D | null;
}

/** a server that never answers holds the start up no longer than this (ms) */
const LOAD_TIMEOUT_MS = 8000;

/** Fetches both models. Never rejects: a church that fails is only drawn plainer. */
export async function loadFreeChurches(): Promise<FreeChurchModels> {
  const loader = new GLTFLoader(),
    load = async (name: string) => {
      try {
        const res = await fetch(`media/buildings/${name}.glb`, { signal: AbortSignal.timeout(LOAD_TIMEOUT_MS) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await loader.parseAsync(await res.arrayBuffer(), '')).scene;
      } catch (err) {
        console.warn(`${name}'s model failed to load`, err);
        return null;
      }
    },
    [pingst, mission] = await Promise.all([load('pingstkyrkan'), load('missionskyrkan')]);
  return { pingst, mission };
}

function plain(m: LandmarkModel, roof: string) {
  for (const mass of Object.values(m.landmark.masses)) m.mass(mass, { wall: HOUSE_WHITE, roof });
}

function pingstkyrkan(m: LandmarkModel, scene: THREE.Object3D | null) {
  if (!scene) return plain(m, '#5f4638');
  const { nave } = PINGSTKYRKAN.masses,
    y = m.base(nave),
    front = outBy(m.wall(nave, SOUTH), 0.1),
    west = outBy(m.wall(nave, WEST), 0.13);
  m.model(scene, y);
  for (const s of [5.23, 6, 6.77]) m.light(front, s, y + 5.3, 0.62, 3.2, false);
  for (const s of [4, 8.3, 12.5, 16.8, 21, 25.2]) m.light(west, s, y + 0.4, 1.8, 2.2, false);
  // the way in, set back from the gable: lit all night, on to the forecourt
  m.light(outBy(front, -1.17), 14.09, y + 0.8, 1.9, 1.7, true);
}

function missionskyrkan(m: LandmarkModel, scene: THREE.Object3D | null) {
  if (!scene) return plain(m, '#683d33');
  const { chapel, house, entrance, annex, wing } = MISSIONSKYRKAN.masses,
    y = m.base(chapel);
  m.model(scene, y);
  const chapelFront = outBy(m.wall(chapel, NORTH), 0.1);
  for (const s of [2.8, 3.9, 5, 6.1, 7.2]) m.light(chapelFront, s, y + 0.25, 0.6, 2, false);
  for (const s of [14, 16.4, 18.8, 21.2]) m.light(m.wall(house, NORTH), s, y + 4.15, 0.8, 1.15, false);
  for (const [foot, h] of [
    [4.65, 1.15],
    [7, 0.8],
  ])
    m.light(m.wall(house, EAST), 10.6, y + foot, 1.15, h, false);
  for (const s of [12.2, 14.2, 16.2]) m.light(m.wall(entrance, NORTH), s, y + 0.65, 0.6, 1.75, true);
  for (const s of [25.2, 28.6]) m.light(m.wall(annex, NORTH), s, y + 1.1, 0.8, 1.1, false);
  m.light(m.wall(annex, NORTH), 32, y + 1.05, 1.4, 1.15, false);
  m.light(m.wall(annex, EAST), 6.4, y + 1.1, 1.3, 1.1, false);
  m.light(outBy(m.wall(wing, EAST), 0.1), 16.7, y + 0.9, 4.1, 1.42, false);
}

/** Both churches and what draws each, for addLandmarks. */
export const freeChurches = ({ pingst, mission }: FreeChurchModels) =>
  [
    [PINGSTKYRKAN, m => pingstkyrkan(m, pingst)],
    [MISSIONSKYRKAN, m => missionskyrkan(m, mission)],
  ] satisfies (readonly [Landmark, (m: LandmarkModel) => void])[];
