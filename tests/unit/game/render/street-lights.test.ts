import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { StreetLights } from '../../../../src/game/render/street-lights';

const doc = { createElement: () => ({ width: 0, height: 0, getContext: () => null }) } as never;
const emitter = (x: number) => ({ x, y: 6.4, z: 0, coneDeg: 120, rangeM: 18 });
function build(count = 3) {
  const scene = new THREE.Scene(),
    luminaire = new THREE.MeshLambertMaterial({ vertexColors: true }),
    up = new THREE.Vector3(0, 1, 0);
  const lights = new StreetLights({
    scene,
    doc,
    emitters: Array.from({ length: count }, (_, i) => emitter(i * 35)),
    groundAt: () => 2,
    normalAt: () => up,
    luminaire,
  });
  const pools = scene.children.find(o => o instanceof THREE.InstancedMesh) as THREE.InstancedMesh,
    halos = scene.children.find(o => o instanceof THREE.Points) as THREE.Points;
  return { scene, luminaire, lights, pools, halos };
}

describe('StreetLights (#144 §9.4)', () => {
  it('lays a pool under each lamp, as wide as its cone reaches, and hangs a halo under its head', () => {
    const { pools, halos } = build();
    const m = new THREE.Matrix4(),
      p = new THREE.Vector3(),
      q = new THREE.Quaternion(),
      s = new THREE.Vector3();
    pools.getMatrixAt(1, m);
    m.decompose(p, q, s);
    expect(p.x).toBe(35);
    expect(p.y).toBeCloseTo(2.04, 5);
    expect(s.x).toBe(18); // 2·tan 60°·6.4 m is 22 m, capped at the lamp's reach
    expect(halos.geometry.getAttribute('position').getY(1)).toBeCloseTo(8.4 - 0.45, 5); // under the glass, not round it
  });

  it('shows nothing by day, and lights glass, pools and halos in the dark, warming up to orange', () => {
    const { lights, luminaire, pools, halos } = build();
    lights.update(0, 0);
    expect([lights.on, pools.visible, halos.visible, luminaire.emissiveIntensity]).toEqual([0, false, false, 0]);
    for (let t = 0; t <= 12; t += 0.5) lights.update(1, t);
    const lit = lights.total - lights.dead;
    expect(lights.on).toBe(lit);
    expect(pools.visible && halos.visible).toBe(true);
    expect(luminaire.emissiveIntensity).toBeCloseTo(lit / lights.total, 5);
    const halo = halos.geometry.getAttribute('color');
    expect(halo.getX(0)).toBeGreaterThan(halo.getZ(0) * 2); // sodium orange, not white
  });

  it('goes dark again by day, and then skips its work', () => {
    const { lights, pools } = build();
    for (let t = 0; t <= 12; t += 0.5) lights.update(1, t);
    lights.update(0, 13);
    expect([lights.on, pools.visible]).toEqual([0, false]);
    const colours = pools.instanceColor as THREE.InstancedBufferAttribute,
      version = colours.version;
    lights.update(0, 14);
    expect(colours.version).toBe(version);
  });

  it('frees what it made, and leaves the furniture its glass', () => {
    const { scene, lights, luminaire } = build();
    for (let t = 0; t <= 12; t += 0.5) lights.update(1, t);
    lights.dispose();
    expect(scene.children).toHaveLength(0);
    expect(luminaire.emissiveIntensity).toBe(0);
  });
});
