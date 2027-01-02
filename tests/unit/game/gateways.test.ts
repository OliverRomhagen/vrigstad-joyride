import { describe, expect, it, vi } from 'vitest';
import { BUILT_IN_MACROS, MODES } from '#game/built-in-macros';
import { Commands, refuse } from '#game/commands';
import { Gateways, type GatewaysDeps, SEEN_KEY } from '#game/gateways';
import { MenuKey } from '#game/menu-key';
import { ModeNow } from '#game/menu-tabs.svelte';
import { HOME } from '#game/player';
import {
  arenaSite,
  bossmakarnSite,
  closetSite,
  GATEWAYS,
  GatewayId,
  GatewayKind,
  type GatewaySite,
  gatewayMark,
  gilletNoticeSite,
  hagabananSite,
  hasMode,
  INDOOR_GATEWAY_REACH_M,
  type ModeGateway,
  rcStandSite,
  skjutbananSite,
  spotBeside,
  type TryGateway,
} from '#game/sim/gateways';
import { NoteId } from '#game/sim/notes';
import type { Rideable } from '#game/sim/riding';
import { GUN_BENCH, PAVILION } from '#game/sim/shooting-range';
import { ridden } from './ridden';

const rc = rcStandSite({ x: 0, z: 0, h: -Math.PI / 2 }),
  haga = hagabananSite({ x: 100, z: 0, h: 0 }),
  hagaMode = haga.gateway as ModeGateway, // what the motocross says: a mode's
  closet = closetSite(),
  // a try gateway, as the paddock's (#97), made up here so the test holds whatever the paddock's says
  paddockGateway: TryGateway = {
    kind: GatewayKind.TRY,
    id: 'paddock' as GatewayId,
    name: 'Horses',
    enter: 'See the horses',
    lab: 'horses',
    says: 'The horses graze in the paddock.',
  },
  paddock = {
    gateway: paddockGateway,
    x: 0,
    z: 100,
    h: 0,
  };

/** A game with both gateways, the lines they run recorded, and the menu plate's last menu kept to press. */
function setUp(over: Partial<GatewaysDeps> = {}, labs: string[] = []) {
  const ran: string[] = [],
    commands = new Commands(),
    store = new Map<string, string>(),
    menus: { title: string; items: [string, string][]; pick: (k: string) => void; note: string | null }[] = [];
  commands.register('go', {
    help: 'a stand-in',
    run: a => {
      ran.push('go ' + a.join(' '));
      return 'ok';
    },
  });
  commands.register('rc', {
    help: 'a stand-in',
    run: a => {
      ran.push('rc ' + a.join(' '));
      return 'ok';
    },
  });
  commands.register('macro', {
    help: 'a stand-in',
    run: a => {
      ran.push('macro ' + a.join(' '));
      return 'ok';
    },
  });
  commands.register('look', {
    help: 'a stand-in',
    run: a => {
      ran.push('look ' + a.join(' '));
      return 'ok';
    },
  });
  const player = { x: rc.x, z: rc.z, h: 0 },
    game = { started: true, ride: null as Rideable | null },
    deps: GatewaysDeps = {
      sites: [rc, haga, paddock],
      player,
      game,
      labOn: id => labs.includes(id),
      modeLoaded: () => true,
      inRoom: false,
      wanted: () => false,
      commands,
      openMenu: (_kind, title, items, pick, _stay, note) => {
        menus.push({ title, items, pick, note: note ?? null });
      },
      toast: vi.fn(),
      readNote: vi.fn(() => true),
      standAt: vi.fn((x: number, z: number) => {
        player.x = x;
        player.z = z;
      }),
      reloadWith: vi.fn(),
      pending: null,
      forgetPending: vi.fn(),
      storage: () => ({ getItem: k => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) }),
      plate: { hidden: true, textContent: '' } as HTMLElement,
      modeNow: new ModeNow(),
      ...over,
    };
  return { gateways: new Gateways(deps), deps, ran, menus, store, player, game, commands };
}

