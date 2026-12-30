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
  /** E, and F and Enter beside it; F is the one an offer names when a flying RC toy has E to turn (rc-lab.ts) */
  ACTION: { CODES: ['KeyE', 'KeyF', 'Enter'], LABEL: 'E', SECOND_LABEL: 'F' },
  BRAKE: { CODES: ['Space'], LABEL: 'Space' },
  RUN: { CODES: ['ShiftLeft', 'ShiftRight'], LABEL: 'Shift' },
  VIEW: { CODES: ['KeyV'], LABEL: 'V' },
} as const;
/** The key the cloak vanishes with (?wear=armbandet, cloak-lab.ts): a tap, on a key of its own, so crouch keeps Z */
export const CLOAK_KEY = { CODE: 'KeyU', LABEL: 'U' } as const;
/**
 * The keys you crouch with on foot, held (player.ts): Z, and Option on a Mac too. Never Ctrl, as many games have it: on
 * Windows and Linux Ctrl+W (crouched, walking forward) closes the tab and Ctrl+Shift+W (running too) the window, which a
 * page can't stop. Input makes Option and the keys pressed with it the game's while crouch takes it (input.ts). Not ⌘
 * either, which would close the tab with W and leave a key let go while it is held still walking (#643 lets players choose)
 */
export const CROUCH_KEY = {
  CODE: 'KeyZ',
  /** the letter text names it by */
  LABEL: 'Z',
  /** a Mac's Option */
  OPTION_CODES: ['AltLeft', 'AltRight'],
  /** as aria-keyshortcuts names it, on a Mac too: Option on its own isn't a shortcut a button can announce */
  ARIA: 'Z',
} as const;
