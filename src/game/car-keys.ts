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
export const CLOAK_KEY = { CODE: 'KeyZ', LABEL: 'Z' } as const;
/**
 * The keys you crouch with on foot, held (player.ts): Z, and Option on a Mac; Ctrl, as in many games, only off a Mac
 * while the cloak takes Z (lab powers), as there it is the one left. Input makes the modifier and the keys pressed with it the game's while a control takes it
 * (input.ts), and keeps them from the browser where a page can. It can't keep some: on Windows and Linux, Ctrl+W
 * (crouched, walking forward) closes the tab and Ctrl+Shift+W (running too) the window. A Mac has Option, not Ctrl:
 * there Ctrl with an arrow key switches desktop, Ctrl+click is a right click, and ⌘ would close the tab with W and
 * leave a key let go while it is held still walking. Z crouches with none of that (#643 lets players choose)
 */
export const CROUCH_KEY = {
  CTRL_CODES: ['ControlLeft', 'ControlRight'],
  /** a Mac's Option */
  OPTION_CODES: ['AltLeft', 'AltRight'],
  /** as aria-keyshortcuts names them */
  ARIA: { CTRL: 'Control', OPTION: 'Alt' },
} as const;
