import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PART_DRAWERS, type PartTarget } from '#game/render/car-parts';
import { BOLT_ON_FLAG, builtCount } from '#game/render/car-parts/bolt-ons';
import { INK_EDGE_ATTRIBUTE } from '#game/render/ink-flag';
import { isPaintedPanel, kitOf, VEHICLES, WHEEL_NODES } from '#game/render/vehicle-registry';
import { PART_SLOTS } from '#game/sim/car-part-types';
import {
  ARCH_TRACK_WIDEN_M,
  ARCH_TYRE_WIDEN,
  ARCHES,
  BODY_KIT_SHELVES,
  MOOSE_BARS,
  SKIRTS,
} from '#game/sim/parts/body-kit';
import { EXHAUSTS } from '#game/sim/parts/exhaust';
import { RIDE_OFFSET_M } from '#game/sim/parts/suspension';

const model = VEHICLES.find(v => v.id === 'volvo240')!;

function carWith() {
  const root = new THREE.Group(),
    sprung = new THREE.Group(),
    body = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: 0x336699, name: 'paint' }),
    );
  body.name = 'body';
  sprung.add(body);
  root.add(sprung);
  const lamps: THREE.Mesh[] = [],
    materials = new Set<THREE.Material>(),
    target: PartTarget = {
      root,
      materials,
      lamps: [], // the model's own lamps, which only the lamp parts restyle
      lit: () => {
        throw new Error('no lamp part is fitted here');
      },
      modelId: model.id,
      kit: kitOf(model),
      body,
      rideOffsetM: 0,
      shade: mesh => {
        mesh.castShadow = true;
      },
      lamp: mesh => {
        lamps.push(mesh);
        return () => lamps.splice(lamps.indexOf(mesh), 1);
      },
    };
  return { target, body, lamps, materials };
}
const meshes = (body: THREE.Object3D) => {
  const found: THREE.Mesh[] = [];
  body.traverse(n => n instanceof THREE.Mesh && n !== body && found.push(n));
  return found;
};