describe('a gateway without a lab', () => {
  it('runs its lines on E and puts you in its mode', () => {
    const { gateways, deps, ran, player } = setUp();
    player.x = haga.x;
    player.z = haga.z;
    expect(gateways.offer).toMatchObject({ label: 'Ride the motocross', run: 'gateway', mark: 'gateway:hagabanan' });
    expect(gateways.press()).toBe(true);
    expect(ran).toEqual(['macro hagabanan']);
    expect(gateways.on).toBe('hagabanan');
    expect(deps.modeNow.name).toBe("Hagabanan's motocross");
    expect(deps.plate.hidden).toBe(false);
  });

  it("opens Lillebror's screen on E, with no notice and no reload, now that the RC toys are out for everyone", () => {
    const { gateways, deps, menus, ran } = setUp();
    expect(gateways.offer).toMatchObject({ label: "Borrow Lillebror's RC toys", notes: undefined }); // no Lab tag
    expect(gateways.press()).toBe(true);
    expect(menus).toEqual([]);
    expect(deps.reloadWith).not.toHaveBeenCalled();
    expect(ran).toEqual(['go rc', 'rc setup']); // behind the plane, with his screen open
    expect(gateways.on).toBe('rc-stand');
  });

  it("waits for the RC toys' code on E, saying so, then goes in by itself", () => {
    let loaded = false;
    const { gateways, deps, ran } = setUp({ modeLoaded: () => loaded });
    expect(gateways.press()).toBe(true);
    expect(deps.toast).toHaveBeenLastCalledWith('Lillebror is fetching his toys…', 2.5);
    gateways.update();
    expect(ran).toEqual([]); // not refused: waiting
    gateways.press(); // a second E while it waits says so again, and goes in only once
    expect(deps.toast).toHaveBeenCalledTimes(2);
    loaded = true;
    gateways.update();
    expect(ran).toEqual(['go rc', 'rc setup']);
    expect(gateways.on).toBe('rc-stand');
  });

  it("says the RC toys didn't load once their download failed, on E and while it waited", () => {
    let failed = false;
    const { gateways, deps, ran } = setUp({ modeLoaded: () => false, modeFailed: () => failed });
    gateways.press();
    failed = true;
    gateways.update(); // failed while it waited: said once, and no longer waited for
    expect(deps.toast).toHaveBeenLastCalledWith("Lillebror's toys didn't load. Reload the page to try again.", 4);
    gateways.update();
    expect(deps.toast).toHaveBeenCalledTimes(2);
    gateways.press(); // E again: said at once, nothing waits
    expect(deps.toast).toHaveBeenCalledTimes(3);
    expect(deps.toast).toHaveBeenLastCalledWith("Lillebror's toys didn't load. Reload the page to try again.", 4);
    gateways.update();
    expect(ran).toEqual([]);
    expect(gateways.on).toBeNull();
  });

  it('offers to leave at the gateway, and E there puts you back beside it', () => {
    const { gateways, deps, player } = setUp();
    player.x = haga.x;
    player.z = haga.z;
    gateways.press();
    expect(gateways.offer?.label).toBe('Leave the motocross');
    gateways.press();
    const at = spotBeside(haga);
    expect(deps.standAt).toHaveBeenCalledWith(at.x, at.z, at.h);
    expect(gateways.on).toBeNull();
    expect(deps.modeNow.name).toBeNull();
    expect(deps.plate.hidden).toBe(true);
  });

  it('stays out of the mode when a line is refused, and says why', () => {
    const refusing = new Commands();
    refusing.register('macro', { help: 'a stand-in', run: () => refuse('no-bike', 'No bike here.') });
    const { gateways, deps, player } = setUp({ commands: refusing });
    player.x = haga.x;
    player.z = haga.z;
    gateways.press();
    expect(gateways.on).toBeNull();
    expect(deps.toast).toHaveBeenCalledWith('No bike here.', 2.5);
  });

  it('is out of reach in a car and away from it, so E does what else is there', () => {
    const { gateways, player, game } = setUp();
    player.x = 50;
    expect(gateways.press()).toBe(false);
    player.x = haga.x;
    player.z = haga.z;
    game.ride = ridden();
    expect(gateways.offer).toBeNull();
    expect(gateways.press()).toBe(false);
  });

  it('ends its mode where you are on a respawn, without moving you, and laughs only on Gripen!', () => {
    const { gateways, deps, player } = setUp();
    player.x = haga.x;
    player.z = haga.z;
    gateways.press();
    vi.mocked(deps.toast).mockClear();
    gateways.end();
    expect(gateways.on).toBeNull();
    expect(deps.standAt).not.toHaveBeenCalled();
    expect(deps.toast).not.toHaveBeenCalled(); // R or Back to Torget: you chose to go
    gateways.press();
    gateways.end(true);
    expect(deps.toast).toHaveBeenLastCalledWith(hagaMode.saysEnded, 3);
  });

  it('refuses the Play tab’s Leave while the police are after you, away from the gateway', () => {
    let stars = true;
    const { gateways, deps, player } = setUp({ wanted: () => stars });
    player.x = haga.x;
    player.z = haga.z;
    gateways.press();
    player.x += 300;
    gateways.leave();
    expect(gateways.on).toBe(haga.gateway.id);
    expect(deps.toast).toHaveBeenLastCalledWith('Lose the police first.', 2.5);
    stars = false;
    gateways.leave();
    expect(gateways.on).toBeNull();
  });
});

/**
 * A lab gateway: Lillebror's, standing in for one, with the donut challenge's lab, so these tests outlive any one
 * experiment (the RC toys have left the lab).
 */
const labbed: GatewaySite = { ...rc, gateway: { ...rc.gateway, lab: 'donuts' } };
const setUpLab = (over: Partial<GatewaysDeps> = {}, labs: string[] = []) =>
  setUp({ sites: [labbed, haga], ...over }, labs);
describe('a mode left from inside it', () => {
  it('puts you back beside its gateway with its goodbye, as its Leave does', () => {
    const { gateways, deps, player } = setUp();
    player.x = haga.x;
    player.z = haga.z;
    gateways.press();
    player.x += 300; // out on the course, far from the gateway
    vi.mocked(deps.toast).mockClear();
    gateways.seeOut();
    const at = spotBeside(haga);
    expect(deps.standAt).toHaveBeenLastCalledWith(at.x, at.z, at.h);
    expect(gateways.on).toBeNull();
    expect(deps.toast).toHaveBeenCalledOnce();
    expect(deps.toast).toHaveBeenCalledWith(hagaMode.saysOut[0]);
  });

  it("says goodbye once when its own leave lines end the mode, as the arena's do", () => {
    const range = skjutbananSite(),
      { gateways, deps, player, commands } = setUp({ sites: [rc, haga, range] });
    commands.register('practice', {
      help: 'a stand-in that ends the mode from inside, as `arena off` does',
      run: () => {
        gateways.seeOut();
        return 'ok';
      },
    });
    player.x = range.x;
    player.z = range.z;
    gateways.press();
    vi.mocked(deps.toast).mockClear();
    gateways.leave();
    expect(gateways.on).toBeNull();
    expect(deps.toast).toHaveBeenCalledOnce();
  });
});

