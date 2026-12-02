import { describe, expect, it } from 'vitest';
import { Surface } from '../../../../src/world/data';
import { DrivewaySurfaces } from '../../../../src/world/mesh/driveways';
import { DrivewaySource, type Plot } from '../../../../src/world/plots';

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
