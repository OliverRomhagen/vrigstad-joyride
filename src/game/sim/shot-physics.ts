// Shots through Rapier (#54 step 4): the weapons ask the physics world's ray
// casts what a shot meets, in place of their own checks along its path. Pure: no three.js, no DOM.
import type { CarBody } from './car-body';
import { newSegmentHit, type PersonBody, type PhysicsWorld } from './physics-world';
import type { ShotHit, ShotWorld } from './shots';

/**
 * A ray cast for `world` (ShotWorld.cast), through `physics`. A car or a person it meets is given as its index in
 * world.cars or world.people, as the weapons' own checks give it; one that isn't in those lists, such as a car that
 * was taken out of them this frame, is passed through, and so is world.passCar, the car a shot left.
 */
export function physicsCast(
  physics: Pick<PhysicsWorld, 'castSegment'>,
  world: Pick<ShotWorld, 'people' | 'cars' | 'passCar'>,
): NonNullable<ShotWorld['cast']> {
  const seg = newSegmentHit(),
    // asked by the cast of each car and person it comes to, so it looks past one the lists leave out
    inLists = (thing: CarBody | PersonBody) =>
      world.cars.includes(thing as CarBody) || (world.people as readonly object[]).includes(thing);
  return (x0, y0, z0, x1, y1, z1, out: ShotHit) => {
    if (!physics.castSegment(x0, y0, z0, x1, y1, z1, world.passCar ?? null, seg, inLists)) return null;
    let target = -1;
    if (seg.car) target = world.cars.indexOf(seg.car);
    else if (seg.person) target = world.people.indexOf(seg.person);
    else if (seg.prop >= 0) target = seg.prop;
    else if (seg.block >= 0) target = seg.block;
    if ((seg.car || seg.person) && target < 0) return null;
    const dx = x1 - x0,
      dz = z1 - z0,
      flat = Math.hypot(dx, dz);
    out.kind = seg.kind;
    out.target = target;
    out.x = seg.x;
    out.y = seg.y;
    out.z = seg.z;
    out.nx = seg.nx;
    out.ny = seg.ny;
    out.nz = seg.nz;
    // straight down, the way along the ground is any: north, as a burst's
    out.dx = flat > 1e-6 ? dx / flat : 0;
    out.dz = flat > 1e-6 ? dz / flat : -1;
    return out;
  };
}