describe('a lab gateway', () => {
  it('tags its offer as a lab', () => {
    expect(setUpLab().gateways.offer).toMatchObject({
      label: "Borrow Lillebror's RC toys",
      run: 'gateway',
      notes: [{ kind: 'tag', text: 'Lab' }],
    });
  });

  it('with its lab off, says the page loads again, and loads it with the lab and the gateway', () => {
    const { gateways, deps, menus, ran } = setUpLab();
    gateways.press();
    expect(menus[0]!.title).toBe('RC toys is an experiment');
    expect(menus[0]!.note).toMatch(/page loads again/);
    menus[0]!.pick(MenuKey.OK);
    expect(deps.reloadWith).toHaveBeenCalledWith('donuts', 'rc-stand');
    expect(menus[1]!.items).toEqual([]); // nothing to press while it loads
    gateways.press(); // E again, after Esc closed it: the plate again, not a second reload
    expect(menus[2]!.title).toBe('Loading the page again…');
    expect(deps.reloadWith).toHaveBeenCalledTimes(1);
    expect(ran).toEqual([]);
  });

  it('does nothing on Not now', () => {
    const { gateways, deps, menus, ran } = setUpLab();
    gateways.press();
    menus[0]!.pick(MenuKey.NO);
    expect(deps.reloadWith).not.toHaveBeenCalled();
    expect(ran).toEqual([]);
  });

  it('with its lab on, says it once in this browser, then goes straight in', () => {
    const { gateways, menus, ran, store } = setUpLab({}, ['donuts']);
    gateways.press();
    expect(menus[0]!.note).not.toMatch(/page loads again/);
    menus[0]!.pick(MenuKey.OK);
    expect(ran).toEqual([]); // the notice is still open as it picks: its setup screen would be refused
    gateways.press(); // E again before the update: no second notice over the way in
    expect(menus).toHaveLength(1);
    gateways.update();
    expect(ran).toEqual(['go rc', 'rc setup']); // behind the plane, with Lillebror's screen open
    expect(store.get(SEEN_KEY)).toBe('["donuts"]');
    gateways.press(); // leave: its own lines, then back beside Lillebror
    gateways.press(); // and in again, with no notice
    expect(menus).toHaveLength(1);
    expect(ran).toEqual(['go rc', 'rc setup', 'rc back', 'go rc', 'rc setup']);
  });

  it("tidies its mode's things away when another gateway's mode starts", () => {
    const { gateways, menus, ran, player } = setUpLab({}, ['donuts']);
    gateways.press();
    menus[0]!.pick(MenuKey.OK);
    gateways.update();
    expect(gateways.on).toBe('rc-stand');
    player.x = haga.x;
    player.z = haga.z;
    gateways.press();
    expect(ran).toEqual(['go rc', 'rc setup', 'rc back', 'macro hagabanan']); // the toys handed back, then the motocross
    expect(gateways.on).toBe('hagabanan');
  });

  it('runs its way in after the reload, once the lab’s code is in', () => {
    let loaded = false;
    const { gateways, deps, ran, store, player } = setUpLab({ pending: 'rc-stand', modeLoaded: () => loaded }, [
      'donuts',
    ]);
    player.x = 30; // the way in runs wherever you start
    gateways.update();
    expect(ran).toEqual([]);
    loaded = true;
    gateways.update();
    gateways.update();
    expect(ran).toEqual(['go rc', 'rc setup']);
    expect(gateways.on).toBe('rc-stand');
    expect(deps.forgetPending).toHaveBeenCalledOnce();
    expect(store.get(SEEN_KEY)).toBe('["donuts"]'); // its notice was said before the reload
  });

  it('waits for the lab’s code on E, when the lab is on and its notice seen', () => {
    let loaded = false;
    const { gateways, ran, store } = setUpLab({ modeLoaded: () => loaded }, ['donuts']);
    store.set(SEEN_KEY, '["donuts"]');
    gateways.press();
    expect(ran).toEqual([]); // its setup isn't there to open yet
    loaded = true;
    gateways.update();
    expect(ran).toEqual(['go rc', 'rc setup']);
  });

  it('drops the way in when you walk off before the lab’s code is in', () => {
    let loaded = false;
    const { gateways, deps, ran, store, player } = setUpLab({ modeLoaded: () => loaded }, ['donuts']);
    store.set(SEEN_KEY, '["donuts"]');
    gateways.press();
    player.x += 10;
    gateways.update();
    loaded = true;
    gateways.update();
    expect(ran).toEqual([]); // not sent back to Lillebror
    expect(gateways.on).toBeNull();
    expect(deps.standAt).not.toHaveBeenCalled();
  });

  it('drops the way in after the reload when you walk off from where you start', () => {
    let loaded = false;
    const { gateways, ran, player } = setUpLab({ pending: 'rc-stand', modeLoaded: () => loaded }, ['donuts']);
    gateways.update(); // where you start
    player.z += 10;
    loaded = true;
    gateways.update();
    expect(ran).toEqual([]);
  });

  it('in a room, shows only to a player who has its lab on', () => {
    expect(setUpLab({ inRoom: true }).gateways.near()).toBeNull();
    expect(setUpLab({ inRoom: true }, ['donuts']).gateways.near()).toBe(labbed);
    // and its mark with it: shows is what the marks are drawn by
    expect(setUpLab({ inRoom: true }).gateways.shows(labbed)).toBe(false);
    expect(setUpLab({ inRoom: true }, ['donuts']).gateways.shows(labbed)).toBe(true);
    expect(setUpLab({}).gateways.shows(labbed)).toBe(true);
  });

  it('reads a broken saved list as none', () => {
    const { gateways, menus, store } = setUpLab({}, ['donuts']);
    store.set(SEEN_KEY, '{oops');
    gateways.press();
    expect(menus).toHaveLength(1);
  });
});

