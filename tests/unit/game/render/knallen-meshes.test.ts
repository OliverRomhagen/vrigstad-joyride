import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { KnallenCastId } from '#game/cast/knallen';
import { CAMP, type Draugr, DraugrState, KnallenActivity, makeRoundPose } from '#game/knallen-round';
import { showsScarf } from '#game/render/draugr-disguise';
import { KnallenMeshes, KnallenPropName } from '#game/render/knallen-meshes';
import '#world/three-legacy';

// models.ts draws its blob shadow on a canvas as it loads: one whose 2D context draws nothing, stubbed before the imports
vi.hoisted(() => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
});

const GROUND_M = 2;
const NO_DISGUISE = { trees: [], calmMotion: { matches: false } };
const draugr = (state: Draugr['state']): Draugr => ({
  x: CAMP.x + 30,
  z: CAMP.z,
  h: 0,
  state,
  t: 0,
  speed: 0,
  walked: 0,
  goal: { x: 0, z: 0 },
  stuckS: 0,
  creeping: false,
  creepS: 0,
  stareS: 0,
  side: 1,
  wind: 1,
  fleeH: 0,
  disguise: -1,
});

describe('the knallen meshes', () => {
  it('shows Dragen by day and Draugr by night, never both; sat at the camp, and its fire and lantern lit only at night', () => {
    const scene = new THREE.Scene(),
      pose = makeRoundPose(),
      d = draugr(DraugrState.AWAY),
      meshes = new KnallenMeshes({
        scene,
        doc: document,
        groundAt: () => GROUND_M,
        pose,
        draugr: d,
        now: () => 0,
        ...NO_DISGUISE,
      }),
      shown = (name: string) => (scene.getObjectByName(name) as THREE.Object3D).visible,
      lit = () => [KnallenPropName.LANTERN_POOL, KnallenPropName.FIRE].map(shown);
    pose.x = 10;
    pose.z = 20;
    pose.activity = KnallenActivity.STOP;
    meshes.remember();
    meshes.draw(1);
    // the first frame shows everything, by day too, so its shaders are made at load and not as a hitch at dusk
    expect(
      [
        KnallenCastId.KNALLEN,
        KnallenCastId.DRAGEN,
        KnallenCastId.DRAUGR,
        KnallenPropName.KNALLEN_SAT,
        KnallenPropName.DRAGEN_SAT,
      ].map(shown),
    ).toEqual([true, true, true, true, true]);
    expect(lit()).toEqual([true, true]);
    meshes.draw(1);
    // at a stop by day: the two standing, nobody sat, nothing lit
    expect((scene.getObjectByName(KnallenCastId.KNALLEN) as THREE.Mesh).position.toArray()).toEqual([10, GROUND_M, 20]);
    expect(
      [
        KnallenCastId.KNALLEN,
        KnallenCastId.DRAGEN,
        KnallenCastId.DRAUGR,
        KnallenPropName.KNALLEN_SAT,
        KnallenPropName.DRAGEN_SAT,
      ].map(shown),
    ).toEqual([true, true, false, false, false]);
    expect(lit()).toEqual([false, false]);
    // the morning at the camp: both sat
    pose.activity = KnallenActivity.CAMP;
    meshes.draw(1);
    expect(
      [KnallenCastId.KNALLEN, KnallenCastId.DRAGEN, KnallenPropName.KNALLEN_SAT, KnallenPropName.DRAGEN_SAT].map(shown),
    ).toEqual([false, false, true, true]);
    // the night: Knallen sat alone by the fire with the lantern lit, Dragen's block empty, Draugr out
    pose.night = true;
    d.state = DraugrState.WANDER;
    meshes.remember();
    meshes.draw(1);
    expect(
      [KnallenCastId.DRAGEN, KnallenPropName.KNALLEN_SAT, KnallenPropName.DRAGEN_SAT, KnallenCastId.DRAUGR].map(shown),
    ).toEqual([false, true, false, true]);
    expect((scene.getObjectByName(KnallenCastId.DRAUGR) as THREE.Mesh).position.x).toBeCloseTo(CAMP.x + 30);
    expect(lit()).toEqual([true, true]);
    expect((scene.getObjectByName(KnallenPropName.LANTERN_POOL) as THREE.Mesh).position.toArray()).toEqual([
      CAMP.x,
      GROUND_M,
      CAMP.z,
    ]);
  });

  it('leans Draugr in by the game time drawn, the same at any frame rate', () => {
    const leanAfter = (frames: number) => {
      const scene = new THREE.Scene(),
        d = draugr(DraugrState.SKULK),
        clock = { s: 0 },
        meshes = new KnallenMeshes({
          scene,
          doc: document,
          groundAt: () => GROUND_M,
          pose: makeRoundPose(),
          draugr: d,
          now: () => clock.s,
          ...NO_DISGUISE,
        });
      meshes.remember();
      meshes.draw(1); // the first frame moves nothing
      d.speed = 1; // creeping: he leans forward, from his frozen lean
      for (let i = 1; i <= frames; i++) {
        clock.s = (0.1 * i) / frames;
        meshes.draw(1);
      }
      return (scene.getObjectByName(KnallenCastId.DRAUGR) as THREE.Mesh).rotation.x;
    };
    const at30 = leanAfter(3),
      at144 = leanAfter(14);
    expect(at144).toBeCloseTo(at30, 6);
    expect(at30).toBeGreaterThan(0.1); // and he has moved most of the way in a tenth of a second
  });

  // the legs, by the order castWalker adds them to the root: the body, then the right leg and the left
  const legsOf = (scene: THREE.Scene, id: string) => {
    const [, right, left] = (scene.getObjectByName(id) as THREE.Object3D).children;
    return [right.rotation.x, left.rotation.x];
  };

  // Knallen and Dragen (or those in `who`) drawn walking east at `ms` for `s` seconds, a frame at a time at 60 a second;
  // the widest swing of the first of them
  const walking = () => {
    const scene = new THREE.Scene(),
      pose = makeRoundPose(),
      clock = { s: 0 },
      meshes = new KnallenMeshes({
        scene,
        doc: document,
        groundAt: () => GROUND_M,
        pose,
        draugr: draugr(DraugrState.AWAY),
        now: () => clock.s,
        ...NO_DISGUISE,
      });
    meshes.remember();
    meshes.draw(1);
    const walk = (ms: number, s: number, who = [KnallenCastId.KNALLEN, KnallenCastId.DRAGEN]) => {
      let widest = 0;
      for (let i = 0; i < s * 60; i++) {
        clock.s += 1 / 60;
        if (who.includes(KnallenCastId.KNALLEN)) pose.x += ms / 60;
        if (who.includes(KnallenCastId.DRAGEN)) pose.dragen.x += ms / 60;
        meshes.draw(1);
        widest = Math.max(widest, Math.abs(legsOf(scene, who[0])[0]));
      }
      return widest;
    };
    return { scene, pose, clock, meshes, walk };
  };

  it('swings Knallen’s and Dragen’s legs as they walk, feet on the ground, and eases them to standing at a stop', () => {
    const { scene, clock, meshes, walk } = walking(),
      y = () => (scene.getObjectByName(KnallenCastId.KNALLEN) as THREE.Object3D).position.y,
      KNALLEN_HIP_M = 0.72;
    const widest = walk(1.1, 2);
    expect(widest).toBeGreaterThan(0.3); // nearly the full 0.35 rad either way at his pace
    expect(widest).toBeLessThanOrEqual(0.35);
    for (const id of [KnallenCastId.KNALLEN, KnallenCastId.DRAGEN]) {
      const [right, left] = legsOf(scene, id);
      expect(left).toBeCloseTo(-right, 9); // one forward, the other back
    }
    // legs apart reach less far down: lowered by as much, so his feet stay on the ground
    const swing = legsOf(scene, KnallenCastId.KNALLEN)[0];
    expect(y()).toBeCloseTo(GROUND_M - KNALLEN_HIP_M * (1 - Math.cos(swing)), 9);
    // the walk ends: no snap, eased to standing
    clock.s += 1 / 60;
    meshes.draw(1);
    expect(Math.abs(legsOf(scene, KnallenCastId.KNALLEN)[0])).toBeGreaterThan(Math.abs(swing) * 0.7);
    clock.s += 1;
    meshes.draw(1);
    expect(Math.abs(legsOf(scene, KnallenCastId.KNALLEN)[0])).toBeLessThan(0.001);
    expect(y()).toBeCloseTo(GROUND_M);
  });

  it('takes shorter, smaller steps at an amble than at his pace, as quick, not in slow motion', () => {
    const amble = walking().walk(0.6, 3),
      pace = walking().walk(1.1, 3);
    expect(amble).toBeLessThan(pace * 0.75);
    expect(amble).toBeGreaterThan(0.15);
  });

  it('still strides, as fast as it can be seen, with the clock sped up', () => {
    // 20 times his pace, as `time speed 20` walks him: a step's worth in every frame
    expect(walking().walk(22, 2)).toBeGreaterThan(0.25);
  });

  it('starts walking again mid-settle without a snap', () => {
    const { scene, clock, meshes, walk } = walking();
    walk(1.1, 1);
    let last = legsOf(scene, KnallenCastId.KNALLEN)[0];
    for (let i = 0; i < 6; i++) {
      // stopped a tenth of a second, then walking on
      clock.s += 1 / 60;
      meshes.draw(1);
      const now = legsOf(scene, KnallenCastId.KNALLEN)[0];
      expect(Math.abs(now - last)).toBeLessThan(0.1);
      last = now;
    }
    walk(1.1, 0.05);
    expect(Math.abs(legsOf(scene, KnallenCastId.KNALLEN)[0] - last)).toBeLessThan(0.15);
  });

  it('steps Dragen however he moves: still while he waits to fall in, stepping as he comes round to Knallen’s side', () => {
    const { scene, walk } = walking();
    expect(walk(1.1, 1, [KnallenCastId.KNALLEN])).toBeGreaterThan(0.2);
    expect(legsOf(scene, KnallenCastId.DRAGEN)[0]).toBe(0);
    expect(walk(1.1, 1, [KnallenCastId.DRAGEN])).toBeGreaterThan(0.2); // round to his side, before he walks on
  });

  it('takes no steps for a jump, as when the clock is set or sped up, and eases the legs towards standing', () => {
    const scene = new THREE.Scene(),
      pose = makeRoundPose(),
      clock = { s: 0 },
      meshes = new KnallenMeshes({
        scene,
        doc: document,
        groundAt: () => GROUND_M,
        pose,
        draugr: draugr(DraugrState.AWAY),
        now: () => clock.s,
        ...NO_DISGUISE,
      });
    meshes.remember();
    meshes.draw(1);
    pose.activity = KnallenActivity.WALK;
    pose.x += 50;
    meshes.draw(1);
    expect(legsOf(scene, KnallenCastId.KNALLEN)[0]).toBe(0);
    pose.x += 0.35; // a step, legs apart, then sped up: 4 m a frame
    meshes.draw(1);
    for (let i = 1; i <= 60; i++) {
      clock.s = i / 60;
      pose.x += 4;
      meshes.draw(1);
    }
    expect(Math.abs(legsOf(scene, KnallenCastId.KNALLEN)[0])).toBeLessThan(0.001);
  });

  it('swings Draugr’s legs while he creeps, and settles them still when he freezes', () => {
    const scene = new THREE.Scene(),
      d = draugr(DraugrState.SKULK),
      clock = { s: 0 },
      meshes = new KnallenMeshes({
        scene,
        doc: document,
        groundAt: () => GROUND_M,
        pose: makeRoundPose(),
        draugr: d,
        now: () => clock.s,
        ...NO_DISGUISE,
      });
    meshes.remember();
    meshes.draw(1);
    d.speed = 0.5;
    d.walked = 0.225; // half a creeping step: legs as far apart as they go
    for (let i = 1; i <= 30; i++) {
      clock.s = i / 60;
      meshes.draw(1);
    }
    const [right, left] = legsOf(scene, KnallenCastId.DRAUGR);
    expect(right).toBeGreaterThan(0.2);
    expect(left).toBeCloseTo(-right);
    d.speed = 0; // he freezes
    for (let i = 31; i <= 90; i++) {
      clock.s = i / 60;
      meshes.draw(1);
    }
    expect(Math.abs(legsOf(scene, KnallenCastId.DRAUGR)[0])).toBeLessThan(0.001);
  });
});

