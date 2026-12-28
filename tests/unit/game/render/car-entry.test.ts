import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { CarEntry, doorTurn, fitDoor } from '#game/render/car-entry';
import type { RenderedCar } from '#game/render/car-meshes';
import { cutDoor } from '#game/render/door-cut';
import type { Person } from '#game/render/models';
import { DoorKind, type DoorOutline } from '#game/render/vehicle-registry';
import { DOOR_OPEN_RAD, DOOR_SHUT_S } from '#game/sim/car-entry';

// the simple Volvo's cabin, as cockpit.ts reads it from its profile (models.ts): its glass from the windscreen's foot back
const VOLVO_CABIN = { halfW: 0.78, belt: 0.97, roof: 1.48, front: -0.9, rear: 2.1 };
const VOLVO_WIDTH_M = 1.74;
// a model's own driver's door, as the registry gives it, on a car the simple Volvo's size
const OWN_DOOR: DoorOutline = {
  kind: DoorKind.SWING,
  front: -0.8,
  rear: 0.2,
  sill: 0.3,
  belt: 0.97,
  top: 1.4,
  pillarFoot: -0.8,
  pillarTop: -0.4,
};

// counted, to tell when the door is cut
vi.mock('#game/render/door-cut', async importOriginal => {
  const real = await importOriginal<typeof import('#game/render/door-cut')>();
  return { ...real, cutDoor: vi.fn(real.cutDoor) };
});

// the box person's limbs at their pivots (person-body.ts), without its look
function person(): Person {
  const g = new THREE.Group() as Person,
    limb = (x: number, y: number) => {
      const m = new THREE.Mesh();
      m.position.set(x, y, 0);
      g.add(m);
      return m;
    };
  g.legs = [limb(-0.13, 0.8), limb(0.13, 0.8)];
  g.arms = [limb(-0.33, 1.42), limb(0.33, 1.42)];
  g.blob = new THREE.Mesh();
  g.add(g.blob);
  return g;
}

describe('fitDoor', () => {
  const fit = fitDoor(VOLVO_CABIN, VOLVO_WIDTH_M);

  it('hangs the driver’s door on the left, just outside the body, behind the windscreen, from under the sills to the roof', () => {
    expect(fit.hingeX).toBeLessThan(-VOLVO_WIDTH_M / 2);
    expect(fit.hingeX).toBeGreaterThan(-VOLVO_WIDTH_M / 2 - 0.05);
    expect(fit.hingeZ).toBeGreaterThan(VOLVO_CABIN.front);
    expect(fit.hingeZ + fit.lengthM).toBeLessThan((VOLVO_CABIN.front + VOLVO_CABIN.rear) / 2); // a front door
    expect(fit.lengthM).toBeCloseTo(1.05);
    expect(fit.sillY).toBeLessThan(fit.beltY);
    expect(fit.beltY).toBe(VOLVO_CABIN.belt);
    expect(fit.topY).toBeGreaterThan(fit.beltY);
    expect(fit.topY).toBeLessThan(VOLVO_CABIN.roof);
  });

  it('keeps a short cabin’s door ahead of its rear', () => {
    const short = fitDoor({ ...VOLVO_CABIN, rear: 0.9 }, VOLVO_WIDTH_M);
    expect(short.lengthM).toBeCloseTo(0.45 * 1.8);
  });

  it('seats the driver on the left inside the car, and stands you in the opening behind the open door', () => {
    expect(fit.seatX).toBeLessThan(0);
    expect(fit.seatX).toBeGreaterThan(fit.hingeX);
    expect(fit.seatZ).toBeGreaterThan(fit.hingeZ);
    expect(fit.seatY).toBeLessThan(0);
    // the open door runs from the hinge out and back; the opening is behind it, between it and the car
    const turn = doorTurn(1),
      edgeX = fit.hingeX + fit.lengthM * Math.sin(turn),
      edgeZ = fit.hingeZ + fit.lengthM * Math.cos(turn);
    expect(turn).toBeCloseTo(-DOOR_OPEN_RAD);
    expect(edgeX).toBeLessThan(fit.hingeX); // swung out, to the left
    expect(fit.openingX).toBeLessThan(fit.hingeX);
    expect(fit.openingX).toBeGreaterThan(edgeX);
    const doorZAtOpening = fit.hingeZ + ((fit.openingX - fit.hingeX) / (edgeX - fit.hingeX)) * (edgeZ - fit.hingeZ);
    expect(fit.openingZ).toBeGreaterThan(doorZAtOpening);
  });
});

function world(outline: DoorOutline | null = null) {
  const body = new THREE.Mesh(),
    mesh = new THREE.Group();
  mesh.add(body);
  const car = { x: 0, z: 0, h: 0, v: 0, type: 'volvo', color: '#27406b', mesh, body } as unknown as RenderedCar,
    me = person();
  me.position.set(-2, 0, 0); // beside the driver's door
  let driving = false,
    out: RenderedCar | null = null,
    seatView = false,
    nearby = false;
  const entry = new CarEntry({
    person: () => me,
    driven: () => (driving ? car : null),
    steppedOutOf: () => out,
    body: c => c.body,
    cabin: () => VOLVO_CABIN,
    widthM: () => VOLVO_WIDTH_M,
    fitKey: c => c.type,
    outline: () => outline,
    near: () => (nearby ? car : null),
    driverView: () => seatView,
    calm: () => false,
  });
  const door = () => body.getObjectByName('driver-door');
  return {
    car,
    me,
    entry,
    door,
    getIn() {
      driving = true;
      me.visible = false; // as the game hides you (Actions.enterCar)
    },
    getOut(stepped = true) {
      driving = false;
      out = stepped ? car : null;
      me.visible = true;
    },
    set seatView(on: boolean) {
      seatView = on;
    },
    set nearby(on: boolean) {
      nearby = on;
    },
  };
}