describe('a try gateway', () => {
  function atPaddock(over: Partial<GatewaysDeps> = {}, labs: string[] = []) {
    const t = setUp(over, labs);
    t.player.x = paddock.x;
    t.player.z = paddock.z;
    return t;
  }

  it('with its lab off, offers it as a lab and loads the page again with it on', () => {
    const { gateways, deps, menus, ran } = atPaddock();
    expect(gateways.offer).toMatchObject({ label: 'See the horses', notes: [{ kind: 'tag', text: 'Lab' }] });
    gateways.press();
    expect(menus[0]!.title).toBe('Horses is an experiment');
    menus[0]!.pick(MenuKey.OK);
    expect(deps.reloadWith).toHaveBeenCalledWith('horses', 'paddock');
    expect(ran).toEqual([]);
  });

  it('after the reload, says what there is to try once the lab’s code is in, and puts you in no mode', () => {
    let loaded = false;
    const { gateways, deps, ran, store } = atPaddock({ pending: 'paddock', modeLoaded: () => loaded }, ['horses']);
    gateways.update();
    expect(deps.toast).not.toHaveBeenCalled();
    loaded = true;
    gateways.update();
    expect(deps.toast).toHaveBeenCalledWith('The horses graze in the paddock.', 3.5);
    expect(gateways.on).toBeNull();
    expect(deps.plate.hidden).toBe(true);
    expect(ran).toEqual([]);
    expect(store.get(SEEN_KEY)).toBe('["horses"]');
  });

  it('shows only while its lab is off, and never in a room', () => {
    expect(atPaddock().gateways.shows(paddock)).toBe(true);
    const on = atPaddock({}, ['horses']).gateways;
    expect(on.shows(paddock)).toBe(false);
    expect(on.near()).toBeNull(); // so E does what else is there
    expect(on.marks.map(m => m.id)).not.toContain('gateway:paddock');
    expect(atPaddock({ inRoom: true }).gateways.shows(paddock)).toBe(false);
    expect(atPaddock({ inRoom: true }, ['horses']).gateways.shows(paddock)).toBe(false);
  });

  it('leaves the mode you are in as it is', () => {
    const { gateways, ran, player } = atPaddock({ pending: 'paddock', modeLoaded: () => true }, ['horses']);
    player.x = haga.x;
    player.z = haga.z;
    gateways.press();
    gateways.update();
    expect(gateways.on).toBe('hagabanan');
    expect(ran).toEqual(['macro hagabanan']);
  });
});

