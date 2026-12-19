// Armbandet, Kaparen's cloaking bracelet (docs/plans/powers.md): at tier 2 it makes you invisible. For a few seconds
// nobody sees you: the police chase the spot where you vanished, as they chase lillebror's afterimage, and you walk away.
// At tier 3 the next vanish comes back twice as fast. Tier 1, quiet steps, comes with Kaparen's own lab.
// Plain data and functions: no DOM, no three.js. The page code (cloak-lab.ts) steps it.

// Each number's unit, range and meaning are in registerCharacterTunables (character-tunables.ts), and only there, so
// they can't drift apart; the comments here keep the reasons.
export const CLOAK = {
  // long enough to turn a corner or duck behind a house, short of the 18 s it takes to lose the police: it starts an
  // escape, never finishes one
  INVISIBLE_S: 4,
  // back once a chase has moved on: one vanish per chase, not a way to stay unseen
  RECHARGE_S: 25,
  QUICK_RECHARGE_K: 0.5, // the top tier's: twice as fast, still once a chase rather than whenever you like
};

/** Your invisibility. `charge` is a share of the next vanish, 0 to 1, and fills while you're seen. */
export interface CloakState {
  charge: number;
  /** seconds unseen left; 0 when you can be seen */
  invisibleS: number;
  /** how many times you have vanished, ever */
  vanishes: number;
}

export const newCloak = (): CloakState => ({ charge: 1, invisibleS: 0, vanishes: 0 });

/** Vanishes, when the charge is full and you're seen: true when you did. */
export function vanish(s: CloakState): boolean {
  if (s.invisibleS > 0 || s.charge < 1) return false;
  s.charge = 0;
  s.invisibleS = CLOAK.INVISIBLE_S;
  s.vanishes++;
  return true;
}

/** Shows you again at once: you got into a car or a house, where you're seen as anyone is. */
export function reappear(s: CloakState) {
  s.invisibleS = 0;
}

/** One step: the time unseen runs out, and once you're seen the charge fills, faster with `quick` (the top tier). */
export function stepCloak(s: CloakState, dt: number, quick = false) {
  if (s.invisibleS > 0) s.invisibleS = Math.max(0, s.invisibleS - dt);
  else s.charge = Math.min(1, s.charge + dt / (CLOAK.RECHARGE_S * (quick ? CLOAK.QUICK_RECHARGE_K : 1)));
}
