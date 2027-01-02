import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { BoxPart } from '#game/box-part';
import { CAT_COATS, CatBone, catParts } from '#game/cat-coats';
import { PetMove } from '#game/cat-petting';
import { type CatCar, CatState } from '#game/cats';
import { CatMeshes, catMesh } from '#game/render/cat-meshes';
import { INK_EDGE_ATTRIBUTE } from '#game/render/ink-flag';
import { HUG_UP_M, hugLift } from '#game/render/petting';
import { Smoothing } from '#game/render/smoothing';
import { colony, petNow, run } from '../cat-colony';

// the colony's cats drawn on flat ground at y = 0, each car's mesh standing where the car is
function drawn(water?: (x: number, z: number) => boolean, size = 1) {
  const t = colony(water),
    scene = new THREE.Scene(),
    carMeshes = new Map<CatCar, THREE.Object3D>();
  const carMesh = (c: CatCar) => {
    let m = carMeshes.get(c);
    if (!m) {
      m = new THREE.Object3D();
      scene.add(m);
      carMeshes.set(c, m);
    }
    m.position.set(c.x, 0, c.z);
    m.rotation.y = -c.h;
    m.updateMatrixWorld();
    return m;
  };
  const meshes = new CatMeshes({
    scene,
    groundAt: () => 0,
    geoCache: {},
    boxGeo: () => new THREE.BufferGeometry(),
    paintMat: new THREE.MeshBasicMaterial(),
    blob: parent => {
      const b = new THREE.Object3D();
      b.position.y = 0.06;
      parent.add(b);
      return b;
    },
    colony: t.c,
    carMesh,
    player: t.player,
    playerSize: () => size,
  });
  // steps the colony and draws a frame after each step, for `s` seconds
  const play = (s: number, until?: () => boolean) => {
    for (let i = 0; i < s * 30 && !until?.(); i++) {
      t.c.update(t.player, 1 / 30);
      for (const c of t.drive.cars) carMesh(c);
      meshes.update(1 / 30);
    }
  };
  return { ...t, scene, meshes, carMesh, play };
}

const at = new THREE.Vector3();

