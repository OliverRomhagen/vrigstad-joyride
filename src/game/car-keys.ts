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
/** The key the cloak vanishes with (lab powers, cloak-lab.ts): one of crouch's, which crouch then gives up */
export const CLOAK_KEY = { CODE: 'KeyZ' } as const;
/**
 * The keys you crouch with on foot, held (player.ts): Ctrl, as in many games, and Z, unless the cloak takes it (lab
 * powers). Input makes Ctrl and the keys pressed with it the game's while a control takes Ctrl (input.ts), and keeps them
 * from the browser where a page can. It can't keep some: on Windows and Linux, Ctrl+W (crouched, walking forward) closes
 * the tab and Ctrl+Shift+W (running too) the window, and on a Mac, Ctrl with an arrow key switches desktop or opens
 * Mission Control. Z crouches with none of that (#643 lets players choose)
 */
export const CROUCH_KEY = {
  CODES: ['ControlLeft', 'ControlRight', CLOAK_KEY.CODE],
  /** as aria-keyshortcuts names Ctrl, and Ctrl or Z */
  ARIA: { CTRL: 'Control', CTRL_OR_Z: 'Control Z' },
} as const;
