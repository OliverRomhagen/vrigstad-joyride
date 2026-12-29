// The words on the touch pad's Fire and Aim buttons (#17), written once: the weapons (../pickadoll.ts) pick what Fire
// says on Hands, and ./FireAimButtons.svelte shows them.

/**
 * What Fire and Aim say. With a weapon out they say Fire and Aim; on Hands, the weapons put away, Fire says Shove (Swing
 * with the shovel, Fire with anything else in your hands) and Aim says Kick.
 */
export const PadLabel = { FIRE: 'Fire', AIM: 'Aim', SHOVE: 'Shove', SWING: 'Swing', KICK: 'Kick' } as const;
export type PadLabel = (typeof PadLabel)[keyof typeof PadLabel];