describe('bolt-on parts (#456)', () => {
  it('draws a wing on the body: painted in the body colour, flagged, with no uv and its ink baked', () => {
    const { target, body, materials } = carWith();
    PART_DRAWERS[PART_SLOTS.SPOILER].apply(target, 'big-wing');
    const parts = meshes(body),
      painted = parts.filter(m => isPaintedPanel(m.name));
    expect(parts.length).toBeLessThanOrEqual(2); // paint and plastic: two draw calls
    expect(painted).toHaveLength(1);
    const paint = painted[0]!.material as THREE.MeshStandardMaterial;
    expect(materials.has(paint)).toBe(true); // the car's own, so a respray recolours it in place
    expect(paint.color.getHex()).toBe(new THREE.Color(0x336699).getHex());
    for (const m of parts) {
      expect(m.userData[BOLT_ON_FLAG]).toBe(true);
      expect(m.geometry.hasAttribute('uv')).toBe(false);
      expect(m.geometry.hasAttribute(INK_EDGE_ATTRIBUTE)).toBe(true);
      expect(m.name.startsWith('glass_')).toBe(false);
    }
    // sits on the deck: its lowest point (the posts sink a little) is not above the seat, its blade is above it
    const box = new THREE.Box3().setFromObject(body.children[0]!);
    const { deck } = kitOf(model)!;
    expect(box.min.y).toBeLessThan(deck.y + 0.01);
    expect(box.max.y).toBeGreaterThan(deck.y + 0.2);
    expect(box.max.z).toBeGreaterThan(deck.z - 0.1);
  });

  it('shares a model and option geometry between cars, and frees it when the last takes it off', () => {
    const a = carWith(),
      b = carWith(),
      before = builtCount();
    const dispose: string[] = [];
    PART_DRAWERS[PART_SLOTS.SPOILER].apply(a.target, 'lip');
    PART_DRAWERS[PART_SLOTS.SPOILER].apply(b.target, 'lip');
    expect(builtCount()).toBe(before + 1);
    const geometry = meshes(a.body)[0]!.geometry;
    expect(meshes(b.body)[0]!.geometry).toBe(geometry);
    geometry.addEventListener('dispose', () => dispose.push('freed'));
    PART_DRAWERS[PART_SLOTS.SPOILER].apply(a.target, null);
    expect(dispose).toEqual([]);
    expect(meshes(a.body)).toHaveLength(0);
    PART_DRAWERS[PART_SLOTS.SPOILER].apply(b.target, null);
    expect(dispose).toEqual(['freed']);
    expect(builtCount()).toBe(before);
    expect(b.materials.size).toBe(0); // the car's paint for the part went with it
  });

  it('swaps one option for another, and does not draw twice for the same one', () => {
    const { target, body } = carWith(),
      drawer = PART_DRAWERS[PART_SLOTS.SPOILER];
    drawer.apply(target, 'lip');
    const first = body.children[0];
    drawer.apply(target, 'lip');
    expect(body.children[0]).toBe(first);
    drawer.apply(target, 'big-wing');
    expect(body.children).toHaveLength(1);
    expect(body.children[0]).not.toBe(first);
    drawer.apply(target, null);
    expect(body.children).toHaveLength(0);
  });

  it('seats a part fitted on a lowered, rolling body where it sits on one at rest, so it moves with the springs from there', () => {
    const rest = carWith(),
      moved = carWith();
    moved.body.position.y = -0.09; // as BodyMotion holds a lowered body (render/body-motion.ts), here mid-roll too
    moved.body.rotation.set(0.02, 0, 0.05);
    for (const { target } of [rest, moved]) PART_DRAWERS[PART_SLOTS.HOOD].apply(target, 'scoop');
    const [a, b] = [rest, moved].map(({ body }) => body.children[0]!);
    expect(b.position.toArray()).toEqual(a.position.toArray());
    expect(b.quaternion.angleTo(a.quaternion)).toBeCloseTo(0, 6);
  });

  it('draws nothing on a model without a kit', () => {
    const { target, body } = carWith();
    PART_DRAWERS[PART_SLOTS.ROOF].apply({ ...target, kit: undefined }, 'roof-box');
    expect(body.children).toHaveLength(0);
  });

  it('puts a roof box over the roof, as high as standing on it counts, and lights the bar with the head lamps', () => {
    const { target, body, lamps } = carWith(),
      { roof } = kitOf(model)!;
    PART_DRAWERS[PART_SLOTS.ROOF].apply(target, 'roof-box');
    const box = new THREE.Box3().setFromObject(body.children[0]!);
    expect(box.max.y - roof.y).toBeCloseTo(0.22, 2);
    expect(box.min.z).toBeGreaterThan(roof.zFront);
    expect(box.max.z).toBeLessThan(roof.zBack);
    expect(lamps).toHaveLength(0);
    PART_DRAWERS[PART_SLOTS.ROOF].apply(target, 'light-bar');
    expect(lamps).toHaveLength(1); // one merged lens mesh for all its lamps
    PART_DRAWERS[PART_SLOTS.ROOF].apply(target, null);
    expect(lamps).toHaveLength(0);
  });

  it.each(VEHICLES.filter(v => kitOf(v)))('$id: fits every exhaust at the back or the sill, in chrome (#458)', spec => {
    const kit = kitOf(spec)!;
    for (const id of Object.values(EXHAUSTS)) {
      const { target, body } = carWith();
      PART_DRAWERS[PART_SLOTS.EXHAUST].apply({ ...target, modelId: spec.id, kit }, id);
      const parts = meshes(body);
      expect(parts.map(m => m.name).sort()).toEqual(['kit_chrome', 'kit_plastic']);
      const box = new THREE.Box3().setFromObject(body.children[0]!);
      if (id === EXHAUSTS.SIDE) {
        // under the doors, between the wheels, not out past the body's side by more than a pipe's width
        expect(box.min.z).toBeGreaterThan(-1);
        expect(box.max.z).toBeLessThan(1);
        expect(box.max.x).toBeLessThan(kit.exhaust.sideX + 0.06);
        expect(box.max.x).toBeGreaterThan(kit.exhaust.sideX - 0.1);
        // hung just under the sill on brackets that reach up to it, and clear of the road
        expect(box.max.y).toBeCloseTo(kit.exhaust.sillY, 3);
        expect(box.min.y).toBeGreaterThan(kit.exhaust.sillY - 0.12);
        expect(box.min.y).toBeGreaterThan(0.05);
      } else {
        // out of the rear face by a hand's breadth at most, at the height of the anchor
        expect(box.max.z - kit.exhaust.z).toBeGreaterThan(0.05);
        expect(box.max.z - kit.exhaust.z).toBeLessThan(0.16);
        expect(box.max.y).toBeLessThan(kit.exhaust.y + 0.1);
        expect(box.min.y).toBeGreaterThan(kit.exhaust.y - 0.1);
      }
      PART_DRAWERS[PART_SLOTS.EXHAUST].apply({ ...target, modelId: spec.id, kit }, null);
    }
  });
});

