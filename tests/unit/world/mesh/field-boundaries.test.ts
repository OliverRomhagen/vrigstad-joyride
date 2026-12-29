import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PlotBoundaries } from '#world/mesh/plot-boundaries';
import { BoundaryKind, type BoundaryRun, HEIGHT_M } from '#world/plot-boundaries';

const run = (kind: BoundaryKind, p: number[]): BoundaryRun => ({
  kind,
  p,
  heightM: HEIGHT_M[kind],
  variant: 0,
  key: 'field:0:0',
  inward: 1,
});
const slope = (x: number) => x / 10;
/** the box round a mesh's vertices */
function boxOf(meshes: readonly THREE.Mesh[]) {
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity];
  for (const { geometry } of meshes) {
    const p = geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++)
      [p.getX(i), p.getY(i), p.getZ(i)].forEach((v, k) => {
        expect(Number.isFinite(v)).toBe(true);
        lo[k] = Math.min(lo[k], v);
        hi[k] = Math.max(hi[k], v);
      });
  }
  return { lo, hi };
}

describe('the models along the fields (#305)', () => {
  for (const [name, kind, perM, topM] of [
    ['stone wall', BoundaryKind.FIELD_WALL, 45, 1.1],
    ['roundpole fence', BoundaryKind.ROUNDPOLE, 30, 1.6],
  ] as const)
    it(`builds a ${name} on the field's side of its line, following the ground, with no panel to knock off`, () => {
      const draw = new PlotBoundaries([run(kind, [10, 5, 60, 5])], { groundAt: slope });
      const { lo, hi } = boxOf(draw.meshes);
      expect(lo[0]).toBeGreaterThan(10 - 0.3);
      expect(hi[0]).toBeLessThan(60 + 0.3);
      expect(lo[2]).toBeGreaterThan(5 - 0.2); // inward 1 is to the right of +x: +z
      expect(hi[2]).toBeLessThan(5 + 2); // a fallen stone lies furthest in
      expect(lo[1]).toBeGreaterThan(slope(10) - 0.35); // sunk a little into the ground where it is lowest
      expect(hi[1]).toBeGreaterThan(slope(60) + 0.8);
      expect(hi[1]).toBeLessThan(slope(60) + topM);
      draw.update(30, 5);
      expect(draw.triangles / 50).toBeLessThan(perM);
      expect(draw.panels).toEqual([]);
      draw.dispose();
    });

  it("draws a two-rail run (Slättsjön's, #2602) as single posts and two level rails, lower than the slanted fence", () => {
    const flat = () => 0,
      slanted = new PlotBoundaries([run(BoundaryKind.ROUNDPOLE, [10, 5, 60, 5])], { groundAt: flat }),
      railed = new PlotBoundaries([{ ...run(BoundaryKind.ROUNDPOLE, [10, 5, 60, 5]), twoRail: true, heightM: 1 }], {
        groundAt: flat,
      });
    const { lo, hi } = boxOf(railed.meshes);
    expect(lo[0]).toBeGreaterThan(10 - 0.3);
    expect(hi[0]).toBeLessThan(60 + 0.3);
    expect(hi[1]).toBeLessThan(1.25);
    expect(hi[1]).toBeGreaterThan(0.9);
    railed.update(30, 5);
    slanted.update(30, 5);
    expect(railed.triangles).toBeLessThan(slanted.triangles / 3);
    expect(railed.panels).toEqual([]);
  });

  it('is closed: seen from any side, along it or over a fallen stone, no face shows its back', () => {
    const draw = new PlotBoundaries([run(BoundaryKind.FIELD_WALL, [10, 5, 60, 5])], { groundAt: () => 0 });
    const [{ geometry }] = draw.meshes,
      mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })),
      ray = new THREE.Raycaster();
    let [rays, backs] = [0, 0];
    for (let x = 10.05; x < 60; x += 0.35)
      for (let turn = 0; turn < 2 * Math.PI; turn += Math.PI / 8)
        for (const up of [0.15, 0.6, 2])
          for (const across of [-0.29, 0, 0.29]) {
            // towards a point in the wall (its line is at z 5, its middle 0.45 m into the field), out to its upper stones' faces
            const target = new THREE.Vector3(x, 0.7, 5.45 + across),
              from = new THREE.Vector3(Math.cos(turn), up, Math.sin(turn)).multiplyScalar(60).add(target);
            ray.set(from, target.sub(from).normalize());
            const [hit] = ray.intersectObject(mesh);
            if (!across) expect(hit).toBeDefined();
            rays++;
            if (hit && hit.face!.normal.dot(ray.ray.direction) > 0) backs++;
          }
    // the stones' uneven edges leave a centimetre or two here and there
    expect(backs / rays).toBeLessThan(0.005);
    draw.dispose();
  });

  it('draws a long line in the chunks it runs through, so each is culled on its own', () => {
    const draw = new PlotBoundaries([run(BoundaryKind.FIELD_WALL, [10, 5, 740, 5])], { groundAt: () => 0 });
    expect(draw.meshes).toHaveLength(2 * 3); // every stone, and the shell
    for (const m of draw.meshes) expect(m.geometry.boundingSphere!.radius).toBeLessThan(130);
    draw.dispose();
  });

  it('casts the roundpole fence’s shadow from its posts only, as its rails are about a shadow texel wide', () => {
    const draw = new PlotBoundaries([run(BoundaryKind.ROUNDPOLE, [10, 5, 60, 5])], { groundAt: () => 0 });
    expect(draw.meshes).toHaveLength(2);
    const [posts, rails] = [draw.meshes.find(m => m.castShadow)!, draw.meshes.find(m => !m.castShadow)!];
    expect(boxOf([posts]).hi[1]).toBeGreaterThan(boxOf([rails]).hi[1] + 0.05); // the posts stand over the rails
    expect(rails.receiveShadow).toBe(true);
    draw.dispose();
  });

  it('shows a chunk’s wall as a plain shell until the camera is near, and holds the switch for 10 m', () => {
    // a wall in the 250 m chunk from the origin; the camera comes from the west, x metres from the chunk
    const draw = new PlotBoundaries([run(BoundaryKind.FIELD_WALL, [10, 5, 60, 5])], {
      groundAt: () => 0,
      wallNearM: 80,
    });
    const [near, far] = draw.meshes,
      stonesAt = (x: number) => {
        draw.update(x, 100);
        expect(far.visible).toBe(!near.visible);
        expect(far.castShadow && near.castShadow).toBe(true);
        return near.visible;
      };
    expect(near.visible).toBe(false); // before the first update
    const shell = draw.triangles;
    expect([-85, -79, -85, -89, -91, -85, -79].map(stonesAt)).toEqual([false, true, true, true, false, false, true]);
    expect(shell).toBeLessThan(draw.triangles / 5);
    // the two are the same size, but for a fallen stone lying in the field
    const [a, b] = [boxOf([near]), boxOf([far])];
    for (const k of [0, 1]) {
      expect(Math.abs(a.lo[k] - b.lo[k])).toBeLessThan(0.1);
      expect(Math.abs(a.hi[k] - b.hi[k])).toBeLessThan(0.1);
    }
    expect(Math.abs(a.lo[2] - b.lo[2])).toBeLessThan(0.1);
    draw.dispose();
  });

  it('builds the same wall twice from the same run', () => {
    const [a, b] = [0, 1].map(() => {
      const draw = new PlotBoundaries([run(BoundaryKind.FIELD_WALL, [0, 0, 20, 0])], { groundAt: () => 0 });
      return Array.from(draw.meshes[0].geometry.getAttribute('position').array);
    });
    expect(a).toEqual(b);
  });
});
