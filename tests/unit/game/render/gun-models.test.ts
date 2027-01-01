import type * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { WeaponId } from '#game/sim/shots';

// gun-models.ts builds with models.ts, which draws its blob shadow on a canvas as it loads: one whose 2D context draws
// nothing, as models.test.ts does
let gunModel: typeof import('#game/render/gun-models').gunModel;
let GunsInHand: typeof import('#game/render/gun-models').GunsInHand;
let GunBoxes: typeof import('#game/render/gun-models').GunBoxes;
let GUN_BOX_M: typeof import('#game/render/gun-models').GUN_BOX_M;
let buildGunsAhead: typeof import('#game/render/gun-models').buildGunsAhead;
let MODELLED_WEAPONS: typeof import('#game/render/gun-models').MODELLED_WEAPONS;
let GunHold: typeof import('#game/render/shot-fx').GunHold;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ gunModel, GunsInHand, GunBoxes, GUN_BOX_M, buildGunsAhead, MODELLED_WEAPONS } = await import(
    '#game/render/gun-models'
  ));
  ({ GunHold } = await import('#game/render/shot-fx'));
});

const ONE_HANDED = [WeaponId.ARTPUFFRA, WeaponId.PICKADOLL, WeaponId.KPISTEN];
const LONG = [WeaponId.HAGELBOSSA, WeaponId.REPAN, WeaponId.LUFTGEVAR, WeaponId.ALGSTUDSARE, WeaponId.GULDARTPUFFRA];
const MODELLED = [...ONE_HANDED, ...LONG, WeaponId.MINIGUN];
const BOXED = [WeaponId.TYSTA_TORA, WeaponId.ENTRAHAKEN, WeaponId.GRANAT, WeaponId.FOTANGLAR];
const TRIANGLES_MAX = 4000;

// the gun's extent down the arm (m): from its back end to its muzzle, which is the lowest y
const lengthOf = (weapon: WeaponId) => {
  const m = gunModel(weapon)!;
  m.paint.computeBoundingBox();
  return (m.paint.boundingBox as THREE.Box3).max.y - m.muzzleM[1];
};

describe('a suppressor on the barrel', () => {
  it('moves the muzzle, where the shot leaves, out to its end', async () => {
    const { GUN_BUILDS, GunMuzzle } = await import('#game/sim/gun-builds'),
      rifle = GUN_BUILDS[WeaponId.ALGSTUDSARE]!,
      bare = gunModel(WeaponId.ALGSTUDSARE, rifle)!.muzzleM[1],
      quiet = gunModel(WeaponId.ALGSTUDSARE, { ...rifle, muzzle: GunMuzzle.SUPPRESSOR })!.muzzleM[1];
    // down the arm (-y), a little over 0.2 m further at the long gun's size
    expect(bare - quiet).toBeCloseTo(0.16 * 1.3, 3);
  });

  it('isn’t drawn on the double barrel, which it doesn’t screw onto', async () => {
    const { GUN_BUILDS, GunMuzzle } = await import('#game/sim/gun-builds'),
      shotgun = GUN_BUILDS[WeaponId.HAGELBOSSA]!,
      quiet = gunModel(WeaponId.HAGELBOSSA, { ...shotgun, muzzle: GunMuzzle.SUPPRESSOR })!;
    expect(quiet.muzzleM).toEqual(gunModel(WeaponId.HAGELBOSSA, shotgun)!.muzzleM);
  });
});