describe('a mode you came into by its macro (?mode= or the console, #2220)', () => {
  const run = (gateways: Gateways, name: string) => {
    gateways.entering(name);
    gateways.entered(name);
  };

  it("shows its gateway's plate, and Leave puts you beside the gateway as after E", () => {
    const { gateways, deps } = setUp();
    run(gateways, 'hagabanan');
    expect(gateways.on).toBe('hagabanan');
    expect(deps.modeNow.name).toBe("Hagabanan's motocross");
    expect(deps.plate.hidden).toBe(false);
    gateways.leave();
    const at = spotBeside(haga);
    expect(deps.standAt).toHaveBeenCalledWith(at.x, at.z, at.h);
    expect(deps.modeNow.name).toBeNull();
  });

  // the modes with no gateway that tidy up after themselves, each with its plate name, so a slip in either one's lines shows
  const chaseModes = [
    { mode: 'police-chase', plate: 'Police chase' },
    { mode: 'roadblock', plate: 'Roadblock' },
  ];

  it.each(chaseModes)(
    'with no gateway, is named by its macro, and Leave tidies $mode up and leaves you where you are',
    ({ mode, plate }) => {
      const { gateways, deps, commands, ran } = setUp({ wanted: () => true });
      for (const name of ['stars', 'god'])
        commands.register(name, { help: 'a stand-in', run: a => `${ran.push(`${name} ${a.join(' ')}`)}` });
      run(gateways, mode);
      expect(deps.modeNow.name).toBe(plate);
      expect(gateways.on).toBeNull();
      gateways.leave();
      expect(ran).toEqual(['stars 0', 'god off']);
      expect(deps.standAt).not.toHaveBeenCalled();
      expect(deps.modeNow.name).toBeNull();
      expect(deps.plate.hidden).toBe(true);
      expect(deps.toast).toHaveBeenLastCalledWith('Back in the village.');
    },
  );

  it('tidies the mode you were in before the next one sets up, but not another round at the same gateway', () => {
    const { gateways, ran, player } = setUp();
    player.x = rc.x;
    run(gateways, 'horn');
    run(gateways, 'hagabanan');
    expect(ran).toEqual([]); // neither has anything to tidy
    gateways.end();
    expect(gateways.on).toBeNull();
    const two = setUp({ sites: [arenaSite()] });
    two.commands.register('arena', { help: 'a stand-in', run: a => `${two.ran.push('arena ' + a.join(' '))}` });
    run(two.gateways, 'arena');
    run(two.gateways, 'arena-challenge');
    expect(two.ran).toEqual([]);
    expect(two.gateways.on).toBe('arena');
    run(two.gateways, 'horn');
    expect(two.ran).toEqual(['arena off']);
    expect(two.deps.modeNow.name).toBe('Horn');
  });

  it('tells two modes apart by their macro, not their plate, which they can share', () => {
    const plates: string[] = [],
      plate = {
        hidden: true,
        set textContent(t: string) {
          plates.push(t);
        },
      } as unknown as HTMLElement;
    const { gateways } = setUp({ plate });
    const garage = BUILT_IN_MACROS.find(m => m.name === 'garage')!,
      bikeGarage = BUILT_IN_MACROS.find(m => m.name === 'bike-garage')!;
    expect(garage.title).toBe(bikeGarage.title);
    run(gateways, 'garage');
    run(gateways, 'garage'); // the same mode again: nothing to tidy
    run(gateways, 'bike-garage'); // another one: the garage's plate taken down first
    expect(plates).toEqual([garage.title, '', bikeGarage.title]);
  });

  it.each(chaseModes)('with no gateway, $mode is tidied up when R, a knock-out or Gripen! ends it', ({ mode }) => {
    const { gateways, deps, commands, ran } = setUp();
    for (const name of ['stars', 'god'])
      commands.register(name, { help: 'a stand-in', run: a => `${ran.push(`${name} ${a.join(' ')}`)}` });
    run(gateways, mode);
    gateways.end();
    // god mode off, not left on after the chase; the stars are the bust's or the respawn's own to clear
    expect(ran).toEqual(['god off']);
    expect(deps.modeNow.name).toBeNull();
    expect(deps.standAt).not.toHaveBeenCalled();
    run(gateways, mode);
    gateways.end(true);
    expect(deps.toast).not.toHaveBeenCalled(); // nothing over Gripen!, which says it all
  });

  it('takes a half set-up mode down again when its macro stops at a refused line', () => {
    const { gateways, deps, commands, ran } = setUp();
    for (const name of ['stars', 'god'])
      commands.register(name, { help: 'a stand-in', run: a => `${ran.push(`${name} ${a.join(' ')}`)}` });
    gateways.entering('police-chase');
    gateways.refused('police-chase');
    expect(ran).toEqual(['god off']); // not stars 0: the stars you had before are yours
    expect(deps.modeNow.name).toBeNull();
    const two = setUp({ sites: [arenaSite()] });
    two.commands.register('arena', { help: 'a stand-in', run: a => `${two.ran.push('arena ' + a.join(' '))}` });
    two.gateways.entering('arena-challenge');
    two.gateways.refused('arena-challenge');
    expect(two.ran).toEqual(['arena off']);
    const at = spotBeside(arenaSite());
    expect(two.deps.standAt).toHaveBeenCalledWith(at.x, at.z, at.h); // beside its gateway, as a refused way in at it
    run(two.gateways, 'arena');
    two.ran.length = 0;
    two.gateways.refused('arena-challenge'); // the mode you're in: left alone
    expect(two.ran).toEqual([]);
    expect(two.gateways.on).toBe('arena');
  });

  it('counts the arena as one mode whether you came in by Gunnar or by his notice', () => {
    const arena = arenaSite(),
      notice = gilletNoticeSite(null),
      { gateways, deps, player, commands, ran } = setUp({ sites: [arena, notice] });
    commands.register('arena', { help: 'a stand-in', run: a => `${ran.push('arena ' + a.join(' '))}` });
    player.x = notice.x;
    player.z = notice.z;
    gateways.press();
    vi.mocked(deps.readNote).mock.calls[0]![1].run();
    expect(gateways.on).toBe('gillet-notice');
    ran.length = 0;
    run(gateways, 'arena-challenge'); // the harder round, on the same grounds
    expect(ran).toEqual([]); // not torn down and laid again
    expect(gateways.on).toBe('gillet-notice'); // and Leave still takes you back to the notice
    gateways.leave();
    const at = spotBeside(notice);
    expect(deps.standAt).toHaveBeenLastCalledWith(at.x, at.z, at.h);
  });

  it('on foot, tidies the last mode where you are, so a refused way in leaves you where you pressed', () => {
    const range = skjutbananSite(),
      ran: string[] = [],
      commands = new Commands();
    commands.register('practice', { help: 'a stand-in', run: a => `${ran.push('practice ' + a.join(' '))}` });
    commands.register('macro', { help: 'a stand-in', run: () => refuse('wanted', 'Lose the police first.') });
    const { gateways, deps, player } = setUp({ sites: [range, haga], commands });
    run(gateways, 'skjutbanan');
    expect(gateways.on).toBe('skjutbanan');
    player.x = haga.x;
    player.z = haga.z;
    gateways.press();
    expect(ran).toEqual(['practice off']); // the lent weapon back
    expect(deps.standAt).not.toHaveBeenCalled(); // not pulled back to the range
    expect([player.x, player.z]).toEqual([haga.x, haga.z]);
    expect(deps.toast).toHaveBeenLastCalledWith('Lose the police first.', 2.5);
  });

  it("on foot, puts you back where you pressed when the last mode's lines moved you", () => {
    const ran: string[] = [],
      commands = new Commands();
    const { gateways, deps, player, store } = setUp({ commands }, ['rc']);
    for (const name of ['go', 'rc'])
      commands.register(name, {
        help: 'a stand-in that moves you, as a leave line may',
        run: a => {
          [player.x, player.z] = [rc.x + 3, rc.z];
          return `${ran.push(`${name} ${a.join(' ')}`)}`;
        },
      });
    commands.register('macro', { help: 'a stand-in', run: () => refuse('wanted', 'Lose the police first.') });
    store.set(SEEN_KEY, '["rc"]');
    gateways.press(); // Lillebror's toys
    expect(gateways.on).toBe('rc-stand');
    player.x = haga.x;
    player.z = haga.z;
    vi.mocked(deps.standAt).mockClear();
    gateways.press();
    expect(ran.at(-1)).toBe('rc back'); // the toys handed back
    expect(deps.standAt).toHaveBeenCalledWith(haga.x, haga.z, 0);
    expect([player.x, player.z]).toEqual([haga.x, haga.z]); // not left at the RC stand
  });

  it("from the console, leaves you where the last mode's lines put you (arena off: out of the training room)", () => {
    const range = skjutbananSite(),
      commands = new Commands();
    const { gateways, deps, player } = setUp({ sites: [range], commands });
    commands.register('practice', {
      help: 'a stand-in that moves you',
      run: () => {
        player.x = 4321;
        return 'moved';
      },
    });
    run(gateways, 'skjutbanan');
    run(gateways, 'horn');
    expect(deps.standAt).not.toHaveBeenCalled();
    expect(player.x).toBe(4321);
  });

  it('tidies the last mode from a car too, beside its gateway, where its lines can run', () => {
    const game = { started: true, ride: null as Rideable | null },
      ran: string[] = [],
      commands = new Commands();
    for (const name of ['go', 'rc'])
      commands.register(name, {
        help: 'a stand-in that refuses in a car, as a leave line may',
        run: a => (game.ride ? refuse('in-car', 'Get out of the car first.') : `${ran.push(`${name} ${a.join(' ')}`)}`),
      });
    const standAt = vi.fn(() => {
      game.ride = null;
    });
    const { gateways, deps, store } = setUp({ game, commands, standAt }, ['rc']);
    store.set(SEEN_KEY, '["rc"]');
    gateways.press(); // Lillebror's toys
    expect(gateways.on).toBe('rc-stand');
    game.ride = ridden(); // got into a car since
    run(gateways, 'horn');
    const at = spotBeside(rc);
    expect(standAt).toHaveBeenCalledWith(at.x, at.z, at.h);
    expect(ran).toEqual(['go rc', 'rc setup', 'rc back']); // the toys handed back, not refused
    expect(deps.modeNow.name).toBe('Horn');
  });

  it('is left alone by a macro that is no mode', () => {
    const { gateways, deps } = setUp();
    run(gateways, 'horn');
    run(gateways, 'calm');
    expect(deps.modeNow.name).toBe('Horn');
  });

  it('has a plate name for every mode there is', () => {
    const ofGateway = (name: string) => GATEWAYS.filter(hasMode).find(g => g.id === name || g.modes?.includes(name));
    for (const m of BUILT_IN_MACROS.filter(m => m.showcase)) expect(m.title ?? ofGateway(m.name), m.name).toBeTruthy();
  });

  it("lists only modes there are as a gateway's own", () => {
    for (const g of GATEWAYS.filter(hasMode))
      for (const name of g.modes ?? []) expect(MODES, `${g.id}: ${name}`).toContain(name);
  });
});

