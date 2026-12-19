import { afterEach, describe, expect, it } from 'vitest';
import {
  GUN_HEAT,
  type GunHeatRule,
  heatShot,
  newGunHeat,
  registerMinigunTunables,
  spunWaitS,
  stepGunHeat,
} from '#game/sim/gun-heat';
import { BURST_GAP_S, knockbackOf, WEAPONS, type Weapon, WeaponId } from '#game/sim/shots';
import { Tunables } from '#game/sim/tunables';

const DT = 1 / 60;

const weapon = (id: WeaponId) => {
  const w = WEAPONS.find(x => x.id === id);
  if (!w) throw new Error(id);
  return w;
};
const minigun = weapon(WeaponId.MINIGUN);
const rule = GUN_HEAT[WeaponId.MINIGUN] as GunHeatRule;

/**
 * Fires `w` as the lab does (pickadoll.ts) for `seconds` with the trigger held, or clicked CLICKS_PER_S times a second
 * for a weapon that isn't automatic, and gives the push its shots carried and how many pulls fired.
 */
const CLICKS_PER_S = 7; // a quick, steady finger
function fire(w: Weapon, seconds: number, heatRule: GunHeatRule | null = GUN_HEAT[w.id] ?? null) {
  const h = newGunHeat();
  let coolS = 0,
    burstLeft = 0,
    clicked = false,
    nextClickS = 0,
    pushNs = 0,
    pulls = 0;
  for (let i = 0; i * DT < seconds; i++) {
    coolS -= DT;
    if (i * DT >= nextClickS) {
      clicked = true;
      nextClickS += 1 / CLICKS_PER_S;
    }
    if (heatRule) stepGunHeat(h, heatRule, true, DT);
    if (coolS <= 0 && !h.overheated && (burstLeft > 0 || (w.auto ? true : clicked))) {
      clicked = false;
      burstLeft = burstLeft > 0 ? burstLeft - 1 : w.burst - 1;
      coolS = Math.max(coolS, -DT) + (burstLeft > 0 ? BURST_GAP_S : heatRule ? spunWaitS(w.coolS, h) : w.coolS);
      if (heatRule) heatShot(w.coolS, heatRule, h);
      pushNs += knockbackOf(w) * w.pellets;
      pulls++;
    }
  }
  return { pushNs, pulls };
}

// the paint budget (#1491): none of the weapons is strictly better, so none puts out much more push a second than the
// rest. Over HELD_S, so a weapon that can't keep its rate up, as the Minigun can't, counts what it really gives
const PAINT_BUDGET_NS_PER_S = 300,
  HELD_S = 6;

describe('the paint budget', () => {
  it.each(WEAPONS.map(w => [w.id, w] as const))('%s puts out at most 300 N·s a second over 6 s', (_id, w) => {
    expect(fire(w, HELD_S).pushNs / HELD_S).toBeLessThanOrEqual(PAINT_BUDGET_NS_PER_S);
  });

  it('would catch a Minigun that never overheats', () => {
    expect(fire(minigun, HELD_S, null).pushNs / HELD_S).toBeGreaterThan(PAINT_BUDGET_NS_PER_S);
  });
});

describe('the Minigun', () => {
  it('fires its first shots slowly and reaches its full rate as it spins up', () => {
    const h = newGunHeat();
    expect(spunWaitS(minigun.coolS, h)).toBeCloseTo(4 * minigun.coolS);
    for (let t = 0; t < rule.spinUpS; t += DT) stepGunHeat(h, rule, true, DT);
    expect(h.spin).toBe(1);
    expect(spunWaitS(minigun.coolS, h)).toBeCloseTo(minigun.coolS);
  });

  it('keeps its full rate through a 3 s burst', () => {
    // standing, it fires 1/(4 × 0.03) a second; once spun up, 1/0.03: most of 3 s is at the full rate
    const { pulls } = fire(minigun, 3);
    expect(pulls).toBeGreaterThan((3 - rule.spinUpS) / minigun.coolS);
  });

  it('overheats after about fullS of fire and waits ventS before it fires again', () => {
    const h = newGunHeat();
    h.spin = 1;
    let shots = 0;
    while (!heatShot(minigun.coolS, rule, h)) shots++;
    expect((shots + 1) * minigun.coolS).toBeCloseTo(rule.fullS);
    let cooledS = 0;
    while (h.overheated) {
      stepGunHeat(h, rule, true, DT);
      cooledS += DT;
    }
    expect(cooledS).toBeCloseTo(rule.ventS, 1);
    // its barrels stopped while it cooled, so it starts slowly again
    expect(h.spin).toBe(0);
  });

  it('cools while the trigger is let go, not between the shots of a held one', () => {
    const h = newGunHeat();
    h.heat = 0.5;
    stepGunHeat(h, rule, true, 1);
    expect(h.heat).toBe(0.5);
    stepGunHeat(h, rule, false, 1);
    expect(h.heat).toBeCloseTo(0.5 - 1 / rule.ventS);
  });

  it('spins down when let go, as fast as it spun up', () => {
    const h = newGunHeat();
    h.spin = 1;
    stepGunHeat(h, rule, false, rule.spinUpS / 2);
    expect(h.spin).toBeCloseTo(0.5);
  });
});

describe('the Minigun in the registry', () => {
  const t = new Tunables();
  registerMinigunTunables(t);
  afterEach(() => t.reset());

  it('keeps its push when its speed changes, so only the look and the flight change', () => {
    const pushNs = knockbackOf(minigun);
    t.set('weapon.minigun.speed', 150);
    expect(minigun.speedMs).toBe(150);
    expect(knockbackOf(minigun)).toBeCloseTo(pushNs);
  });

  it('changes its rate, its spin-up and its heat where the lab reads them', () => {
    t.set('weapon.minigun.fire-gap', 0.05);
    t.set('weapon.minigun.spin-up', 1.2);
    t.set('weapon.minigun.heat', 5);
    t.set('weapon.spin-start', 1);
    expect(minigun.coolS).toBe(0.05);
    expect(rule.spinUpS).toBe(1.2);
    expect(rule.fullS).toBe(5);
    expect(spunWaitS(minigun.coolS, newGunHeat())).toBeCloseTo(0.05); // 1: the full rate from the first shot
  });

  it('puts every number back on reset', () => {
    t.set('weapon.minigun.speed', 150);
    t.reset();
    expect(minigun.speedMs).toBe(384);
    expect(minigun.shotMassKg).toBeCloseTo(0.0416);
  });
});
