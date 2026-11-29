import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PlotBoundaries } from '../../../../src/world/mesh/plot-boundaries';
import { BoundaryKind, type BoundaryRun } from '../../../../src/world/plot-boundaries';

const run = (kind: BoundaryKind, p: number[]): BoundaryRun => ({
  kind,
  p,
  heightM: 1,
  variant: 0,
  key: 'p0',
  inward: 1,
});

describe('PlotBoundaries', () => {
  it('makes a slim hedge half as thick, keeping its inner face, and draws the chain-link fence with its own repeating mesh', () => {
    const slim = new PlotBoundaries([{ ...run(BoundaryKind.HEDGE, [0, 0, 2, 0]), slim: true }], { groundAt: () => 0 });
    const z = slim.meshes[0].geometry.getAttribute('position');
    const zs = Array.from({ length: z.count }, (_, i) => z.getZ(i));
    expect(Math.min(...zs)).toBeCloseTo(0.35, 6); // the room on the line's side
    expect(Math.max(...zs)).toBeCloseTo(0.7, 6);
    slim.dispose();
    const mesh = new PlotBoundaries([run(BoundaryKind.MESH, [0, 0, 2.5, 0])], { groundAt: () => 0 });
    const chain = mesh.meshes.find(m => m.material === mesh.materials.chain)!;
    // blended, so the wires fade to a haze with distance instead of vanishing under a test, and casting no shadow
    expect(mesh.materials.chain.transparent).toBe(true);
    expect(mesh.materials.chain.alphaTest).toBeLessThan(0.1);
    expect(chain.castShadow).toBe(false);
    expect(mesh.meshes.filter(m => m !== chain).every(m => m.castShadow)).toBe(true); // its posts and rail do
    const v = chain.geometry.getAttribute('uv');
    const vs = Array.from({ length: v.count }, (_, i) => v.getY(i));
    expect(Math.max(...vs)).toBeCloseTo((1 * 1 + 0.15) / 0.08, 6); // the mesh repeats up the fence, 8 cm a diamond
    mesh.dispose();
  });

  it('builds hedges and walls from boxes and fences from textured panels on posts, two meshes per 250 m chunk', () => {
    const draw = new PlotBoundaries(
      [
        run(BoundaryKind.HEDGE, [0, 0, 4.8, 0]), // two 2.4 m pieces of 5 faces: 20 triangles
        run(BoundaryKind.WALL, [0, 10, 1, 10]), // one 1 m piece: 10
        run(BoundaryKind.BOARD, [300, 0, 302.4, 0]), // one panel and a post at each end, in the next chunk: 2 + 2 × 10
        run(BoundaryKind.PICKET, [0, 20, 2, 20]), // the same: 22
      ],
      { groundAt: x => x / 100 },
    );
    expect(draw.meshes).toHaveLength(4);
    expect(draw.triangles).toBe(20 + 10 + 22 + 22);
    const position = draw.meshes[0].geometry.getAttribute('position');
    let lowest = Infinity;
    for (let i = 0; i < position.count; i++) lowest = Math.min(lowest, position.getY(i));
    expect(lowest).toBeCloseTo(-0.15, 6); // sunk below the ground at x = 0
    // the hedge along +x stands to its right, at z = 0 to 0.7: its outer face on the line
    let [zMin, zMax] = [Infinity, -Infinity];
    for (let i = 0; i < 6 * 5 * 2; i++)
      [zMin, zMax] = [Math.min(zMin, position.getZ(i)), Math.max(zMax, position.getZ(i))];
    expect(zMin).toBeCloseTo(0, 6);
    expect(zMax).toBeCloseTo(0.7, 6);
    expect(draw.meshes.every(m => m.castShadow)).toBe(true);
    // the panels are textured along the run: the picket fence's 2 m repeat 0.15 m apart, see-through between
    const panels = draw.meshes.filter(m => m.material === draw.materials.panels);
    expect(panels).toHaveLength(2);
    expect(draw.materials.panels.alphaTest).toBeGreaterThan(0);
    const uv = panels[0].geometry.getAttribute('uv');
    const us = Array.from({ length: uv.count }, (_, i) => uv.getX(i));
    expect(Math.max(...us)).toBeCloseTo(2 / 0.15, 6);
    draw.dispose();
  });

  it("takes a fence's panel out of its chunk as a mesh of its own, standing where it stood, and puts it back", () => {
    // a picket fence heading north-east, on ground that rises to the east, and a hedge, which has no panels
    const groundAt = (x: number) => 0.1 * x;
    const draw = new PlotBoundaries(
      [run(BoundaryKind.PICKET, [10, 10, 13, 7, 16, 4]), run(BoundaryKind.HEDGE, [0, 0, 4.8, 0])],
      { groundAt },
    );
    expect(draw.panels.length).toBe(4); // two 2.4 m pieces a stretch
    const panel = draw.panels[1],
      chunk = draw.meshes.find(m => m.material === draw.materials.panels)!,
      position = chunk.geometry.getAttribute('position'),
      before = Array.from(position.array);
    const object = draw.detach(1) as THREE.Mesh;
    expect(object).not.toBeNull();
    expect(draw.detach(1)).toBeNull(); // out already
    // placed as the physics props place it, at its foot and turned rotationY, its vertices are where they were
    object.position.set(panel.x, panel.baseY, panel.z);
    object.rotation.y = panel.rotationY;
    object.updateMatrixWorld();
    const local = object.geometry.getAttribute('position'),
      v = new THREE.Vector3(),
      drawn = Array.from({ length: 6 }, (_, k) => [before[18 + k * 3], before[19 + k * 3], before[20 + k * 3]]);
    for (let k = 0; k < 6; k++) {
      v.fromBufferAttribute(local, k).applyMatrix4(object.matrixWorld);
      expect([v.x, v.y, v.z].map(n => +n.toFixed(4))).toEqual(drawn[k].map(n => +n.toFixed(4)));
    }
    // its length lies along its own x, its foot at y 0
    const xs = Array.from({ length: 6 }, (_, k) => local.getX(k)),
      ys = Array.from({ length: 6 }, (_, k) => local.getY(k));
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(panel.lengthM, 4);
    expect(Math.min(...ys)).toBeCloseTo(0, 4);
    expect(Math.max(...ys)).toBeCloseTo(panel.heightM, 4);
    // the chunk draws nothing where it was, and the other panel as before
    const moved = Array.from(position.array);
    expect(new Set(moved.slice(18, 36).map((n, k) => `${k % 3}:${n}`)).size).toBe(3);
    expect(moved.slice(0, 18)).toEqual(before.slice(0, 18));
    const scene = new THREE.Scene();
    scene.add(object);
    expect(draw.reattach(1)).toBe(true);
    expect(Array.from(position.array)).toEqual(before);
    expect(object.parent).toBeNull();
    expect(draw.reattach(1)).toBe(false);
    draw.dispose();
  });

  it("takes a chain-link panel out with its top rail, so the rail doesn't hang in the air, and puts both back", () => {
    const draw = new PlotBoundaries([run(BoundaryKind.MESH, [0, 0, 2.5, 0])], { groundAt: () => 0 });
    expect(draw.panels.map(p => p.kind)).toEqual([BoundaryKind.MESH]);
    const chain = draw.meshes.find(m => m.material === draw.materials.chain)!,
      boxes = draw.meshes.find(m => m.material === draw.materials.boxes)!,
      before = [chain, boxes].map(m => Array.from(m.geometry.getAttribute('position').array));
    const object = draw.detach(0)!;
    const parts: THREE.Mesh[] = [];
    object.traverse(o => {
      if (o instanceof THREE.Mesh) parts.push(o);
    });
    expect(parts.map(m => m.material)).toEqual([draw.materials.chain, draw.materials.boxes]);
    expect(parts[0].castShadow).toBe(false); // as the chain-link in its chunk
    const rail = parts[1].geometry.getAttribute('position'),
      railYs = Array.from({ length: rail.count }, (_, k) => rail.getY(k));
    expect(Math.min(...railYs)).toBeGreaterThan(draw.panels[0].heightM - 0.1); // the rail, at the top
    // the posts stay in the chunk: only the rail's vertices moved
    const boxesNow = Array.from(boxes.geometry.getAttribute('position').array);
    const moved = boxesNow.filter((n, k) => n !== before[1][k]).length;
    expect(moved).toBeGreaterThan(0);
    expect(moved).toBeLessThanOrEqual(rail.count * 3);
    expect(draw.reattach(0)).toBe(true);
    expect([chain, boxes].map(m => Array.from(m.geometry.getAttribute('position').array))).toEqual(before);
    draw.dispose();
  });
});