describe("Draugr's disguise, drawn", () => {
  // one world tree, an instance in a crown and a trunk mesh of one slot, tinted, for the disguise to copy
  const worldTree = () => {
    const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(2, 6), new THREE.MeshLambertMaterial(), 1),
      trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.3, 2), new THREE.MeshLambertMaterial(), 1),
      m = new THREE.Matrix4().compose(
        new THREE.Vector3(500, 3, -40),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 1, 0)),
        new THREE.Vector3(1.2, 1.1, 1.2),
      );
    crown.setMatrixAt(0, m);
    trunk.setMatrixAt(0, m);
    crown.setColorAt(0, new THREE.Color(0.1, 0.4, 0.2));
    return { crown, trunk, slot: 0, trunkR: 0.36 };
  };
  const setUp = (calm = false) => {
    const scene = new THREE.Scene(),
      tree = worldTree(),
      d = draugr(DraugrState.WATCH),
      clock = { s: 0 },
      meshes = new KnallenMeshes({
        scene,
        doc: document,
        groundAt: () => GROUND_M,
        pose: makeRoundPose(),
        draugr: d,
        now: () => clock.s,
        trees: [tree],
        calmMotion: { matches: calm },
      }),
      frame = (s: number) => {
        clock.s += s;
        meshes.remember();
        meshes.draw(1);
      };
    const him = () => scene.getObjectByName(KnallenCastId.DRAUGR) as THREE.Object3D;
    // the copies: one-instance meshes sharing the world tree's geometry
    const copies = () => {
      const out: THREE.InstancedMesh[] = [];
      scene.traverse(o => {
        if (o instanceof THREE.InstancedMesh && o !== tree.crown && o !== tree.trunk) out.push(o);
      });
      return out;
    };
    const shownCopies = () => copies().filter(c => c.visible && c.parent?.parent?.visible);
    frame(0);
    frame(0.1);
    return { d, tree, frame, him, copies, shownCopies };
  };

  it("draws a tree too many where he stands, from the world tree's own geometry, material and tint, and hides him", () => {
    const { d, tree, frame, him, copies, shownCopies } = setUp();
    expect(him().visible).toBe(true);
    d.state = DraugrState.DISGUISED;
    d.disguise = 0;
    frame(0.1);
    expect(him().visible).toBe(false);
    expect(shownCopies()).toHaveLength(2);
    const [a, b] = copies();
    expect([a.geometry, b.geometry]).toEqual(expect.arrayContaining([tree.crown.geometry, tree.trunk.geometry]));
    const crown = copies().find(c => c.geometry === tree.crown.geometry) as THREE.InstancedMesh;
    expect(crown.material).toBe(tree.crown.material);
    // what keeps the copy on the world tree's own compiled shader: an instance colour only where the source has one,
    // and its shadow settings
    const trunk = copies().find(c => c.geometry === tree.trunk.geometry) as THREE.InstancedMesh;
    expect(trunk.instanceColor).toBeNull();
    expect([crown.castShadow, crown.receiveShadow]).toEqual([tree.crown.castShadow, tree.crown.receiveShadow]);
    const tint = new THREE.Color();
    crown.getColorAt(0, tint);
    for (const [i, v] of [0.1, 0.4, 0.2].entries()) expect(tint.toArray()[i]).toBeCloseTo(v, 5);
    // where he stands, on the ground, not where the world tree is
    const at = new THREE.Vector3();
    crown.getWorldPosition(at);
    expect([at.x, at.z]).toEqual([d.x, d.z]);
  });

  it('turns back into him in under half a second: the tree flinches, he pops up, and the tree is gone', () => {
    const { d, frame, him, shownCopies } = setUp();
    d.state = DraugrState.DISGUISED;
    d.disguise = 0;
    frame(0.1);
    d.state = DraugrState.STARTLE;
    d.disguise = -1;
    frame(0.05);
    expect(him().visible).toBe(false); // the flinch first
    expect(shownCopies()).toHaveLength(2);
    frame(0.15);
    expect(him().visible).toBe(true); // popped up, stretched
    expect(him().scale.y).toBeGreaterThan(1);
    frame(0.1);
    expect(shownCopies()).toHaveLength(0);
    for (let i = 0; i < 10; i++) frame(0.05);
    expect(him().scale.toArray()).toEqual([1, 1, 1]);
  });

  it('cuts straight to him when he leaves the tree unseen to creep on: a tree never moves', () => {
    const { d, frame, him, shownCopies } = setUp();
    d.state = DraugrState.DISGUISED;
    d.disguise = 0;
    frame(0.1);
    d.state = DraugrState.SNEAK;
    d.disguise = -1;
    frame(0.016);
    expect(him().visible).toBe(true);
    expect(him().scale.toArray()).toEqual([1, 1, 1]);
    expect(shownCopies()).toHaveLength(0);
  });

  it('takes the needles of a turning back with it when a new tree comes before it ends', () => {
    const { d, frame, him } = setUp();
    let scene = him();
    while (scene.parent) scene = scene.parent;
    // what stands loose in the scene, shown: the needles among them while they fall
    const loose = () =>
      scene.children.filter(o => o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && o.visible).length;
    d.state = DraugrState.DISGUISED;
    d.disguise = 0;
    frame(0.1);
    const asTree = loose();
    d.state = DraugrState.STARTLE;
    d.disguise = -1;
    frame(0.2); // popped up, the needles falling
    expect(loose()).toBeGreaterThan(asTree);
    d.state = DraugrState.DISGUISED;
    d.disguise = 0;
    frame(0.016);
    expect(loose()).toBe(asTree);
  });

  it('turns back in a cut for a player who asked for less motion', () => {
    const { d, frame, him, shownCopies } = setUp(true);
    d.state = DraugrState.DISGUISED;
    d.disguise = 0;
    frame(0.1);
    d.state = DraugrState.STARTLE;
    d.disguise = -1;
    frame(0.016);
    expect(him().visible).toBe(true);
    expect(him().scale.toArray()).toEqual([1, 1, 1]);
    expect(shownCopies()).toHaveLength(0);
  });
});

