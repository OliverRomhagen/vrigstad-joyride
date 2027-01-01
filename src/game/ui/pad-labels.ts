// The words on the touch pad's buttons, written once: the weapons (../pickadoll.ts) pick what Fire says on Hands, and
// ./FireAimButtons.svelte shows them (#17); the game's page writes the first button's word on foot, and ../prompt.ts
// changes it as you get in and out of a car.

/**
 * What Fire and Aim say. With a weapon out they say Fire and Aim; on Hands, the weapons put away, Fire says Shove (Swing
 * with the shovel, Fire with anything else in your hands) and Aim says Kick.
 */
export const PadLabel = { FIRE: 'Fire', AIM: 'Aim', SHOVE: 'Shove', SWING: 'Swing', KICK: 'Kick' } as const;
export type PadLabel = (typeof PadLabel)[keyof typeof PadLabel];

/**
 * What the pad's first button, Space on a phone, says: Jump on foot, as the page starts, and Drift in a car, where it is Space, which only
 * slides one (S, or the stick pulled back, brakes; #2866). On the water it is still the brake. A toy you steer says its own (rc-lab.ts).
 */
export const SpaceButtonLabel = { JUMP: 'Jump', DRIFT: 'Drift', BRAKE: 'Brake' } as const;