describe("Gunnar's notice", () => {
  it('is nailed to the side of its tree towards where you start, facing there', () => {
    const trunk = { x: -15, z: 25, rM: 0.4 };
    const s = gilletNoticeSite(trunk);
    expect(s.onTree).toBe(true);
    expect(Math.hypot(s.x - trunk.x, s.z - trunk.z)).toBeCloseTo(0.4);
    const toHome = Math.atan2(HOME.x - trunk.x, -(HOME.z - trunk.z));
    expect(s.h).toBeCloseTo(toHome);
    expect(Math.hypot(HOME.x - s.x, HOME.z - s.z)).toBeLessThan(Math.hypot(HOME.x - trunk.x, HOME.z - trunk.z));
  });

  it('stands on its own post with no tree', () => {
    expect(gilletNoticeSite(null).onTree).toBeUndefined();
  });
});

describe('a way in whose mode macro ran before a later line was refused', () => {
  it('takes the mode down again, beside the gateway you used, so no plate stands over the refusal', () => {
    const arena = arenaSite(),
      notice = gilletNoticeSite(null),
      ran: string[] = [],
      commands = new Commands();
    let gateways: Gateways | null = null;
    commands.register('macro', {
      help: 'a stand-in that tells the gateways, as Macros does',
      run: ([name = '']) => {
        gateways!.entering(name);
        ran.push('macro ' + name);
        gateways!.entered(name);
        return 'ok';
      },
    });
    commands.register('arena', {
      help: 'a stand-in whose setup is refused, as with a screen open',
      run: ([word = '']) => {
        ran.push('arena ' + word);
        return word === 'setup' ? refuse('screen-busy', 'Close what is open first.') : 'ok';
      },
    });
    const set = setUp({ sites: [arena, notice], commands });
    gateways = set.gateways;
    set.player.x = arena.x;
    set.player.z = arena.z;
    gateways.press();
    expect(ran).toEqual(['macro arena', 'arena setup', 'arena off']); // the arena put away again
    expect(gateways.on).toBeNull();
    expect(set.deps.plate.hidden).toBe(true);
    expect(set.deps.modeNow.name).toBeNull();
    expect(set.deps.toast).toHaveBeenLastCalledWith('Close what is open first.', 2.5);
    // from his notice, it's beside the notice you're put back, not beside Gunnar at the range
    set.player.x = notice.x;
    set.player.z = notice.z;
    gateways.press();
    vi.mocked(set.deps.readNote).mock.calls[0]![1].run();
    const at = spotBeside(notice);
    expect(set.deps.standAt).toHaveBeenLastCalledWith(at.x, at.z, at.h);
    expect(gateways.on).toBeNull();
  });
});

