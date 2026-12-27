import { describe, expect, it } from 'vitest';
import { FitDrive, fitOf } from '#game/sim/toy-fits';
import { HELI_GUNS, PLANE_GUNS } from '#game/sim/toy-guns';
import { MOUNTS, TOY_PARTS, ToyMotion, ToyPartKind, ToySlot } from '#game/sim/toy-parts';

const chassis = TOY_PARTS.filter(p => p.kind === ToyPartKind.CHASSIS);

describe('toy fits', () => {
  it('give every chassis a place for its motor, facing as it moves', () => {
    const facing = {
      [ToyMotion.FLIES]: FitDrive.PULL,
      [ToyMotion.ROLLS]: FitDrive.PUSH,
      [ToyMotion.HOVERS]: FitDrive.LIFT,
    };
    for (const c of chassis) {
      const fit = fitOf(c.id, ToySlot.MOTOR);
      expect(fit, c.id).not.toBeNull();
      expect(fit?.drive, c.id).toBe(facing[c.motion]);
    }
  });

  it('put a flying or hovering chassis’s guns where they fire from, and only on the mounts it has', () => {
    for (const c of chassis.filter(p => p.motion !== ToyMotion.ROLLS)) {
      const mounts = c.motion === ToyMotion.HOVERS ? HELI_GUNS : PLANE_GUNS;
      MOUNTS.forEach((slot, i) => {
        const fit = fitOf(c.id, slot);
        if (i < c.mounts) expect(fit?.at).toEqual(mounts.muzzles[slot]);
        else expect(fit, `${c.id} ${slot}`).toBeNull();
      });
    }
    expect(fitOf('glider', ToySlot.LEFT_MOUNT)).toBeNull();
    expect(fitOf('heli', ToySlot.RIGHT_MOUNT)).not.toBeNull();
  });

  it('raise a propeller on a stand where the body is low, clear of the ground', () => {
    for (const id of ['glider', 'buggy']) {
      const fit = fitOf(id, ToySlot.MOTOR)!;
      expect(fit.stand, id).toBeDefined();
      // the racing propeller's 0.16 m blades turn under the axis, and clear the ground
      expect(fit.at[1] + fit.stand!.heightM - 0.16, id).toBeGreaterThan(0.1);
      expect(fit.at[1] - fit.stand!.footM, id).toBeGreaterThan(0); // the posts stand on the body, not under it
    }
    expect(fitOf('buggy', ToySlot.MOTOR)!.stand!.guarded).toBe(true);
  });

  it('have no place on a chassis there is none of', () => {
    expect(fitOf('tank', ToySlot.MOTOR)).toBeNull();
    expect(fitOf(undefined, ToySlot.MOTOR)).toBeNull();
  });
});