describe('drawing the cats', () => {
  it('stands a cat where it is, and sits it up over a second or so', () => {
    const { cat, scene, meshes, play } = drawn();
    cat.t = 99;
    play(1);
    const m = meshes.meshOf(cat)!;
    expect(m.parent).toBe(scene);
    expect(m.position.x).toBe(cat.x);
    expect(m.position.y).toBe(0);
    expect(m.rotation.x).toBe(0); // the mesh stays level: its body bone sits it up
    const { bones } = (m as THREE.SkinnedMesh).skeleton;
    expect(bones[CatBone.BODY].rotation.x + bones[CatBone.CHEST].rotation.x).toBeCloseTo(0.7, 1); // sitting: front up
    expect(m.scale.x).toBe(cat.size);
  });

  for (const [type, y, seen] of [
    ['epa', 0.77, true],
    ['traktor', 2.75, true],
    ['volvo', 0.8, false],
  ] as const) {
    it(`seats your cat on the ${type}'s mesh, ${y} m up, ${seen ? 'in sight' : 'hidden behind the glass'}`, () => {
      const t = drawn(),
        car: CatCar = { type, x: 6, z: 0, h: 0, v: 0 };
      t.drive.cars.push(car);
      t.c.adopt(t.cat);
      t.drive.riding = true;
      t.drive.pcar = car;
      t.play(3);
      const m = t.meshes.meshOf(t.cat)!;
      expect(t.cat.ride).toBe(car);
      expect(m.parent).toBe(t.carMesh(car));
      expect(m.position.y).toBeCloseTo(y);
      expect(m.visible).toBe(seen);
    });
  }

  it('hops off from where it sat on the car as drawn, and is seen again', () => {
    const t = drawn(),
      car: CatCar = { type: 'volvo', x: 6, z: 0, h: 0.4, v: 0 };
    t.drive.cars.push(car);
    t.c.adopt(t.cat);
    t.drive.riding = true;
    t.drive.pcar = car;
    t.play(3);
    const m = t.meshes.meshOf(t.cat)!,
      sat = m.getWorldPosition(new THREE.Vector3());
    t.drive.riding = false;
    t.drive.pcar = null;
    t.c.update(t.player, 1 / 30); // the step it hops off in: barely moved yet
    t.meshes.update(1 / 30);
    expect(t.cat.state).toBe('hop');
    expect(m.parent).toBe(t.scene);
    expect(m.visible).toBe(true);
    expect(m.getWorldPosition(at).distanceTo(sat)).toBeLessThan(0.15);
  });

  it('keeps its blob on the ground under it while it hops onto the flak, and under it on the flak once it lands', () => {
    const t = drawn(),
      car: CatCar = { type: 'epa', x: 4, z: 0, h: 0, v: 0 };
    t.drive.cars.push(car);
    t.player.x = -20;
    const m = () => t.meshes.meshOf(t.cat)!,
      shadow = () => m().children[0];
    t.play(100, () => {
      if (t.cat.state === CatState.WALK || t.cat.state === CatState.FLEE) {
        t.cat.state = CatState.SIT;
        t.cat.t = 99;
      }
      return t.cat.hop?.onto === car && t.cat.hop.p >= 0.5;
    });
    expect(t.cat.hop?.onto).toBe(car);
    expect(m().position.y).toBeGreaterThan(0.5); // up in the air
    expect(shadow().getWorldPosition(at).y).toBeCloseTo(0.06, 6); // on the ground (0 here)
    t.play(2, () => !t.cat.hop);
    expect(t.cat.ride).toBe(car);
    expect(shadow().position.y).toBe(0.06); // on the flak, just under the cat
  });

  it('takes a cat sent home mid-hop out of the scene, and draws it afresh, blob under it, when it is called', () => {
    const t = drawn(),
      car: CatCar = { type: 'epa', x: 4, z: 0, h: 0, v: 0 };
    t.drive.cars.push(car);
    t.c.adopt(t.cat);
    t.cat.x = 2; // within hopping reach of the EPA
    t.drive.riding = true;
    t.drive.pcar = car;
    t.play(2, () => !!t.cat.hop && t.cat.hop.p >= 0.5);
    const mid = t.meshes.meshOf(t.cat)!;
    expect(mid.children[0].position.y).toBeLessThan(0); // held down on the ground mid-hop
    t.c.sendHome();
    t.meshes.update(1 / 30);
    expect(mid.parent).toBeNull();
    expect(t.meshes.meshOf(t.cat)).toBeUndefined();
    t.drive.riding = false;
    t.drive.pcar = null;
    t.c.call(t.player);
    t.meshes.update(1 / 30);
    const back = t.meshes.meshOf(t.cat)!;
    expect(back.parent).toBe(t.scene);
    expect(back.children[0].position.y).toBe(0.06);
  });

  it('takes a despawned cat out of the scene, and lets the renderer free it and its blob', () => {
    const { c, cat, player, scene, meshes } = drawn();
    meshes.update(1 / 30);
    const m = meshes.meshOf(cat)!,
      freed: THREE.Object3D[] = [];
    for (const o of [m, m.children[0]]) o.addEventListener('dispose', () => freed.push(o));
    expect(m.parent).toBe(scene);
    player.x = 1000; // far past the despawn radius
    run(c, player, 1);
    meshes.update(1 / 30);
    expect(c.cats).not.toContain(cat);
    expect(m.parent).toBeNull();
    expect(freed).toEqual([m, m.children[0]]);
  });
});

