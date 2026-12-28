import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HEAD } from '#game/render/car-glow';
import type { PartTarget } from '#game/render/car-parts';
import {
  BIKE_GRAPHICS_DRAWER,
  BIKE_NUMBER_DRAWER,
  BIKE_PLASTICS_DRAWER,
  BIKE_RIMS_DRAWER,
} from '#game/render/car-parts/bike-drawers';
import { HEADLIGHTS_DRAWER, headColourOf, TAIL_LIGHTS_DRAWER, tailShareOf } from '#game/render/car-parts/lamps';
import { RIMS_DRAWER } from '#game/render/car-parts/rims';
import { TINT_DRAWER } from '#game/render/car-parts/tint';
import { LAMP_GROUPS, type Lamp, LampLook } from '#game/render/lamp-look';
import { GLASS_PREFIX } from '#game/render/vehicle-registry';
import { PART_SLOTS } from '#game/sim/car-part-types';
import { HEADLIGHT_OPTIONS, TAIL_LIGHT_OPTIONS } from '#game/sim/parts/lamps';
import { RIM_FINISHES } from '#game/sim/parts/rims';
import { TINT_OPTIONS } from '#game/sim/parts/tint';

describe('lamp colours (#460)', () => {
  const both = {
    [PART_SLOTS.HEADLIGHTS]: HEADLIGHT_OPTIONS.YELLOW,
    [PART_SLOTS.TAIL_LIGHTS]: TAIL_LIGHT_OPTIONS.SMOKED,
  };

  it('gives yellow heads their own colour and leaves the stock one otherwise', () => {
    expect(headColourOf({}, HEAD)).toBe(HEAD);
    expect(headColourOf({ [PART_SLOTS.TAIL_LIGHTS]: TAIL_LIGHT_OPTIONS.SMOKED }, HEAD)).toBe(HEAD);
    expect(headColourOf({ [PART_SLOTS.HEADLIGHTS]: HEADLIGHT_OPTIONS.YELLOW }, HEAD)).not.toBe(HEAD);
    expect(headColourOf(both, HEAD)).not.toBe(HEAD);
  });

  it('gives smoked tails 70 % of the light, and everything else all of it', () => {
    expect(tailShareOf({})).toBe(1);
    expect(tailShareOf({ [PART_SLOTS.HEADLIGHTS]: HEADLIGHT_OPTIONS.YELLOW })).toBe(1);
    expect(tailShareOf({ [PART_SLOTS.TAIL_LIGHTS]: TAIL_LIGHT_OPTIONS.SMOKED })).toBe(0.7);
    expect(tailShareOf(both)).toBe(0.7);
  });
});

const lampOf = (group: Lamp['group']): Lamp => {
  const off = new THREE.MeshStandardMaterial({ color: 0xffffff }),
    full = new THREE.MeshStandardMaterial(),
    run = new THREE.MeshStandardMaterial();
  return {
    mesh: new THREE.Mesh(new THREE.BoxGeometry(), off),
    group,
    off,
    lit: { [LampLook.RUN]: run, [LampLook.FULL]: full },
    look: LampLook.RUN,
  };
};
const targetOf = (lamps: Lamp[], root = new THREE.Group()): PartTarget => ({
  root,
  materials: new Set(),
  lamps,
  lit: (_lamp, _off, colour, scale = 1) => {
    // as vehicle-visuals' litVariants: the scale dims the running look only
    const make = (i: number) =>
      Object.assign(new THREE.MeshStandardMaterial({ color: colour }), { emissiveIntensity: i });
    return { [LampLook.RUN]: make(0.5 * scale), [LampLook.FULL]: make(2) };
  },
  // nothing is bolted on here
  modelId: 'volvo240',
  kit: undefined,
  rideOffsetM: 0,
  body: undefined,
  shade: () => {},
  lamp: () => () => {},
});

describe('lamp drawers', () => {
  it('restyle only their own end, so a car can wear yellow heads and smoked tails at once, and put the stock materials back', () => {
    const head = lampOf(LAMP_GROUPS.HEAD),
      rear = lampOf(LAMP_GROUPS.REAR),
      stock = { off: head.off, lit: head.lit, rearOff: rear.off, rearLit: rear.lit },
      target = targetOf([head, rear]);
    HEADLIGHTS_DRAWER.apply(target, HEADLIGHT_OPTIONS.YELLOW);
    TAIL_LIGHTS_DRAWER.apply(target, null); // every drawer runs on every fit: the tails' own leaves the heads alone
    expect(head.off).not.toBe(stock.off);
    expect(head.lit).not.toBe(stock.lit);
    expect([rear.off, rear.lit]).toEqual([stock.rearOff, stock.rearLit]);
    expect(head.look).toBe(LampLook.OFF);
    expect(head.mesh.material).toBe(head.off);
    const yellow = head.off;
    TAIL_LIGHTS_DRAWER.apply(target, TAIL_LIGHT_OPTIONS.SMOKED);
    expect(rear.off).not.toBe(stock.rearOff);
    expect(rear.mesh.material).toBe(rear.off);
    expect(head.off).toBe(yellow);
    HEADLIGHTS_DRAWER.apply(target, null);
    TAIL_LIGHTS_DRAWER.apply(target, null);
    expect([head.off, head.lit, rear.off, rear.lit]).toEqual([stock.off, stock.lit, stock.rearOff, stock.rearLit]);
    expect(rear.mesh.material).toBe(stock.rearOff);
  });
});

