import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DropProps, dropLook, dropThing, poseDropLook } from '#game/render/drop-props';
import { addDrop, DropKind, type GroundDrop, weaponDrop } from '#game/sim/drops';
import { GUN_BUILDS } from '#game/sim/gun-builds';
import { WeaponId } from '#game/sim/weapon-id';

// a canvas with no 2D context: the halo is left blank, which is all a test needs
const doc = { createElement: () => ({ width: 0, height: 0, getContext: () => null }) } as unknown as Pick<
  Document,
  'createElement'
>;
const at = { x: 0, z: 0 };

describe('drop looks: the placeholder for an item with no model', () => {
  it('shows a modelled gun, the ostkaka and the money as themselves', () => {
    expect(dropThing(weaponDrop(WeaponId.PICKADOLL), doc)).not.toBeNull();
    expect(dropThing({ kind: DropKind.HEALTH, item: 'ostkaka', build: undefined, kr: 0 }, doc)).not.toBeNull();
    expect(dropThing({ kind: DropKind.MONEY, item: '', build: undefined, kr: 60 }, doc)).not.toBeNull();
    const look = dropLook({ ...weaponDrop(WeaponId.PICKADOLL), ...at }, doc);
    expect(look.isPlaceholder).toBe(false);
  });

  it('floats a weapon with no model as the carton, in a gun’s glow, and tells of it', () => {
    const told: string[] = [];
    expect(dropThing(weaponDrop(WeaponId.GRANAT), doc)).toBeNull();
    const look = dropLook({ ...weaponDrop(WeaponId.GRANAT), ...at }, doc, item => told.push(item));
    expect(look.isPlaceholder).toBe(true);
    expect(look.spin.children).toHaveLength(1);
    expect(look.radiusM).toBeGreaterThan(0.1);
    expect(told).toEqual([WeaponId.GRANAT]);
    const gun = dropLook({ ...weaponDrop(WeaponId.PICKADOLL), ...at }, doc);
    expect((look.halo.material as THREE.SpriteMaterial).color.getHex()).toBe(
      (gun.halo.material as THREE.SpriteMaterial).color.getHex(),
    );
  });

  it('tells of each item with no model once, however many drop', () => {
    const told: string[] = [];
    const props = new DropProps({
      scene: new THREE.Scene(),
      doc,
      eye: new THREE.Vector3(0, 2, 5),
      calm: () => false,
      missingModel: item => told.push(item),
    });
    const list: GroundDrop[] = [];
    addDrop(list, weaponDrop(WeaponId.GRANAT), 0, 0, 0);
    addDrop(list, weaponDrop(WeaponId.GRANAT), 3, 0, 0);
    addDrop(list, weaponDrop(WeaponId.PICKADOLL), 6, 0, 0);
    props.draw([list], 0);
    props.draw([list], 1);
    expect(told).toEqual([WeaponId.GRANAT]);
  });

  it('draws a gun as the build it was dropped as: a legendary build of any gun glows gold', () => {
    const gilded = { ...(GUN_BUILDS[WeaponId.PICKADOLL] as NonNullable<(typeof GUN_BUILDS)['pickadoll']>), gold: true };
    const plain = dropLook({ ...weaponDrop(WeaponId.PICKADOLL), ...at }, doc),
      gold = dropLook({ ...weaponDrop(WeaponId.PICKADOLL, gilded), ...at }, doc);
    expect((gold.halo.material as THREE.SpriteMaterial).color.getHex()).not.toBe(
      (plain.halo.material as THREE.SpriteMaterial).color.getHex(),
    );
  });
});

describe('drop looks: money is a fan of its own notes', () => {
  const notesIn = (kr: number) =>
    dropThing({ kind: DropKind.MONEY, item: '', build: undefined, kr }, doc)!.model.children.filter(
      c => c instanceof THREE.Mesh && Array.isArray(c.material),
    ).length;

  it('fans out the notes the amount is made of, and no more than seven', () => {
    expect(notesIn(60)).toBe(1); // a 50
    expect(notesIn(370)).toBe(4); // 200, 100, 50 and 20
    expect(notesIn(50_000)).toBe(7);
  });

  it('glows a shade of its biggest note, as a rupee does, and the same for the same note', () => {
    const glow = (kr: number) =>
      (
        dropLook({ kind: DropKind.MONEY, item: '', build: undefined, kr, ...at }, doc).halo
          .material as THREE.SpriteMaterial
      ).color;
    expect(glow(1000).equals(glow(1500))).toBe(true); // both topped by a thousand
    expect(glow(1000).equals(glow(500))).toBe(false);
    expect(glow(200).g).toBeGreaterThan(glow(500).g); // the 200's green over the 500's red
  });

  it('draws each note in two calls: its paper edges and its faces', () => {
    const { model } = dropThing({ kind: DropKind.MONEY, item: '', build: undefined, kr: 370 }, doc)!;
    for (const note of model.children.filter(c => c instanceof THREE.Mesh && Array.isArray(c.material)))
      expect((note as THREE.Mesh).geometry.groups).toHaveLength(2);
  });

  it('turns about its middle', () => {
    const { model } = dropThing({ kind: DropKind.MONEY, item: '', build: undefined, kr: 370 }, doc)!,
      mid = new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3());
    expect(mid.length()).toBeLessThan(1e-6);
  });
});

describe('drop looks: the ostkaka leans to the camera', () => {
  it('leans its top toward the camera, whichever way it has turned', () => {
    const look = dropLook({ kind: DropKind.HEALTH, item: 'ostkaka', build: undefined, kr: 0, ...at }, doc),
      up = new THREE.Vector3();
    for (const eye of [new THREE.Vector3(0, 2, 5), new THREE.Vector3(-5, 2, 0)])
      for (const t of [0, 1.3, 2.9]) {
        poseDropLook(look, t, false, eye);
        look.root.updateMatrixWorld(true);
        up.set(0, 1, 0).transformDirection(look.spin.matrixWorld);
        expect(up.dot(new THREE.Vector3(eye.x, 0, eye.z).normalize())).toBeGreaterThan(0.3);
      }
  });

  it('leaves a gun upright', () => {
    const look = dropLook({ ...weaponDrop(WeaponId.PICKADOLL), ...at }, doc),
      up = new THREE.Vector3();
    poseDropLook(look, 1, false, new THREE.Vector3(0, 2, 5));
    look.root.updateMatrixWorld(true);
    up.set(0, 1, 0).transformDirection(look.spin.matrixWorld);
    expect(up.y).toBeCloseTo(1);
  });
});
