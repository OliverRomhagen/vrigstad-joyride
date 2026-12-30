// Prickskytt as it runs: painting Målgubben wins, a funktionär painted on the way costs nothing, a guest costs the
// verdict, and any hit paints a gubbe down. On an empty village, with nobody able to see or hear (the rules' own tests,
// sniper-mission.test.ts, pin the senses).
import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import type { Npc } from '#game/pedestrians';
import { damageFighter, type Fighter } from '#game/sim/fighter';
import { MissionRating, MissionState, PartyRole, VARDSHUSET } from '#game/sim/sniper-mission';
import { Sniper } from '#game/sniper';

function setup() {
  const commands = new Commands(),
    people: Npc[] = [],
    perch = VARDSHUSET.perch;
  const sniper = new Sniper({
    commands,
    crowd: {
      addFighter: (x: number, z: number, h: number, look: unknown, fighter: Fighter) => {
        const n = { x, z, h, look, fighter, down: false, phase: 0 } as unknown as Npc;
        people.push(n);
        return n;
      },
      removeFighter: () => {},
    },
    player: { x: perch.x, z: perch.z, y: 0, crouched: true },
    groundAt: () => 0,
    onPerch: true,
    standOnPerch: () => {},
    noises: { clearestHeard: () => false, raise: () => {}, newestSerial: 0 },
    clearLineFrom: () => () => false, // nothing seen: walls everywhere
    lightAt: () => 1,
    game: { started: true, titleCardT: 0 },
    cars: [],
    removeCar: () => {},
    spawnTraffic: () => {},
    wanted: { stars: 0, clear: () => {} },
    weapons: { lendKit: () => {}, returnKit: () => {}, canLend: () => true },
    toast: () => {},
    inRoom: false,
    arenaOn: false,
    ended: () => {},
  });
  expect(commands.execute('prickskytt').ok).toBe(true);
  const byRole = (role: string) =>
    people.filter((_, i) => VARDSHUSET.party[i]!.role === role).map(n => n.fighter!) as Fighter[];
  return { sniper, byRole };
}

describe('Sniper', () => {
  it('paints a gubbe down with any gun’s hit, the minigun’s 6 HP (FIGHTER_HP_BY_WEAPON) too', () => {
    const { byRole } = setup();
    expect(damageFighter(byRole(PartyRole.GUEST)[0]!, 6)).toBe(true);
  });

  it('wins tyst with Målgubben painted, a funktionär painted on the way and nobody seeing', () => {
    const { sniper, byRole } = setup();
    damageFighter(byRole(PartyRole.GUARD)[0]!, 75);
    sniper.step(1 / 60);
    damageFighter(byRole(PartyRole.TARGET)[0]!, 75);
    sniper.step(1 / 60);
    expect(sniper.report).toMatchObject({ state: MissionState.WON, rating: MissionRating.TYST, painted: 2 });
  });

  it('calls it slarvig with a guest painted', () => {
    const { sniper, byRole } = setup();
    damageFighter(byRole(PartyRole.GUEST)[0]!, 75);
    sniper.step(1 / 60);
    damageFighter(byRole(PartyRole.TARGET)[0]!, 75);
    sniper.step(1 / 60);
    expect(sniper.report?.rating).toBe(MissionRating.SLARVIG);
  });
});
