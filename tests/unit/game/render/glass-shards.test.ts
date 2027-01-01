import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GlassShards, LASTING_PER_PANE, SHARDS_PER_PANE } from '#game/render/glass-shards';
import type { Pane } from '#game/sim/glass-panes';

const pane = (id: string): Pane => ({
  id,
  placementId: id.split(':')[0],
  k: 0,
  x: 0,
  y: 1,
  z: 0,
  cos: 1,
  sin: 0,
  lx: 0,
  ly: 1,
  lz: 0,
  hx: 0.9,
  hy: 0.8,
  hz: 0.01,
  r: 1.2,
});
const at = { x: 0, y: 1, z: 0, dx: 0, dz: 1, speedMs: 8 };

// the shards drawn at some size, of the mesh's slots
function drawn(scene: THREE.Scene) {
  const mesh = scene.getObjectByName('glass-shards') as THREE.InstancedMesh,
    m = new THREE.Matrix4(),
    s = new THREE.Vector3();
  let n = 0;
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m);
    if (s.setFromMatrixScale(m).x > 0) n++;
  }
  return n;
}

describe('GlassShards', () => {
  it('leaves a pane’s lasting shards on the ground until it is mended', () => {
    const scene = new THREE.Scene(),
      shards = new GlassShards(scene, () => 0);
    shards.burst(pane('a:0'), at);
    shards.burst(pane('b:1'), at);
    expect(drawn(scene)).toBe(0); // nothing drawn until the first step
    shards.update(1 / 60);
    expect(drawn(scene)).toBe(SHARDS_PER_PANE * 2);
    for (let t = 0; t < 15; t += 1 / 60) shards.update(1 / 60); // past any fading shard's lie and shrink
    expect(drawn(scene)).toBe(LASTING_PER_PANE * 2);
    expect(shards.lastingOf('a:0')).toBe(LASTING_PER_PANE);
    shards.mend('a:0');
    expect(shards.lastingOf('a:0')).toBe(0);
    expect(drawn(scene)).toBe(LASTING_PER_PANE);
    shards.keepOnly(id => id !== 'b:1');
    expect(drawn(scene)).toBe(0);
  });

  it('takes a pane’s shards still in the air when it is mended', () => {
    const scene = new THREE.Scene(),
      shards = new GlassShards(scene, () => 0);
    shards.burst(pane('a:0'), at);
    shards.update(1 / 60);
    shards.mend('a:0');
    for (let t = 0; t < 15; t += 1 / 60) shards.update(1 / 60);
    expect(drawn(scene)).toBe(0);
  });
});