describe('a gateway with a note pinned up', () => {
  it('offers to read the note, and E opens it with the way in as its button', () => {
    const notice = gilletNoticeSite(null);
    const { gateways, deps, player, commands, ran } = setUp({ sites: [notice] });
    commands.register('arena', {
      help: 'a stand-in',
      run: a => {
        ran.push('arena ' + a.join(' '));
        return 'ok';
      },
    });
    player.x = notice.x;
    player.z = notice.z;
    expect(gateways.offer).toMatchObject({ label: "Read the guild's notice", mark: 'gateway:gillet-notice' });
    expect(gateways.press()).toBe(true);
    expect(gateways.on).toBeNull(); // only read, so far
    const [note, action] = vi.mocked(deps.readNote).mock.calls[0]!;
    expect(note.id).toBe(NoteId.GILLET);
    expect(action.label).toBe("Go to the guild's arena");
    action.run();
    expect(ran).toEqual(['macro arena', 'arena setup']);
    expect(gateways.on).toBe('gillet-notice');
  });
});

describe('a gateway whose host is away (Galne Gunnar at night, #2677)', () => {
  const arena = arenaSite(),
    notice = gilletNoticeSite(null),
    hostIn = (s: GatewaySite) => s.gateway.id !== GatewayId.ARENA;

  it('offers nothing at his spot, and its ring goes, while his notice still leads to the arena', () => {
    const { gateways, player } = setUp({ sites: [arena, notice], hostIn });
    player.x = arena.x;
    player.z = arena.z;
    expect(gateways.near()).toBeNull();
    expect(gateways.offer).toBeNull();
    expect(gateways.press()).toBe(false); // E does what else is there
    expect(gateways.markShown(gatewayMark(arena))).toBe(false);
    player.x = notice.x;
    player.z = notice.z;
    expect(gateways.near()).toBe(notice);
    expect(gateways.markShown(gatewayMark(notice))).toBe(true);
    expect(gateways.markShown('kiosk')).toBe(true); // not a gateway's
  });

  it('offers his way in again once he is back', () => {
    let back = false;
    const { gateways, player } = setUp({ sites: [arena, notice], hostIn: s => back || hostIn(s) });
    player.x = arena.x;
    player.z = arena.z;
    expect(gateways.near()).toBeNull();
    back = true;
    expect(gateways.near()).toBe(arena);
    expect(gateways.markShown(gatewayMark(arena))).toBe(true);
  });

  it('has nobody see you off, or laugh when you are caught, once he has gone home while you were in the arena', () => {
    let back = true;
    const { gateways, deps, player, commands } = setUp({ sites: [arena, notice], hostIn: s => back || hostIn(s) });
    commands.register('arena', { help: 'a stand-in', run: () => 'ok' });
    player.x = arena.x;
    player.z = arena.z;
    gateways.press();
    back = false; // closing time while you play
    gateways.leave();
    expect(vi.mocked(deps.toast).mock.lastCall![0]).toBe("You've left the arena. Gunnar is off duty.");
    back = true;
    gateways.press();
    back = false;
    gateways.end(true);
    expect(vi.mocked(deps.toast).mock.lastCall![0]).toBe("You're out of the arena.");
  });

  it('has him see you off while he is at his post', () => {
    const { gateways, deps, player, commands } = setUp({ sites: [arena, notice], hostIn: () => true });
    commands.register('arena', { help: 'a stand-in', run: () => 'ok' });
    player.x = arena.x;
    player.z = arena.z;
    gateways.press();
    gateways.leave();
    expect(vi.mocked(deps.toast).mock.lastCall![0]).toMatch(/^Gunnar: /);
  });
});