describe('drawing the cats between steps', () => {
  it('draws a walking cat that far between where it was before the last step and where it is', () => {
    const { c, cat, player, meshes } = drawn(),
      smoothing = new Smoothing();
    cat.state = CatState.WALK;
    cat.t = 99;
    cat.want = cat.h = Math.PI / 2; // east, away from the player
    meshes.update(1 / 30); // drawn once: its first frame is where it is
    smoothing.remember([cat]);
    const x0 = cat.x;
    c.update(player, 1 / 30);
    expect(cat.x).toBeGreaterThan(x0);
    meshes.update(1 / 60, { pose: (k, out) => smoothing.between(k, 0.5, out), behindS: 1 / 60 });
    expect(meshes.meshOf(cat)!.position.x).toBeCloseTo((x0 + cat.x) / 2, 6);
  });

  it('turns a cat hopping off a car to its new heading at once, not swept from where it faced before the ride', () => {
    const t = drawn(),
      smoothing = new Smoothing(),
      car: CatCar = { type: 'volvo', x: 6, z: 0, h: 1, v: 0 };
    t.drive.cars.push(car);
    t.c.adopt(t.cat);
    t.drive.riding = true;
    t.drive.pcar = car;
    t.play(3);
    t.drive.riding = false;
    t.drive.pcar = null;
    smoothing.remember([t.cat]);
    t.c.update(t.player, 1 / 30); // hops off, facing away from the car
    t.meshes.update(1 / 60, { pose: (k, out) => smoothing.between(k, 0.5, out), behindS: 1 / 60 });
    expect(t.cat.state).toBe('hop');
    expect(t.meshes.meshOf(t.cat)!.rotation.y).toBeCloseTo(-t.cat.h, 6);
  });

  it('draws a hop short of where its last step got it, by how far the frame is behind that step', () => {
    const { c, cat, player, meshes } = drawn();
    c.adopt(cat);
    meshes.update(1 / 30); // drawn once: its first frame is where it is
    const x0 = cat.x;
    cat.pounce = { x: cat.x + 0.8, z: cat.z, s: 0, up: 0 }; // as at the end of a crouch at play
    c.update(player, 1 / 30); // it jumps
    c.update(player, 1 / 30); // one step into the hop
    expect(cat.hop?.p).toBeGreaterThan(0);
    meshes.update(1 / 30, {
      pose: (k, out) => Object.assign(out, { x: k.x, z: k.z, h: k.h }),
      behindS: 1 / 30, // a whole step behind: where the hop started
    });
    const m = meshes.meshOf(cat)!;
    expect(m.position.x).toBeCloseTo(x0, 6);
    expect(m.position.y).toBeCloseTo(0, 6);
  });
});

