import { describe, expect, it } from 'vitest';
import { KioskSide, SHUTTER_DOWN_S, SHUTTER_UP_S } from '#game/cast/kiosk-keeper';
import { KioskShutter } from '#game/kiosk-shutter';

const STEP_S = 1 / 60;
// runs the shutter `s` seconds of game time at `hour`, in the game's steps
const run = (shutter: KioskShutter, hour: number, s: number) => {
  for (let t = 0; t < s - 1e-9; t += STEP_S) shutter.update(hour, STEP_S);
};

describe('KioskShutter (#1521)', () => {
  it('opens on the kiosk as it is at the hour, not rolling', () => {
    const open = new KioskShutter(),
      shut = new KioskShutter();
    open.update(12, 0);
    shut.update(20, 0);
    expect([open.frontOpen, open.downShare]).toEqual([true, 0]);
    expect([shut.frontOpen, shut.downShare]).toEqual([false, 1]);
  });

  it('comes down in SHUTTER_DOWN_S at closing and stays down all night', () => {
    const shutter = new KioskShutter();
    shutter.update(12, 0);
    run(shutter, 17, SHUTTER_DOWN_S / 2);
    expect(shutter.frontOpen).toBe(false);
    expect(shutter.downShare).toBeCloseTo(0.5, 1);
    run(shutter, 17, SHUTTER_DOWN_S);
    expect(shutter.downShare).toBe(1);
    run(shutter, 23, 10);
    expect(shutter.downShare).toBe(1);
  });

  it('rolls up in SHUTTER_UP_S once the kiosk opens again', () => {
    const shutter = new KioskShutter();
    shutter.update(20, 0);
    run(shutter, 9, SHUTTER_UP_S / 2);
    expect(shutter.frontOpen).toBe(true);
    expect(shutter.downShare).toBeCloseTo(0.5, 1);
    run(shutter, 9, SHUTTER_UP_S);
    expect(shutter.downShare).toBe(0);
  });

  it('serves its day side only once the shutter is all the way up', () => {
    const shutter = new KioskShutter();
    shutter.update(20, 0);
    expect(shutter.frontSide(KioskSide.NIGHT)).toBe('night');
    run(shutter, 9, SHUTTER_UP_S - 0.1);
    expect(shutter.frontSide(KioskSide.DAY)).toBe('shut');
    run(shutter, 9, 0.2);
    expect(shutter.frontSide(KioskSide.DAY)).toBe('day');
    run(shutter, 17, 0.1);
    expect(shutter.frontSide(KioskSide.SHUT)).toBe('shut');
  });
});
