// How a gun warms up and overheats (#1103, lab: pickadoll): the Minigun fires slowly as its barrels start to turn,
// reaches its full rate as they come up to speed, and after a few seconds of that it overheats and has to cool down
// before it fires again. Its rate at full speed stays what it is; what holds it to the paint budget (#1491) is that it
// can't keep that rate up. Plain data and functions: no three.js, no DOM.
import { knockbackOf, WEAPONS, type Weapon, WeaponId } from './shots';
import type { TunableSpec, Tunables } from './tunables';

/** How one weapon spins up and heats up: the times, in s. */
export interface GunHeatRule {
  spinUpS: number; // from standing to full speed, with the trigger held; it spins down as fast when let go
  fullS: number; // of fire at the full rate fills the heat, and it overheats
  ventS: number; // it cools from full to cold in this long, with the trigger let go or once it has overheated
}

/** The weapons that spin up and overheat, by id; the rest fire at their coolS from the first shot. */
export const GUN_HEAT: Partial<Record<WeaponId, GunHeatRule>> = {
  // a burst of three seconds is the Minigun as it is; holding it down for six puts out about 280 N·s a second, under
  // the paint budget's 300 (tests/unit/game/sim/gun-heat.test.ts), against 532 for an endless stream
  [WeaponId.MINIGUN]: { spinUpS: 0.6, fullS: 3, ventS: 2.4 },
};

// standing, the wait between shots is this many times the full-speed coolS: the Minigun's first shots come 0.12 s
// apart, a stutter you hear and see before the stream. In an object so the registry can change it
const SPIN = { START_K: 4 };

/** One weapon's barrels and heat: plain data, kept per weapon so changing weapons doesn't cool one down. */
export interface GunHeat {
  spin: number; // 0 standing to 1 at full speed
  heat: number; // 0 cold to 1 overheated
  overheated: boolean; // it can't fire until it has cooled all the way down
}

export const newGunHeat = (): GunHeat => ({ spin: 0, heat: 0, overheated: false });

/** Steps the spin and the heat by `dt` s; `held`: the trigger is down on this weapon. */
export function stepGunHeat(g: GunHeat, rule: GunHeatRule, held: boolean, dt: number): void {
  const spinning = held && !g.overheated;
  g.spin = Math.min(1, Math.max(0, g.spin + (spinning ? dt : -dt) / rule.spinUpS));
  // it only cools while it isn't firing: held, between two shots, it is still firing
  if (!held || g.overheated) g.heat = Math.max(0, g.heat - dt / rule.ventS);
  if (g.overheated && g.heat === 0) g.overheated = false;
}

/** The wait after a shot, in s: `coolS` at full speed, SPIN.START_K times it standing. */
export const spunWaitS = (coolS: number, g: GunHeat) => coolS * (SPIN.START_K + (1 - SPIN.START_K) * g.spin);

/** Adds one shot's heat: a full-rate shot is a coolS share of fullS. True when this shot overheated it. */
export function heatShot(coolS: number, rule: GunHeatRule, g: GunHeat): boolean {
  g.heat += coolS / rule.fullS;
  if (g.heat < 1) return false;
  g.heat = 1;
  g.overheated = true;
  return true;
}

/**
 * Adds the Minigun's numbers to the registry, as `weapon.minigun.*`, so its rate, speed, spin-up and heat can be tried
 * from a link (`?dev&tune=`) or the console. Its speed keeps its push: the shot gets lighter as it gets faster.
 */
export function registerMinigunTunables(t: Tunables): void {
  const rule = GUN_HEAT[WeaponId.MINIGUN],
    // the table is `as const` for its types, not frozen: the lab reads these fields on every shot
    w = WEAPONS.find(x => x.id === WeaponId.MINIGUN) as Weapon | undefined;
  if (!rule || !w) throw new Error('minigun: no weapon or heat rule');
  t.add(
    'weapon.minigun.speed',
    { unit: 'm/s', min: 20, max: 1000, help: 'how fast its shots fly; their push stays the same' },
    () => w.speedMs,
    v => {
      const pushNs = knockbackOf(w);
      w.speedMs = v;
      w.shotMassKg = pushNs / v;
    },
  );
  // a field of an object with no index signature, which addFields needs
  const field = <K extends string>(key: string, obj: Record<K, number>, prop: K, spec: TunableSpec) =>
    t.add(
      key,
      spec,
      () => obj[prop],
      v => {
        obj[prop] = v;
      },
    );
  field('weapon.minigun.fire-gap', w, 'coolS', {
    unit: 's',
    min: 0.01,
    max: 0.5,
    help: 'between shots at full speed',
  });
  field('weapon.minigun.streak', w, 'streakM', {
    unit: 'm',
    min: 0,
    max: 20,
    help: 'how long each shot is drawn along its flight; 0 draws a round ball',
  });
  field('weapon.minigun.spread', w, 'spreadRad', {
    unit: 'rad',
    min: 0,
    max: 0.3,
    help: 'how far off the aim a shot can leave',
  });
  field('weapon.minigun.spin-up', rule, 'spinUpS', {
    unit: 's',
    min: 0.01,
    max: 3,
    help: 'from standing to its full rate, trigger held',
  });
  field('weapon.minigun.heat', rule, 'fullS', {
    unit: 's',
    min: 0.5,
    max: 30,
    help: 'of fire at the full rate before it overheats',
  });
  field('weapon.minigun.vent', rule, 'ventS', {
    unit: 's',
    min: 0.1,
    max: 10,
    help: 'to cool from overheated to cold',
  });
  t.addFields('weapon', SPIN, {
    START_K: {
      name: 'spin-start',
      unit: '×',
      min: 1,
      max: 10,
      help: 'how many times slower a spinning gun fires when it starts; 1 for full rate at once',
    },
  });
}