describe('catMesh', () => {
  it('builds the cat from its parts, at the middle of the strays’ sizes, with its soft shadow', () => {
    const built: unknown[] = [];
    const shadows: THREE.Object3D[] = [];
    const deps = {
      geoCache: {},
      boxGeo: (parts: BoxPart[]) => {
        built.push(parts);
        return new THREE.BufferGeometry();
      },
      paintMat: new THREE.MeshBasicMaterial(),
      blob: (parent: THREE.Object3D) => {
        shadows.push(parent);
        return new THREE.Object3D();
      },
    };
    const cat = catMesh(CAT_COATS[0], deps);
    expect(cat.castShadow).toBe(false); // the blob is its shadow (#239)
    expect(cat.shadow).toBeInstanceOf(THREE.Object3D);
    expect(built).toEqual([catParts(CAT_COATS[0])]);
    expect(cat.scale.x).toBeCloseTo(1.225);
    expect(cat.material).toBe(deps.paintMat);
    expect(shadows).toEqual([cat]);
  });

  it('builds each coat’s geometry once and shares it', () => {
    let builds = 0;
    const deps = {
      geoCache: {},
      boxGeo: () => {
        builds++;
        return new THREE.BufferGeometry();
      },
      paintMat: new THREE.MeshBasicMaterial(),
      blob: () => new THREE.Object3D(),
    };
    const a = catMesh(CAT_COATS[0], deps),
      b = catMesh(CAT_COATS[0], deps, 1.1);
    expect(builds).toBe(1);
    expect(b.geometry).toBe(a.geometry);
    catMesh(CAT_COATS[1], deps);
    expect(builds).toBe(2);
  });

  it('bakes each coat’s ink edges as its geometry is built, keeping the skin in step (#1959)', () => {
    // a box of 36 corners for each part, as boxGeo builds them: not indexed, each box one bone's
    const boxes = (parts: BoxPart[]) => {
      const box = new THREE.BoxGeometry().toNonIndexed(),
        corners = box.getAttribute('position').array,
        position = new Float32Array(corners.length * parts.length);
      parts.forEach((_, i) => {
        for (let k = 0; k < corners.length; k += 3) {
          position[i * corners.length + k] = corners[k] + i * 2; // apart, so no two boxes share an edge
          position[i * corners.length + k + 1] = corners[k + 1];
          position[i * corners.length + k + 2] = corners[k + 2];
        }
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(position, 3));
      return geo;
    };
    let builds = 0;
    const deps = {
      geoCache: {},
      boxGeo: (parts: BoxPart[]) => {
        builds++;
        return boxes(parts);
      },
      paintMat: new THREE.MeshBasicMaterial(),
      blob: () => new THREE.Object3D(),
    };
    const a = catMesh(CAT_COATS[0], deps),
      b = catMesh(CAT_COATS[0], deps);
    const geo = a.geometry;
    expect(geo.hasAttribute(INK_EDGE_ATTRIBUTE)).toBe(true);
    expect(geo.getIndex()).toBeNull();
    expect(geo.getAttribute('skinIndex').count).toBe(geo.getAttribute('position').count);
    expect(geo.getAttribute(INK_EDGE_ATTRIBUTE).count).toBe(geo.getAttribute('position').count);
    expect(b.geometry).toBe(geo); // baked once, shared by the coat
    expect(builds).toBe(1);
  });
});

describe('drawing a hugged cat', () => {
  // your own cat, petted until the roll gives a hug, and drawn until it is all the way up in your arms
  function hugged(size = 1) {
    const d = drawn(undefined, size);
    while (!petNow(d.c, d.cat)) d.cat.nope = 0;
    d.c.adopt(d.cat);
    for (let i = 0; i < 400 && d.c.petting?.move !== PetMove.HUG; i++) {
      d.c.endPet();
      d.cat.state = CatState.SIT;
      d.cat.x = 1;
      d.cat.z = 0;
      d.cat.nope = 0;
      d.c.pet(d.cat);
    }
    const p = d.c.petting!;
    expect(p.move).toBe(PetMove.HUG);
    d.play(5, () => hugLift(p) > 0.999);
    return { ...d, mesh: d.meshes.meshOf(d.cat)! };
  }

  it('holds it over your shoulder, lower for a smaller character', () => {
    expect(hugged().mesh.position.y).toBeCloseTo(HUG_UP_M, 2);
    expect(hugged(0.66).mesh.position.y).toBeCloseTo(HUG_UP_M * 0.66, 2);
  });

  it('called off by a step, puts it down over a moment, not in one frame', () => {
    const { c, meshes, mesh } = hugged();
    c.endPet(); // as a step does
    meshes.update(1 / 30);
    expect(mesh.position.y).toBeGreaterThan(HUG_UP_M * 0.8);
    for (let i = 0; i < 9; i++) meshes.update(1 / 30);
    expect(mesh.position.y).toBeLessThan(0.05);
  });

  it('forgets the hug once it boards with you: it hops down off the car, not back to where you held it', () => {
    const t = hugged(),
      car: CatCar = { type: 'epa', x: 2, z: 0, h: 0, v: 0 };
    t.drive.cars.push(car);
    t.c.endPet(); // getting in calls it off
    t.drive.riding = true;
    t.drive.pcar = car;
    t.play(5, () => !!t.cat.hop);
    expect(t.mesh.position.y).toBeGreaterThan(HUG_UP_M * 0.8); // its hop starts from your arms, not the ground under them
    t.play(5, () => t.cat.ride === car);
    expect(t.cat.ride).toBe(car);
    car.x = 60; // driven off
    t.play(1);
    t.drive.riding = false;
    t.drive.pcar = null;
    t.play(5, () => !t.cat.ride && !t.cat.hop); // its first frame on the ground
    expect(Math.hypot(t.mesh.position.x - t.cat.x, t.mesh.position.z - t.cat.z)).toBeLessThan(0.1);
  });
});
