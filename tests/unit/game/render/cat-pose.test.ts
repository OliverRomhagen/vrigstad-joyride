import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CAT_BONES, CatBone, catRig } from '#game/cat-coats';
import { PetMove } from '#game/cat-petting';
import { WAND_STALK_MS } from '#game/cat-wand';
import { type Cat, CatState } from '#game/cats';
import { catMesh } from '#game/render/cat-meshes';
import { CatMood, CatPose, type CatPoseInput, catMood } from '#game/render/cat-pose';
import { colony } from '../cat-colony';

// a stray at the origin looking north (−z), its skeleton, and you 10 m south of it, out of its sight
function posed(over: Partial<Cat> = {}) {
  const { cat } = colony();
  Object.assign(cat, { x: 0, z: 0, h: 0, want: 0, t: 99 }, over);
  const mesh = catMesh(cat.coat, {
      geoCache: {},
      boxGeo: () => new THREE.BufferGeometry(),
      paintMat: new THREE.MeshBasicMaterial(),
      blob: () => new THREE.Object3D(),
    }),
    pose = new CatPose(mesh.bones),
    player = { x: 0, z: 10 },
    input: CatPoseInput = { player, hopP: null, toy: null, pet: null };
  const bone = (b: CatBone) => mesh.bones[b];
  // poses it for `s` seconds at 60 frames a second; `each` sees every frame
  const play = (s: number, each?: () => void, hopP: number | null = null) => {
    for (let i = 0; i < s * 60; i++) {
      input.hopP = hopP;
      pose.update(cat, 1 / 60, input);
      each?.();
    }
  };
  return { cat, mesh, pose, player, bone, play, input };
}

// how far a bone turns about x, at most, over `s` seconds
function swingOf(over: Partial<Cat>, b: CatBone, s = 2) {
  const t = posed(over);
  t.play(1);
  let most = 0;
  t.play(s, () => {
    most = Math.max(most, Math.abs(t.bone(b).rotation.x));
  });
  return most;
}

describe('catMood', () => {
  it('reads a frozen, running, cowering or hiding cat as scared, whoever owns it', () => {
    const { cat } = colony();
    cat.owned = true;
    for (const state of [CatState.FREEZE, CatState.FLEE, CatState.COWER, CatState.UNDER])
      expect(catMood({ ...cat, state })).toBe(CatMood.SCARED);
  });

  it('reads a cat crouched still at play with Bulten as stalking, and one running in the game as friendly', () => {
    const { cat } = colony(),
      romp = { ...cat, state: CatState.ROMP };
    expect(catMood({ ...romp, speed: 0 })).toBe(CatMood.STALKING);
    expect(catMood({ ...romp, speed: 3.5 })).toBe(CatMood.FRIENDLY);
    expect(catMood({ ...romp, speed: 0, dog: { ...cat.dog, chasing: true } })).toBe(CatMood.FRIENDLY);
  });

  it('reads your cat creeping up on the wand’s feather as stalking, and one running after it dragged behind you as friendly (#1906)', () => {
    const { cat } = colony(),
      play = { ...cat, state: CatState.PLAY, owned: true };
    expect(catMood({ ...play, speed: 0 })).toBe(CatMood.STALKING);
    expect(catMood({ ...play, speed: WAND_STALK_MS })).toBe(CatMood.STALKING);
    expect(catMood({ ...play, speed: 6 })).toBe(CatMood.FRIENDLY);
  });

  it('reads your own cat as friendly, and a stray about its business as neutral', () => {
    const { cat } = colony();
    expect(catMood({ ...cat, state: CatState.WALK })).toBe(CatMood.NEUTRAL);
    expect(catMood({ ...cat, state: CatState.SIT, owned: true })).toBe(CatMood.FRIENDLY);
  });
});

