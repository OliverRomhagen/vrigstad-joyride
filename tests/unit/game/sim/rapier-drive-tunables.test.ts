import { describe, expect, it } from 'vitest';
import { DRIVING } from '#game/cars';
import { CAR_TYRE, RAPIER_DRIVE, registerRapierDriveTunables } from '#game/sim/rapier-drive-tunables';
import { Tunables } from '#game/sim/tunables';

describe('rapier drive tunables', () => {
  it('registers every number as physics.drive.*, with its default in range', () => {
    const t = new Tunables();
    registerRapierDriveTunables(t);
    const keys = t.keys();
    expect(keys).toContain('physics.drive.mass');
    expect(keys).toContain('physics.drive.brake');
    expect(keys).toContain('physics.drive.tyre.mu');
    expect(keys).toContain('physics.drive.tyre.slide-grip');
    expect(keys).toContain('physics.drive.tyre.slide-falloff');
    expect(keys).toContain('physics.drive.tyre.peak-slip-angle');
    expect(keys).toContain('physics.drive.tyre.load-exp');
    expect(keys).toContain('physics.drive.tyre.assist');
    expect(keys).toContain('physics.drive.overspeed-brake');
    expect(keys).toContain('physics.drive.drift-rear-grip');
    expect(keys).toContain('physics.drive.handbrake-share');
    expect(keys).toContain('physics.drive.reverse-delay');
    expect(keys.length).toBe(53);
    for (const k of [
      'crash-dv',
      'flick-yaw',
      'drift-hold-slip',
      'drift-full-slip',
      'drift-yaw-damping',
      'drift-charge-slip',
      'line-assist-from',
      'assist-after-crash',
    ])
      expect(keys).toContain(`physics.drive.${k}`);
    expect(keys).toContain('physics.drive.drift-slip');
    expect(keys).toContain('physics.drive.drift-assist');
    expect(keys).toContain('physics.drive.drift-yaw-response');
    for (const k of ['drift-sliding-tyres', 'drift-at-wall', 'drift-charge-share'])
      expect(keys).toContain(`physics.drive.${k}`);
    expect(keys).not.toContain('physics.drive.wheel-friction');
    expect(t.get('physics.drive.mass')).toBe(RAPIER_DRIVE.MASS_KG);
    expect(t.get('physics.drive.tyre.mu')).toBe(CAR_TYRE.mu);
  });

  it("keeps the player's car's slide apart from drive()'s, which traffic, the police and the bikes drive on", () => {
    const t = new Tunables();
    registerRapierDriveTunables(t);
    expect(DRIVING.DRIFT_YAW).toBe(1.7);
    t.set('physics.drive.drift-slip', 0.8);
    expect(RAPIER_DRIVE.DRIFT_SLIP_RAD).toBe(0.8);
    expect(DRIVING.DRIFT_YAW).toBe(1.7);
    t.reset();
    expect(RAPIER_DRIVE.DRIFT_SLIP_RAD).toBe(0.9);
  });

  it('a set value reaches the car at once; mass and chassis also ask for the car to be made again', () => {
    const t = new Tunables();
    registerRapierDriveTunables(t);
    const before = RAPIER_DRIVE.generation;
    t.set('physics.drive.brake', 300);
    expect(RAPIER_DRIVE.BRAKE_PER_1200_KG).toBe(300);
    expect(RAPIER_DRIVE.generation).toBe(before);
    t.set('physics.drive.mass', 900);
    expect(RAPIER_DRIVE.MASS_KG).toBe(900);
    expect(RAPIER_DRIVE.generation).toBe(before + 1);
    t.set('physics.drive.tyre.mu', 0.9);
    expect(CAR_TYRE.mu).toBe(0.9);
    expect(RAPIER_DRIVE.generation).toBe(before + 1);
    t.reset();
    expect(RAPIER_DRIVE.BRAKE_PER_1200_KG).toBe(220);
    expect(RAPIER_DRIVE.MASS_KG).toBe(1500);
    expect(CAR_TYRE.mu).toBe(1.45);
  });
});
