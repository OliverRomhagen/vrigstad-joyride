// The keys a driver works a car's extras with, in a module of their own so the prompt, the speed plate and the offers
// E reads (action-offers.ts) can name them: one constant for the code Input listens for and the letter they show.

/** The key that switches a car's neon off and on (sim/parts/neon.ts). */
export const NEON_KEY = { CODE: 'KeyN', LABEL: 'N' } as const;
/** The keys a driver plays a car's bass box with (sim/parts/bass-box.ts): off and on, and the volume down and up. */
export const BASS_BOX_KEYS = {
  POWER: { CODE: 'KeyK', LABEL: 'K' },
  DOWN: { CODE: 'Comma', LABEL: ',' },
  UP: { CODE: 'Period', LABEL: '.' },
} as const;
