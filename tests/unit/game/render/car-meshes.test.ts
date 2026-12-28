import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { type LampState, lampsOff } from '#game/car-lamps';
import type { Car } from '#game/cars';
import type { RenderedCar } from '#game/render/car-meshes';
import { DECALS } from '#game/sim/paint-jobs';

// car-meshes.ts loads models.ts, which draws its blob shadow on a canvas as it loads: a 2D context that draws nothing
let CarMeshes: typeof import('#game/render/car-meshes').CarMeshes;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ CarMeshes } = await import('#game/render/car-meshes'));
});

/** CarMeshes with stubs for everything but the lamps: a car is only placed, never drawn. */
const blobs: THREE.Mesh[] = []; // every blob shadow made, in its parent as models.ts blob() puts it
function meshes(
  lampGeo: (type: string, end: 1 | -1) => THREE.BufferGeometry | null,
  bike?: { lift(c: Car): number; tilt(c: Car): THREE.Quaternion | null; shift(c: Car): THREE.Vector3 | null },
  sharesCarGeo: (paint: string) => boolean = () => true,
  decorate: () => void = () => {},
  model: THREE.Object3D | null = null, // the car's detailed model, which VehicleVisuals takes off the car as it goes
) {
  return new CarMeshes({
    scene: new THREE.Scene(),
    groundAt: () => 0,
    normalAt: () => new THREE.Vector3(0, 1, 0),
    carGeo: () => new THREE.BufferGeometry(),
    sharesCarGeo,
    lampGeo,
    carMat: () => new THREE.MeshBasicMaterial(),
    blob: (parent, w, l) => {
      const b = new THREE.Mesh();
      b.scale.set(w, 1, l);
      b.position.y = 0.06;
      parent.add(b);
      blobs.push(b);
      return b;
    },
    barGeo: new THREE.BufferGeometry(),
    barMat: new THREE.MeshBasicMaterial(),
    vehicleVisuals: {
      sync() {},
      attach: (c: RenderedCar) => model && c.mesh.add(model),
      dispose: () => model?.removeFromParent(),
      paint() {},
      decorate,
    } as never,
    bodyMotion: { add() {}, remove() {}, setRide() {} } as never,
    repainted: () => {},
    bike,
  });
}
const car = (type = 'volvo') =>
  ({ type, T: { suspension: {} }, color: '#fff', x: 0, z: 0, h: 0, wet: false, air: 0, parts: {} }) as unknown as Car;
const lit = (o: Partial<LampState>) => () => ({ ...lampsOff(), ...o });
const rearGeo = new THREE.BufferGeometry(),
  headGeo = new THREE.BufferGeometry(),
  byEnd = (_t: string, end: 1 | -1) => (end === 1 ? rearGeo : headGeo);
/** the car's rear lamp mesh, if it has one */
const lampOf = (c: RenderedCar) =>
  c.body.children.find(o => o instanceof THREE.Mesh && o.geometry === rearGeo) as THREE.Mesh | undefined;
const headOf = (c: RenderedCar) =>
  c.body.children.find(o => o instanceof THREE.Mesh && o.geometry === headGeo) as THREE.Mesh | undefined;

