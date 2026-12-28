// The arena's obstacles (sim/obstacles.ts) as meshes: a big square straw bale tied with twine, and a plank wall on two
// posts, each standing on the ground where the list has it and turned as it is. One mesh for each, made when it is
// spawned and disposed of when it goes (the arena ends), taking the splats stuck to it along. Reads the sim, never writes it.
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import { OBSTACLE_SIZE, type Obstacle, ObstacleKind, type Obstacles } from '#game/sim/obstacles';
import { INK_FLAG } from './ink-flag';
import { boxGeo, paintMat } from './models';

const STRAW = '#e6cf86',
  TWINE = '#b89354',
  POST = '#5a4630',
  PLANKS = ['#8b6b4a', '#7d5f40'];

/** each kind's parts, along its own x as the list has it: [sx, sy, sz, x, y, z, colour] */
function partsOf(kind: ObstacleKind): BoxPart[] {
  const { hx, hz, topM } = OBSTACLE_SIZE[kind];
  if (kind === ObstacleKind.BALE)
    return [
      [hx * 2, topM, hz * 2, 0, topM / 2, 0, STRAW],
      // two strings round it, a hair proud of the straw
      ...[-0.45, 0.45].map((x): BoxPart => [0.03, topM + 0.01, hz * 2 + 0.01, x * hx, topM / 2, 0, TWINE]),
    ];
  const planks = 5,
    plankH = (topM - 0.1) / planks;
  return [
    // the planks as thick as the box shots stop at; the posts a little thicker, standing proud of them
    [0.16, topM + 0.1, hz * 2 + 0.04, -hx + 0.1, (topM + 0.1) / 2, 0, POST],
    [0.16, topM + 0.1, hz * 2 + 0.04, hx - 0.1, (topM + 0.1) / 2, 0, POST],
    ...Array.from(
      { length: planks },
      (_, k): BoxPart => [hx * 2, plankH - 0.03, hz * 2, 0, 0.1 + plankH * (k + 0.5), 0, PLANKS[k % 2]],
    ),
  ];
}

export interface ArenaObstacleMeshesDeps {
  scene: THREE.Scene;
  obstacles: Pick<Obstacles, 'items' | 'version'>;
  groundAt(x: number, z: number): number;
}

/** The meshes of the obstacles on the arena grounds. */
export class ArenaObstacleMeshes {
  private readonly g: ArenaObstacleMeshesDeps;
  private readonly group = new THREE.Group();
  /** each kind's geometry, made the first time one is spawned and kept: the same few boxes every time */
  private readonly geoByKind = new Map<ObstacleKind, THREE.BufferGeometry>();
  private readonly meshByObstacle = new Map<Obstacle, THREE.Mesh>();
  private version = 0;

  constructor(g: ArenaObstacleMeshesDeps) {
    this.g = g;
    this.group.userData[INK_FLAG] = true; // inked, as the props are
    g.scene.add(this.group);
  }

  /** the mesh of an obstacle, for a splat to stick to; null for one gone or not drawn yet */
  meshOf(o: Obstacle | null): THREE.Mesh | null {
    return (o && this.meshByObstacle.get(o)) ?? null;
  }

  update() {
    const { obstacles, groundAt } = this.g;
    if (obstacles.version === this.version) return;
    this.version = obstacles.version;
    for (const [o, mesh] of this.meshByObstacle) {
      if (obstacles.items.includes(o)) continue;
      mesh.removeFromParent();
      // the geometry and the material are shared and stay, so only this tells the renderer to let the mesh's own go
      mesh.dispatchEvent({ type: 'dispose' });
      this.meshByObstacle.delete(o);
    }
    for (const o of obstacles.items) {
      if (this.meshByObstacle.has(o)) continue;
      let geo = this.geoByKind.get(o.kind);
      if (!geo) {
        geo = boxGeo(partsOf(o.kind));
        this.geoByKind.set(o.kind, geo);
      }
      const mesh = new THREE.Mesh(geo, paintMat);
      mesh.position.set(o.x, groundAt(o.x, o.z), o.z);
      mesh.rotation.y = -o.yaw; // a turn about +y by θ takes x to (cos θ, -sin θ): -yaw takes it to (cos yaw, sin yaw)
      mesh.castShadow = mesh.receiveShadow = true;
      this.group.add(mesh);
      this.meshByObstacle.set(o, mesh);
    }
  }
}