describe("Draugr's disguise at sunrise", () => {
  it('goes without a turning back when sunrise takes him home', () => {
    const scene = new THREE.Scene(),
      crown = new THREE.InstancedMesh(new THREE.ConeGeometry(2, 6), new THREE.MeshLambertMaterial(), 1),
      trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.3, 2), new THREE.MeshLambertMaterial(), 1),
      d = draugr(DraugrState.DISGUISED),
      clock = { s: 0 },
      meshes = new KnallenMeshes({
        scene,
        doc: document,
        groundAt: () => GROUND_M,
        pose: makeRoundPose(),
        draugr: d,
        now: () => clock.s,
        trees: [{ crown, trunk, slot: 0, trunkR: 0.3 }],
        calmMotion: { matches: false },
      });
    d.disguise = 0;
    for (const s of [0, 0.1, 0.1]) {
      clock.s += s;
      meshes.draw(1);
    }
    d.state = DraugrState.AWAY; // sunrise
    d.disguise = -1;
    clock.s += 0.05;
    meshes.draw(1);
    const shown: THREE.Object3D[] = [];
    scene.traverseVisible(o => {
      if (o instanceof THREE.InstancedMesh && o !== crown && o !== trunk) shown.push(o);
    });
    expect(shown).toEqual([]); // no flinch, no tree left standing
    expect((scene.getObjectByName(KnallenCastId.DRAUGR) as THREE.Object3D).visible).toBe(false);
  });
});

