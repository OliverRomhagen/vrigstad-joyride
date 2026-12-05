// The Rapier trial's numbers (#54) in the tunables registry (#217), so the console's `tune` and `?tune=`
// change them while you play: the first of the numbers a sandbox mode would hand to players. The physics world reads
// this object every time it needs one, so a change applies at once. Pure: no DOM, no three.js.
import type { Tunables } from './tunables';

// Each number's unit, range and meaning are in registerPhysicsTunables below, and only there, so they can't drift apart;
// the comments here keep the reasons.
export const PHYSICS = {
  GRAVITY: 9.81, // the Earth's
  // only data until a car comes near, so the world holds the props near the cars, not every one in the village
  PROP_JOIN_M: 12,
  // traffic knocks props over all round the village, and each one down is a draw call of its own
  PROP_RESPAWN_S: 90,
  // a 6.5 m lamp popping back up on an open street isn't seen; walls and the camera's view aren't asked
  PROP_RESPAWN_M: 100,
  // what the player knocks over stays down, as a trail of what they did; at about 1.3 draw calls each, 40 is some 50
  // draw calls, and past it the oldest go back as traffic's do
  PROPS_KEPT_MAX: 40,
  // long enough to see it lie, short enough to shoot it again (the shooting range's, #545)
  TARGET_RESET_S: 4,
  // a bale hit at 90 km/h rolls about 10 m, slowly, not across the field: by feel
  ROLL_DAMPING_PER_S: 2,
  // what a knocked prop takes from a car's speed is its push back over this: a family car, every car alike for now
  CAR_MASS_KG: 1500,
};

/** Adds the physics numbers to the registry, as `physics.*`. */
export function registerPhysicsTunables(t: Tunables): void {
  t.addFields('physics', PHYSICS, {
    GRAVITY: { name: 'gravity', unit: 'm/s²', min: 0, max: 50, help: 'how fast things fall; 0 floats them' },
    PROP_JOIN_M: {
      name: 'prop-join-distance',
      unit: 'm',
      min: 4, // a prop joins a frame before the car reaches it: at top speed and 20 fps a frame's move is over 2 m
      max: 60,
      help: "how near a moving car's body brings street furniture into the physics world",
    },
    PROP_RESPAWN_S: {
      name: 'prop-respawn-time',
      unit: 's',
      min: 1,
      max: 3600,
      help: 'how long a knocked prop stays down before it goes back on its stand',
    },
    PROP_RESPAWN_M: {
      name: 'prop-respawn-distance',
      unit: 'm',
      min: 5, // nearer, a prop could come back inside the player, and be thrown out; cars are checked at the stand itself
      max: 2200,
      help: 'how far you must be from a knocked prop before it goes back on its stand',
    },
    PROPS_KEPT_MAX: {
      name: 'props-kept',
      unit: 'props',
      min: 0, // 0: everything goes back, as before
      max: 1000,
      help: 'how many props you knocked over stay down; past it, the oldest go back on their stands',
    },
    TARGET_RESET_S: {
      name: 'target-reset-time',
      unit: 's',
      min: 1,
      max: 600,
      help: 'how long a target at the shooting range lies before it stands up again',
    },
    ROLL_DAMPING_PER_S: {
      name: 'roll-damping',
      unit: '1/s',
      min: 0,
      max: 20,
      help: 'how fast a knocked round bale loses its speed across the ground and its spin, not its fall',
    },
    CAR_MASS_KG: {
      name: 'car-mass',
      unit: 'kg',
      min: 100,
      max: 100_000,
      help: 'how heavy a car is to what it knocks over: lighter, a heavy prop stops it sooner',
    },
  });
}
