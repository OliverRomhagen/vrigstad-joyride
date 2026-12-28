import { describe, expect, it } from 'vitest';
import { type LockMark, lockClosedK, newLockMark, stepLockMark } from '#game/sim/lock-mark';

const DT = 1 / 60;
// two people side by side, the lock's pick trading between them
const left = { x: -0.5, z: -20 },
  right = { x: 0.5, z: -20 };

/** steps `m` for `secs` s with `pick` the lock's pick every frame, and gives whether the brackets were on it each frame */
const hold = (m: LockMark, pick: object | null, secs: number, calm = false) => {
  const onPick: boolean[] = [];
  for (let t = 0; t < secs - 1e-9; t += DT) onPick.push(stepLockMark(m, pick, DT, calm));
  return onPick;
};

describe('the homing lock’s brackets', () => {
  it('come onto the first pick at once, and close in on it', () => {
    const m = newLockMark();
    expect(stepLockMark(m, left, DT, false)).toBe(true);
    expect(m.target).toBe(left);
    expect(m.shownK).toBeGreaterThan(0);
    expect(lockClosedK(m, false)).toBeLessThan(1);
    hold(m, left, 0.5);
    expect(m.shownK).toBe(1);
    expect(lockClosedK(m, false)).toBe(1);
  });

  it('stay on one of two side by side while the pick trades between them frame by frame', () => {
    const m = newLockMark();
    hold(m, left, 0.5);
    for (let i = 0; i < 120; i++) {
      const isOnPick = stepLockMark(m, i % 2 ? left : right, DT, false);
      expect(m.target).toBe(left);
      expect(m.shownK).toBe(1);
      expect(isOnPick).toBe(i % 2 === 1); // they follow it only on the frames it is their own target
    }
  });

  it('switch only once the other has been the pick for a quarter of a second without a break', () => {
    const m = newLockMark();
    hold(m, left, 0.5);
    hold(m, right, 0.2);
    expect(m.target).toBe(left);
    stepLockMark(m, left, DT, false); // the pick comes back for a frame: the wait starts over
    hold(m, right, 0.2);
    expect(m.target).toBe(left);
    const onPick = hold(m, right, 0.1);
    expect(m.target).toBe(right);
    expect(onPick.at(-1)).toBe(true);
    expect(lockClosedK(m, false)).toBeLessThan(1); // it closes in again on the new one
  });

  it('hold a lost lock a moment, then fade, and come straight onto a new pick once gone', () => {
    const m = newLockMark();
    hold(m, left, 0.5);
    hold(m, null, 0.3);
    expect(m.shownK).toBe(1);
    hold(m, null, 0.2);
    expect(m.shownK).toBe(0);
    expect(m.hasShown).toBe(false);
    expect(stepLockMark(m, right, DT, false)).toBe(true);
    expect(m.target).toBe(right);
  });

  it('show and go without fading or closing in when less motion is asked for, holding and switching the same', () => {
    const m = newLockMark();
    stepLockMark(m, left, DT, true);
    expect(m.shownK).toBe(1);
    expect(lockClosedK(m, true)).toBe(1);
    hold(m, right, 0.2, true);
    expect(m.target).toBe(left);
    stepLockMark(m, left, DT, true); // its last frame as the pick
    hold(m, null, 0.3, true);
    expect(m.shownK).toBe(1); // held, as with motion
    hold(m, null, 0.2, true);
    expect(m.shownK).toBe(0);
  });
});