describe('the body kit (#457)', () => {
  const specsById = Object.fromEntries(VEHICLES.filter(v => kitOf(v)).map(v => [v.id, v]));
  it.each(Object.keys(specsById))(
    '%s: every body kit option draws something near the car, painted ones in paint',
    modelId => {
      const spec = specsById[modelId]!,
        kit = kitOf(spec)!,
        parts = BODY_KIT_SHELVES.flatMap(shelf => shelf.options.map(o => [shelf.slot, o.id] as const));
      for (const [slot, id] of parts) {
        const { target, body } = carWith();
        PART_DRAWERS[slot].apply({ ...target, modelId, kit }, id);
        const found = meshes(body);
        expect(found.length, `${slot} ${id}`).toBeGreaterThan(0);
        expect(found.length).toBeLessThanOrEqual(3);
        const box = new THREE.Box3().setFromObject(body.children[0]!);
        // inside the car's length and a little more, not above the roof, not under the road
        expect(box.min.y, `${slot} ${id}`).toBeGreaterThan(0.05);
        expect(box.max.y).toBeLessThan(kit.roof.y);
        expect(box.min.z).toBeGreaterThan(kit.nose.z - 0.6);
        expect(box.max.z).toBeLessThan(kit.tail.z + 0.6);
        expect(Math.max(box.max.x, -box.min.x)).toBeLessThan(spec.width / 2 + 0.3);
        for (const m of found) expect(m.name.startsWith('glass_')).toBe(false);
      }
    },
  );

  it.each(VEHICLES.filter(v => kitOf(v)))('$id: the bonnet scoop stays on the flat of the bonnet', spec => {
    const { target, body } = carWith(),
      kit = kitOf(spec)!;
    PART_DRAWERS[PART_SLOTS.HOOD].apply({ ...target, modelId: spec.id, kit }, 'scoop');
    const box = new THREE.Box3().setFromObject(body.children[0]!);
    // past it the bonnet falls away to the nose, or rises to the windscreen (the XC70's flat is 37 cm); the margin is the mouth's
    // top leaning forward with a steep bonnet
    expect(box.min.z).toBeGreaterThan(kit.hood.zFront - 0.04);
    expect(box.max.z).toBeLessThan(kit.hood.zBack + 0.04);
  });

  it('puts the skirts between the wheels and the bumper at the nose, the bar ahead of it', () => {
    const { target, body } = carWith(),
      kit = kitOf(model)!;
    PART_DRAWERS[PART_SLOTS.SKIRTS].apply(target, SKIRTS.PAINTED);
    let box = new THREE.Box3().setFromObject(body.children[0]!);
    expect(box.min.z).toBeGreaterThan(kit.wheels.front.z);
    expect(box.max.z).toBeLessThan(kit.wheels.rear.z);
    PART_DRAWERS[PART_SLOTS.SKIRTS].apply(target, null);
    PART_DRAWERS[PART_SLOTS.MOOSE_BAR].apply(target, MOOSE_BARS.MOOSE_BAR);
    box = new THREE.Box3().setFromObject(body.children[0]!);
    expect(box.min.z).toBeLessThan(kit.nose.z - 0.15);
  });

  it('moves the wheels out and widens the tyres for the wide arches, and puts them back', () => {
    const { target, body } = carWith(),
      pivots = WHEEL_NODES.map(name => {
        const wheel = new THREE.Group(),
          spin = new THREE.Group(),
          pivot = new THREE.Group();
        wheel.name = name;
        pivot.position.x = name.endsWith('l') ? -0.7 : 0.7;
        spin.add(wheel);
        pivot.add(spin);
        target.root.add(pivot);
        return { wheel, pivot, x: pivot.position.x };
      });
    PART_DRAWERS[PART_SLOTS.ARCHES].apply(target, ARCHES.WIDE);
    for (const { wheel, pivot, x } of pivots) {
      expect(Math.abs(pivot.position.x)).toBeCloseTo(Math.abs(x) + ARCH_TRACK_WIDEN_M, 5);
      expect(Math.sign(pivot.position.x)).toBe(Math.sign(x));
      expect(wheel.scale.x).toBeCloseTo(ARCH_TYRE_WIDEN, 5);
    }
    expect(body.children).toHaveLength(1);
    PART_DRAWERS[PART_SLOTS.ARCHES].apply(target, null);
    for (const { wheel, pivot, x } of pivots) {
      expect(pivot.position.x).toBe(x);
      expect(wheel.scale.x).toBe(1);
    }
    expect(body.children).toHaveLength(0);
  });

  it('widens a tyre along the axle on a model whose wheel node is turned, and puts it back (#2035)', () => {
    const { target } = carWith();
    const wheels = WHEEL_NODES.map(name => {
      // the tyre drawn across its node's y, and the node turned a quarter about z so it lies across the car
      const wheel = new THREE.Mesh(new THREE.BoxGeometry(0.63, 0.26, 0.63)),
        spin = new THREE.Group(),
        pivot = new THREE.Group();
      wheel.name = name;
      wheel.rotation.z = Math.PI / 2;
      pivot.position.x = name.endsWith('l') ? -0.7 : 0.7;
      spin.add(wheel);
      pivot.add(spin);
      target.root.add(pivot);
      return wheel;
    });
    const size = (w: THREE.Object3D) => new THREE.Box3().setFromObject(w).getSize(new THREE.Vector3());
    PART_DRAWERS[PART_SLOTS.ARCHES].apply(target, ARCHES.WIDE);
    for (const w of wheels) {
      const { x, y, z } = size(w);
      expect(x).toBeCloseTo(0.26 * ARCH_TYRE_WIDEN, 5);
      expect(y).toBeCloseTo(0.63, 5);
      expect(z).toBeCloseTo(0.63, 5);
    }
    PART_DRAWERS[PART_SLOTS.ARCHES].apply(target, null);
    for (const w of wheels) expect(size(w).x).toBeCloseTo(0.26, 5);
  });

  // the flare hangs on the body, which the suspension drops while the wheels stay (render/body-motion.ts)
  const rideHeights = Object.entries({ stock: 0, ...RIDE_OFFSET_M });
  it.each(VEHICLES.filter(v => kitOf(v)).flatMap(spec => rideHeights.map(([ride, m]) => ({ spec, ride, m }))))(
    '$spec.id, $ride: the wide arches clear the tyre (#1991)',
    ({ spec, m }) => {
      const { target, body } = carWith(),
        kit = kitOf(spec)!;
      body.position.y = m; // as BodyMotion holds it
      PART_DRAWERS[PART_SLOTS.ARCHES].apply({ ...target, modelId: spec.id, kit, rideOffsetM: m }, ARCHES.WIDE);
      const flare = body.getObjectByName('body_kit_paint') as THREE.Mesh;
      flare.updateWorldMatrix(true, false);
      const at = new THREE.Vector3(),
        position = flare.geometry.getAttribute('position');
      let nearest = Infinity;
      for (let i = 0; i < position.count; i++) {
        at.fromBufferAttribute(position, i).applyMatrix4(flare.matrixWorld);
        const axle = at.z < 0 ? kit.wheels.front : kit.wheels.rear;
        nearest = Math.min(nearest, Math.hypot(at.z - axle.z, at.y - kit.wheels.y) - kit.wheels.radius);
      }
      // nothing of the flare comes inside the tyre's round, nor more than a hand above it
      expect(nearest).toBeGreaterThan(0.03);
      expect(nearest).toBeLessThan(0.06);
    },
  );
});
