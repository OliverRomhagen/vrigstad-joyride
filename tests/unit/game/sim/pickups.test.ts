import { describe, expect, it } from 'vitest';
import { inFrontOf, PICKUP_REACH_M, type Pickup, pickupInReach } from '#game/sim/pickups';

const SHOVEL: Pickup = { item: 'shovel', x: 0, z: 0, h: 0 },
  CAMERA: Pickup = { item: 'camera', x: 1, z: 0, h: 0 };
const ownsNothing = () => false;

describe('a pickup in reach', () => {
  it('is the nearest within reach', () => {
    expect(pickupInReach([SHOVEL, CAMERA], ownsNothing, 0.9, 0)).toBe(CAMERA);
    expect(pickupInReach([SHOVEL, CAMERA], ownsNothing, 0.2, 0)).toBe(SHOVEL);
  });

  it('is none past its reach', () => {
    expect(pickupInReach([SHOVEL], ownsNothing, 0, PICKUP_REACH_M - 0.01)).toBe(SHOVEL);
    expect(pickupInReach([SHOVEL], ownsNothing, 0, PICKUP_REACH_M + 0.01)).toBeNull();
  });

  it('in front of one is within its reach, facing it', () => {
    const east: Pickup = { item: 'shovel', x: 10, z: 5, h: Math.PI / 2 }; // facing east, out from a wall to its west
    const at = inFrontOf(east);
    expect(at.x).toBeCloseTo(11);
    expect(at.z).toBeCloseTo(5);
    expect(at.h).toBeCloseTo((3 * Math.PI) / 2); // looking back west at it
    expect(pickupInReach([east], ownsNothing, at.x, at.z)).toBe(east);
  });

  it("leaves out one whose item you own: it is gone once taken, and back once you don't own it", () => {
    let owned = true;
    const owns = (item: string) => owned && item === 'shovel';
    expect(pickupInReach([SHOVEL, CAMERA], owns, 0.2, 0)).toBe(CAMERA);
    owned = false;
    expect(pickupInReach([SHOVEL, CAMERA], owns, 0.2, 0)).toBe(SHOVEL);
  });
});
