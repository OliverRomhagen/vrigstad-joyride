import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { glassByRays, sideSpanByRays } from '../../../../src/game/render/paint-decals';

// a box from y0 to y1, its face toward the car's right at x
function box(x: number, y0: number, y1: number) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, y1 - y0, 2));
  m.position.set(x - 0.1, (y0 + y1) / 2, 0);
  return m;
}

// a car side: a painted door from 0 to 1 m, with whatever stands in front of it
function side(inFront: THREE.Mesh[], frameToWorld = new THREE.Matrix4()) {
  const car = new THREE.Group(),
    door = box(0.8, 0, 1);
  car.add(door, ...inFront);
  car.applyMatrix4(frameToWorld);
  car.updateMatrixWorld(true);
  return sideSpanByRays([door, ...inFront], new Set([door]), frameToWorld);
}

describe('sideSpanByRays (where a side shows paint, for the rally number)', () => {
  it('leaves out the paint a sill hides', () => {
    const span = side([box(0.85, 0, 0.3)])(0, 1)!;
    expect(span.low).toBeGreaterThan(0.3);
    expect(span.low).toBeLessThan(0.33);
    expect(span.high).toBeGreaterThan(0.97);
  });

  it('runs across a thin strip of trim, and takes the longer part past a wide one', () => {
    expect(side([box(0.85, 0.5, 0.53)])(0, 1)!.low).toBeLessThan(0.03); // trim: one stretch, top to bottom
    const split = side([box(0.85, 0.3, 0.45)])(0, 1)!; // wide: 0.45 to 1 beats 0 to 0.3
    expect(split.low).toBeGreaterThan(0.45);
  });

  it('runs across a thin strip wherever it sits on the rays', () => {
    for (const y of [0.5, 0.51]) expect(side([box(0.85, y, y + 0.03)])(0, 1)!.low).toBeLessThan(0.03); // one ray step apart
  });

  it('measures in the car’s frame wherever the car stands', () => {
    const moved = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(30, 2, -12),
      span = side([box(0.85, 0, 0.3)], moved)(0, 1)!;
    expect(span.low).toBeGreaterThan(0.3);
    expect(span.low).toBeLessThan(0.33);
  });

  it('finds nothing where no paint shows', () => {
    expect(side([box(0.85, 0, 1)])(0, 1)).toBeNull();
  });
});

// a flat panel, 2 m square, lying level at height y, from z0 to z1 along the car (one-sided, as a model's panels are)
function sheet(y: number, z0: number, z1: number, side: THREE.Side = THREE.FrontSide) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, z1 - z0), new THREE.MeshBasicMaterial({ side }));
  m.rotation.x = -Math.PI / 2; // facing up
  m.position.set(0, y, (z0 + z1) / 2);
  return m;
}

// a body panel at 1 m under the projector, with a window laid over the front half, the windows' top under a roof over the back,
// and a roof edge dipping inside the windows' box with no glass over it, as the Saab's does where it meets the windscreen
function cabin(frameToWorld = new THREE.Matrix4()) {
  const car = new THREE.Group(),
    window = sheet(1.004, -1, 0, THREE.DoubleSide), // glass laid 4 mm over the paint, as a model's glass hull is
    under = sheet(1.15, 0.3, 1, THREE.DoubleSide), // the top of the windows, under the roof
    paint = [sheet(1, -1, 1), sheet(1.2, 0.3, 1), sheet(1.1, 0, 0.3)];
  car.add(window, under, ...paint);
  car.applyMatrix4(frameToWorld);
  car.updateMatrixWorld(true);
  return glassByRays([window, under], paint, frameToWorld)!;
}

describe('glassByRays (where a decal lies under a window)', () => {
  const up = new THREE.Vector3(0, 1, 0);

  it('covers the paint under a window, even one laid on it', () => {
    expect(cabin().covers(new THREE.Vector3(0, 1, -0.5), up)).toBe(true);
  });

  it('leaves the paint with no glass over it, inside the windows’ box or past it', () => {
    const glass = cabin();
    expect(glass.covers(new THREE.Vector3(0, 1.1, 0.15), up)).toBe(false); // the roof's edge, inside the box
    expect(glass.covers(new THREE.Vector3(0, 1.2, 0.5), up)).toBe(false); // the roof, over the windows' top
    expect(glass.covers(new THREE.Vector3(0, 1, 2), up)).toBe(false); // past the windows
  });

  it('leaves the paint where the body lies over the glass', () => {
    const glassOver = sheet(1.02, -1, 1, THREE.DoubleSide),
      trim = sheet(1.04, -1, 1);
    glassOver.updateMatrixWorld(true);
    trim.updateMatrixWorld(true);
    expect(glassByRays([glassOver], [trim], new THREE.Matrix4())!.covers(new THREE.Vector3(0, 1, 0), up)).toBe(false);
    expect(glassByRays([glassOver], [], new THREE.Matrix4())!.covers(new THREE.Vector3(0, 1, 0), up)).toBe(true);
  });

  it('tests along a side projector’s way', () => {
    const pane = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 0.3),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
    );
    pane.rotation.y = Math.PI / 2; // a side window, facing the car's right
    pane.position.set(0.904, 1.15, 0);
    pane.updateMatrixWorld(true);
    const glass = glassByRays([pane], [], new THREE.Matrix4()),
      right = new THREE.Vector3(1, 0, 0);
    expect(glass!.covers(new THREE.Vector3(0.9, 1.15, 0), right)).toBe(true); // the door under the window
    expect(glass!.covers(new THREE.Vector3(0.9, 0.5, 0), right)).toBe(false); // below it
  });

  it('measures in the car’s frame wherever the car stands', () => {
    const glass = cabin(new THREE.Matrix4().makeRotationY(Math.PI).setPosition(30, 2, -12));
    expect(glass.covers(new THREE.Vector3(0, 1, -0.5), up)).toBe(true);
    expect(glass.covers(new THREE.Vector3(0, 1.1, 0.15), up)).toBe(false);
  });

  it('holds the windows’ box, and is null with no windows', () => {
    expect(cabin().box.min.z).toBeCloseTo(-1);
    expect(glassByRays([], [sheet(1, -1, 1)], new THREE.Matrix4())).toBeNull();
  });
});
