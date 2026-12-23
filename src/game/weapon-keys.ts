// The weapons' keys (pickadoll.ts), in a module of their own so the prompt can name one without loading the weapons.
/** The weapons' keys: the code Input listens for, and the letter its button shows and announces. Fire's is the bass
 * box's you man too (lab crews, #2140), which the prompt names. */
export const LAB_KEYS = {
  FIRE: { code: 'KeyX', label: 'X' },
  AIM: { code: 'KeyC', label: 'C' },
  WEAPON: { code: 'KeyQ', label: 'Q' },
  AMMO: { code: 'KeyG', label: 'G' },
  HOLSTER: { code: 'KeyH', label: 'H' },
} as const;
