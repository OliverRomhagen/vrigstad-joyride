import { describe, expect, it } from 'vitest';
import { Surface } from '#world/data';
import { DrivewaySurfaces } from '#world/mesh/driveways';
import { DrivewaySource, type Plot } from '#world/plots';

// a plot from z = 5 (its front, 0.3 m past the sidewalk) to 40, and a driveway from the carriageway's edge at z = 2.75 to
// 15; the street's own strips (carriageway, curb, verge, sidewalk) end at z = 4.7
const pavingStartM = () => 4.7 - 2.75;
const plot: Plot = {
  key: 'p0',
  ri: 0,
  side: 1,
  outline: [0, 5, 20, 5, 20, 40, 0, 40],
  house: [5, 10, 15, 10, 15, 20, 5, 20],
  driveway: { p: [3, 2.75, 3, 15], widthM: 3.2, source: DrivewaySource.INFERRED },
};

describe('DrivewaySurfaces', () => {
  it("lays the driveway on the ground from where the street's own strips end, face up, its width wide", () => {
    const draw = new DrivewaySurfaces([plot], {
      groundAt: (_x, z) => z / 10,
      surfaceOf: () => Surface.GRAVEL,
      pavingStartM,
    });
    expect(draw.meshes).toHaveLength(1);
    const geometry = draw.meshes[0].geometry;
    const position = geometry.getAttribute('position');
    const zs = Array.from({ length: position.count }, (_, i) => position.getZ(i));
    const xs = Array.from({ length: position.count }, (_, i) => position.getX(i));
    // from behind the sidewalk, which runs on across it: no grass between them, though the plot starts at 5
    expect(Math.min(...zs)).toBeCloseTo(4.7, 6);
    expect(Math.max(...zs)).toBeCloseTo(15, 6);
    expect(Math.min(...xs)).toBeCloseTo(3 - 1.6, 6);
    expect(Math.max(...xs)).toBeCloseTo(3 + 1.6, 6);
    for (let i = 0; i < position.count; i++) expect(position.getY(i)).toBeCloseTo(position.getZ(i) / 10 + 0.03, 6);
    const normal = geometry.getAttribute('normal');
    for (let i = 0; i < normal.count; i++) expect(normal.getY(i)).toBeGreaterThan(0.9);
    expect(draw.triangles).toBe(position.count / 3);
    draw.dispose();
  });

  it('follows the ground finely where it crosses another road, so a raised road under it never pokes through', () => {
    // a road 1.5 m wide along z = 10, raised 0.25 m (a primary's lift) and eased to the ground over a metre past its
    // edges, as groundAt eases a ribbon (roads.ts): the coarse strip's cross-sections, every metre and two corners each,
    // cut through the ease; the fine one's, every 0.25 m, rise with it
    const path = (_x: number, z: number) => 0.25 * Math.min(1, Math.max(0, 1 - (Math.abs(z - 10) - 0.75)));
    const coarse = new DrivewaySurfaces([plot], { groundAt: path, surfaceOf: () => Surface.GRAVEL, pavingStartM });
    const fine = new DrivewaySurfaces([plot], {
      groundAt: path,
      surfaceOf: () => Surface.GRAVEL,
      pavingStartM,
      crossesRoad: () => true,
    });
    // in pieces across too: eight times as many columns, about four times as many rows
    expect(fine.triangles).toBeGreaterThan(coarse.triangles * 20);
    // the lowest the strip comes above the ground, at its triangles' corners, edge midpoints and middles
    const clearance = (draw: DrivewaySurfaces) => {
      const position = draw.meshes[0].geometry.getAttribute('position');
      let lowest = Infinity;
      for (let i = 0; i < position.count; i += 3) {
        const v = [0, 1, 2].map(k => [position.getX(i + k), position.getY(i + k), position.getZ(i + k)]);
        const weights = [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
          [0.5, 0.5, 0],
          [0, 0.5, 0.5],
          [0.5, 0, 0.5],
          [1 / 3, 1 / 3, 1 / 3],
        ];
        for (const w of weights) {
          const [x, y, z] = [0, 1, 2].map(a => w[0] * v[0][a] + w[1] * v[1][a] + w[2] * v[2][a]);
          lowest = Math.min(lowest, y - path(x, z));
        }
      }
      return lowest;
    };
    expect(clearance(fine)).toBeGreaterThan(0.01);
    expect(clearance(coarse)).toBeLessThan(0);
    coarse.dispose();
    fine.dispose();
  });

  it('lays a track in a see-through mesh of its own, solid down its middle and worn away to nothing at its edges', () => {
    const track = { ...plot, driveway: { ...plot.driveway!, widthM: 2.2, isTrack: true as const } };
    const draw = new DrivewaySurfaces([track, { ...plot, key: 'p1' }], {
      groundAt: () => 0,
      surfaceOf: () => Surface.GRAVEL,
      pavingStartM,
    });
    expect(draw.meshes).toHaveLength(2); // both in one chunk: its solid mesh, then its see-through one
    const [solid, worn] = draw.meshes;
    expect(solid.material).toBe(draw.material);
    expect(worn.material).toBe(draw.trackMaterial);
    expect(draw.trackMaterial.transparent).toBe(true);
    expect(worn.renderOrder).toBeLessThan(0); // under the skid marks and smoke that lie on it
    const position = worn.geometry.getAttribute('position');
    const color = worn.geometry.getAttribute('color');
    expect(color.itemSize).toBe(4);
    for (let i = 0; i < position.count; i++) {
      const out = Math.abs(position.getX(i) - 3) / 1.1; // 0 at its centre line, 1 at its edges
      if (out > 1 - 1e-6) expect(color.getW(i)).toBe(0);
      if (out < 1e-6) expect(color.getW(i)).toBeGreaterThan(0.6);
    }
    draw.dispose();
  });

  it('follows a driveway round its bend without a flat triangle at the bend', () => {
    const bent = { ...plot, driveway: { p: [3, 2.75, 3, 12, 8, 16], widthM: 3, source: DrivewaySource.INFERRED } };
    const draw = new DrivewaySurfaces([bent], { groundAt: () => 0, surfaceOf: () => Surface.ASPHALT, pavingStartM });
    const normal = draw.meshes[0].geometry.getAttribute('normal');
    for (let i = 0; i < normal.count; i++) expect(normal.getY(i)).toBeGreaterThan(0.9);
    draw.dispose();
  });

  it('starts the strip exactly where it says, in a later piece too, and lays none past its end', () => {
    // a driveway 1 m to z = 3.75, then on to 15: paving from 1.95 m along, in its second piece
    const kinked = { ...plot, driveway: { ...plot.driveway!, p: [3, 2.75, 3, 3.75, 3, 15] } };
    const draw = new DrivewaySurfaces([kinked], { groundAt: () => 0, surfaceOf: () => Surface.ASPHALT, pavingStartM });
    const position = draw.meshes[0].geometry.getAttribute('position');
    expect(Math.min(...Array.from({ length: position.count }, (_, i) => position.getZ(i)))).toBeCloseTo(4.7, 6);
    draw.dispose();
    // the street's strips end past the driveway's own end: no paving at all
    const none = new DrivewaySurfaces([plot], {
      groundAt: () => 0,
      surfaceOf: () => Surface.ASPHALT,
      pavingStartM: () => 20,
    });
    expect(none.meshes).toEqual([]);
    none.dispose();
  });

  it('lays none for a plot without a driveway', () => {
    const draw = new DrivewaySurfaces([{ ...plot, driveway: null }], {
      groundAt: () => 0,
      surfaceOf: () => Surface.ASPHALT,
      pavingStartM,
    });
    expect(draw.meshes).toEqual([]);
    draw.dispose();
  });
});
