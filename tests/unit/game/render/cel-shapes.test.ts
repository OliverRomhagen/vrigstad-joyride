import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CelBlades, CelRing, steppedShare } from '#game/render/cel-shapes';

const STEP = 1 / 12;

describe('steppedShare (render/cel-shapes.ts)', () => {
  it('jumps a step at a time: 0 on the first step, 1 on the last, and nothing between', () => {
    expect(steppedShare(0, 3)).toBe(0);
    expect(steppedShare(STEP * 0.9, 3)).toBe(0);
    expect(steppedShare(STEP * 1.1, 3)).toBe(0.5);
    expect(steppedShare(STEP * 2.5, 3)).toBe(1);
    expect(steppedShare(STEP * 10, 3)).toBe(1);
  });

  it('is at its end at once for a thing of one step', () => {
    expect(steppedShare(0, 1)).toBe(1);
  });
});

// the nearest and farthest a mesh's points lie from its middle, in its plane
const radii = (mesh: THREE.Mesh) => {
  const pos = mesh.geometry.getAttribute('position'),
    r: number[] = [];
  for (let i = 0; i < pos.count; i++) r.push(Math.hypot(pos.getX(i), pos.getY(i), pos.getZ(i)));
  return [Math.min(...r), Math.max(...r)];
};

describe('CelRing (render/cel-shapes.ts)', () => {
  it('draws its ink before its bands, and starts unseen', () => {
    const scene = new THREE.Scene(),
      ring = new CelRing(scene, {
        bands: [
          { from: 0.7, to: 0.8, colour: '#b8ff6a' },
          { from: 0.8, to: 1, colour: '#3fd14a' },
        ],
        lying: true,
      });
    expect(ring.root.visible).toBe(false);
    expect(ring.root.children).toHaveLength(3); // the ink and two bands
    const [ink, ...bands] = ring.root.children as THREE.Mesh[];
    for (const b of bands) expect(b.renderOrder).toBeGreaterThan(ink.renderOrder);
  });

  it('inks only outside its last band, 7 % of its radius, so a see-through ring shows no ink through its bands', () => {
    const ring = new CelRing(new THREE.Scene(), {
        bands: [
          { from: 0.7, to: 0.8, colour: '#b8ff6a' },
          { from: 0.8, to: 1, colour: '#3fd14a' },
        ],
        lying: true,
      }),
      [inner, outer] = radii(ring.root.children[0] as THREE.Mesh);
    expect(inner).toBeCloseTo(1);
    expect(outer).toBeCloseTo(1.07);
  });

  it('keeps its ink no wider than it is told at its widest', () => {
    const ring = new CelRing(new THREE.Scene(), {
        bands: [{ from: 0.8, to: 1, colour: '#9cb43c' }],
        lying: true,
        inkMaxM: 0.12,
        widestM: 3,
      }),
      [inner, outer] = radii(ring.root.children[0] as THREE.Mesh);
    expect((outer - inner) * 3).toBeCloseTo(0.12);
  });
});