describe('the closet at the back of the salon, a panel gateway', () => {
  /** in front of the closet, in the salon */
  function atCloset(labs: string[] = [], over: Partial<GatewaysDeps> = {}) {
    const t = setUp({ sites: [rc, haga, closet], ...over }, labs);
    t.player.x = closet.x;
    t.player.z = closet.z;
    return t;
  }

  it('is E at its ring, tagged as the lab’s', () => {
    const { gateways } = atCloset(['characters']);
    expect(gateways.offer).toMatchObject({
      label: 'Open the closet',
      run: 'gateway',
      mark: gatewayMark(closet),
      notes: [{ kind: 'tag', text: 'Lab' }],
    });
    expect(gateways.marks.map(m => m.id)).toContain(gatewayMark(closet));
    // its ring as small as its reach indoors, which E still reaches from its edge
    expect(gateways.marks.find(m => m.id === gatewayMark(closet))?.radiusM).toBe(INDOOR_GATEWAY_REACH_M);
  });

  it('reaches only as far as its smaller ring', () => {
    const t = atCloset(['characters']);
    t.player.x = closet.x + INDOOR_GATEWAY_REACH_M - 0.05;
    expect(t.gateways.offer?.mark).toBe(gatewayMark(closet));
    t.player.x = closet.x + INDOOR_GATEWAY_REACH_M + 0.05;
    expect(t.gateways.offer).toBeNull();
  });

  it('opens the character picker and nothing more: no mode, no plate, nothing said', () => {
    const { gateways, deps, ran, store } = atCloset(['characters']);
    store.set(SEEN_KEY, '["characters"]');
    expect(gateways.press()).toBe(true);
    expect(ran).toEqual(['look characters']);
    expect(gateways.on).toBeNull();
    expect(deps.plate.hidden).toBe(true);
    expect(deps.toast).not.toHaveBeenCalled();
    expect(gateways.offer?.label).toBe('Open the closet'); // never a Leave
    expect(gateways.press()).toBe(true);
    expect(ran).toEqual(['look characters', 'look characters']);
  });

  it('turns you where you stand to face out into the shop first, so the picker’s camera is in the room', () => {
    const { gateways, deps, store } = atCloset(['characters']);
    store.set(SEEN_KEY, '["characters"]');
    gateways.press();
    expect(deps.standAt).toHaveBeenCalledWith(closet.x, closet.z, closet.h);
  });

  it('refused (the wand out), says why and leaves you as you were, not turned from it', () => {
    const { gateways, deps, ran, store } = atCloset(['characters'], {
      panelRefusal: id => (id === closet.gateway.id ? 'Put the wand away first.' : null),
    });
    store.set(SEEN_KEY, '["characters"]');
    expect(gateways.press()).toBe(true);
    expect(deps.toast).toHaveBeenCalledWith('Put the wand away first.', 2.5);
    expect(deps.standAt).not.toHaveBeenCalled();
    expect(ran).toEqual([]);
  });

  it('leaves a mode you are in running behind the picker', () => {
    const { gateways, ran, store, player } = atCloset(['characters']);
    store.set(SEEN_KEY, '["characters"]');
    player.x = haga.x;
    player.z = haga.z;
    gateways.press();
    player.x = closet.x;
    player.z = closet.z;
    gateways.press();
    expect(ran).toEqual(['macro hagabanan', 'look characters']);
    expect(gateways.on).toBe('hagabanan');
  });

  it('with the lab off, says so and loads the page again with it on', () => {
    const { gateways, deps, menus, ran } = atCloset();
    gateways.press();
    expect(menus[0]!.title).toBe('The character picker is an experiment');
    menus[0]!.pick(MenuKey.OK);
    expect(deps.reloadWith).toHaveBeenCalledWith('characters', 'closet');
    expect(ran).toEqual([]);
  });

  it('after the reload, opens the picker where the page starts you, in front of the closet', () => {
    const t = atCloset(['characters'], { pending: 'closet' });
    t.gateways.update();
    expect(t.ran).toEqual(['look characters']);
    expect(t.deps.forgetPending).toHaveBeenCalled();
  });

  it('from a ?gateway= link that starts you away from the closet, opens nothing', () => {
    const t = atCloset(['characters'], { pending: 'closet' });
    t.player.x = haga.x;
    t.player.z = haga.z;
    t.gateways.update();
    expect(t.ran).toEqual([]);
    expect(t.deps.forgetPending).toHaveBeenCalled();
  });

  it('after the reload, opens the picker from a spot its ?at= rounded just past the ring', () => {
    // E at (-28.954, 76.953), 0.64 m from the closet; the reload's ?at= rounds that to 0.1 m
    const t = atCloset(['characters'], { pending: 'closet' });
    t.player.x = -29.0;
    t.player.z = 77.0;
    expect(Math.hypot(t.player.x - closet.x, t.player.z - closet.z)).toBeGreaterThan(INDOOR_GATEWAY_REACH_M);
    t.gateways.update();
    expect(t.ran).toEqual(['look characters']);
  });

  it('drops a way in that waits for the lab’s code once you step out of its ring, and keeps it while you stay', () => {
    let loaded = false;
    const t = atCloset(['characters'], { modeLoaded: () => loaded });
    t.store.set(SEEN_KEY, '["characters"]');
    t.gateways.press();
    t.player.x = closet.x + INDOOR_GATEWAY_REACH_M / 2; // a step about, still at the closet
    t.gateways.update();
    loaded = true;
    t.gateways.update();
    expect(t.ran).toEqual(['look characters']);

    loaded = false;
    t.player.x = closet.x;
    vi.mocked(t.deps.forgetPending).mockClear();
    t.gateways.press();
    t.player.x = closet.x + 1; // a metre off while its code comes in: nearer than a mode's way in allows
    t.gateways.update();
    expect(t.deps.forgetPending).toHaveBeenCalled();
    loaded = true;
    t.player.x = closet.x; // back again: the old press doesn't open it
    t.gateways.update();
    expect(t.ran).toEqual(['look characters']);
  });

  it('after the reload, waits for the lab’s code when it comes in after Start', () => {
    let loaded = false;
    const t = atCloset(['characters'], { pending: 'closet', modeLoaded: () => loaded });
    t.gateways.update(); // a slow phone: the stand-in's code isn't in yet
    expect(t.ran).toEqual([]);
    loaded = true;
    t.gateways.update();
    expect(t.ran).toEqual(['look characters']);
  });
});

describe('the gun bench’s mode', () => {
  const bench = bossmakarnSite();

  function atTheBench() {
    const setup = setUp({ sites: [bench] });
    Object.assign(setup.player, { x: bench.x, z: bench.z });
    setup.gateways.press();
    Object.assign(setup.player, { x: GUN_BENCH.x, z: GUN_BENCH.z });
    return setup;
  }

  it('stays on all over the pavilion and at its gateway, where E leaves it', () => {
    const { gateways, player } = atTheBench();
    for (const at of [bench, spotBeside(bench), { x: PAVILION.x, z: PAVILION.z }]) {
      Object.assign(player, { x: at.x, z: at.z });
      gateways.update();
      expect(gateways.on).toBe('bossmakarn');
    }
  });

  it('ends with its line once you walk away from the bench', () => {
    const { gateways, deps, player, ran } = atTheBench();
    player.z = GUN_BENCH.z + 10;
    gateways.update();
    expect(gateways.on).toBeNull();
    expect(deps.modeNow.name).toBeNull();
    expect(deps.toast).toHaveBeenLastCalledWith('You’re away from the gun bench.', 3);
    expect(ran).toEqual(['macro bossmakarn']); // no leave lines: the range takes its gun back when you leave the range
  });

  it('ends when you drive off, wherever you left yourself on foot', () => {
    const { gateways, game } = atTheBench();
    game.ride = { ...ridden(), x: GUN_BENCH.x, z: GUN_BENCH.z + 10 };
    gateways.update();
    expect(gateways.on).toBeNull();
  });
});