// runs the climb's frames for `s` seconds
const run = (entry: CarEntry, s: number, dt = 1 / 60) => {
  for (let t = 0; t < s - 1e-9; t += dt) entry.frame(dt);
};

describe('CarEntry', () => {
  it('opens the door on getting in, shows you climbing through it, and shuts it and hides you in the seat', () => {
    const w = world();
    w.entry.frame(0);
    expect(w.entry.state).toBeNull();
    w.getIn();
    run(w.entry, 0.1);
    expect(w.entry.state).toMatchObject({ mode: 'enter' });
    expect(w.entry.state!.doorOpen).toBeGreaterThan(0);
    expect(w.door()?.visible).toBe(true);
    expect(w.me.visible).toBe(true); // still outside, on the way in
    run(w.entry, DOOR_SHUT_S);
    expect(w.entry.state).toBeNull();
    expect(w.door()).toBeUndefined(); // only there while it swings
    expect(w.me.visible).toBe(false);
  });

  it('climbs out to where the game stood you when you step out, and shows you there once the door shuts', () => {
    const w = world();
    w.getIn();
    run(w.entry, 1);
    w.getOut();
    run(w.entry, 0.05);
    expect(w.entry.state).toMatchObject({ mode: 'exit' });
    expect(w.me.visible).toBe(false); // still in the seat
    run(w.entry, 1);
    expect(w.entry.state).toBeNull();
    expect(w.me.visible).toBe(true);
    expect(w.me.blob.visible).toBe(true);
  });

  it('opens no door when you leave the car without stepping out: busted, or sent back to Torget', () => {
    const w = world();
    w.getIn();
    run(w.entry, 1);
    w.getOut(false);
    run(w.entry, 0.05);
    expect(w.entry.state).toBeNull();
  });

  it('ends the climb at once when the car drives off, and leaves no body standing by the road', () => {
    const w = world();
    w.getIn();
    run(w.entry, 0.05);
    w.car.v = 8;
    w.car.x = 4;
    run(w.entry, 0.05);
    expect(w.entry.state).toBeNull();
    expect(w.me.visible).toBe(false);
    expect(w.door()).toBeUndefined();
  });

  it('draws nothing from the driver’s seat', () => {
    const w = world();
    w.seatView = true;
    w.getIn();
    run(w.entry, 0.1);
    expect(w.entry.state).toBeNull();
    expect(w.me.visible).toBe(false);
  });

  it('swings the model’s own door, and gives the car its whole body back once it shuts', () => {
    const w = world({
        ...{
          kind: DoorKind.SWING,
          front: -0.8,
          rear: 0.2,
          sill: 0.3,
          belt: 0.97,
          top: 1.4,
          pillarFoot: -0.8,
          pillarTop: -0.4,
        },
      }),
      whole = new THREE.BoxGeometry(1.7, 1.2, 4.5).translate(0, 0.9, 0),
      shell = new THREE.Mesh(whole);
    shell.name = 'body';
    w.car.body.add(shell);
    const ink = new THREE.LineSegments(); // the toon style's lines, of the whole body
    shell.add(ink);
    w.getIn();
    run(w.entry, 0.2);
    expect(shell.geometry).not.toBe(whole); // a hole where the door was
    expect(ink.parent).toBeNull(); // or the shut door's outline would stay drawn
    const lining = shell.children.find(o => o instanceof THREE.Mesh)!,
      liningInk = new THREE.LineSegments(); // as the style gives every mesh, in the render after it first shows
    lining.add(liningInk);
    w.entry.frame(1 / 60);
    expect(liningInk.parent).toBeNull(); // the door's parts draw those edges already
    const part = w.door()!.getObjectByName('body') as THREE.Mesh;
    // its rear edge is out to the left of the car, its front edge still in the side
    w.car.mesh.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(part, true);
    expect(box.min.x).toBeLessThan(-1.5);
    expect(box.max.x).toBeCloseTo(-0.85, 1);
    const cutOnce = shell.geometry;
    run(w.entry, DOOR_SHUT_S);
    expect(shell.geometry).toBe(whole);
    expect(w.door()).toBeUndefined();
    expect(shell.children).toEqual([ink]);
    w.getOut();
    run(w.entry, 0.1);
    expect(shell.geometry).toBe(cutOnce); // cut once, kept for the next climb
  });

  it('cuts the door of the car you walk up to, a mesh it crosses a frame, so getting in cuts nothing', () => {
    const w = world(OWN_DOOR),
      shells = [0.9, 1.1].map(y => new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.2, 4.5).translate(0, y, 0))),
      wiper = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1).translate(0.6, 1, -1)); // on the right, nowhere near the door
    w.car.body.add(...shells, wiper);
    const wholes = shells.map(s => s.geometry),
      cuts = vi.mocked(cutDoor);
    cuts.mockClear();
    w.entry.frame(0);
    expect(cuts).not.toHaveBeenCalled(); // not near it
    w.nearby = true;
    // the car's body they hang on, which has no shape, and the wiper go with the first shell: they miss the door
    for (const calls of [3, 4, 4]) {
      w.entry.frame(1 / 60);
      expect(cuts).toHaveBeenCalledTimes(calls);
    }
    w.getIn();
    run(w.entry, 0.2);
    expect(cuts).toHaveBeenCalledTimes(4);
    for (const [i, shell] of shells.entries()) expect(shell.geometry).not.toBe(wholes[i]); // the door is open in each
  });
});