describe('the guns in the hand', () => {
  it('builds every modelled weapon, with the attributes the people have, in budget', () => {
    for (const weapon of MODELLED) {
      const m = gunModel(weapon);
      expect(m, weapon).not.toBeNull();
      for (const name of ['position', 'normal', 'color', 'inkEdge'])
        expect(m!.paint.hasAttribute(name), name).toBe(true);
      expect(m!.paint.getIndex()).toBeNull();
      expect(m!.paint.getAttribute('position').count / 3, weapon).toBeLessThan(TRIANGLES_MAX);
    }
  });

  it('builds every modelled weapon ahead, one each idle moment', () => {
    const waiting: (() => void)[] = [];
    buildGunsAhead(next => waiting.push(next));
    let calls = 0;
    while (waiting.length) {
      waiting.shift()!();
      calls++;
    }
    expect(calls).toBe(MODELLED.length);
    expect(new Set(MODELLED_WEAPONS)).toEqual(new Set(MODELLED));
  });

  it('has no model for the weapons that keep the box or a model of their own', () => {
    for (const weapon of BOXED) expect(gunModel(weapon), weapon).toBeNull();
    const hand = new GunsInHand(true);
    for (const weapon of BOXED) expect(hand.look(weapon), weapon).toBeNull();
  });

  it('puts the muzzle down the arm, beyond the grip at the hand', () => {
    for (const weapon of MODELLED) {
      const [x, y] = gunModel(weapon)!.muzzleM;
      expect(Math.abs(x), weapon).toBeLessThan(1e-6);
      expect(y, weapon).toBeLessThan(-0.1);
    }
  });

  it('draws the minigun from its parts as long as its sketch was: its muzzle 1.03 m down the arm', () => {
    expect(gunModel(WeaponId.MINIGUN)!.muzzleM[1]).toBeCloseTo(-1.03, 3);
  });

  // the long guns are drawn bigger than drafted (HAND_SCALE in gun-models.ts): the rifles, drafted at 0.8 m, and
  // Guldärtpuffran, at about 0.6, ×1.3; the shotgun, drafted at 0.58 m, ×1.5
  it('draws the one-handed guns 0.35–0.7 m long and the long guns 0.75–1.3 m', () => {
    for (const weapon of ONE_HANDED) {
      expect(lengthOf(weapon), weapon).toBeGreaterThan(0.35);
      expect(lengthOf(weapon), weapon).toBeLessThan(0.7);
    }
    for (const weapon of LONG) {
      expect(lengthOf(weapon), weapon).toBeGreaterThan(0.75);
      expect(lengthOf(weapon), weapon).toBeLessThan(1.3);
    }
  });

  it('keeps the glass out of the opaque mesh, and casts no shadow from it', () => {
    const look = new GunsInHand(true).look(WeaponId.PICKADOLL)!;
    const [paint, glass] = look.model.children as THREE.Mesh[];
    expect(paint.castShadow).toBe(true);
    expect(Array.isArray(paint.material)).toBe(false);
    expect((glass.material as THREE.Material).transparent).toBe(true);
    expect((glass.material as THREE.Material).name).toMatch(/glass/);
    expect(glass.castShadow).toBe(false);
  });

  it('shares the geometry for the page’s life but gives each holder a model of its own', () => {
    expect(gunModel(WeaponId.KPISTEN)).toBe(gunModel(WeaponId.KPISTEN));
    const a = new GunsInHand(true),
      b = new GunsInHand(false);
    const lookA = a.look(WeaponId.KPISTEN)!,
      lookB = b.look(WeaponId.KPISTEN)!;
    expect(a.look(WeaponId.KPISTEN)).toBe(lookA); // the same each ask, so lookGun keeps it
    expect(lookB.model).not.toBe(lookA.model);
    const meshA = lookA.model.children[0] as THREE.Mesh,
      meshB = lookB.model.children[0] as THREE.Mesh;
    expect(meshB.geometry).toBe(meshA.geometry);
    expect(meshB.castShadow).toBe(false);
    expect(lookA.hold).toBe(GunHold.GRIP);
  });

  it('gives first person a box for each weapon with no model, as long as the body’s, its muzzle at the far end', () => {
    const boxes = new GunBoxes();
    for (const weapon of [WeaponId.ENTRAHAKEN, WeaponId.GRANAT, WeaponId.FOTANGLAR]) {
      const look = boxes.look(weapon),
        box = look.model.children[0] as THREE.Mesh;
      expect(boxes.look(weapon), weapon).toBe(look); // the same each ask
      expect(box.scale.y, weapon).toBe(GUN_BOX_M[weapon][0]);
      expect(look.muzzleM![1], weapon).toBeCloseTo(box.position.y - box.scale.y / 2);
      expect(look.muzzleM![1], weapon).toBeLessThan(0); // down the arm, past the fist
      expect(box.geometry.hasAttribute('inkEdge'), weapon).toBe(true); // baked before it shows
      expect(box.castShadow, weapon).toBe(false);
    }
  });
});
