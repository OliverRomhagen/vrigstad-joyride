import { describe, expect, it } from 'vitest';
import { aimMount, aimOff, type CarMount, MountWeapon, mountAt, mountHeading } from '#game/sim/car-mount';

const MOUNT: CarMount = { weapon: MountWeapon.BASS, pivot: { x: 0, z: 2 }, turnRadS: 2, yawMaxRad: 1.9 };
// a car at the origin facing north (-z): its back is south (+z), its right east (+x)
const NORTH = { x: 0, z: 0, h: 0 };

describe('a car mount (#2136)', () => {
  it('stands on the car where its body frame says, turned with the car', () => {
    expect(mountAt(NORTH, MOUNT, { x: 0, z: 0 })).toEqual({ x: 0, z: 2 });
    const east = mountAt({ x: 10, z: 0, h: Math.PI / 2 }, MOUNT, { x: 0, z: 0 }); // facing east, its back is west
    expect(east.x).toBeCloseTo(8);
    expect(east.z).toBeCloseTo(0);
  });

  it('faces straight back at yaw 0, and towards the car’s right as the yaw grows', () => {
    expect(mountHeading(0, 0)).toBeCloseTo(Math.PI); // south
    expect(mountHeading(0, Math.PI / 2)).toBeCloseTo(Math.PI / 2); // east, the car's right
  });

  it('turns towards its target no faster than its turn rate, and stops there', () => {
    // a target to the east of the mount: a quarter turn to the right
    let yaw = aimMount(0, NORTH, MOUNT, 10, 2, 0.1);
    expect(yaw).toBeCloseTo(0.2);
    for (let i = 0; i < 100; i++) yaw = aimMount(yaw, NORTH, MOUNT, 10, 2, 0.1);
    expect(yaw).toBeCloseTo(Math.PI / 2);
    expect(aimOff(mountAt(NORTH, MOUNT, { x: 0, z: 0 }), mountHeading(0, yaw), 10, 2)).toBeCloseTo(0);
  });

  it('stops at its yaw limit for a target ahead of the car, the cab in the way', () => {
    let yaw = 0;
    for (let i = 0; i < 100; i++) yaw = aimMount(yaw, NORTH, MOUNT, 1, -20, 0.1);
    expect(yaw).toBeCloseTo(MOUNT.yawMaxRad);
    // the target crosses to the left of the line ahead: it waits at the right-hand stop, not swinging round the back
    for (let i = 0; i < 10; i++) yaw = aimMount(yaw, NORTH, MOUNT, -1, -20, 0.1);
    expect(yaw).toBeCloseTo(MOUNT.yawMaxRad);
  });

  it('turns all the way round when its limit is a half turn, the short way, over the cab too', () => {
    const round: CarMount = { ...MOUNT, yawMaxRad: Math.PI };
    let yaw = 0;
    for (let i = 0; i < 100; i++) yaw = aimMount(yaw, NORTH, round, 0, -20, 0.1);
    expect(Math.abs(yaw)).toBeCloseTo(Math.PI); // straight ahead
    // from just right of ahead to just left of it: across the front, not round the back
    yaw = Math.PI - 0.1;
    yaw = aimMount(yaw, NORTH, round, -1, -20, 0.1);
    expect(Math.abs(yaw)).toBeGreaterThan(Math.PI - 0.1);
    expect(yaw).toBeGreaterThanOrEqual(-Math.PI);
    expect(yaw).toBeLessThanOrEqual(Math.PI);
  });
});
