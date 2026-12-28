// What the player can ride (#55): a car today, a horse (#97) and a moose (#33) later. Each kind keeps its own type and its
// own array; `Mount` is only the part riding needs, which every kind you can ride has. Shared behaviour across kinds is a
// narrow contract like this one per behaviour, not an ECS (ARCHITECTURE.md, Decisions). Not a car's mount for a turret
// (sim/car-mount.ts). Plain data and functions.

/** Whose a mount is, which decides whether taking it is a crime. */
export const Keeper = {
  /** nobody's: a wild animal. Riding it is no crime */
  NOBODY: 'nobody',
  /** someone in the village's: a parked car, a farm's horse. Riding it off is theft */
  VILLAGE: 'village',
  /** yours: stolen, bought or given */
  PLAYER: 'player',
} as const;
export type Keeper = (typeof Keeper)[keyof typeof Keeper];

/** Something the player can ride, as riding sees it: a car, later a horse. */
export interface Mount {
  x: number;
  z: number;
  h: number; // heading (rad)
  v: number; // speed along the heading (m/s)
  keeper: Keeper;
  dmg: number; // damage taken (health.ts)
}

/** Takes a mount for the player: it is theirs from now on. True when that was theft, from someone in the village. */
export function takeMount(m: Pick<Mount, 'keeper'>): boolean {
  const theft = m.keeper === Keeper.VILLAGE;
  m.keeper = Keeper.PLAYER;
  return theft;
}