describe('CelBlades (render/cel-shapes.ts)', () => {
  it('draws a blade for the steps it lives, and no longer', () => {
    const scene = new THREE.Scene(),
      blades = new CelBlades(scene, 8),
      drawn = () => (scene.children.find(c => c instanceof THREE.InstancedMesh) as THREE.InstancedMesh).count,
      white = new THREE.Color(1, 1, 1);
    blades.add(0, 0, 0, 0, 0, 0, 1, 0.25, 0.045, 2, [white]);
    blades.update(0);
    expect(drawn()).toBe(1);
    blades.update(STEP * 1.5);
    expect(drawn()).toBe(1);
    blades.update(STEP * 2.01);
    expect(drawn()).toBe(0);
  });

  it('keeps a riding blade where it was from the point it rides, as that point moves', () => {
    const scene = new THREE.Scene(),
      blades = new CelBlades(scene, 8),
      mesh = scene.children.find(
        c => c instanceof THREE.InstancedMesh && c.material.side !== THREE.BackSide,
      ) as THREE.InstancedMesh,
      barrel = { x: 1, y: 2, z: 3 },
      at = new THREE.Vector3(),
      m = new THREE.Matrix4();
    blades.add(0, 1.5, 2, 3, 0, 0, 1, 0.25, 0.045, 2, [new THREE.Color()], 0, barrel);
    barrel.x = 11; // the gun moved 10 m east
    blades.update(STEP * 0.5);
    mesh.getMatrixAt(0, m);
    expect(at.setFromMatrixPosition(m).x).toBeCloseTo(11.5);
  });

  it('turns a riding blade with the way its barrel points, keeping its place and angle on it', () => {
    const scene = new THREE.Scene(),
      blades = new CelBlades(scene, 8),
      mesh = scene.children.find(
        c => c instanceof THREE.InstancedMesh && c.material.side !== THREE.BackSide,
      ) as THREE.InstancedMesh,
      barrel = { x: 0, y: 0, z: 0 },
      dir = { x: 0, y: 0, z: -1 }, // the gun points north
      at = new THREE.Vector3(),
      q = new THREE.Quaternion(),
      m = new THREE.Matrix4();
    blades.add(0, 0, 0, -0.5, 0, 0, -1, 0.25, 0.045, 2, [new THREE.Color()], 0, barrel, dir);
    dir.x = 1; // the gun swung to point east
    dir.z = 0;
    blades.update(STEP * 0.5);
    mesh.getMatrixAt(0, m);
    m.decompose(at, q, new THREE.Vector3());
    expect(at.x).toBeCloseTo(0.5);
    expect(at.z).toBeCloseTo(0);
    const along = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    expect(along.x).toBeCloseTo(1);
  });

  it('keeps a riding blade where it was on a barrel pointing north, as the aim moves a hair (#3106)', () => {
    const scene = new THREE.Scene(),
      blades = new CelBlades(scene, 8),
      mesh = scene.children.find(
        c => c instanceof THREE.InstancedMesh && c.material.side !== THREE.BackSide,
      ) as THREE.InstancedMesh,
      barrel = { x: 0, y: 0, z: 0 },
      dir = { x: 0, y: 0, z: -1 }, // north: where turning +z onto the barrel by the shortest way picks any roll
      at = new THREE.Vector3(),
      m = new THREE.Matrix4();
    blades.add(0, 0.1, 0, 0, 0, 0, -1, 0.25, 0.045, 2, [new THREE.Color()], 0, barrel, dir); // a blade 10 cm to the east
    for (const [x, y] of [
      [0.001, 0],
      [-0.001, 0],
      [0, 0.001],
      [0.001, -0.001],
    ]) {
      const l = Math.hypot(x, y, 1);
      dir.x = x / l;
      dir.y = y / l;
      dir.z = -1 / l;
      blades.update(STEP * 0.5);
      mesh.getMatrixAt(0, m);
      at.setFromMatrixPosition(m);
      expect(at.x).toBeCloseTo(0.1, 2);
      expect(at.y).toBeCloseTo(0, 2);
    }
  });

  it('takes away only the blades of whoever it is asked to end', () => {
    const scene = new THREE.Scene(),
      blades = new CelBlades(scene, 8),
      drawn = () => (scene.children.find(c => c instanceof THREE.InstancedMesh) as THREE.InstancedMesh).count,
      you = {},
      them = {},
      c = [new THREE.Color()];
    blades.add(0, 0, 0, 0, 0, 0, 1, 0.25, 0.045, 2, c, 0, null, null, you);
    blades.add(0, 0, 0, 0, 0, 0, 1, 0.25, 0.045, 2, c, 0, null, null, them);
    blades.end(you);
    blades.update(0);
    expect(drawn()).toBe(1);
  });

  it('rims its blades in the colour it is given', () => {
    const scene = new THREE.Scene(),
      ink = new THREE.Color(0.1, 0.1, 0.2);
    new CelBlades(scene, 8, 4, ink);
    const rims = scene.children.find(
      c => c instanceof THREE.InstancedMesh && c.material.side === THREE.BackSide,
    ) as THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
    expect(rims.material.color.equals(ink)).toBe(true);
  });

  it('flies a spark along its way and lets it fall', () => {
    const scene = new THREE.Scene(),
      blades = new CelBlades(scene, 8),
      mesh = scene.children.find(
        c => c instanceof THREE.InstancedMesh && c.material.side !== THREE.BackSide,
      ) as THREE.InstancedMesh,
      at = new THREE.Vector3(),
      m = new THREE.Matrix4();
    blades.add(0, 0, 0, 0, 1, 0, 0, 0.2, 0.03, 3, [new THREE.Color()], 4);
    blades.update(0.1);
    mesh.getMatrixAt(0, m);
    at.setFromMatrixPosition(m);
    expect(at.x).toBeCloseTo(0.4);
    expect(at.y).toBeCloseTo(-0.049);
    blades.update(0.1, true); // less motion asked for: it stays where it was made
    mesh.getMatrixAt(0, m);
    expect(at.setFromMatrixPosition(m).x).toBeCloseTo(0);
  });
});
