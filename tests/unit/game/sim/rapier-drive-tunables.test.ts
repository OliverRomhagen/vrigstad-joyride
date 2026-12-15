import { describe, expect, it } from 'vitest';
import { RAPIER_DRIVE, registerRapierDriveTunables } from '../../../../src/game/sim/rapier-drive-tunables';
import { Tunables } from '../../../../src/game/sim/tunables';

describe('rapier drive tunables', () => {
  it('registers every number as physics.drive.*, with its default in range', () => {
    const t = new Tunables();
    registerRapierDriveTunables(t);
    const keys = t.keys();
    expect(keys).toContain('physics.drive.mass');
    expect(keys).toContain('physics.drive.brake');
    expect(keys.length).toBe(8);
    expect(t.get('physics.drive.mass')).toBe(RAPIER_DRIVE.MASS_KG);
  });

  it('a set value reaches the car at once; mass and chassis also ask for the car to be made again', () => {
    const t = new Tunables();
    registerRapierDriveTunables(t);
    const before = RAPIER_DRIVE.generation;
    t.set('physics.drive.brake', 200);
    expect(RAPIER_DRIVE.BRAKE).toBe(200);
    expect(RAPIER_DRIVE.generation).toBe(before);
    t.set('physics.drive.mass', 900);
    expect(RAPIER_DRIVE.MASS_KG).toBe(900);
    expect(RAPIER_DRIVE.generation).toBe(before + 1);
    t.reset();
    expect(RAPIER_DRIVE.BRAKE).toBe(187.5);
    expect(RAPIER_DRIVE.MASS_KG).toBe(1500);
  });
});
