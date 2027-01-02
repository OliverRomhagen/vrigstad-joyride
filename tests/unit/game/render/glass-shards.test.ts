import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GlassShards, LASTING_PER_PANE, SHARDS_PER_PANE } from '#game/render/glass-shards';
import type { Pane } from '#game/sim/glass-panes';

const pane = (id: string, x = 0): Pane => ({
  id,
  placementId: id.split(':')[0],
  k: 0,
  x,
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
  footX: x,
  footZ: 0,
  footHx: 2.1,
  footHz: 0.8,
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
    shards.keepOnly([pane('b:1')], id => id !== 'b:1');
    expect(drawn(scene)).toBe(0);
  });

  it('takes the shards of a pane moved with its shelter, or gone, as the furniture is drawn again', () => {
    const scene = new THREE.Scene(),
      shards = new GlassShards(scene, () => 0);
    for (const id of ['a:0', 'b:0', 'c:0']) shards.burst(pane(id), at);
    shards.keepOnly([pane('a:0'), pane('b:0', 20)], () => true); // a stays, b was moved 20 m, c is gone
    expect([shards.lastingOf('a:0'), shards.lastingOf('b:0'), shards.lastingOf('c:0')]).toEqual([
      LASTING_PER_PANE,
      0,
      0,
    ]);
  });

  it('frees the lasting shards of the pane that broke longest ago once every slot is taken', () => {
    const scene = new THREE.Scene(),
      shards = new GlassShards(scene, () => 0),
      ids = Array.from({ length: 40 }, (_, i) => `p${i}:0`);
    for (const id of ids) {
      shards.burst(pane(id), at);
      for (let t = 0; t < 12; t += 1 / 60) shards.update(1 / 60); // the fading ones gone, the lasting ones down
    }
    // 256 slots hold 32 panes' lasting shards: the first ones broken have made way, the newest keep theirs
    expect(shards.lastingOf(ids[0])).toBe(0);
    expect(shards.lastingOf(ids[39])).toBe(LASTING_PER_PANE);
    const kept = ids.filter(id => shards.lastingOf(id) === LASTING_PER_PANE);
    expect(kept.length).toBeGreaterThanOrEqual(29);
    expect(ids.every(id => [0, LASTING_PER_PANE].includes(shards.lastingOf(id)))).toBe(true);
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