describe('CarMeshes.updateLamps (#304)', () => {
  it('adds no lamp mesh to a car whose lamps are dark', () => {
    const m = meshes(byEnd),
      c = m.attach(car(), undefined);
    m.updateLamps([c], lit({ head: 0.35, rear: 0.3 }));
    expect(lampOf(c)).toBeUndefined(); // the baked lamps do for dipped and position lights by day
  });

  it('lights the rear lamps red when braking, white when backing, and hides them again', () => {
    const m = meshes(byEnd),
      c = m.attach(car(), undefined);
    m.updateLamps([c], lit({ brake: 1 }));
    const lamp = lampOf(c)!;
    expect(lamp.visible).toBe(true);
    expect(headOf(c)).toBeUndefined(); // by day only the rear lamps change
    const brake = lamp.material as THREE.MeshBasicMaterial;
    expect(brake.color.r).toBeGreaterThan(brake.color.g * 5);
    expect(brake.toneMapped).toBe(false);
    m.updateLamps([c], lit({ reverse: 1 }));
    const reverse = lamp.material as THREE.MeshBasicMaterial;
    expect(reverse).not.toBe(brake);
    expect(reverse.color.b).toBeGreaterThan(0.8);
    m.updateLamps([c], lit({}));
    expect(lamp.visible).toBe(false);
    m.updateLamps([c], lit({ brake: 1 }));
    expect(c.body.children.filter(o => o instanceof THREE.Mesh)).toHaveLength(1); // reused, not added again
  });

  it('lights head and tail lamps in the dark, and puts them out at dawn', () => {
    const m = meshes(byEnd),
      c = m.attach(car(), undefined);
    m.updateLamps([c], lit({ head: 1, rear: 0.6 }));
    expect(headOf(c)?.visible).toBe(true);
    const tail = lampOf(c)!.material as THREE.MeshBasicMaterial;
    m.updateLamps([c], lit({ head: 1, rear: 0.6, brake: 1 }));
    expect((lampOf(c)!.material as THREE.MeshBasicMaterial).color.r).toBeGreaterThan(tail.color.r); // a brake light outshines the tail
    m.updateLamps([c], lit({ head: 0.35, rear: 0.3 }));
    expect(headOf(c)?.visible).toBe(false);
    expect(lampOf(c)?.visible).toBe(false);
  });

  it('shares its materials between cars, and blinks a wreck amber over a brake signal', () => {
    const m = meshes(byEnd),
      a = m.attach(car(), undefined),
      b = m.attach(car('saab'), undefined);
    m.updateLamps([a, b], lit({ brake: 1 }));
    expect(lampOf(a)!.material).toBe(lampOf(b)!.material);
    m.updateLamps([a], lit({ brake: 1, hazard: 1 }));
    const amber = lampOf(a)!.material as THREE.MeshBasicMaterial;
    expect(amber).not.toBe(lampOf(b)!.material);
    expect(amber.color.g).toBeGreaterThan(amber.color.b);
  });

  it('gives a far car with yellow headlights yellow lenses, lit and unlit (#1947)', () => {
    const m = meshes(byEnd),
      c = m.attach({ ...car(), parts: { headlights: 'yellow' } }, undefined),
      lens = () => headOf(c)!.material as THREE.MeshBasicMaterial;
    m.updateLamps([c], lit({ head: 0.35 }));
    const byDay = lens();
    expect(headOf(c)?.visible).toBe(true);
    expect(byDay).toBeInstanceOf(THREE.MeshLambertMaterial); // shaded by the scene: a parked car's lens doesn't glow at night
    expect(byDay.color.b).toBeLessThan(byDay.color.g / 2);
    m.updateLamps([c], lit({ head: 1 }));
    expect(lens()).toBeInstanceOf(THREE.MeshBasicMaterial);
    expect(lens().color.b).toBeLessThan(lens().color.g / 2);
    m.updateLamps([c], lit({ hazard: 1 }));
    expect(lens()).not.toBe(byDay); // a wreck still blinks amber
  });

  it('leaves a car showing its model, and a type without rear lamps, alone', () => {
    const m = meshes((t, end) => (t === 'traktor' ? null : byEnd(t, end))),
      modelled = m.attach(car(), undefined),
      tractor = m.attach(car('traktor'), undefined);
    modelled.body.visible = false; // its detailed model shows instead
    m.updateLamps([modelled, tractor], lit({ brake: 1 }));
    expect(lampOf(modelled)).toBeUndefined();
    expect(lampOf(tractor)).toBeUndefined();
  });
});

