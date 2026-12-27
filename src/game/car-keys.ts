// The keys a driver works a car's extras with, in a module of their own so the prompt, the speed plate and the offers
// E reads (action-offers.ts) can name them: one constant for the code Input listens for and the letter they show.
// The game's own keys that an offer's notes name are here too, for the same reason.

/** The key that switches a car's neon off and on (sim/parts/neon.ts). */
export const NEON_KEY = { CODE: 'KeyN', LABEL: 'N' } as const;
/** The keys a driver plays a car's bass box with (sim/parts/bass-box.ts): off and on, and the volume down and up. */
export const BASS_BOX_KEYS = {
  POWER: { CODE: 'KeyK', LABEL: 'K' },
  DOWN: { CODE: 'Comma', LABEL: ',' },
  UP: { CODE: 'Period', LABEL: '.' },
} as const;
/**
 * The game's own keys that E's offers name in their notes (action-offers.ts), with the codes Input listens for (input.ts):
 * the brake (a toy's brake or motor off), run (the helicopter's down, either Shift) and the view switch.
 */
export const GAME_KEY = {
  BRAKE: { CODES: ['Space'], LABEL: 'Space' },
  RUN: { CODES: ['ShiftLeft', 'ShiftRight'], LABEL: 'Shift' },
  VIEW: { CODES: ['KeyV'], LABEL: 'V' },
} as const;
/**
 * The key you crouch with on foot, held (player.ts). Z, as crouch is in many games: C is taken by aiming (weapon-keys.ts),
 * and Ctrl and Alt can't be, since Input passes no module key with them held and Ctrl+W closes the tab
 */
export const CROUCH_KEY = { CODE: 'KeyZ', LABEL: 'Z' } as const;