describe('tint drawer', () => {
  const glassCar = () => {
    const root = new THREE.Group(),
      stock = new THREE.MeshStandardMaterial({ color: 0x808080, roughness: 0.5 }),
      pane = new THREE.Mesh(new THREE.BoxGeometry(), stock);
    pane.name = `${GLASS_PREFIX}windscreen`;
    root.add(pane);
    return { root, pane, stock };
  };

  it('darkens the glass with a clone, and puts the stock glass back, dropping the clone', () => {
    const { root, pane, stock } = glassCar(),
      target = targetOf([], root);
    TINT_DRAWER.apply(target, TINT_OPTIONS.LIMO);
    const tinted = pane.material as THREE.MeshStandardMaterial;
    expect(tinted).not.toBe(stock);
    expect(tinted.color.r).toBeLessThan(stock.color.r);
    expect(target.materials.has(tinted)).toBe(true);
    TINT_DRAWER.apply(target, null);
    expect(pane.material).toBe(stock);
    expect(target.materials.has(tinted)).toBe(false);
  });

  it('keeps the glass as it is when another part changes, and swaps it when the tint does (#1946)', () => {
    const { root, pane } = glassCar(),
      target = targetOf([], root);
    TINT_DRAWER.apply(target, TINT_OPTIONS.LIMO);
    const tinted = pane.material;
    TINT_DRAWER.apply(target, TINT_OPTIONS.LIMO); // every part change runs every drawer
    expect(pane.material).toBe(tinted);
    TINT_DRAWER.apply(target, TINT_OPTIONS.LIGHT);
    expect(pane.material).not.toBe(tinted);
    expect([...target.materials]).toEqual([pane.material]);
  });
});

describe('the rims and the bike parts', () => {
  const meshOf = (name: string, material: string) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ name: material }));
    mesh.name = name;
    return mesh;
  };
  const drawBike = (target: PartTarget, on: { plastics?: string; number?: string; rims?: string }) => {
    BIKE_PLASTICS_DRAWER.apply(target, on.plastics ?? null);
    BIKE_GRAPHICS_DRAWER.apply(target, null);
    BIKE_NUMBER_DRAWER.apply(target, on.number ?? null);
    BIKE_RIMS_DRAWER.apply(target, on.rims ?? null);
  };

  it("leaves a car alone whose materials are named as the bike's (#1979)", () => {
    const rim = meshOf('trim_rim_fl', 'rim steel'),
      bumper = meshOf('trim_bumper', 'white plastic'),
      target = targetOf([], new THREE.Group().add(rim, bumper)),
      stock = bumper.material;
    drawBike(target, {}); // as every part change on a car does
    RIMS_DRAWER.apply(target, RIM_FINISHES.GOLD);
    const gold = rim.material;
    drawBike(target, {});
    RIMS_DRAWER.apply(target, RIM_FINISHES.GOLD);
    expect(rim.material).toBe(gold);
    expect(bumper.material).toBe(stock);
  });

  it('rebuilds only the material the changed bike part uses (#1979)', () => {
    const fender = meshOf('fender', 'white plastic'),
      panel = meshOf('panel', 'tank stripe blue'),
      rim = meshOf('rim', 'rim gold alloy'),
      target = targetOf([], new THREE.Group().add(fender, panel, rim)),
      stock = [fender.material, panel.material, rim.material];
    drawBike(target, { plastics: 'orange', rims: 'blue' });
    const orange = [fender.material, panel.material],
      blue = rim.material;
    expect(orange).not.toEqual(stock.slice(0, 2));
    drawBike(target, { plastics: 'orange', rims: 'black' });
    expect([fender.material, panel.material]).toEqual(orange);
    expect(rim.material).not.toBe(blue);
    drawBike(target, { plastics: 'lime', rims: 'black' });
    expect(fender.material).not.toBe(orange[0]);
    expect(panel.material).toBe(orange[1]); // lime's panels are orange's dark ones
    expect(target.materials.size).toBe(3);
    drawBike(target, {});
    expect([fender.material, panel.material, rim.material]).toEqual(stock);
    expect(target.materials.size).toBe(0);
  });
});
