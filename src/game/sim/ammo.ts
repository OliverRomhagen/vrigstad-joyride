// Ammo (#611): what a hit does. The weapon decides how a shot is delivered (./shots.ts), the ammo what
// it does where it lands (#17's rule): a list of effects, which the page module (../pickadoll.ts) carries out on whoever
// or whatever was hit. Plain data, metres and seconds.

/** The ammo, by the id the lab's `ammo` command and the test hook use. */
export const AmmoId = { GEGGA: 'gegga', PANG: 'pang', DANS: 'dans', FOTANGLAR: 'fotanglar' } as const;
export type AmmoId = (typeof AmmoId)[keyof typeof AmmoId];

/** The verbs an ammo is made of. */
export const EffectKind = {
  SPLAT: 'splat',
  STARE: 'stare',
  THROW: 'throw',
  SHOVE: 'shove',
  DAMAGE: 'damage',
  DANCE: 'dance',
  SPIKES: 'spikes',
  SPATTER: 'spatter',
  PUNCTURE: 'puncture',
  KNOCK: 'knock',
} as const;
export type EffectKind = (typeof EffectKind)[keyof typeof EffectKind];

/** One thing a hit does. The weapon's own numbers (its push, its damage, its splat and blast) say how much. */
export type Effect =
  // a mark where it lands, this share of the weapon's splat; on a person too when `onPeople`
  | { kind: typeof EffectKind.SPLAT; sizeK: number; onPeople: boolean }
  // a person hit stops and looks at you this long
  | { kind: typeof EffectKind.STARE; s: number }
  // a person hit is thrown over, the harder the weapon's push (knockbackOf)
  | { kind: typeof EffectKind.THROW }
  // a parked car hit slides, when the weapon's push beats its brakes (slideCar)
  | { kind: typeof EffectKind.SHOVE }
  // a car hit takes the weapon's damage
  | { kind: typeof EffectKind.DAMAGE }
  // a person hit spins and hops where they stand this long
  | { kind: typeof EffectKind.DANCE; s: number }
  // it lands as a fotangel, which lies on the ground (./spikes.ts) and does nothing else where it lands
  | { kind: typeof EffectKind.SPIKES }
  // a blast leaves this many more splats around where it went off
  | { kind: typeof EffectKind.SPATTER; drops: number }
  // a hit on a car's tyre bursts it (Car.flat), as a fotangel does
  | { kind: typeof EffectKind.PUNCTURE }
  // a person hit stumbles back a step, or sits down hard on a heavy enough hit (knocksDown): gegga's answer to pang's
  // throw, so a paint hit lands with a reaction too (#1491)
  | { kind: typeof EffectKind.KNOCK };

export interface Ammo {
  id: AmmoId;
  name: string;
  colours: readonly string[]; // what it marks with; a shot rolls one of them (sRGB)
  flightColour?: string; // the shot in the air, when its mark's colour would be lost against the ground (sRGB)
  anyWeapon: boolean; // every weapon fires it, unless the weapon names its own ammo (Weapon.ammo)
  effects: readonly Effect[];
}

// gegga's colours: bright, so nobody reads it as blood. Neon green, not orange: orange is kept for the hunting club's
// vests in the villager drafts, where a splat on a jägare would vanish into it. A paler lime sank into the grass and
// read as a second yellow; a cyan passed for the mint or the blue
/** gegga's pink and lime, the bass box's paint shots' (crews-lab.ts) */
export const GEGGA_PINK = '#ff3b6b',
  GEGGA_LIME = '#39ff14';
const GEGGA_COLOURS = [GEGGA_PINK, '#ffd400', '#22d3a0', '#2e9bff', '#b45cff', GEGGA_LIME] as const;
/** the seed (0 to 1) a gegga shot needs to splat in `colour` */
export const geggaSeedOf = (colour: (typeof GEGGA_COLOURS)[number]) =>
  (GEGGA_COLOURS.indexOf(colour) + 0.5) / GEGGA_COLOURS.length;

