// Prickskytt as it runs: painting Målgubben wins, a funktionär painted on the way costs nothing, a guest costs the
// verdict, and any hit paints a gubbe down. On an empty village, with nobody able to see or hear (the rules' own tests,
// sniper-mission.test.ts, pin the senses).
import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import type { Npc } from '#game/pedestrians';
import { damageFighter, type Fighter } from '#game/sim/fighter';
import type { ModeSetup } from '#game/sim/mode-setup';
import { ALARM_FREEZE_S, MissionRating, MissionState, PartyRole, VARDSHUSET } from '#game/sim/sniper-mission';
import { Sniper } from '#game/sniper';

/** `seen`: the funktionärer's sight is clear and you stand; `heard()`: whether a shot from the perch is heard now */
function setup({
  seen = false,
  heard = (): boolean => false,
  panelOpen = (): boolean => false,
}: {
  seen?: boolean;
  heard?: () => boolean;
  panelOpen?: () => boolean;
} = {}) {
  const commands = new Commands(),
    people: Npc[] = [],
    screens: ModeSetup[] = [],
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
    player: { x: perch.x, z: perch.z, y: 0, crouched: !seen },
    groundAt: () => 0,
    onPerch: true,
    standOnPerch: () => {},
    noises: {
      clearestHeard: (_x: number, _z: number, _k: number, _i: number, out: { x: number; z: number }) => {
        if (!heard()) return false;
        out.x = perch.x;
        out.z = perch.z;
        return true;
      },
      raise: () => {},
      newestSerial: 0,
    },
    clearLineFrom: () => (seen ? () => true : () => false), // unseen: walls everywhere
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
    openSetup: (screen: ModeSetup) => {
      screens.push(screen);
      return true;
    },
    anyPanelOpen: panelOpen,
  });
  expect(commands.execute('prickskytt').ok).toBe(true);
  const byRole = (role: string) =>
    people.filter((_, i) => VARDSHUSET.party[i]!.role === role).map(n => n.fighter!) as Fighter[];
  const npcOf = (role: string) => people.find((_, i) => VARDSHUSET.party[i]!.role === role)!;
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 60) sniper.step(1 / 60);
  };
  return { sniper, byRole, npcOf, run, screens, commands };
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

  it('isn’t seen standing in plain view while nobody has heard anything: nobody watches the tower', () => {
    const { sniper, run } = setup({ seen: true });
    run(20);
    expect(sniper.report?.state).toBe(MissionState.CALM);
  });

  it('is seen standing once a funktionär has heard the shot, and he looks up at the tower', () => {
    let shot = false;
    const { sniper, run } = setup({ seen: true, heard: () => shot });
    run(6); // past the start's grace
    shot = true;
    run(0.1);
    shot = false;
    run(8);
    expect(sniper.report?.state).toBe(MissionState.ALARM);
  });

  it('stands Målgubben frozen at the alarm for ALARM_FREEZE_S, then runs', () => {
    let shot = false;
    const { sniper, run, npcOf } = setup({ seen: true, heard: () => shot });
    run(6);
    shot = true;
    run(0.1);
    shot = false;
    let steps = 0;
    while (sniper.report?.state !== MissionState.ALARM && steps++ < 600) sniper.step(1 / 60);
    const target = npcOf(PartyRole.TARGET),
      at = { x: target.x, z: target.z };
    run(ALARM_FREEZE_S - 0.2);
    expect(Math.hypot(target.x - at.x, target.z - at.z)).toBeLessThan(0.01);
    run(1.5);
    expect(Math.hypot(target.x - at.x, target.z - at.z)).toBeGreaterThan(1);
  });

  it('offers Try again or Leave a moment after the verdict, once nothing else is open', () => {
    let isOpen = true;
    const { sniper, byRole, run, screens } = setup({ panelOpen: () => isOpen });
    damageFighter(byRole(PartyRole.TARGET)[0]!, 75);
    run(3);
    expect(screens).toHaveLength(0); // the console is open: it waits
    isOpen = false;
    run(5);
    expect(screens).toHaveLength(1); // and once only
    expect(screens[0]).toMatchObject({
      start: 'Try again',
      command: 'prickskytt again',
      leaveLine: 'prickskytt off',
      fields: [],
    });
    expect(sniper.report?.state).toBe(MissionState.WON);
  });

  it('lays it out anew on prickskytt again, with no end screen left to open', () => {
    const { sniper, byRole, run, screens, commands } = setup();
    damageFighter(byRole(PartyRole.TARGET)[0]!, 75);
    run(1);
    expect(commands.execute('prickskytt again').ok).toBe(true);
    run(3);
    expect(screens).toHaveLength(0);
    expect(sniper.report).toMatchObject({ state: MissionState.CALM, rating: null, painted: 0 });
  });

  it('fails once Målgubben reaches cover, and offers Try again then too', () => {
    let shot = false;
    const { sniper, run, screens } = setup({ seen: true, heard: () => shot });
    run(6);
    shot = true;
    run(0.1);
    shot = false;
    let steps = 0;
    while (sniper.report?.state !== MissionState.FAILED && steps++ < 60 * 120) sniper.step(1 / 60);
    expect(sniper.report?.state).toBe(MissionState.FAILED);
    run(3);
    expect(screens).toHaveLength(1);
    expect(screens[0]).toMatchObject({ title: 'Målgubben got away', start: 'Try again' });
  });
});