describe('CatPose', () => {
  it('steps a walking cat’s legs back and forth, and swings them wider at a gallop', () => {
    const walk = swingOf({ state: CatState.WALK, speed: 0.7 }, CatBone.LEG_FRONT_LEFT),
      gallop = swingOf({ state: CatState.FLEE, speed: 6.5 }, CatBone.LEG_FRONT_LEFT);
    expect(walk).toBeGreaterThan(0.2);
    expect(gallop).toBeGreaterThan(walk * 2);
  });

  it('bunches and stretches its back at a gallop, and keeps it straight at a walk', () => {
    expect(swingOf({ state: CatState.FLEE, speed: 6.5 }, CatBone.CHEST)).toBeGreaterThan(0.15);
    expect(swingOf({ state: CatState.WALK, speed: 0.7 }, CatBone.CHEST)).toBeLessThan(0.01);
  });

  it('holds a sitting cat’s legs still once it has sat down', () => {
    const t = posed({ state: CatState.SIT, speed: 0 });
    t.play(2);
    const before = t.bone(CatBone.LEG_HIND_LEFT).rotation.x;
    t.play(0.5);
    expect(t.bone(CatBone.LEG_HIND_LEFT).rotation.x).toBeCloseTo(before, 3);
  });

  it('sits a cat with its front paws on the ground, its front legs stretched to reach', () => {
    const t = posed({ state: CatState.SIT, speed: 0 });
    t.play(2);
    t.mesh.updateMatrixWorld(true);
    const leg = t.bone(CatBone.LEG_FRONT_LEFT),
      paw = leg.localToWorld(new THREE.Vector3(0, -CAT_BONES[CatBone.LEG_FRONT_LEFT].at[1], 0));
    expect(leg.scale.y).toBeGreaterThan(1.2);
    expect(paw.y).toBeCloseTo(0, 2);
  });

  it('settles a cat that has sat a while into a loaf, belly down and paws tucked under, and gets it up when it walks', () => {
    const t = posed({ state: CatState.SIT, speed: 0 }),
      body = t.bone(CatBone.BODY),
      standing = body.position.y;
    t.play(3);
    expect(body.rotation.x).toBeGreaterThan(0.8); // still sitting up
    t.play(6);
    expect(body.rotation.x).toBeLessThan(0.05);
    expect(body.position.y).toBeCloseTo(standing - 0.085, 2); // its belly on the ground
    expect(t.bone(CatBone.LEG_FRONT_LEFT).rotation.x).toBeLessThan(-1.3); // folded back under its chest
    expect(t.bone(CatBone.LEG_HIND_LEFT).rotation.x).toBeGreaterThan(1.3); // and forward under its belly
    Object.assign(t.cat, { state: CatState.WALK, speed: 0.7 });
    t.play(1);
    expect(body.position.y).toBeGreaterThan(standing - 0.01);
  });

  it('folds its legs under it smoothly on the way into a loaf, and lays its tail on the ground, not through it', () => {
    const t = posed({ state: CatState.SIT, speed: 0 }),
      leg = t.bone(CatBone.LEG_FRONT_LEFT);
    let before = leg.scale.y,
      jump = 0;
    t.play(9, () => {
      jump = Math.max(jump, Math.abs(leg.scale.y - before));
      before = leg.scale.y;
    });
    expect(jump).toBeLessThan(0.2); // a frame's change: a leg that snapped short when it folded changed 0.9
    t.mesh.updateMatrixWorld(true);
    t.mesh.skeleton.update();
    // the lowest corner of each of its tail's boxes, as its bone carries it
    const { parts, bones } = catRig(t.cat.coat),
      corner = new THREE.Vector3(),
      carry = new THREE.Matrix4();
    let lowest = Infinity;
    parts.forEach(([w, h, l, x, y, z], i) => {
      const b = bones[i];
      if (b < CatBone.TAIL_ROOT) return;
      carry.multiplyMatrices(t.mesh.bones[b].matrixWorld, t.mesh.skeleton.boneInverses[b]);
      for (let c = 0; c < 8; c++) {
        corner.set(x + (c & 1 ? w : -w) / 2, y + (c & 2 ? h : -h) / 2, z + (c & 4 ? l : -l) / 2).applyMatrix4(carry);
        lowest = Math.min(lowest, corner.y);
      }
    });
    expect(lowest).toBeGreaterThan(-0.005);
  });

  it('turns its head to you when you’re close, to its left when you’re on its left, no further than it can, ears level', () => {
    const t = posed({ state: CatState.SIT, speed: 0 }),
      head = t.bone(CatBone.HEAD),
      forward = new THREE.Vector3(),
      side = new THREE.Vector3();
    // how far its face turns left of where the cat looks (north, −z), and how far its ears tip from level
    const look = () => {
      t.mesh.updateMatrixWorld(true);
      head.getWorldDirection(forward).negate(); // a bone's +z is its back
      side.setFromMatrixColumn(head.matrixWorld, 0).normalize();
      return { yaw: Math.atan2(-forward.x, -forward.z), roll: Math.asin(side.y) };
    };
    t.player.x = -3; // west, on the left of a cat looking north
    t.player.z = -1;
    t.play(2);
    expect(look().yaw).toBeGreaterThan(0.5);
    expect(look().roll).toBeCloseTo(0, 6);
    t.player.z = 2; // behind its left shoulder
    t.play(2);
    expect(look().yaw).toBeCloseTo(1, 2);
    expect(look().roll).toBeCloseTo(0, 6);
    t.player.x = -20; // too far to care
    t.play(2);
    expect(Math.abs(look().yaw)).toBeLessThan(0.05);
  });

  it('puffs a scared cat’s tail up fast, and lets it down slowly', () => {
    const t = posed({ state: CatState.FLEE, speed: 6.5 }),
      root = () => t.bone(CatBone.TAIL_ROOT).scale.x;
    t.play(0.3);
    expect(root()).toBeGreaterThan(1.25);
    Object.assign(t.cat, { state: CatState.SIT, speed: 0 });
    t.play(0.3);
    expect(root()).toBeGreaterThan(1.15);
    t.play(4);
    expect(root()).toBeCloseTo(1, 2);
  });

  it('holds a friendly cat’s tail up and a stray’s out behind it', () => {
    const tailBack = (over: Partial<Cat>) => {
      const t = posed(over);
      t.play(2);
      return t.bone(CatBone.TAIL_LOW).rotation.x;
    };
    expect(tailBack({ state: CatState.FOLLOW, speed: 0, owned: true })).toBeLessThan(0.2);
    expect(tailBack({ state: CatState.WALK, speed: 0.7 })).toBeGreaterThan(0.8);
  });

  it('wiggles its rear just before it pounces at Bulten: its hind legs stamp in turn', () => {
    const t = posed({ state: CatState.ROMP, speed: 0 });
    t.cat.dog.pounceS = 5; // a while yet
    t.play(1);
    expect(t.bone(CatBone.LEG_HIND_LEFT).rotation.x).toBeCloseTo(t.bone(CatBone.LEG_HIND_RIGHT).rotation.x, 6);
    t.cat.dog.pounceS = 0.2;
    let apart = 0;
    t.play(0.2, () => {
      apart = Math.max(
        apart,
        Math.abs(t.bone(CatBone.LEG_HIND_LEFT).rotation.x - t.bone(CatBone.LEG_HIND_RIGHT).rotation.x),
      );
    });
    expect(apart).toBeGreaterThan(0.3);
  });

  it('wiggles only its rear: its head stays where it was', () => {
    const t = posed({ state: CatState.ROMP, speed: 0 }),
      at = new THREE.Vector3();
    t.cat.dog.pounceS = 0.2;
    let rump = 0,
      head = 0;
    t.play(0.3, () => {
      t.mesh.updateMatrixWorld(true);
      rump = Math.max(rump, Math.abs(t.bone(CatBone.BODY).getWorldPosition(at).x));
      head = Math.max(head, Math.abs(t.bone(CatBone.HEAD).getWorldPosition(at).x));
    });
    expect(rump).toBeGreaterThan(0.01);
    expect(head).toBeLessThan(0.001);
  });

  it('crouches your cat to pounce when you play with it, eyes on where it will land, and wiggles just before', () => {
    const t = posed({ state: CatState.SIT, speed: 0, owned: true });
    t.cat.pounce = { x: -1, z: 0, s: 1, up: 0 }; // to its left
    expect(catMood(t.cat)).toBe(CatMood.STALKING);
    t.play(0.5);
    expect(t.bone(CatBone.BODY).rotation.x).toBeLessThan(0.1); // crouched, not sat
    expect(t.bone(CatBone.HEAD).rotation.y).toBeGreaterThan(0.5);
    t.cat.pounce.s = 0.2;
    let apart = 0;
    t.play(0.2, () => {
      apart = Math.max(
        apart,
        Math.abs(t.bone(CatBone.LEG_HIND_LEFT).rotation.x - t.bone(CatBone.LEG_HIND_RIGHT).rotation.x),
      );
    });
    expect(apart).toBeGreaterThan(0.3);
  });

  it('stretches out in a leap: front legs reaching, hind legs kicked back', () => {
    const t = posed({ state: CatState.HOP, speed: 0 });
    t.play(0.5, undefined, 0.5);
    expect(t.bone(CatBone.LEG_FRONT_LEFT).rotation.x).toBeGreaterThan(0.8);
    expect(t.bone(CatBone.LEG_HIND_LEFT).rotation.x).toBeLessThan(-0.6);
  });

  it('stroked, it stands with its back pushed up into your hand, tail up', () => {
    const t = posed({ state: CatState.PET, speed: 0 });
    t.input.pet = { move: PetMove.STROKE, s: 0.5, lift: 0 };
    t.play(1);
    expect(catMood(t.cat)).toBe(CatMood.FRIENDLY);
    expect(t.bone(CatBone.BODY).rotation.x).toBeGreaterThan(0.08); // standing, its front up a little: not sat (1 rad)
    expect(t.bone(CatBone.BODY).rotation.x).toBeLessThan(0.3);
    expect(t.bone(CatBone.CHEST).rotation.x).toBeLessThan(-0.15); // and its chest bent down against it: a hump
  });

  it('its head scratched, it sits and leans its head into your fingers', () => {
    const t = posed({ state: CatState.PET, speed: 0 });
    t.input.pet = { move: PetMove.HEAD_SCRATCH, s: 0.5, lift: 0 };
    t.play(1);
    expect(t.bone(CatBone.BODY).rotation.x).toBeGreaterThan(0.8); // sat
    const roll = new THREE.Euler().setFromQuaternion(t.bone(CatBone.HEAD).quaternion, 'XYZ').z;
    expect(Math.abs(roll)).toBeGreaterThan(0.2);
  });

  it('sat a while before you pressed E, it stays sitting up for a head scratch, not down in a loaf', () => {
    const t = posed({ state: CatState.SIT, speed: 0 });
    t.play(5);
    t.cat.state = CatState.PET;
    t.input.pet = { move: PetMove.HEAD_SCRATCH, s: 0.5, lift: 0 };
    t.play(3); // past LOAF_AFTER_S, counted from when it sat
    expect(t.bone(CatBone.BODY).rotation.x).toBeGreaterThan(0.8); // sat
  });

  it('sits up and bats at your hand three times, its paw cocked high, out to its side, and slashed down across', () => {
    const t = posed({ state: CatState.PET, speed: 0 });
    let high = 0,
      low = Infinity,
      out = 0,
      across = 0,
      slashes = 0,
      wasDown = false,
      reared = 0;
    for (let s = -0.35; s < 1; s += 1 / 120) {
      t.input.pet = { move: PetMove.SWIPED, s, lift: 0 };
      t.play(1 / 120);
      const paw = t.bone(CatBone.LEG_FRONT_RIGHT).rotation,
        // the paw's angle in the world, from straight down towards you: its own, the hips' and the chest's
        world = paw.x + t.bone(CatBone.BODY).rotation.x + t.bone(CatBone.CHEST).rotation.x;
      reared = Math.max(reared, t.bone(CatBone.BODY).rotation.x);
      if (s > 0 && s < 0.78) {
        high = Math.max(high, world);
        low = Math.min(low, world);
        out = Math.max(out, paw.z);
        across = Math.min(across, paw.z);
        const down = paw.z < 0;
        if (down && !wasDown) slashes++;
        wasDown = down;
      }
    }
    expect(high).toBeGreaterThan(2.2); // above its head
    expect(low).toBeLessThan(1.6);
    expect(out).toBeGreaterThan(0.8);
    expect(across).toBeLessThan(-0.4);
    expect(slashes).toBe(3);
    expect(reared).toBeGreaterThan(0.8); // up on its haunches
  });

  it('held over your shoulder, its legs keep their length, its front paws reach over it, and its head looks back', () => {
    const t = posed({ state: CatState.PET, speed: 0, owned: true });
    t.input.pet = { move: PetMove.HUG, s: 1, lift: 1 };
    t.play(1);
    for (const b of [CatBone.LEG_FRONT_LEFT, CatBone.LEG_HIND_RIGHT]) expect(t.bone(b).scale.y).toBeCloseTo(1, 5);
    expect(t.bone(CatBone.LEG_FRONT_LEFT).rotation.x).toBeGreaterThan(0.9);
    // held level against the tipped-up mesh: its head turned down about x by as much as the mesh is tipped up
    expect(new THREE.Euler().setFromQuaternion(t.bone(CatBone.HEAD).quaternion, 'XYZ').x).toBeLessThan(-0.5);
  });
});