/**
 * The ammo in the order the lab steps through it. Every weapon fires the first three for now. Ideas for later (#611):
 * some ammo only on some weapons (dans on a few, an exploding ammo on a shotgun), legendary weapons with an ammo of
 * their own, a blast that belongs to the ammo, and modifications that add ammo to a weapon (#610).
 */
export const AMMOS = [
  {
    id: AmmoId.GEGGA,
    name: 'Gegga',
    colours: GEGGA_COLOURS,
    anyWeapon: true,
    effects: [
      { kind: EffectKind.SPLAT, sizeK: 1, onPeople: true },
      { kind: EffectKind.KNOCK },
      { kind: EffectKind.STARE, s: 2.5 },
      { kind: EffectKind.SPATTER, drops: 7 },
    ],
  },
  // the rough paint: people are thrown and cars damaged, and shoved by a hard enough push, and it leaves a sooty black
  // blot with a puff of soot around it, on people too. Gegga's whole size, not a scuff: a hit you can't see breaks the
  // rule that every shot shows what it hit (#1491). Still never the ammo a weapon starts on
  {
    id: AmmoId.PANG,
    name: 'Pang',
    colours: ['#1a1714', '#24201c', '#2e2924'], // soot: warm blacks, so it reads as burnt and not as a hole
    flightColour: '#f3ead2', // a pale streak: soot's own colour is hardly seen in flight
    anyWeapon: true,
    effects: [
      { kind: EffectKind.SPLAT, sizeK: 1, onPeople: true },
      { kind: EffectKind.SPATTER, drops: 5 },
      { kind: EffectKind.THROW },
      { kind: EffectKind.SHOVE },
      { kind: EffectKind.DAMAGE },
      { kind: EffectKind.PUNCTURE },
    ],
  },
  // a prank: who is hit dances for a while
  {
    id: AmmoId.DANS,
    name: 'Dans',
    colours: ['#ff5fd2'],
    anyWeapon: true,
    effects: [
      { kind: EffectKind.SPLAT, sizeK: 0.45, onPeople: false },
      { kind: EffectKind.DANCE, s: 6 },
    ],
  },
  // only the fotanglar's own weapon throws them. Bright steel, in flight and on the ground: pang's dark scuffs read as
  // spikes when the two were one dark grey
  {
    id: AmmoId.FOTANGLAR,
    name: 'Fotanglar',
    colours: ['#b4bcc3'],
    anyWeapon: false,
    effects: [{ kind: EffectKind.SPIKES }],
  },
] as const satisfies readonly Ammo[];

/** What a weapon says about its ammo: the ammo it fires, or null for every ammo that any weapon fires. */
export interface AmmoRule {
  ammo: readonly AmmoId[] | null;
}

/** The weapon fires this ammo. */
export function accepts(weapon: AmmoRule, ammo: AmmoId): boolean {
  return weapon.ammo ? weapon.ammo.includes(ammo) : AMMOS.some(a => a.id === ammo && a.anyWeapon);
}

/** The index in AMMOS the weapon fires when `chosen` is picked: `chosen` itself, or the first ammo it does fire. */
export function ammoFor(weapon: AmmoRule, chosen: number): number {
  if (accepts(weapon, AMMOS[chosen].id)) return chosen;
  return AMMOS.findIndex(a => accepts(weapon, a.id));
}

/** The ammo after `current` that the weapon fires, in AMMOS's order and round again: what G and the `ammo` command step to. */
export function nextAmmo(weapon: AmmoRule, current: number): number {
  for (let k = 1; k <= AMMOS.length; k++) {
    const i = (current + k) % AMMOS.length;
    if (accepts(weapon, AMMOS[i].id)) return i;
  }
  return current;
}

/** The effect of this kind in the ammo's list, or undefined. */
export function effectOf<K extends EffectKind>(ammo: Ammo, kind: K): Extract<Effect, { kind: K }> | undefined {
  return ammo.effects.find((e): e is Extract<Effect, { kind: K }> => e.kind === kind);
}
