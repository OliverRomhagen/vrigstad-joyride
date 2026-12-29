import type { Object3D } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Person } from '#game/render/models';
import { type Item, nothingWorn } from '#game/sim/items';

// models.ts draws its blob shadow on a canvas as it loads: one whose 2D context draws nothing, as conny-body.test.ts does
let personParts: (shirt: string, pants: string, hair?: string | null, arms?: boolean) => Person;
let connyParts: (castsShadow: boolean) => Person;
let WORN_FLAG: string;
let WornItems: typeof import('#game/render/worn-items').WornItems;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ personParts } = await import('#game/render/models'));
  ({ connyParts } = await import('#game/render/conny-body'));
  ({ WORN_FLAG, WornItems } = await import('#game/render/worn-items'));
});

const wearing = (tiers: Partial<Record<Item, number>>) => ({ ...nothingWorn(), ...tiers });
const wornOn = (part: { children: { userData: Record<string, unknown> }[] }) =>
  part.children.filter(c => c.userData[WORN_FLAG]);
const vertices = (o: unknown) =>
  (o as { geometry: { attributes: { position: { count: number } } } }).geometry.attributes.position.count;

describe('WornItems', () => {
  it('puts the rocket on the body, a sneaker on each leg and the bracelet on the left hand', () => {
    const p = personParts('#fff', '#000', null, true);
    new WornItems(p, wearing({ raketen: 1, dojorna: 1, armbandet: 2 }), false);
    expect(wornOn(p.body)).toHaveLength(1);
    expect(p.legs.map(l => wornOn(l).length)).toEqual([1, 1]);
    expect(p.hands?.map(a => wornOn(a).length)).toEqual([1, 0]);
  });

  it('sits the rocket on the back of whatever body wears it', () => {
    const box = personParts('#fff', '#000', null, true),
      conny = connyParts(false);
    new WornItems(box, wearing({ raketen: 3 }), false);
    new WornItems(conny, wearing({ raketen: 3 }), false);
    const backOf = (p: typeof box) => wornOn(p.body)[0] as unknown as { position: { z: number } };
    expect(backOf(box).position.z).toBeCloseTo(0.14); // the box person's back
    expect(backOf(conny).position.z).toBeGreaterThan(0.18); // past Conny's vest
  });

  it('stands the sneakers on the soles of the legs', () => {
    const p = personParts('#fff', '#000', null, true);
    new WornItems(p, wearing({ dojorna: 1 }), false);
    expect((wornOn(p.legs[0])[0] as unknown as { position: { y: number } }).position.y).toBeCloseTo(-0.8);
  });

  it('adds a part with each tier', () => {
    const at = (tier: number) => {
      const p = personParts('#fff', '#000', null, true);
      new WornItems(p, wearing({ raketen: tier }), false);
      return vertices(wornOn(p.body)[0]);
    };
    expect(at(2)).toBeGreaterThan(at(1));
    expect(at(3)).toBeGreaterThan(at(2));
  });

  it('keeps them on a copy of the player, as the shimmer and the afterimage draw it, without what else hangs on a part', async () => {
    const THREE = await import('three'),
      { PlayerCopy } = await import('#game/render/player-copy'),
      p = personParts('#fff', '#000', null, true);
    new WornItems(p, wearing({ raketen: 1, dojorna: 1, armbandet: 2 }), false);
    p.hands?.[1].add(new THREE.Object3D()); // a gun in the hand
    const copy = new PlayerCopy(new THREE.Scene(), p, new THREE.MeshBasicMaterial()),
      parts: Object3D[] = [];
    copy.ghost.traverse(o => {
      if (o !== copy.ghost && !o.userData[WORN_FLAG]) parts.push(o);
    });
    expect(parts.flatMap(part => wornOn(part)).length).toBe(4); // the rocket, two sneakers, the cuff
    // the body, the legs, the arms, the forearms and the hands, and no gun
    expect(parts.length).toBe(9);
  });

  it('wears nothing that isn’t worn', () => {
    const p = personParts('#fff', '#000', null, true);
    new WornItems(p, nothingWorn(), false);
    expect([p.body, ...p.legs, ...(p.arms ?? [])].flatMap(wornOn)).toEqual([]);
  });
});