describe('which trees show his scarf', () => {
  // the world's two kinds of crown (world-meshes.ts's addTrees), as one tree of `scale` and `stretch` up
  const spruce = new THREE.ConeGeometry(3.2, 6.5, 7, 1, true).translate(0, 1.4 + 6.5 / 2, 0),
    birch = new THREE.SphereGeometry(2.7, 7, 5).scale(1, 1.25, 1).translate(0, 6.6, 0);
  const tree = (crownGeo: THREE.BufferGeometry, scale: number, stretch: number) => {
    const crown = new THREE.InstancedMesh(crownGeo, new THREE.MeshLambertMaterial(), 1),
      trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.3, 2.2), new THREE.MeshLambertMaterial(), 1),
      m = new THREE.Matrix4().compose(
        new THREE.Vector3(500, 3, -40),
        new THREE.Quaternion(),
        new THREE.Vector3(scale, scale * stretch, scale),
      );
    crown.setMatrixAt(0, m);
    trunk.setMatrixAt(0, m);
    return { crown, trunk, slot: 0, trunkR: 0.3 * scale };
  };

  it('shows it under every birch, the smallest too', () => {
    expect(showsScarf(tree(birch, 0.7, 0.85))).toBe(true);
    expect(showsScarf(tree(birch, 1.5, 1.15))).toBe(true);
  });

  it('hides it in a spruce, whose wide crown comes down over it as the copy leans, a small one or the tallest', () => {
    expect(showsScarf(tree(spruce, 0.7, 1))).toBe(false); // the crown starts about 0.7 m up
    expect(showsScarf(tree(spruce, 1.5, 1))).toBe(false); // above it, but too wide to look in under
    expect(showsScarf(tree(spruce, 1.5, 1.15))).toBe(false); // the tallest: its near edge leant down too far
  });

  it('counts the world tree’s own tilt: a birch leant far enough hides it', () => {
    const t = tree(birch, 0.7, 0.85),
      m = new THREE.Matrix4().compose(
        new THREE.Vector3(500, 3, -40),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, 0, 0)),
        new THREE.Vector3(0.7, 0.7 * 0.85, 0.7),
      );
    t.crown.setMatrixAt(0, m);
    expect(showsScarf(t)).toBe(false);
  });
});