describe("a two-wheeler's blob shadow (#299)", () => {
  it('lies flat on the ground under a bike that leans and flies, about the size of the bike', () => {
    const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, 0, 0.6)), // nose up and leaning hard left
      m = meshes(byEnd, { lift: () => 1, tilt: c => (c.T.twoWheel ? tilt : null), shift: () => null }),
      bike = { ...car('crosser'), T: { suspension: {}, twoWheel: true } } as unknown as Car,
      c = m.attach(bike, undefined),
      shadow = blobs.at(-1)!;
    m.placeCar(c);
    c.mesh.updateMatrixWorld(true);
    const at = shadow.getWorldPosition(new THREE.Vector3()),
      up = new THREE.Vector3(0, 1, 0).applyQuaternion(shadow.getWorldQuaternion(new THREE.Quaternion())),
      size = shadow.getWorldScale(new THREE.Vector3());
    expect(c.mesh.position.y).toBe(1); // the bike a metre up...
    expect(at.y).toBeCloseTo(0.06, 5); // ...its shadow on the ground under it
    expect(at.x).toBeCloseTo(0, 5);
    expect(at.z).toBeCloseTo(0, 5);
    expect(up.y).toBeCloseTo(1, 5); // and flat
    expect(size.x).toBeLessThan(1.2); // a bike's width, shrunk as it flies
    expect(size.z).toBeLessThan(2.5);
  });

  it("is lifted by the game's airtime off a lip, not by its drawn arc as well, its shadow on the ground (#117 part 3)", () => {
    const tilt = new THREE.Quaternion(),
      m = meshes(byEnd, { lift: () => 1, tilt: c => (c.T.twoWheel ? tilt : null), shift: () => null }),
      bike = { ...car('crosser'), T: { suspension: {}, twoWheel: true } } as unknown as Car,
      c = m.attach(bike, undefined),
      shadow = blobs.at(-1)!;
    m.placeCar(c);
    expect(c.mesh.position.y).toBe(1); // on its own arc, off a crest
    c.air = 0.5;
    m.placeCar(c);
    c.mesh.updateMatrixWorld(true);
    expect(c.mesh.position.y).toBe(0.5); // off a lip: the game's air alone
    expect(shadow.getWorldPosition(new THREE.Vector3()).y).toBeCloseTo(0.06, 5);
  });

  it('stays under the bike in a wheelie, which turns about the rear tyre', () => {
    const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.6, 0, 0)),
      rear = new THREE.Vector3(0, 0, 0.74),
      shift = rear.clone().sub(rear.clone().applyQuaternion(tilt)), // as BikeRider.shift
      m = meshes(byEnd, { lift: () => 0, tilt: c => (c.T.twoWheel ? tilt : null), shift: () => shift }),
      bike = { ...car('crosser'), T: { suspension: {}, twoWheel: true } } as unknown as Car,
      c = m.attach(bike, undefined),
      shadow = blobs.at(-1)!;
    m.placeCar(c);
    c.mesh.updateMatrixWorld(true);
    expect(c.mesh.localToWorld(rear.clone()).distanceTo(rear)).toBeLessThan(1e-6); // the rear tyre stays where it was
    const at = shadow.getWorldPosition(new THREE.Vector3());
    expect(at.distanceTo(new THREE.Vector3(0, 0.06, 0))).toBeLessThan(1e-6); // and so does the shadow
  });
});

describe('CarMeshes and a colour mixed to order (#1044)', () => {
  const OWN = '#123456'; // a colour no car comes in: its stand-in body is the car's own
  const owns = (paint: string) => paint !== OWN;

  it('disposes the own body when the car is resprayed, and keeps a shared one', () => {
    const m = meshes(byEnd, undefined, owns),
      c = m.attach(car(), undefined),
      shared = c.body.geometry,
      sharedGone = vi.fn();
    shared.addEventListener('dispose', sharedGone);
    c.color = OWN;
    m.placeCar(c);
    const own = c.body.geometry,
      ownGone = vi.fn();
    own.addEventListener('dispose', ownGone);
    expect(sharedGone).not.toHaveBeenCalled();
    c.color = '#fff';
    m.placeCar(c);
    expect(ownGone).toHaveBeenCalledOnce();
  });

  it('disposes the own body when the car goes', () => {
    const m = meshes(byEnd, undefined, owns),
      c = m.attach(car(), undefined);
    c.color = OWN;
    m.placeCar(c);
    const gone = vi.fn();
    c.body.geometry.addEventListener('dispose', gone);
    m.detach(c);
    expect(gone).toHaveBeenCalledOnce();
  });

  it("redraws a striped car's stripes only when a respray turns them from light to dark", () => {
    const decorate = vi.fn(),
      m = meshes(byEnd, undefined, owns, decorate),
      c = m.attach({ ...car(), color: '#20304a', decal: DECALS.STRIPES } as Car, undefined);
    decorate.mockClear();
    c.color = '#3a2a1a'; // dark to dark, as a drag across the wheel passes: the same light stripes
    m.placeCar(c);
    expect(decorate).not.toHaveBeenCalled();
    c.color = '#f0e8d0'; // dark to light: dark stripes now
    m.placeCar(c);
    expect(decorate).toHaveBeenCalledOnce();
  });
});

describe('CarMeshes and what the renderer holds for a removed car (#2149)', () => {
  it('sends every mesh of the car its dispose event, and keeps the geometry and materials other cars share', () => {
    const model = new THREE.Group();
    model.add(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()));
    const m = meshes(byEnd, undefined, undefined, undefined, model),
      c = m.attach(car('polis'), 'xc70-police');
    m.updateLamps([c], lit({ brake: 1, head: 1 }));
    const all: THREE.Mesh[] = [],
      freed = new Set<THREE.Object3D>(),
      sharedGone = vi.fn();
    c.mesh.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      all.push(o);
      o.addEventListener('dispose', () => freed.add(o));
      o.geometry.addEventListener('dispose', sharedGone);
      o.material.addEventListener('dispose', sharedGone);
    });
    expect(all).toHaveLength(6); // the body, its blob shadow, the light bar, the rear and head lamps, and the model
    m.detach(c);
    expect(c.mesh.parent).toBeNull();
    expect(freed.size).toBe(all.length);
    expect(sharedGone).not.toHaveBeenCalled();
  });
});
